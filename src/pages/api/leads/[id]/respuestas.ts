// POST /api/leads/[id]/respuestas: guarda las preguntas del final y la solicitud de un asesor.
import type { APIRoute } from 'astro';
import { validarRespuestas } from '../../../../lib/validacion';
import { obtenerCotizador } from '../../../../server/app';
import { log } from '../../../../server/log';
import { demasiadas, esUuid, json, leerJson } from '../../../../server/peticion';

const HTTP = { OK: 200, NO_EXISTE: 404, VENCIDO: 410 } as const;

export const POST: APIRoute = async ({ params, request, clientAddress }) => {
  if (demasiadas(clientAddress)) return json(429, { estado: 'DEMASIADOS_INTENTOS' });
  const cuerpo = await leerJson(request);
  if (!cuerpo || !esUuid(params.id)) return json(400, { estado: 'PETICION_INVALIDA' });
  try {
    const estado = obtenerCotizador().responder(params.id, validarRespuestas(cuerpo));
    return json(HTTP[estado], { estado });
  } catch {
    log('error', 'fallo_al_guardar_respuestas', { leadId: params.id });
    return json(500, { estado: 'ERROR' });
  }
};
