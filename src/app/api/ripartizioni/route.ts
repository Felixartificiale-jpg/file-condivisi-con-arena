import { db } from "@/db";
import { soci, ripartizioni, quoteRipartizione } from "@/db/schema";
import { desc, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import {
  calcolaRipartizione,
  type SocioInput,
  type Criterio,
} from "@/lib/calculator";

export const dynamic = "force-dynamic";

type RipartizioneRow = typeof ripartizioni.$inferSelect;

function serializeRipartizione(row: RipartizioneRow) {
  return {
    id: row.id,
    periodo: row.periodo,
    dataInizio: row.dataInizio,
    dataFine: row.dataFine,
    importoTip: Number(row.importoTip),
    trattenutaAssociazionePct: Number(row.trattenutaAssociazionePct),
    importoTrattenuta: Number(row.importoTrattenuta),
    importoDaRipartire: Number(row.importoDaRipartire),
    criterio: (row.criterio ?? "proporzionale") as Criterio,
    importoProduttori: Number(row.importoProduttori),
    importoConsumatori: Number(row.importoConsumatori),
    note: row.note,
    createdAt: row.createdAt,
  };
}

export async function GET() {
  try {
    const rows = await db
      .select()
      .from(ripartizioni)
      .orderBy(desc(ripartizioni.createdAt));

    const result = await Promise.all(
      rows.map(async (r) => {
        const quote = await db
          .select()
          .from(quoteRipartizione)
          .where(eq(quoteRipartizione.ripartizioneId, r.id));
        return {
          ...serializeRipartizione(r),
          numeroSoci: quote.length,
          quote: quote.map((q) => ({
            id: q.id,
            socioId: q.socioId,
            nome: q.socioNome,
            gruppo: q.gruppo as
              | "produttori"
              | "consumatori"
              | "entrambi"
              | "tutti"
              | "nessuno",
            energiaCondivisaKwh: Number(q.energiaCondivisaKwh),
            quotaPct: Number(q.quotaPct),
            importo: Number(q.importo),
          })),
        };
      }),
    );

    return NextResponse.json({ ripartizioni: result });
  } catch (err) {
    console.error("GET /api/ripartizioni", err);
    return NextResponse.json({ error: "Errore di lettura" }, { status: 500 });
  }
}

const CRITERI_VALIDI: Criterio[] = ["proporzionale", "sessanta_quaranta"];

export async function POST(req: Request) {
  try {
    const body = await req.json();

    const periodo = String(body.periodo ?? "").trim();
    if (!periodo) {
      return NextResponse.json(
        { error: "Il periodo è obbligatorio." },
        { status: 400 },
      );
    }

    const importoTip = Number(body.importoTip);
    if (Number.isNaN(importoTip) || importoTip <= 0) {
      return NextResponse.json(
        { error: "L'importo TIP del GSE deve essere un numero positivo." },
        { status: 400 },
      );
    }

    const trattenutaPct = Number(body.trattenutaAssociazionePct ?? 0);
    if (Number.isNaN(trattenutaPct) || trattenutaPct < 0 || trattenutaPct > 100) {
      return NextResponse.json(
        { error: "La trattenuta deve essere compresa tra 0 e 100." },
        { status: 400 },
      );
    }

    const criterio: Criterio = CRITERI_VALIDI.includes(body.criterio)
      ? body.criterio
      : "proporzionale";

    // Recupera i soci attivi per la ripartizione.
    const sociAttivi = await db
      .select()
      .from(soci)
      .where(eq(soci.attivo, true));

    const sociInput: SocioInput[] = sociAttivi.map((s) => ({
      id: s.id,
      nome: s.nome,
      energiaCondivisaKwh: Number(s.energiaCondivisaKwh),
      isProduttore: s.isProduttore,
      isConsumatore: s.isConsumatore,
    }));

    if (criterio === "sessanta_quaranta") {
      const senzaRuolo = sociInput.filter(
        (s) => s.energiaCondivisaKwh > 0 && !s.isProduttore && !s.isConsumatore,
      );
      if (senzaRuolo.length > 0) {
        return NextResponse.json(
          {
            error:
              "Criterio 60/40: alcuni soci con energia condivisa non hanno ruolo (produttore/consumatore). Contrassegnali nell'anagrafica.",
          },
          { status: 400 },
        );
      }
      const partecipanti = sociInput.filter(
        (s) => s.energiaCondivisaKwh > 0 && (s.isProduttore || s.isConsumatore),
      );
      if (partecipanti.length === 0) {
        return NextResponse.json(
          {
            error:
              "Criterio 60/40: nessun socio con energia condivisa ha un ruolo. Imposta produttore/consumatore nell'anagrafica.",
          },
          { status: 400 },
        );
      }
    } else if (
      sociInput.filter((s) => s.energiaCondivisaKwh > 0).length === 0
    ) {
      return NextResponse.json(
        {
          error:
            "Nessun socio attivo con energia condivisa valorizzata. Inserisci i soci prima di ripartire.",
        },
        { status: 400 },
      );
    }

    const risultato = calcolaRipartizione({
      importoTip,
      trattenutaPct,
      criterio,
      soci: sociInput,
    });

    const [creata] = await db
      .insert(ripartizioni)
      .values({
        periodo,
        dataInizio: body.dataInizio || null,
        dataFine: body.dataFine || null,
        importoTip: importoTip.toString(),
        trattenutaAssociazionePct: trattenutaPct.toString(),
        importoTrattenuta: risultato.importoTrattenuta.toString(),
        importoDaRipartire: risultato.importoDaRipartire.toString(),
        criterio,
        importoProduttori: risultato.importoProduttori.toString(),
        importoConsumatori: risultato.importoConsumatori.toString(),
        note: body.note ? String(body.note).trim() : null,
      })
      .returning();

    await db.insert(quoteRipartizione).values(
      risultato.quote.map((q) => ({
        ripartizioneId: creata.id,
        socioId: q.socioId,
        socioNome: q.nome,
        gruppo: q.gruppo,
        energiaCondivisaKwh: q.energiaCondivisaKwh.toString(),
        quotaPct: q.quotaPct.toString(),
        importo: q.importo.toString(),
      })),
    );

    return NextResponse.json(
      { ripartizione: serializeRipartizione(creata) },
      { status: 201 },
    );
  } catch (err) {
    console.error("POST /api/ripartizioni", err);
    return NextResponse.json({ error: "Errore di salvataggio" }, { status: 500 });
  }
}
