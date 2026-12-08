// Lo que comparten las pruebas: datos de ejemplo y un servicio de mentira que falla cuando se le pide.
import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { abrirAlmacen } from '../src/server/almacen';
import { crearCifrado } from '../src/server/cifrado';
import type { Config } from '../src/server/config';
import { crearCotizador } from '../src/server/cotizador';
import { crearMarketingCloud, type Fila } from '../src/server/marketing-cloud';
import { crearPagos } from '../src/server/pagos';
import { validar, type Cotizacion } from '../src/lib/validacion';

export const juan = {
  nombres: 'Juan Carlos',
  apellidos: 'Pérez Muñoz',
  tipoDocumento: 'CC',
  numeroDocumento: '1010101010',
  correo: 'juan@correo.com',
  celular: '3001234567',
  ciudad: 'Tunja',
  valorInmueble: 200_000_000,
  autorizacion: true,
  versionPolitica: '1.0',
  marca: 'jelpit',
  utmSource: 'facebook',
};

export function cotizacion(cambios: Record<string, unknown> = {}): Cotizacion {
  const r = validar({ ...juan, ...cambios });
  if (!r.ok) throw new Error(JSON.stringify(r.errores));
  return r.datos;
}

// Servicio de mentira: guarda filas por llave y responde los códigos que cada prueba le pida.
export async function servicioFalso() {
  const s = {
    url: '',
    tokens: 0,
    llamadasFila: 0,
    llamadasPago: 0,
    montos: [] as number[],
    demoraMs: 0,
    tokenValido: '',
    filas: new Map<string, Fila>(),
    codigosFila: [] as number[],
    siempreFila: 0,
    codigosPago: [] as number[],
    codigoToken: 200,
    urlPago: '',
    cerrar: () =>
      new Promise<void>((listo) => {
        servidor.closeAllConnections();
        servidor.close(() => listo());
      }),
  };
  const servidor: Server = createServer((req, res) => {
    let texto = '';
    req.on('data', (d) => (texto += d));
    req.on('end', () => {
      const responder = (http: number, cuerpo: unknown) =>
        setTimeout(() => {
          res.writeHead(http, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify(cuerpo));
        }, s.demoraMs);
      const cuerpo = JSON.parse(texto);
      if (req.url === '/v2/token') {
        s.tokens++;
        s.tokenValido = `token-${s.tokens}`;
        return responder(
          s.codigoToken,
          s.codigoToken === 200 ? { access_token: s.tokenValido, expires_in: 1200 } : {},
        );
      }
      if (req.headers.authorization !== `Bearer ${s.tokenValido}`) return responder(401, {});
      if (req.url === '/payment-links') {
        s.llamadasPago++;
        s.montos.push(cuerpo.amount);
        const http = s.codigosPago.shift() ?? 200;
        return responder(
          http,
          http === 200
            ? {
                payment_url: s.urlPago || `${s.url}/checkout/${s.llamadasPago}`,
                reference: cuerpo.reference,
                expires_in: 900,
              }
            : {},
        );
      }
      s.llamadasFila++;
      const http = s.codigosFila.shift() ?? (s.siempreFila || 200);
      const [{ keys, values }] = cuerpo;
      // Igual que la API de la prueba: estos dos datos son obligatorios en cada envío.
      if (!values.Correo || values.AutorizacionDatos == null) return responder(400, {});
      // Igual que Marketing Cloud: lo que no llega, se queda como estaba.
      const llave = JSON.stringify(keys);
      if (http === 200)
        s.filas.set(llave, { keys, values: { ...s.filas.get(llave)?.values, ...values } });
      responder(http, {});
    });
  });
  await new Promise<void>((listo) => servidor.listen(0, '127.0.0.1', listo));
  s.url = `http://127.0.0.1:${(servidor.address() as AddressInfo).port}`;
  return s;
}

export function montar(url: string, almacen = abrirAlmacen(':memory:'), simularPago = false) {
  const config: Config = {
    mcUrl: url,
    mcClientId: 'id',
    mcClientSecret: 'secreto',
    mcDeKey: 'LEADS_HOGAR',
    pagoUrl: url,
    appSecret: 'clave-solo-para-pruebas-1234567890',
    rutaBase: ':memory:',
    simularPago,
  };
  const mc = crearMarketingCloud(config, { pausaMs: 1, tiempoMs: 300 });
  const pagos = crearPagos(config, mc, { tiempoMs: 300 });
  return {
    almacen,
    cotizador: crearCotizador({
      almacen,
      cifrado: crearCifrado(config.appSecret),
      mc,
      pagos,
      simularPago,
    }),
  };
}
