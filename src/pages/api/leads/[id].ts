// GET /api/leads/[id]: dice en qué estado va una cotización.
import type { APIRoute } from 'astro';
import { obtenerCotizador } from '../../../server/app';
import { log } from '../../../server/log';
import { esUuid, json } from '../../../server/peticion';

// La página consulta aquí si un lead en espera ya se guardó. Nunca devuelve datos personales.
export const GET: APIRoute = ({ params }) => {
  if (!esUuid(params.id)) return json(404, { estado: 'NO_EXISTE' });
  try {
    const estado = obtenerCotizador().estado(params.id);
    return estado ? json(200, { estado }) : json(404, { estado: 'NO_EXISTE' });
  } catch {
    log('error', 'fallo_al_consultar_estado', { leadId: params.id });
    return json(500, { estado: 'ERROR' });
  }
};
