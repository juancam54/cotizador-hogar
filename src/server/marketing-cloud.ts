// Habla con Marketing Cloud: pide el token y guarda la fila.
import type { Config } from './config';
import { enviarJson, esperar, type Respuesta } from './http';
import { log } from './log';

export interface Fila {
  keys: Record<string, string>;
  values: Record<string, string | number | boolean>;
}

export type ResultadoGuardar = 'OK' | 'NO_DISPONIBLE' | 'RECHAZADA';

const MARGEN_TOKEN_MS = 60_000;
const INTENTOS = 4;

// Un error 400 no se arregla repitiendo. Estos sí pueden ser pasajeros.
const esPasajero = (http: number) => [0, 401, 408, 429].includes(http) || http >= 500;

export function crearMarketingCloud(config: Config, { pausaMs = 400, tiempoMs = 4_000 } = {}) {
  let token: { valor: string; vence: number } | null = null;
  let pidiendo: Promise<string | null> | null = null;

  async function pedirToken(): Promise<string | null> {
    const r = await enviarJson(
      `${config.mcUrl}/v2/token`,
      {
        grant_type: 'client_credentials',
        client_id: config.mcClientId,
        client_secret: config.mcClientSecret,
      },
      { tiempoMs },
    );
    const { access_token: valor, expires_in: segundos } = r.cuerpo;
    if (r.http !== 200 || typeof valor !== 'string' || !valor) {
      log('error', 'token_no_emitido', { http: r.http });
      return null;
    }
    token = {
      valor,
      vence: Date.now() + (typeof segundos === 'number' ? segundos : 0) * 1000 - MARGEN_TOKEN_MS,
    };
    return valor;
  }

  // Si varias personas envían a la vez, se pide un solo token para todas.
  function obtenerToken(): Promise<string | null> {
    if (token && token.vence > Date.now()) return Promise.resolve(token.valor);
    pidiendo ??= pedirToken().finally(() => {
      pidiendo = null;
    });
    return pidiendo;
  }

  // Si el servicio dice que el token venció, pide otro y repite la llamada una vez.
  async function conToken(llamar: (token: string) => Promise<Respuesta>): Promise<Respuesta> {
    const primero = await obtenerToken();
    if (!primero) return { http: 0, cuerpo: {} };
    const r = await llamar(primero);
    if (r.http !== 401) return r;
    log('info', 'token_vencido_se_renueva');
    if (token?.valor === primero) token = null;
    const nuevo = await obtenerToken();
    return nuevo ? llamar(nuevo) : { http: 0, cuerpo: {} };
  }

  // Guarda la fila. Si falla, espera un poco más entre cada intento.
  async function guardarFila(fila: Fila, leadId: string): Promise<ResultadoGuardar> {
    const tabla = encodeURIComponent(config.mcDeKey);
    const url = `${config.mcUrl}/hub/v1/dataevents/key:${tabla}/rowset`;

    for (let intento = 1; intento <= INTENTOS; intento++) {
      const { http } = await conToken((t) => enviarJson(url, [fila], { token: t, tiempoMs }));

      if (http >= 200 && http < 300) {
        log('info', 'fila_guardada', { leadId, intento });
        return 'OK';
      }

      log('warn', 'fila_no_guardada', { leadId, intento, http });
      if (!esPasajero(http)) return 'RECHAZADA';
      if (intento < INTENTOS) await esperar(pausaMs * 2 ** (intento - 1));
    }

    return 'NO_DISPONIBLE';
  }

  return { conToken, guardarFila };
}

export type MarketingCloud = ReturnType<typeof crearMarketingCloud>;
