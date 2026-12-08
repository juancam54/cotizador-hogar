// GET /api/salud: confirma que el servidor arrancó con todo configurado.
import type { APIRoute } from 'astro';
import { obtenerCotizador } from '../../server/app';
import { log } from '../../server/log';
import { json } from '../../server/peticion';

export const GET: APIRoute = () => {
  try {
    obtenerCotizador();
    return json(200, { ok: true });
  } catch {
    log('error', 'configuracion_incompleta');
    return json(503, { ok: false });
  }
};
