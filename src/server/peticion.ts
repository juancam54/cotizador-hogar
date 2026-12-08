// Controles comunes de las rutas: tamaño, formato y cantidad de envíos por IP.
const MAXIMO_BYTES = 10_000;
const VENTANA_MS = 60_000;
const MAXIMO_POR_VENTANA = 20;
const visitas = new Map<string, { cuenta: number; hasta: number }>();

export const json = (http: number, cuerpo: unknown): Response =>
  new Response(JSON.stringify(cuerpo), {
    status: http,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
  });

export function demasiadas(ip: string, ahora = Date.now()): boolean {
  if (visitas.size > 5_000) for (const [k, v] of visitas) if (v.hasta < ahora) visitas.delete(k);
  const v = visitas.get(ip);
  if (!v || v.hasta < ahora) {
    visitas.set(ip, { cuenta: 1, hasta: ahora + VENTANA_MS });
    return false;
  }
  return ++v.cuenta > MAXIMO_POR_VENTANA;
}

export async function leerJson(request: Request): Promise<Record<string, unknown> | null> {
  if (!request.headers.get('content-type')?.toLowerCase().startsWith('application/json'))
    return null;
  if (!request.body) return null;
  const partes: Uint8Array[] = [];
  let total = 0;
  for await (const parte of request.body as unknown as AsyncIterable<Uint8Array>) {
    total += parte.byteLength;
    if (total > MAXIMO_BYTES) return null;
    partes.push(parte);
  }
  try {
    const valor: unknown = JSON.parse(Buffer.concat(partes).toString('utf8'));
    return valor && typeof valor === 'object' && !Array.isArray(valor)
      ? (valor as Record<string, unknown>)
      : null;
  } catch {
    return null;
  }
}

export const esUuid = (v: unknown): v is string =>
  typeof v === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(v);
