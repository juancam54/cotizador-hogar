// POST /api/pago/confirmacion: dice si el pago quedó confirmado.
import type { APIRoute } from 'astro';
import { obtenerCotizador } from '../../../server/app';
import { log } from '../../../server/log';
import { demasiadas, esUuid, json, leerJson } from '../../../server/peticion';

const HTTP = { PAGADO: 200, POR_CONFIRMAR: 202, NO_EXISTE: 404 } as const;

// En producción, la pasarela avisa al servidor con un mensaje firmado y aquí solo se consulta.
export const POST: APIRoute = async ({ request, clientAddress }) => {
  if (demasiadas(clientAddress)) return json(429, { estado: 'DEMASIADOS_INTENTOS' });
  const cuerpo = await leerJson(request);
  if (!cuerpo || !esUuid(cuerpo.leadId)) return json(400, { estado: 'PETICION_INVALIDA' });
  try {
    const r = obtenerCotizador().confirmarPago(cuerpo.leadId);
    return json(HTTP[r.estado], r);
  } catch {
    log('error', 'fallo_al_confirmar_pago', { leadId: cuerpo.leadId });
    return json(500, { estado: 'ERROR' });
  }
};
