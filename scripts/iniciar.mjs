// Inicia el servidor y lo despierta, para que retome la lista de espera sin esperar una visita.
process.env.HOST ??= '127.0.0.1';
process.env.PORT ??= '4321';
await import('../dist/server/entry.mjs');
const host = process.env.HOST === '0.0.0.0' ? '127.0.0.1' : process.env.HOST;
const r = await fetch(`http://${host}:${process.env.PORT}/api/salud`);
if (!r.ok) {
  console.error('El servidor no arrancó bien. Revisa las variables de entorno.');
  process.exit(1);
}
