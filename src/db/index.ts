import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";
import * as schema from "./schema";

// Database SQLite locale: un singolo file, zero server, funziona offline su PC.
const filePath = process.env.DATABASE_FILE ?? "./cer.db";

const globalForDb = globalThis as typeof globalThis & {
  __cerSqlite?: Database.Database;
};

const sqlite =
  globalForDb.__cerSqlite ?? new Database(filePath);

// Abilita le foreign key (per le cancellazioni a cascata).
sqlite.pragma("foreign_keys = ON");

// Crea le tabelle se non esistono: l'app è subito utilizzabile, anche offline.
sqlite.exec(`
  CREATE TABLE IF NOT EXISTS soci (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    nome TEXT NOT NULL,
    codice_pod TEXT,
    tipo TEXT NOT NULL DEFAULT 'persona_fisica',
    energia_condivisa_kwh TEXT NOT NULL DEFAULT '0',
    consumo_totale_kwh TEXT,
    is_produttore INTEGER NOT NULL DEFAULT 0,
    is_consumatore INTEGER NOT NULL DEFAULT 1,
    attivo INTEGER NOT NULL DEFAULT 1,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS ripartizioni (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    periodo TEXT NOT NULL,
    data_inizio TEXT,
    data_fine TEXT,
    importo_tip TEXT NOT NULL,
    trattenuta_associazione_pct TEXT NOT NULL DEFAULT '0',
    importo_trattenuta TEXT NOT NULL DEFAULT '0',
    importo_da_ripartire TEXT NOT NULL,
    criterio TEXT NOT NULL DEFAULT 'proporzionale',
    importo_produttori TEXT NOT NULL DEFAULT '0',
    importo_consumatori TEXT NOT NULL DEFAULT '0',
    note TEXT,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS quote_ripartizione (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    ripartizione_id INTEGER NOT NULL REFERENCES ripartizioni(id) ON DELETE CASCADE,
    socio_id INTEGER REFERENCES soci(id) ON DELETE SET NULL,
    socio_nome TEXT NOT NULL,
    gruppo TEXT NOT NULL DEFAULT 'tutti',
    energia_condivisa_kwh TEXT NOT NULL,
    quota_pct TEXT NOT NULL,
    importo TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS impostazioni (
    key TEXT PRIMARY KEY,
    value TEXT
  );
`);

if (!globalForDb.__cerSqlite) {
  globalForDb.__cerSqlite = sqlite;
}

export const db = drizzle(sqlite, { schema });
