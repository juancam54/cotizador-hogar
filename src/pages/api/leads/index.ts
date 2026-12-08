// POST /api/leads: recibe la cotización, la valida y la guarda.
import type { APIRoute } from 'astro';
import { validar } from '../../../lib/validacion';
import { obtenerCotizador } from '../../../server/app';
import { log } from '../../../server/log';
import { demasiadas, esUuid, json, leerJson } from '../../../server/peticion';

export const POST: APIRoute = async ({ request, clientAddress }) => {
  if (demasiadas(clientAddress)) return json(429, { estado: 'DEMASIADOS_INTENTOS' });

  const cuerpo = await leerJson(request);
  if (!cuerpo || !esUuid(cuerpo.claveEnvio)) return json(400, { estado: 'PETICION_INVALIDA' });

  const r = validar(cuerpo);
  if (!r.ok) return json(400, { estado: 'DATOS_INVALIDOS', errores: r.errores });

  try {
    const lead = await obtenerCotizador().recibir(r.datos, cuerpo.claveEnvio);
    if (lead.estado === 'CLAVE_REPETIDA') return json(409, lead);
    return json(lead.estado === 'GUARDADO' ? 200 : 202, lead);
  } catch {
    log('error', 'fallo_al_recibir_lead');
    return json(500, { estado: 'ERROR' });
  }
};
