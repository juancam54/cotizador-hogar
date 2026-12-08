// Cifra los datos en espera y crea los códigos que identifican a cada persona.
import { createCipheriv, createDecipheriv, createHmac, hkdfSync, randomBytes } from 'node:crypto';

// De APP_SECRET salen dos claves distintas: una para cifrar y otra para los códigos.
export function crearCifrado(secreto: string) {
  const derivar = (uso: string) => Buffer.from(hkdfSync('sha256', secreto, '', uso, 32));
  const claveCifrado = derivar('lista-de-espera');
  const claveCodigos = derivar('codigos');

  return {
    // El mismo texto siempre da el mismo código, y sin la clave no se puede volver al original.
    codigo: (...partes: string[]): string =>
      createHmac('sha256', claveCodigos).update(JSON.stringify(partes)).digest('hex'),

    cerrar(valor: unknown): string {
      const iv = randomBytes(12);
      const c = createCipheriv('aes-256-gcm', claveCifrado, iv);
      const datos = Buffer.concat([c.update(JSON.stringify(valor), 'utf8'), c.final()]);
      return Buffer.concat([iv, c.getAuthTag(), datos]).toString('base64');
    },

    abrir<T>(cerrado: string): T {
      const b = Buffer.from(cerrado, 'base64');
      const d = createDecipheriv('aes-256-gcm', claveCifrado, b.subarray(0, 12));
      d.setAuthTag(b.subarray(12, 28));
      return JSON.parse(Buffer.concat([d.update(b.subarray(28)), d.final()]).toString('utf8')) as T;
    },
  };
}

export type Cifrado = ReturnType<typeof crearCifrado>;
