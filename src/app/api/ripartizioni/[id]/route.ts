import { db } from "@/db";
import { ripartizioni, quoteRipartizione } from "@/db/schema";
import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";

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
    criterio: (row.criterio ?? "proporzionale") as
      | "proporzionale"
      | "sessanta_quaranta",
    importoProduttori: Number(row.importoProduttori),
    importoConsumatori: Number(row.importoConsumatori),
    note: row.note,
    createdAt: row.createdAt,
  };
}

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await params;
    const ripartizioneId = Number(id);
    if (Number.isNaN(ripartizioneId)) {
      return NextResponse.json({ error: "ID non valido" }, { status: 400 });
    }

    const [row] = await db
      .select()
      .from(ripartizioni)
      .where(eq(ripartizioni.id, ripartizioneId))
      .limit(1);

    if (!row) {
      return NextResponse.json(
        { error: "Ripartizione non trovata." },
        { status: 404 },
      );
    }

    const quote = await db
      .select()
      .from(quoteRipartizione)
      .where(eq(quoteRipartizione.ripartizioneId, ripartizioneId));

    return NextResponse.json({
      ripartizione: serializeRipartizione(row),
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
    });
  } catch (err) {
    console.error("GET /api/ripartizioni/[id]", err);
    return NextResponse.json({ error: "Errore di lettura" }, { status: 500 });
  }
}

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await params;
    const ripartizioneId = Number(id);
    if (Number.isNaN(ripartizioneId)) {
      return NextResponse.json({ error: "ID non valido" }, { status: 400 });
    }

    const [row] = await db
      .select({ id: ripartizioni.id })
      .from(ripartizioni)
      .where(eq(ripartizioni.id, ripartizioneId))
      .limit(1);

    if (!row) {
      return NextResponse.json(
        { error: "Ripartizione non trovata." },
        { status: 404 },
      );
    }

    await db
      .delete(ripartizioni)
      .where(eq(ripartizioni.id, ripartizioneId));

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("DELETE /api/ripartizioni/[id]", err);
    return NextResponse.json({ error: "Errore di eliminazione" }, { status: 500 });
  }
}
