// Pruebas del servidor: guardar, no duplicar, pagar y responder las preguntas.
import { randomUUID } from 'node:crypto';
import { mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { abrirAlmacen } from '../src/server/almacen';
import { esPlan } from '../src/lib/catalogos';
import { validarRespuestas } from '../src/lib/validacion';
import { cotizacion, montar, servicioFalso } from './ayudas';

let s: Awaited<ReturnType<typeof servicioFalso>>;
let logs: string[];
const DESPUES = () => Date.now() + 60 * 60_000;

beforeEach(async () => {
  s = await servicioFalso();
  logs = [];
  for (const n of ['info', 'warn', 'error'] as const)
    vi.spyOn(console, n).mockImplementation((m) => void logs.push(String(m)));
});
afterEach(async () => {
  vi.restoreAllMocks();
  await s.cerrar();
});

async function guardar(c: ReturnType<typeof montar>['cotizador'], cambios = {}) {
  const r = await c.recibir(cotizacion(cambios), randomUUID());
  if (r.estado === 'CLAVE_REPETIDA') throw new Error('clave repetida');
  return r;
}
const unica = () => [...s.filas.values()][0].values;

describe('guardar el lead', () => {
  it('guarda la fila y borra los datos personales de la lista de espera', async () => {
    const { cotizador, almacen } = montar(s.url);
    const r = await guardar(cotizador);
    expect(r.estado).toBe('GUARDADO');
    expect(unica()).toMatchObject({
      LeadId: r.leadId,
      Correo: 'juan@correo.com',
      AutorizacionDatos: true,
      EstadoPago: 'PENDIENTE',
    });
    expect(almacen.porLead(r.leadId)?.fila).toBeNull();
  });

  it('renueva el token vencido y sigue', async () => {
    const { cotizador } = montar(s.url);
    await guardar(cotizador);
    s.tokenValido = 'otro';
    expect((await guardar(cotizador, { numeroDocumento: '2020202020' })).estado).toBe('GUARDADO');
    expect(s.tokens).toBe(2);
  });

  it('pide un solo token cuando llegan varias personas a la vez', async () => {
    const { cotizador } = montar(s.url);
    await Promise.all(
      ['111111', '222222', '333333'].map((numeroDocumento) =>
        guardar(cotizador, { numeroDocumento }),
      ),
    );
    expect(s.tokens).toBe(1);
    expect(s.filas.size).toBe(3);
  });

  it('reintenta cuando el servicio falla por un momento', async () => {
    s.codigosFila = [503, 503];
    const { cotizador } = montar(s.url);
    expect((await guardar(cotizador)).estado).toBe('GUARDADO');
    expect(s.llamadasFila).toBe(3);
  });

  it('si el servicio sigue caído, deja el lead en espera y lo envía después', async () => {
    s.siempreFila = 503;
    const { cotizador } = montar(s.url);
    const r = await guardar(cotizador);
    expect(r.estado).toBe('PENDIENTE');
    expect(await cotizador.crearPago(r.leadId)).toEqual({ estado: 'LEAD_SIN_GUARDAR' });
    s.siempreFila = 0;
    await cotizador.revisarEspera(DESPUES());
    expect(cotizador.estado(r.leadId)).toBe('GUARDADO');
    expect(s.filas.size).toBe(1);
  });

  it('no pierde el lead si fallan las credenciales', async () => {
    s.codigoToken = 401;
    const { cotizador } = montar(s.url);
    expect((await guardar(cotizador)).estado).toBe('PENDIENTE');
  });

  it('no pierde el lead si el servidor se apaga, y en disco queda cifrado', async () => {
    const carpeta = mkdtempSync(join(tmpdir(), 'cotizador-'));
    const ruta = join(carpeta, 'espera.db');
    s.siempreFila = 503;
    const antes = montar(s.url, abrirAlmacen(ruta));
    const r = await guardar(antes.cotizador);
    const disco = readdirSync(carpeta)
      .map((f) => readFileSync(join(carpeta, f), 'latin1'))
      .join('');
    for (const dato of ['1010101010', 'juan@correo.com', '3001234567'])
      expect(disco).not.toContain(dato);
    antes.almacen.cerrar();

    s.siempreFila = 0;
    const despues = montar(s.url, abrirAlmacen(ruta));
    await despues.cotizador.revisarEspera(DESPUES());
    expect(despues.cotizador.estado(r.leadId)).toBe('GUARDADO');
    despues.almacen.cerrar();
    rmSync(carpeta, { recursive: true });
  });

  it('si la tabla rechaza la fila, no insiste y la conserva para revisión', async () => {
    s.siempreFila = 400;
    const { cotizador, almacen } = montar(s.url);
    const r = await guardar(cotizador);
    expect(r.estado).toBe('REVISION');
    expect(s.llamadasFila).toBe(1);
    expect(almacen.porLead(r.leadId)?.fila).toBeTruthy();
  });
});

describe('no duplicar', () => {
  it('el doble clic produce un solo lead', async () => {
    const { cotizador } = montar(s.url);
    const clave = randomUUID();
    const [a, b] = await Promise.all([
      cotizador.recibir(cotizacion(), clave),
      cotizador.recibir(cotizacion(), clave),
    ]);
    const c = await cotizador.recibir(cotizacion(), clave);
    expect(a).toEqual(b);
    expect(c).toEqual(a);
    expect(s.llamadasFila).toBe(1);
  });

  it('no acepta la misma clave con otros datos', async () => {
    const { cotizador } = montar(s.url);
    const clave = randomUUID();
    await cotizador.recibir(cotizacion(), clave);
    expect(await cotizador.recibir(cotizacion({ ciudad: 'Cali' }), clave)).toEqual({
      estado: 'CLAVE_REPETIDA',
    });
  });

  it('si cotiza otra vez en la misma marca, actualiza; en otra marca, crea otra fila', async () => {
    const { cotizador } = montar(s.url);
    await guardar(cotizador);
    await guardar(cotizador, { valorInmueble: 300_000_000 });
    expect(s.filas.size).toBe(1);
    expect(unica().ValorInmueble).toBe(300_000_000);
    await guardar(cotizador, { marca: 'seguros-bolivar' });
    expect(s.filas.size).toBe(2);
    expect(new Set([...s.filas.values()].map((f) => f.values.SubscriberKey)).size).toBe(1);
  });

  it('una persona cotiza en dos marcas con correos distintos y cada cotización va por su lado', async () => {
    const { cotizador } = montar(s.url, abrirAlmacen(':memory:'), true);
    const jelpit = await guardar(cotizador, { correo: 'juan@correo.com' });
    const bolivar = await guardar(cotizador, {
      marca: 'seguros-bolivar',
      correo: 'juan@trabajo.com',
    });
    await cotizador.crearPago(jelpit.leadId);
    cotizador.confirmarPago(jelpit.leadId);
    const fila = (marca: string) =>
      [...s.filas.values()].find((f) => f.keys.Marca === marca)?.values;
    await vi.waitFor(() =>
      expect(fila('jelpit')).toMatchObject({
        LeadId: jelpit.leadId,
        Correo: 'juan@correo.com',
        EstadoPago: 'PAGADO',
      }),
    );
    expect(fila('seguros-bolivar')).toMatchObject({
      LeadId: bolivar.leadId,
      Correo: 'juan@trabajo.com',
      EstadoPago: 'PENDIENTE',
    });
  });

  it('dos personas con el mismo correo no se mezclan', async () => {
    const { cotizador } = montar(s.url);
    await guardar(cotizador);
    await guardar(cotizador, { nombres: 'Luis', numeroDocumento: '2020202020' });
    expect(new Set([...s.filas.values()].map((f) => f.values.SubscriberKey)).size).toBe(2);
  });

  it('una cotización vieja en espera no pisa a la nueva', async () => {
    s.siempreFila = 503;
    const { cotizador } = montar(s.url);
    const vieja = await guardar(cotizador);
    s.siempreFila = 0;
    await guardar(cotizador, { valorInmueble: 300_000_000 });
    await cotizador.revisarEspera(DESPUES());
    expect(unica().ValorInmueble).toBe(300_000_000);
    expect(cotizador.estado(vieja.leadId)).toBe('REEMPLAZADO');
  });
});

describe('enlace de pago', () => {
  it('crea un enlace, lo reutiliza y actualiza el estado en la tabla', async () => {
    const { cotizador } = montar(s.url);
    const { leadId } = await guardar(cotizador);
    const [a, b] = await Promise.all([cotizador.crearPago(leadId), cotizador.crearPago(leadId)]);
    expect(a).toMatchObject({ estado: 'ENLACE_CREADO', simulado: false });
    expect(b).toEqual(a);
    expect(await cotizador.crearPago(leadId)).toEqual(a);
    expect(s.llamadasPago).toBe(1);
    await vi.waitFor(() => expect(unica().EstadoPago).toBe('ENLACE_CREADO'));
  });

  it('si lo rechazan, conserva el lead y deja reintentar solo el pago', async () => {
    s.codigosPago = [422];
    const { cotizador } = montar(s.url);
    const { leadId } = await guardar(cotizador);
    expect(await cotizador.crearPago(leadId)).toEqual({ estado: 'RECHAZADO' });
    expect(cotizador.estado(leadId)).toBe('GUARDADO');
    expect((await cotizador.crearPago(leadId)).estado).toBe('ENLACE_CREADO');
    await vi.waitFor(() => expect(unica().EstadoPago).toBe('ENLACE_CREADO'));
    expect(s.filas.size).toBe(1);
  });

  it('si no responde a tiempo, lo dice', async () => {
    const { cotizador } = montar(s.url);
    const { leadId } = await guardar(cotizador);
    s.demoraMs = 600;
    expect(await cotizador.crearPago(leadId)).toEqual({ estado: 'SIN_RESPUESTA' });
  });

  it.each(['javascript:alert(1)', 'http://sitio-falso.com/pago'])(
    'no redirige a %s',
    async (url) => {
      s.urlPago = url;
      const { cotizador } = montar(s.url);
      const { leadId } = await guardar(cotizador);
      expect(await cotizador.crearPago(leadId)).toEqual({ estado: 'SIN_RESPUESTA' });
    },
  );
});

describe('planes de pago', () => {
  it('el servidor calcula el monto de cada plan y cambia de enlace si cambia el plan', async () => {
    const { cotizador } = montar(s.url, abrirAlmacen(':memory:'), true);
    const { leadId } = await guardar(cotizador);
    await cotizador.crearPago(leadId, 'MENSUAL');
    await cotizador.crearPago(leadId, 'SEMESTRAL');
    await cotizador.crearPago(leadId, 'ANUAL');
    await cotizador.crearPago(leadId, 'ANUAL');
    expect(s.montos).toEqual([19_900, 119_400, 238_800]);
    expect(cotizador.confirmarPago(leadId)).toMatchObject({ estado: 'PAGADO', plan: 'ANUAL' });
    await vi.waitFor(() =>
      expect(unica()).toMatchObject({ EstadoPago: 'PAGADO', PlanPago: 'ANUAL' }),
    );
  });

  it('solo acepta planes de la lista', () => {
    expect([esPlan('ANUAL'), esPlan('GRATIS'), esPlan('toString'), esPlan(1)]).toEqual([
      true,
      false,
      false,
      false,
    ]);
  });
});

describe('confirmar el pago', () => {
  it('con la simulación activa, marca la fila como pagada y no crea otro enlace', async () => {
    const { cotizador } = montar(s.url, abrirAlmacen(':memory:'), true);
    const { leadId } = await guardar(cotizador);
    await cotizador.crearPago(leadId);
    expect(cotizador.confirmarPago(leadId)).toEqual({
      estado: 'PAGADO',
      plan: 'MENSUAL',
      simulado: true,
    });
    await vi.waitFor(() => expect(unica().EstadoPago).toBe('PAGADO'));
    expect(await cotizador.crearPago(leadId)).toEqual({
      estado: 'PAGADO',
      plan: 'MENSUAL',
      simulado: true,
    });
  });

  it('no confirma un pago que nunca tuvo enlace', async () => {
    const { cotizador } = montar(s.url, abrirAlmacen(':memory:'), true);
    const { leadId } = await guardar(cotizador);
    expect(cotizador.confirmarPago(leadId)).toEqual({ estado: 'POR_CONFIRMAR' });
  });

  it('sin la simulación, el navegador no puede marcar un pago como hecho', async () => {
    const { cotizador } = montar(s.url);
    const { leadId } = await guardar(cotizador);
    await cotizador.crearPago(leadId);
    expect(cotizador.confirmarPago(leadId)).toEqual({ estado: 'POR_CONFIRMAR' });
  });
});

describe('preguntas opcionales', () => {
  const columnas = { ComoNosConocio: 'REFERIDO', CanalPreferido: 'WHATSAPP' };

  it('agrega las respuestas a la misma fila sin borrar el estado del pago', async () => {
    const { cotizador } = montar(s.url);
    const { leadId } = await guardar(cotizador);
    const pago = cotizador.crearPago(leadId);
    expect(cotizador.responder(leadId, columnas)).toBe('OK');
    await pago;
    await vi.waitFor(() =>
      expect(unica()).toMatchObject({
        ...columnas,
        EstadoPago: 'ENLACE_CREADO',
        Correo: 'juan@correo.com',
      }),
    );
    expect(s.filas.size).toBe(1);
  });

  it('si el lead está en espera, las respuestas viajan con él', async () => {
    s.siempreFila = 503;
    const { cotizador } = montar(s.url);
    const { leadId } = await guardar(cotizador);
    expect(cotizador.responder(leadId, columnas)).toBe('OK');
    s.siempreFila = 0;
    await cotizador.revisarEspera(DESPUES());
    expect(unica()).toMatchObject(columnas);
  });

  it('si el lead está en revisión, conserva sus datos', async () => {
    s.siempreFila = 400;
    const { cotizador, almacen } = montar(s.url);
    const { leadId } = await guardar(cotizador);
    cotizador.responder(leadId, columnas);
    await cotizador.revisarEspera(DESPUES());
    expect(almacen.porLead(leadId)).toMatchObject({ estado: 'REVISION', fila: expect.any(String) });
  });

  it('si el servidor se reinicia entre la cotización y el pago, guarda el pago y las respuestas', async () => {
    const carpeta = mkdtempSync(join(tmpdir(), 'cotizador-'));
    const ruta = join(carpeta, 'espera.db');
    const antes = montar(s.url, abrirAlmacen(ruta), true);
    const { leadId } = await guardar(antes.cotizador);
    const disco = readdirSync(carpeta)
      .map((f) => readFileSync(join(carpeta, f), 'latin1'))
      .join('');
    for (const dato of ['1010101010', 'juan@correo.com', '3001234567'])
      expect(disco).not.toContain(dato);
    antes.almacen.cerrar();

    const despues = montar(s.url, abrirAlmacen(ruta), true);
    await despues.cotizador.crearPago(leadId, 'ANUAL');
    despues.cotizador.confirmarPago(leadId);
    expect(despues.cotizador.responder(leadId, columnas)).toBe('OK');
    await vi.waitFor(() => {
      expect(unica()).toMatchObject({
        ...columnas,
        EstadoPago: 'PAGADO',
        PlanPago: 'ANUAL',
        Nombres: 'Juan Carlos',
        Celular: '3001234567',
      });
      expect(despues.almacen.porLead(leadId)?.fila).toBeNull();
    });
    expect(s.filas.size).toBe(1);
    despues.almacen.cerrar();
    rmSync(carpeta, { recursive: true });
  });

  it('a las 24 horas borra los datos que quedaban para actualizar la fila', async () => {
    const { cotizador, almacen } = montar(s.url);
    const { leadId } = await guardar(cotizador);
    await cotizador.revisarEspera(DESPUES());
    expect(almacen.porLead(leadId)?.contacto).toBeTruthy();
    await cotizador.revisarEspera(Date.now() + 25 * 60 * 60_000);
    expect(almacen.porLead(leadId)?.contacto).toBeNull();
    expect(cotizador.responder(leadId, columnas)).toBe('VENCIDO');
  });

  it('ignora respuestas que no están en la lista', () => {
    expect(
      validarRespuestas({
        comoNosConocio: '<script>',
        motivoEleccion: 'toString',
        canalPreferido: 'CORREO',
        solicitaAyuda: 'si',
      }),
    ).toEqual({ CanalPreferido: 'CORREO' });
    expect(validarRespuestas({ canalPreferido: 'WHATSAPP', solicitaAyuda: true })).toEqual({
      CanalPreferido: 'WHATSAPP',
      SolicitaAyuda: true,
    });
  });
});

it('los logs no tienen datos personales ni tokens', async () => {
  s.codigosFila = [503, 200];
  s.codigosPago = [422];
  const { cotizador } = montar(s.url);
  const { leadId } = await guardar(cotizador);
  await cotizador.crearPago(leadId);
  await vi.waitFor(() => expect(unica().EstadoPago).toBe('RECHAZADO'));
  const todo = logs.join('\n');
  expect(logs.length).toBeGreaterThan(3);
  for (const dato of ['1010101010', 'juan@correo.com', '3001234567', 'Pérez', 'token-1', 'secreto'])
    expect(todo).not.toContain(dato);
});
