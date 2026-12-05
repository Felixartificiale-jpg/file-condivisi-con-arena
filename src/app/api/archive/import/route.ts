import { db } from "@/db";
import { soci, ripartizioni, quoteRipartizione } from "@/db/schema";
import { isAuthenticated } from "@/lib/auth";
import { decryptArchive } from "@/lib/archive";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  if (!isAuthenticated(req)) {
    return Response.json({ error: "Non autorizzato" }, { status: 401 });
  }

  const form = await req.formData().catch(() => null);
  const rawPw = form?.get("password");
  const rawFile = form?.get("file");
  if (!rawPw || typeof rawPw !== "string" || rawPw.length < 4) {
    return Response.json(
      { error: "Password richiesta (min 4 caratteri)." },
      { status: 400 },
    );
  }
  if (!(rawFile instanceof File)) {
    return Response.json({ error: "File .cer mancante." }, { status: 400 });
  }

  let data: any;
  try {
    const buf = Buffer.from(await rawFile.arrayBuffer());
    const json = decryptArchive(buf, rawPw);
    data = JSON.parse(json);
  } catch (e) {
    return Response.json(
      {
        error:
          "Impossibile decifrare il file: password errata o file corrotto.",
      },
      { status: 400 },
    );
  }

  if (!data || !Array.isArray(data.soci) || !Array.isArray(data.ripartizioni)) {
    return Response.json(
      { error: "Formato archivio non valido." },
      { status: 400 },
    );
  }

  try {
    await db.delete(quoteRipartizione);
    await db.delete(ripartizioni);
    await db.delete(soci);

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

      const quote = Array.isArray(r.quote) ? r.quote : [];
      for (const q of quote) {
        await db.insert(quoteRipartizione).values({
          ripartizioneId: ins.id,
          socioId: q.socioId != null ? socioMap.get(q.socioId) ?? null : null,
          socioNome: String(q.socioNome),
          gruppo: q.gruppo ?? "tutti",
          energiaCondivisaKwh: String(q.energiaCondivisaKwh ?? 0),
          quotaPct: String(q.quotaPct ?? 0),
          importo: String(q.importo ?? 0),
        });
      }
    }

    return Response.json({ ok: true });
  } catch (err) {
    console.error("POST /api/archive/import", err);
    return Response.json(
      { error: "Errore durante il ripristino." },
      { status: 500 },
    );
  }
}
