// Une las piezas: guarda el lead sin perderlo ni duplicarlo y después crea el pago.
import { randomUUID } from 'node:crypto';
import { esPlan, type Plan } from '../lib/catalogos';
import type { Cotizacion } from '../lib/validacion';
import type { Almacen, Envio, EstadoLead } from './almacen';
import type { Cifrado } from './cifrado';
import { log } from './log';
import type { Fila, MarketingCloud } from './marketing-cloud';
import type { Pagos, ResultadoPago } from './pagos';

type EstadoPago = 'PENDIENTE' | 'ENLACE_CREADO' | 'RECHAZADO' | 'PAGADO';
export type RespuestaLead = { leadId: string; estado: EstadoLead } | { estado: 'CLAVE_REPETIDA' };
export type RespuestaPago =
  | Exclude<ResultadoPago, { estado: 'ENLACE_CREADO' }>
  | { estado: 'ENLACE_CREADO'; url: string; simulado: boolean }
  | { estado: 'PAGADO'; plan: Plan; simulado: boolean }
  | { estado: 'NO_EXISTE' | 'LEAD_SIN_GUARDAR' | 'REEMPLAZADO' };
export type RespuestaConfirmacion =
  { estado: 'PAGADO'; plan: Plan; simulado: boolean } | { estado: 'NO_EXISTE' | 'POR_CONFIRMAR' };

const MINUTO = 60_000;
const DIA = 24 * 60 * MINUTO;
// Mientras la petición está en curso, la lista de espera no toca ese envío.
const GRACIA_MS = MINUTO;
// Tiempo para actualizar la fila con el pago y las respuestas. Está en disco, así que resiste un reinicio.
const CONTACTO_MS = DIA;

const planDe = (e: Envio): Plan => (esPlan(e.pago_plan) ? e.pago_plan : 'MENSUAL');

interface Piezas {
  almacen: Almacen;
  cifrado: Cifrado;
  mc: Pick<MarketingCloud, 'guardarFila'>;
  pagos: Pagos;
  // La pasarela de la prueba no avisa cuando alguien paga. Con esto activo, el servidor simula ese aviso.
  simularPago?: boolean;
}

export function crearCotizador({ almacen, cifrado, mc, pagos, simularPago = false }: Piezas) {
  const turnos = new Map<string, Promise<unknown>>();
  const enviosEnCurso = new Map<string, Promise<RespuestaLead>>();
  const pagosEnCurso = new Map<string, Promise<RespuestaPago>>();

  // Los envíos de una misma persona van uno detrás de otro, en orden.
  function enTurno<T>(persona: string, tarea: () => Promise<T>): Promise<T> {
    const anterior = turnos.get(persona) ?? Promise.resolve();
    const actual = anterior.then(tarea, tarea);
    turnos.set(persona, actual);
    const soltar = () => {
      if (turnos.get(persona) === actual) turnos.delete(persona);
    };
    actual.then(soltar, soltar);
    return actual;
  }

  // Si dos clics llegan a la vez, el segundo espera el resultado del primero.
  function compartir<T>(
    mapa: Map<string, Promise<T>>,
    clave: string,
    tarea: () => Promise<T>,
  ): Promise<T> {
    const enCurso = mapa.get(clave);
    if (enCurso) return enCurso;
    const nueva = tarea().finally(() => mapa.delete(clave));
    mapa.set(clave, nueva);
    return nueva;
  }

  function armarFila(d: Cotizacion, leadId: string): Fila {
    const ahora = new Date().toISOString();
    return {
      keys: { TipoDocumento: d.tipoDocumento, NumeroDocumento: d.numeroDocumento, Marca: d.marca },
      values: {
        SubscriberKey: cifrado.codigo('persona', d.tipoDocumento, d.numeroDocumento),
        LeadId: leadId,
        Nombres: d.nombres,
        Apellidos: d.apellidos,
        Correo: d.correo,
        Celular: d.celular,
        Ciudad: d.ciudad,
        ValorInmueble: d.valorInmueble,
        AutorizacionDatos: d.autorizacion,
        FechaAutorizacion: ahora,
        VersionPolitica: d.versionPolitica,
        UtmSource: d.utmSource,
        UtmMedium: d.utmMedium,
        UtmCampaign: d.utmCampaign,
        EstadoPago: 'PENDIENTE' satisfies EstadoPago,
        FechaActualizacion: ahora,
      },
    };
  }

  // Marketing Cloud cambia solo las columnas que recibe. Estas son las que exige en cada envío.
  const soloContacto = ({ keys, values }: Fila): Fila => ({
    keys,
    values: { Correo: values.Correo, AutorizacionDatos: values.AutorizacionDatos },
  });

  // Envía a Marketing Cloud lo que este lead tenga en espera.
  function sincronizar(leadId: string, persona: string): Promise<void> {
    return enTurno(persona, async () => {
      const e = almacen.porLead(leadId);
      if (!e?.fila) return;
      // Un envío viejo no puede pisar una cotización más nueva de la misma persona.
      if (almacen.hayMasReciente(e)) {
        almacen.reemplazar(leadId);
        log('info', 'envio_reemplazado', { leadId });
        return;
      }
      const fila = cifrado.abrir<Fila>(e.fila);
      const resultado = await mc.guardarFila(fila, leadId);
      if (resultado === 'OK') {
        almacen.confirmar(
          leadId,
          e.fila,
          cifrado.cerrar(soloContacto(fila)),
          Date.now() + CONTACTO_MS,
        );
      } else if (resultado === 'NO_DISPONIBLE') {
        almacen.aplazar(leadId, Date.now() + Math.min(10_000 * 2 ** e.intentos, 15 * MINUTO));
        log('warn', 'lead_en_espera', { leadId, intento: e.intentos + 1 });
      } else if (e.estado === 'PENDIENTE') {
        // Ya pasó nuestra validación, así que el problema es de la tabla y no de la persona.
        almacen.marcarRevision(leadId);
        log('error', 'lead_para_revision', { leadId });
      } else {
        almacen.descartarFila(leadId, e.fila);
        log('error', 'estado_pago_no_actualizado', { leadId });
      }
    });
  }

  async function procesar(d: Cotizacion, claveEnvio: string): Promise<RespuestaLead> {
    const huella = cifrado.codigo('huella', JSON.stringify(d));
    const previo = almacen.porClave(claveEnvio);
    if (previo && previo.huella !== huella) return { estado: 'CLAVE_REPETIDA' };

    const leadId = previo?.lead_id ?? randomUUID();
    const persona =
      previo?.persona ?? cifrado.codigo('fila', d.tipoDocumento, d.numeroDocumento, d.marca);
    if (!previo) {
      const fila = armarFila(d, leadId);
      // Primero se escribe en disco y después se envía. Si el servidor se apaga, el lead sigue ahí.
      almacen.crear({
        lead_id: leadId,
        clave_envio: claveEnvio,
        huella,
        persona,
        marca: d.marca,
        fila: cifrado.cerrar(fila),
        proximo_intento: Date.now() + GRACIA_MS,
      });
      log('info', 'lead_recibido', { leadId, marca: d.marca });
    }
    if (!previo || previo.estado === 'PENDIENTE') await sincronizar(leadId, persona);
    return { leadId, estado: almacen.porLead(leadId)!.estado };
  }

  // Agrega datos a una fila que ya se recibió. La persona no espera este paso:
  // si falla, queda en la lista de espera.
  function completarFila(leadId: string, cambios: Fila['values']): boolean {
    // Se lee de nuevo porque la fila pudo cambiar mientras respondía la pasarela.
    const e = almacen.porLead(leadId);
    const guardada = e?.fila ?? ((e?.contacto_hasta ?? 0) > Date.now() ? e?.contacto : null);
    if (!e || !guardada) return false;
    const base = cifrado.abrir<Fila>(guardada);
    const fila: Fila = {
      keys: base.keys,
      values: { ...base.values, ...cambios, FechaActualizacion: new Date().toISOString() },
    };
    almacen.ponerFila(
      e.lead_id,
      cifrado.cerrar(fila),
      Math.max(e.fila ? e.proximo_intento : 0, Date.now() + GRACIA_MS),
    );
    // Un lead en revisión espera al equipo. Uno pendiente ya tiene su turno en la lista de espera.
    if (e.estado === 'GUARDADO')
      sincronizar(e.lead_id, e.persona).catch(() =>
        log('error', 'fallo_al_sincronizar', { leadId: e.lead_id }),
      );
    return true;
  }

  async function pagar(leadId: string, plan: Plan): Promise<RespuestaPago> {
    const e = almacen.porLead(leadId);
    if (!e) return { estado: 'NO_EXISTE' };
    // Quien ya pagó no puede volver a pagar la misma cotización.
    if (e.pagado_en) return { estado: 'PAGADO', plan: planDe(e), simulado: simularPago };
    if (e.estado === 'REEMPLAZADO' || almacen.hayMasReciente(e)) return { estado: 'REEMPLAZADO' };
    if (e.estado !== 'GUARDADO') return { estado: 'LEAD_SIN_GUARDAR' };
    if (e.pago_url && planDe(e) === plan && (e.pago_vence ?? 0) > Date.now() + 30_000)
      return { estado: 'ENLACE_CREADO', url: e.pago_url, simulado: simularPago };

    const r = await pagos.crearEnlace(leadId, plan);
    if (r.estado === 'SIN_RESPUESTA') return r;
    if (r.estado === 'ENLACE_CREADO') almacen.guardarPago(leadId, r.url, r.vence, plan);
    if (!completarFila(leadId, { EstadoPago: r.estado satisfies EstadoPago, PlanPago: plan }))
      log('error', 'estado_pago_no_actualizado', { leadId });
    return r.estado === 'ENLACE_CREADO'
      ? { estado: r.estado, url: r.url, simulado: simularPago }
      : r;
  }

  let revisando = false;

  return {
    recibir: (d: Cotizacion, claveEnvio: string) =>
      // La huella en la clave evita responder con el resultado de otros datos.
      compartir(enviosEnCurso, cifrado.codigo('en-curso', claveEnvio, JSON.stringify(d)), () =>
        procesar(d, claveEnvio),
      ),

    crearPago: (leadId: string, plan: Plan = 'MENSUAL') =>
      compartir(pagosEnCurso, `${leadId}:${plan}`, () => pagar(leadId, plan)),

    confirmarPago(leadId: string): RespuestaConfirmacion {
      const e = almacen.porLead(leadId);
      if (!e) return { estado: 'NO_EXISTE' };
      if (e.pagado_en) return { estado: 'PAGADO', plan: planDe(e), simulado: simularPago };
      // Sin enlace de pago no hay nada que confirmar.
      if (!simularPago || !e.pago_url) return { estado: 'POR_CONFIRMAR' };
      almacen.marcarPagado(leadId);
      log('info', 'pago_confirmado', { leadId });
      // Si hay una cotización más nueva, la fila ya es de esa y no se toca.
      if (
        !almacen.hayMasReciente(e) &&
        !completarFila(leadId, { EstadoPago: 'PAGADO' satisfies EstadoPago, PlanPago: planDe(e) })
      )
        log('error', 'estado_pago_no_actualizado', { leadId });
      return { estado: 'PAGADO', plan: planDe(e), simulado: true };
    },

    responder(
      leadId: string,
      columnas: Record<string, string | true>,
    ): 'OK' | 'NO_EXISTE' | 'VENCIDO' {
      const e = almacen.porLead(leadId);
      if (!e) return 'NO_EXISTE';
      if (e.estado === 'REEMPLAZADO' || almacen.hayMasReciente(e)) return 'VENCIDO';
      if (Object.keys(columnas).length === 0) return 'OK';
      return completarFila(leadId, columnas) ? 'OK' : 'VENCIDO';
    },

    estado: (leadId: string): EstadoLead | null => almacen.porLead(leadId)?.estado ?? null,

    async revisarEspera(ahora = Date.now()): Promise<void> {
      if (revisando) return;
      revisando = true;
      try {
        almacen.borrarContactos(ahora);
        almacen.limpiar(ahora - 30 * DIA);
        for (const e of almacen.enEspera(ahora)) {
          try {
            await sincronizar(e.lead_id, e.persona);
          } catch {
            // Un envío dañado no debe detener a los demás.
            almacen.aplazar(e.lead_id, Date.now() + 15 * MINUTO);
            log('error', 'fallo_al_sincronizar', { leadId: e.lead_id });
          }
        }
      } finally {
        revisando = false;
      }
    },
  };
}

export type Cotizador = ReturnType<typeof crearCotizador>;
