// Habla con la pasarela: pide el enlace de pago.
import { precioDe, type Plan } from '../lib/catalogos';
import type { Config } from './config';
import { enviarJson } from './http';
import { log } from './log';
import type { MarketingCloud } from './marketing-cloud';

export type ResultadoPago =
  | { estado: 'ENLACE_CREADO'; url: string; vence: number }
  | { estado: 'RECHAZADO' }
  | { estado: 'SIN_RESPUESTA' };

export function crearPagos(
  config: Config,
  mc: Pick<MarketingCloud, 'conToken'>,
  { tiempoMs = 15_000 } = {},
) {
  // Solo se redirige a https o al mismo servidor de la pasarela.
  function urlSegura(valor: unknown): string | null {
    if (typeof valor !== 'string' || !URL.canParse(valor)) return null;
    const url = new URL(valor);
    return url.protocol === 'https:' || url.origin === new URL(config.pagoUrl).origin
      ? url.href
      : null;
  }

  return {
    async crearEnlace(leadId: string, plan: Plan): Promise<ResultadoPago> {
      const inicio = Date.now();
      const r = await mc.conToken((token) =>
        enviarJson(
          `${config.pagoUrl}/payment-links`,
          { amount: precioDe(plan), currency: 'COP', reference: leadId },
          { token, tiempoMs },
        ),
      );
      log(r.http === 200 ? 'info' : 'warn', 'pasarela_respondio', {
        leadId,
        http: r.http,
        ms: Date.now() - inicio,
      });

      if (r.http === 422) return { estado: 'RECHAZADO' };
      const url =
        r.http === 200 && r.cuerpo.reference === leadId ? urlSegura(r.cuerpo.payment_url) : null;
      if (!url) return { estado: 'SIN_RESPUESTA' };
      const segundos = typeof r.cuerpo.expires_in === 'number' ? r.cuerpo.expires_in : 900;
      return { estado: 'ENLACE_CREADO', url, vence: Date.now() + segundos * 1000 };
    },
  };
}

export type Pagos = ReturnType<typeof crearPagos>;
