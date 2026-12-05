import {
  sqliteTable,
  integer,
  text,
  primaryKey,
} from "drizzle-orm/sqlite-core";
import { relations } from "drizzle-orm";

/**
 * Anagrafica dei soci della Comunità Energetica Rinnovabile (CER).
 * L'energia condivisa è il parametro usato per ripartire il TIP del GSE.
 */
export const soci = sqliteTable("soci", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  nome: text("nome").notNull(),
  codicePod: text("codice_pod"),
  tipo: text("tipo").notNull().default("persona_fisica"), // persona_fisica | persona_giuridica
  energiaCondivisaKwh: text("energia_condivisa_kwh").notNull().default("0"),
  consumoTotaleKwh: text("consumo_totale_kwh"),
  isProduttore: integer("is_produttore", { mode: "boolean" })
    .notNull()
    .default(false),
  isConsumatore: integer("is_consumatore", { mode: "boolean" })
    .notNull()
    .default(true),
  attivo: integer("attivo", { mode: "boolean" }).notNull().default(true),
  createdAt: text("created_at").notNull(),
});

/**
 * Sessione di ripartizione del contributo TIP (Tariffa di Incentivamento per la
 * Produzione) erogato dal GSE per un determinato periodo.
 */
export const ripartizioni = sqliteTable("ripartizioni", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  periodo: text("periodo").notNull(),
  dataInizio: text("data_inizio"),
  dataFine: text("data_fine"),
  importoTip: text("importo_tip").notNull(),
  trattenutaAssociazionePct: text("trattenuta_associazione_pct")
    .notNull()
    .default("0"),
  importoTrattenuta: text("importo_trattenuta").notNull().default("0"),
  importoDaRipartire: text("importo_da_ripartire").notNull(),
  criterio: text("criterio").notNull().default("proporzionale"),
  importoProduttori: text("importo_produttori").notNull().default("0"),
  importoConsumatori: text("importo_consumatori").notNull().default("0"),
  note: text("note"),
  createdAt: text("created_at").notNull(),
});

/**
 * Quota spettante a ciascun socio per una ripartizione (snapshottata per lo
 * storico, così sopravvive a modifiche/eliminazioni del socio).
 */
export const quoteRipartizione = sqliteTable("quote_ripartizione", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  ripartizioneId: integer("ripartizione_id")
    .notNull()
    .references(() => ripartizioni.id, { onDelete: "cascade" }),
  socioId: integer("socio_id").references(() => soci.id, {
    onDelete: "set null",
  }),
  socioNome: text("socio_nome").notNull(),
  gruppo: text("gruppo").notNull().default("tutti"),
  energiaCondivisaKwh: text("energia_condivisa_kwh").notNull(),
  quotaPct: text("quota_pct").notNull(),
  importo: text("importo").notNull(),
});

/**
 * Impostazioni dell'applicazione (password admin, nome associazione, ecc.).
 * Chiave/valore, così un backup le esporta insieme ai dati.
 */
export const impostazioni = sqliteTable("impostazioni", {
  key: text("key").notNull().primaryKey(),
  value: text("value"),
});

export const sociRelations = relations(soci, ({ many }) => ({
  quote: many(quoteRipartizione),
}));

export const ripartizioniRelations = relations(ripartizioni, ({ many }) => ({
  quote: many(quoteRipartizione),
}));

export const quoteRipartizioneRelations = relations(
  quoteRipartizione,
  ({ one }) => ({
    ripartizione: one(ripartizioni, {
      fields: [quoteRipartizione.ripartizioneId],
      references: [ripartizioni.id],
    }),
    socio: one(soci, {
      fields: [quoteRipartizione.socioId],
      references: [soci.id],
    }),
  }),
);
