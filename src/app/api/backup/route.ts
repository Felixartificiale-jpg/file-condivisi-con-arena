import { db } from "@/db";
import { soci, ripartizioni, quoteRipartizione, impostazioni } from "@/db/schema";
import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { isAuthenticated } from "@/lib/auth";

export const dynamic = "force-dynamic";

function requireAuth(req: Request) {
  if (!isAuthenticated(req)) {
    return NextResponse.json({ error: "Non autorizzato" }, { status: 401 });
  }
  return null;
}

export async function GET(req: Request) {
  const denied = requireAuth(req);
  if (denied) return denied;

  const sociRows = await db.select().from(soci);
  const ripartRows = await db.select().from(ripartizioni);
  const quoteRows = await db.select().from(quoteRipartizione);
  const impRows = await db.select().from(impostazioni);

  const data = {
    app: "cer-ripartizione-tip",
    version: 1,
    exportedAt: new Date().toISOString(),
    impostazioni: impRows,
    soci: sociRows,
    ripartizioni: ripartRows.map((r) => ({
      ...r,
      quote: quoteRows.filter((q) => q.ripartizioneId === r.id),
    })),
  };

  const body = JSON.stringify(data, null, 2);
  const filename = `backup-cer-${new Date().toISOString().slice(0, 10)}.json`;
  return new Response(body, {
    headers: {
      "Content-Type": "application/json",
      "Content-Disposition": `attachment; filename="${filename}"`,
    },
  });
}

export async function POST(req: Request) {
  const denied = requireAuth(req);
  if (denied) return denied;

  let data: any;
  try {
    data = await req.json();
  } catch {
    return NextResponse.json({ error: "JSON non valido." }, { status: 400 });
  }

  if (!data || !Array.isArray(data.soci) || !Array.isArray(data.ripartizioni)) {
    return NextResponse.json(
      { error: "Formato backup non valido." },
      { status: 400 },
    );
  }

  try {
    // Svuota le tabelle dati (l'ordine rispetta le foreign key).
    // Non svuotiamo le impostazioni ora: le gestiamo dopo, per preservare la
    // password che il coordinatore ha già eventualmente impostato.
    await db.delete(quoteRipartizione);
    await db.delete(ripartizioni);
    await db.delete(soci);

    // Importa le impostazioni, ma preserva la password/sessione se già
    // configurate (passaggio di consegne tra persone).
    const existingHash = await db
      .select({ value: impostazioni.value })
      .from(impostazioni)
      .where(eq(impostazioni.key, "admin_password_hash"))
      .get();
    const passwordAlreadyConfigured = !!existingHash?.value;

    if (Array.isArray(data.impostazioni)) {
      for (const i of data.impostazioni) {
        if (i && typeof i.key === "string") {
          const key = i.key;
          // Non sovrascrivere password e sessione se c'è già una password.
          if (
            passwordAlreadyConfigured &&
            (key === "admin_password_hash" || key === "session_token")
          ) {
            continue;
          }
          await db
            .insert(impostazioni)
            .values({
              key,
              value: i.value === undefined ? null : String(i.value),
            })
            .onConflictDoUpdate({
              target: impostazioni.key,
              set: { value: i.value === undefined ? null : String(i.value) },
            });
        }
      }
    }

    const socioMap = new Map<number, number>();
    for (const s of data.soci) {
      const [ins] = await db
        .insert(soci)
        .values({
          nome: String(s.nome),
          codicePod: s.codicePod ? String(s.codicePod) : null,
          tipo: s.tipo === "persona_giuridica" ? "persona_giuridica" : "persona_fisica",
          energiaCondivisaKwh: String(s.energiaCondivisaKwh ?? 0),
          consumoTotaleKwh:
            s.consumoTotaleKwh != null ? String(s.consumoTotaleKwh) : null,
          isProduttore: !!s.isProduttore,
          isConsumatore: !!s.isConsumatore,
          attivo: s.attivo !== false,
          createdAt: s.createdAt ?? new Date().toISOString(),
        })
        .returning();
      if (typeof s.id === "number") socioMap.set(s.id, ins.id);
    }

    const ripartMap = new Map<number, number>();
    for (const r of data.ripartizioni) {
      const [ins] = await db
        .insert(ripartizioni)
        .values({
          periodo: String(r.periodo),
          dataInizio: r.dataInizio ?? null,
          dataFine: r.dataFine ?? null,
          importoTip: String(r.importoTip),
          trattenutaAssociazionePct: String(r.trattenutaAssociazionePct ?? 0),
          importoTrattenuta: String(r.importoTrattenuta ?? 0),
          importoDaRipartire: String(r.importoDaRipartire),
          criterio: r.criterio ?? "proporzionale",
          importoProduttori: String(r.importoProduttori ?? 0),
          importoConsumatori: String(r.importoConsumatori ?? 0),
          note: r.note ?? null,
          createdAt: r.createdAt ?? new Date().toISOString(),
        })
        .returning();
      if (typeof r.id === "number") ripartMap.set(r.id, ins.id);

      const quote = Array.isArray(r.quote) ? r.quote : [];
      for (const q of quote) {
        await db.insert(quoteRipartizione).values({
          ripartizioneId: ins.id,
          socioId:
            q.socioId != null ? socioMap.get(q.socioId) ?? null : null,
          socioNome: String(q.socioNome),
          gruppo: q.gruppo ?? "tutti",
          energiaCondivisaKwh: String(q.energiaCondivisaKwh ?? 0),
          quotaPct: String(q.quotaPct ?? 0),
          importo: String(q.importo ?? 0),
        });
      }
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("POST /api/backup", err);
    return NextResponse.json(
      { error: "Errore durante il ripristino." },
      { status: 500 },
    );
  }
}
