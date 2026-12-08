// Crea el archivo .env a partir del ejemplo, con una clave propia aleatoria.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { randomBytes } from 'node:crypto';

if (existsSync('.env')) {
  console.log('.env ya existe. No se modificó.');
} else {
  const ejemplo = readFileSync('.env.example', 'utf8');
  const clave = randomBytes(32).toString('hex');
  writeFileSync('.env', ejemplo.replace(/^APP_SECRET=$/m, `APP_SECRET=${clave}`));
  console.log('.env creado. Completa MC_CLIENT_ID y MC_CLIENT_SECRET.');
}
