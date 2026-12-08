// Reglas del formulario. Se ejecutan en el navegador y otra vez en el servidor.
import {
  CIUDADES,
  MARCAS,
  PREGUNTAS,
  TIPOS_DOCUMENTO,
  VALOR_MAXIMO,
  VALOR_MINIMO,
  VERSION_POLITICA,
  type Marca,
} from './catalogos';

export interface Cotizacion {
  nombres: string;
  apellidos: string;
  tipoDocumento: string;
  numeroDocumento: string;
  correo: string;
  celular: string;
  ciudad: string;
  valorInmueble: number;
  autorizacion: true;
  versionPolitica: string;
  marca: Marca;
  utmSource: string;
  utmMedium: string;
  utmCampaign: string;
}

export type Errores = Partial<Record<keyof Cotizacion, string>>;
export type Resultado = { ok: true; datos: Cotizacion } | { ok: false; errores: Errores };

const NOMBRE = /^\p{L}+(?: \p{L}+)*$/u;
const CORREO = /^[a-z0-9][a-z0-9._+-]*@(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}$/i;

const texto = (v: unknown): string =>
  typeof v === 'string' ? v.normalize('NFC').trim().replace(/\s+/g, ' ') : '';

// Las UTM vienen de la URL y cualquiera puede cambiarlas. Se limpian en vez de rechazar el lead.
// Sin `%` no se puede inyectar AMPscript (%%...%%) y sin signos al inicio no hay fórmulas al exportar.
const utm = (v: unknown): string =>
  texto(v)
    .replace(/[^\p{L}\p{N} ._|-]/gu, '')
    .replace(/^[^\p{L}\p{N}]+/u, '')
    .slice(0, 100);

export function validar(entrada: unknown): Resultado {
  const e = (entrada && typeof entrada === 'object' ? entrada : {}) as Record<string, unknown>;
  const errores: Errores = {};

  const nombres = texto(e.nombres);
  const apellidos = texto(e.apellidos);
  for (const [campo, valor] of [
    ['nombres', nombres],
    ['apellidos', apellidos],
  ] as const) {
    if (!valor) errores[campo] = `Escribe tus ${campo}.`;
    else if (!NOMBRE.test(valor)) errores[campo] = 'Usa solo letras y espacios.';
    else if (valor.length > 80) errores[campo] = 'Usa máximo 80 letras.';
  }

  const tipoDocumento = texto(e.tipoDocumento);
  if (!(TIPOS_DOCUMENTO as readonly string[]).includes(tipoDocumento))
    errores.tipoDocumento = 'Elige un tipo de documento.';

  const numeroDocumento = texto(e.numeroDocumento).replace(/[ .]/g, '');
  if (!/^\d{6,12}$/.test(numeroDocumento))
    errores.numeroDocumento = 'Escribe entre 6 y 12 números.';

  const correo = texto(e.correo);
  if (correo.length > 254 || correo.includes('..') || !CORREO.test(correo))
    errores.correo = 'Escribe un correo válido, como juan@correo.com.';

  const celular = texto(e.celular)
    .replace(/ /g, '')
    .replace(/^[+]57/, '');
  if (!/^3\d{9}$/.test(celular))
    errores.celular = 'Escribe los 10 números de tu celular. Debe empezar por 3.';

  const ciudad = texto(e.ciudad);
  if (!(CIUDADES as readonly string[]).includes(ciudad))
    errores.ciudad = 'Elige una ciudad de la lista.';

  const valorTexto =
    typeof e.valorInmueble === 'number' ? String(e.valorInmueble) : texto(e.valorInmueble);
  const valorLimpio =
    typeof e.valorInmueble === 'number' ? valorTexto : valorTexto.replace(/[$ .]/g, '');
  const valorInmueble = /^\d{1,12}$/.test(valorLimpio) ? Number(valorLimpio) : NaN;
  if (!(valorInmueble >= VALOR_MINIMO && valorInmueble <= VALOR_MAXIMO))
    errores.valorInmueble = 'Escribe un valor entre $50.000.000 y $3.000.000.000.';

  const versionPolitica = texto(e.versionPolitica);
  if (e.autorizacion !== true) errores.autorizacion = 'Necesitamos tu autorización para continuar.';
  else if (versionPolitica !== VERSION_POLITICA)
    errores.autorizacion = 'La política de datos cambió. Recarga la página para leerla.';

  const marca = texto(e.marca);
  if (!(MARCAS as readonly string[]).includes(marca)) errores.marca = 'La marca no es válida.';

  if (Object.keys(errores).length > 0) return { ok: false, errores };
  return {
    ok: true,
    datos: {
      nombres,
      apellidos,
      tipoDocumento,
      numeroDocumento,
      correo,
      celular,
      ciudad,
      valorInmueble,
      autorizacion: true,
      versionPolitica,
      marca: marca as Marca,
      utmSource: utm(e.utmSource),
      utmMedium: utm(e.utmMedium),
      utmCampaign: utm(e.utmCampaign),
    },
  };
}

// Devuelve solo las columnas con una respuesta de la lista. Lo demás se ignora.
export function validarRespuestas(entrada: Record<string, unknown>): Record<string, string | true> {
  const columnas: Record<string, string | true> = {};
  for (const [campo, { columna, opciones }] of Object.entries(PREGUNTAS)) {
    const valor = entrada[campo];
    if (typeof valor === 'string' && Object.hasOwn(opciones, valor)) columnas[columna] = valor;
  }
  if (entrada.solicitaAyuda === true) columnas.SolicitaAyuda = true;
  return columnas;
}
