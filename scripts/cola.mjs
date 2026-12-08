// Muestra la lista de espera sin datos personales.
// Con --detalle, muestra cada envío tal como está en el disco: los datos se ven cifrados.
// Con --reintentar, vuelve a poner en espera los leads que quedaron para revisión.
import { existsSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';

if (existsSync('.env')) process.loadEnvFile('.env');
const ruta = process.env.DB_PATH || 'datos/espera.db';
if (!existsSync(ruta)) {
  console.log('Todavía no hay envíos.');
  process.exit(0);
}
const db = new DatabaseSync(ruta);
if (process.argv.includes('--reintentar')) {
  const { changes } = db
    .prepare(
      `UPDATE envios SET estado = 'PENDIENTE', intentos = 0, proximo_intento = 0 WHERE estado = 'REVISION'`,
    )
    .run();
  console.log(`Leads que vuelven a la lista de espera: ${changes}`);
}
console.table(
  db
    .prepare(
      `SELECT estado, COUNT(*) AS envios, SUM(fila IS NOT NULL) AS por_enviar FROM envios GROUP BY estado`,
    )
    .all(),
);
if (process.argv.includes('--detalle'))
  for (const e of db
    .prepare('SELECT lead_id, marca, estado, intentos, fila FROM envios ORDER BY seq DESC LIMIT 5')
    .all())
    console.log(`
Cotización  ${e.lead_id}
Marca       ${e.marca}
Estado      ${e.estado}
Intentos    ${e.intentos}
Datos       ${e.fila ? `${e.fila.slice(0, 180)}…` : 'Borrados: ya están en Marketing Cloud'}`);
