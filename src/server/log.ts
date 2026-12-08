// Los logs solo aceptan estos campos. Así no hay forma de escribir por error una cédula,
// un celular, un correo o un token.
interface Datos {
  leadId?: string;
  marca?: string;
  estado?: string;
  http?: number;
  intento?: number;
  ms?: number;
  cantidad?: number;
}

export function log(nivel: 'info' | 'warn' | 'error', evento: string, datos: Datos = {}): void {
  const { leadId, marca, estado, http, intento, ms, cantidad } = datos;
  console[nivel](
    JSON.stringify({
      fecha: new Date().toISOString(),
      nivel,
      evento,
      leadId,
      marca,
      estado,
      http,
      intento,
      ms,
      cantidad,
    }),
  );
}
