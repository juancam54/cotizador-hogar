// Una sola instancia por servidor, con la revisión periódica de la lista de espera.
import { abrirAlmacen } from './almacen';
import { crearCifrado } from './cifrado';
import { leerConfig } from './config';
import { crearCotizador, type Cotizador } from './cotizador';
import { log } from './log';
import { crearMarketingCloud } from './marketing-cloud';
import { crearPagos } from './pagos';

const REVISION_MS = 5_000;
const global = globalThis as typeof globalThis & { __cotizador?: Cotizador };

export function obtenerCotizador(): Cotizador {
  if (global.__cotizador) return global.__cotizador;
  const config = leerConfig();
  const mc = crearMarketingCloud(config);
  const cotizador = crearCotizador({
    almacen: abrirAlmacen(config.rutaBase),
    cifrado: crearCifrado(config.appSecret),
    mc,
    pagos: crearPagos(config, mc),
    simularPago: config.simularPago,
  });
  const revisar = () =>
    cotizador.revisarEspera().catch(() => log('error', 'fallo_lista_de_espera'));
  setInterval(revisar, REVISION_MS).unref();
  void revisar();
  global.__cotizador = cotizador;
  return cotizador;
}
