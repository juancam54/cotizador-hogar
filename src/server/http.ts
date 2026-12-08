// Envía datos a otro servicio con un tiempo límite. Nunca lanza un error: devuelve 0 si no hubo respuesta.
export interface Respuesta {
  // 0 significa que no hubo respuesta: se agotó el tiempo o falló la conexión.
  http: number;
  cuerpo: Record<string, unknown>;
}

export async function enviarJson(
  url: string,
  cuerpo: unknown,
  { token, tiempoMs }: { token?: string; tiempoMs: number },
): Promise<Respuesta> {
  try {
    const r = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify(cuerpo),
      redirect: 'error',
      signal: AbortSignal.timeout(tiempoMs),
    });
    const json: unknown = await r.json().catch((error: unknown) => {
      if (error instanceof SyntaxError) return {};
      throw error;
    });
    return {
      http: r.status,
      cuerpo: json && typeof json === 'object' ? (json as Record<string, unknown>) : {},
    };
  } catch {
    return { http: 0, cuerpo: {} };
  }
}

export const esperar = (ms: number) => new Promise<void>((listo) => setTimeout(listo, ms));
