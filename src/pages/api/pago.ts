// POST /api/pago: recibe el plan y devuelve el enlace de pago.
import type { APIRoute } from 'astro';
import { esPlan } from '../../lib/catalogos';
import { obtenerCotizador } from '../../server/app';
import { log } from '../../server/log';
import { demasiadas, esUuid, json, leerJson } from '../../server/peticion';

const HTTP = {
  ENLACE_CREADO: 200,
  PAGADO: 200,
  RECHAZADO: 422,
  SIN_RESPUESTA: 504,
  NO_EXISTE: 404,
  LEAD_SIN_GUARDAR: 409,
  REEMPLAZADO: 409,
} as const;

export const POST: APIRoute = async ({ request, clientAddress }) => {
  if (demasiadas(clientAddress)) return json(429, { estado: 'DEMASIADOS_INTENTOS' });

  const cuerpo = await leerJson(request);
  if (!cuerpo || !esUuid(cuerpo.leadId) || !esPlan(cuerpo.plan))
    return json(400, { estado: 'PETICION_INVALIDA' });

  try {
    const pago = await obtenerCotizador().crearPago(cuerpo.leadId, cuerpo.plan);
    return json(HTTP[pago.estado], pago);
  } catch {
    log('error', 'fallo_al_crear_pago', { leadId: cuerpo.leadId });
    return json(500, { estado: 'ERROR' });
  }
};
