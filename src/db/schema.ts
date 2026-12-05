import {
  pgTable,
  serial,
  text,
  numeric,
  boolean,
  timestamp,
  date,
  integer,
} from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";

/**
 * Anagrafica dei soci della Comunità Energetica Rinnovabile (CER).
 * L'energia condivisa è il parametro usato per ripartire il TIP del GSE.
 */
export const soci = pgTable("soci", {
  id: serial("id").primaryKey(),
  nome: text("nome").notNull(),
  codicePod: text("codice_pod"),
  tipo: text("tipo").notNull().default("persona_fisica"), // persona_fisica | persona_giuridica
  energiaCondivisaKwh: numeric("energia_condivisa_kwh", {
    precision: 14,
    scale: 3,
  })
    .notNull()
    .default("0"),
  consumoTotaleKwh: numeric("consumo_totale_kwh", {
    precision: 14,
    scale: 3,
  }),
  isProduttore: boolean("is_produttore").notNull().default(false),
  isConsumatore: boolean("is_consumatore").notNull().default(true),
  attivo: boolean("attivo").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

/**
 * Sessione di ripartizione del contributo TIP (Tariffa di Incentivazione per la
 * Produzione) erogato dal GSE per un determinato periodo.
 */
export const ripartizioni = pgTable("ripartizioni", {
  id: serial("id").primaryKey(),
  periodo: text("periodo").notNull(),
  dataInizio: date("data_inizio"),
  dataFine: date("data_fine"),
  importoTip: numeric("importo_tip", { precision: 14, scale: 2 }).notNull(),
  trattenutaAssociazionePct: numeric("trattenuta_associazione_pct", {
    precision: 5,
    scale: 2,
  })
    .notNull()
    .default("0"),
  importoTrattenuta: numeric("importo_trattenuta", {
    precision: 14,
    scale: 2,
  })
    .notNull()
    .default("0"),
  importoDaRipartire: numeric("importo_da_ripartire", {
    precision: 14,
    scale: 2,
  }).notNull(),
  criterio: text("criterio").notNull().default("proporzionale"),
  importoProduttori: numeric("importo_produttori", {
    precision: 14,
    scale: 2,
  }).notNull().default("0"),
  importoConsumatori: numeric("importo_consumatori", {
    precision: 14,
    scale: 2,
  }).notNull().default("0"),
  note: text("note"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

/**
 * Quota spettante a ciascun socio per una ripartizione.
 * I valori sono snapshottati per preservare lo storico anche in caso di
 * modifica o cancellazione del socio.
 */
export const quoteRipartizione = pgTable("quote_ripartizione", {
  id: serial("id").primaryKey(),
  ripartizioneId: integer("ripartizione_id")
    .notNull()
    .references(() => ripartizioni.id, { onDelete: "cascade" }),
  socioId: integer("socio_id").references(() => soci.id, {
    onDelete: "set null",
  }),
  socioNome: text("socio_nome").notNull(),
  gruppo: text("gruppo").notNull().default("tutti"),
  energiaCondivisaKwh: numeric("energia_condivisa_kwh", {
    precision: 14,
    scale: 3,
  }).notNull(),
  quotaPct: numeric("quota_pct", { precision: 9, scale: 4 }).notNull(),
  importo: numeric("importo", { precision: 14, scale: 2 }).notNull(),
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
