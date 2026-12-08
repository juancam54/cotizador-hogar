// Base de datos local (SQLite). Guarda el estado de cada envío y la lista de espera.
// Solo dos columnas tienen datos personales, y las dos van cifradas:
// - `fila`: los datos por enviar. Se borra al llegar a Marketing Cloud.
// - `contacto`: lo mínimo para actualizar la fila después (documento, marca, correo y autorización). Se borra a las 24 horas.
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';

const { DatabaseSync } = process.getBuiltinModule('node:sqlite');

export type EstadoLead = 'PENDIENTE' | 'GUARDADO' | 'REVISION' | 'REEMPLAZADO';

export interface Envio {
  seq: number;
  lead_id: string;
  clave_envio: string;
  huella: string;
  persona: string;
  marca: string;
  estado: EstadoLead;
  fila: string | null;
  contacto: string | null;
  contacto_hasta: number | null;
  intentos: number;
  proximo_intento: number;
  pago_url: string | null;
  pago_vence: number | null;
  pagado_en: number | null;
  pago_plan: string | null;
  creado_en: number;
}

type Nuevo = Pick<
  Envio,
  'lead_id' | 'clave_envio' | 'huella' | 'persona' | 'marca' | 'proximo_intento'
> & { fila: string };

export function abrirAlmacen(ruta: string) {
  if (ruta !== ':memory:') mkdirSync(dirname(ruta), { recursive: true });
  const db = new DatabaseSync(ruta);
  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA synchronous = FULL;
    PRAGMA secure_delete = ON;
    PRAGMA busy_timeout = 3000;
    CREATE TABLE IF NOT EXISTS envios (
      seq INTEGER PRIMARY KEY AUTOINCREMENT,
      lead_id TEXT NOT NULL UNIQUE,
      clave_envio TEXT NOT NULL UNIQUE,
      huella TEXT NOT NULL,
      persona TEXT NOT NULL,
      marca TEXT NOT NULL,
      estado TEXT NOT NULL DEFAULT 'PENDIENTE',
      fila TEXT,
      contacto TEXT,
      contacto_hasta INTEGER,
      intentos INTEGER NOT NULL DEFAULT 0,
      proximo_intento INTEGER NOT NULL,
      pago_url TEXT,
      pago_vence INTEGER,
      pagado_en INTEGER,
      pago_plan TEXT,
      creado_en INTEGER NOT NULL
    );
    CREATE INDEX IF NOT EXISTS envios_persona ON envios (persona, seq);
  `);

  // Las bases creadas con una versión anterior no tienen estas columnas.
  const columnas = db.prepare('PRAGMA table_info(envios)').all() as { name: string }[];
  for (const [nombre, tipo] of [
    ['pagado_en', 'INTEGER'],
    ['pago_plan', 'TEXT'],
    ['contacto', 'TEXT'],
    ['contacto_hasta', 'INTEGER'],
  ])
    if (!columnas.some((c) => c.name === nombre))
      db.exec(`ALTER TABLE envios ADD COLUMN ${nombre} ${tipo}`);

  const uno = (sql: string, ...p: (string | number)[]) =>
    db.prepare(sql).get(...p) as unknown as Envio | undefined;
  const hacer = (sql: string, ...p: (string | number | null)[]) =>
    Number(db.prepare(sql).run(...p).changes);

  return {
    porClave: (clave: string) => uno('SELECT * FROM envios WHERE clave_envio = ?', clave),
    porLead: (leadId: string) => uno('SELECT * FROM envios WHERE lead_id = ?', leadId),

    crear(n: Nuevo): void {
      hacer(
        `INSERT INTO envios (lead_id, clave_envio, huella, persona, marca, fila, proximo_intento, creado_en)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        n.lead_id,
        n.clave_envio,
        n.huella,
        n.persona,
        n.marca,
        n.fila,
        n.proximo_intento,
        Date.now(),
      );
    },

    // ¿La misma persona cotizó otra vez en la misma marca después de este envío?
    hayMasReciente: (e: Envio): boolean =>
      uno(
        `SELECT * FROM envios WHERE persona = ? AND seq > ? AND estado IN ('PENDIENTE', 'GUARDADO') LIMIT 1`,
        e.persona,
        e.seq,
      ) !== undefined,

    // Solo borra la fila que se envió. Si mientras tanto entró otra, esa queda en espera.
    confirmar(leadId: string, filaEnviada: string, contacto: string, hasta: number): void {
      hacer(
        `UPDATE envios SET estado = 'GUARDADO', intentos = 0, contacto = ?, contacto_hasta = ? WHERE lead_id = ?`,
        contacto,
        hasta,
        leadId,
      );
      hacer('UPDATE envios SET fila = NULL WHERE lead_id = ? AND fila = ?', leadId, filaEnviada);
    },

    reemplazar: (leadId: string) =>
      hacer(
        `UPDATE envios SET fila = NULL, contacto = NULL, estado = CASE estado WHEN 'PENDIENTE' THEN 'REEMPLAZADO' ELSE estado END
             WHERE lead_id = ?`,
        leadId,
      ),

    marcarRevision: (leadId: string) =>
      hacer(
        `UPDATE envios SET estado = 'REVISION' WHERE lead_id = ? AND estado = 'PENDIENTE'`,
        leadId,
      ),

    descartarFila: (leadId: string, fila: string) =>
      hacer('UPDATE envios SET fila = NULL WHERE lead_id = ? AND fila = ?', leadId, fila),

    aplazar: (leadId: string, proximo: number) =>
      hacer(
        'UPDATE envios SET intentos = intentos + 1, proximo_intento = ? WHERE lead_id = ?',
        proximo,
        leadId,
      ),

    ponerFila: (leadId: string, fila: string, proximo: number) =>
      hacer(
        'UPDATE envios SET fila = ?, proximo_intento = ? WHERE lead_id = ?',
        fila,
        proximo,
        leadId,
      ),

    guardarPago: (leadId: string, url: string, vence: number, plan: string) =>
      hacer(
        'UPDATE envios SET pago_url = ?, pago_vence = ?, pago_plan = ? WHERE lead_id = ?',
        url,
        vence,
        plan,
        leadId,
      ),

    marcarPagado: (leadId: string) =>
      hacer(
        'UPDATE envios SET pagado_en = ? WHERE lead_id = ? AND pagado_en IS NULL',
        Date.now(),
        leadId,
      ),

    enEspera: (ahora: number): Envio[] =>
      db
        .prepare(
          `SELECT * FROM envios WHERE fila IS NOT NULL AND estado <> 'REVISION' AND proximo_intento <= ?
                  ORDER BY seq LIMIT 50`,
        )
        .all(ahora) as unknown as Envio[],

    borrarContactos: (ahora: number) =>
      hacer(
        'UPDATE envios SET contacto = NULL WHERE contacto IS NOT NULL AND contacto_hasta < ?',
        ahora,
      ),

    // Los envíos terminados no tienen datos personales, pero tampoco hace falta guardarlos siempre.
    limpiar: (antesDe: number) =>
      hacer('DELETE FROM envios WHERE fila IS NULL AND creado_en < ?', antesDe),

    cerrar: () => db.close(),
  };
}

export type Almacen = ReturnType<typeof abrirAlmacen>;
