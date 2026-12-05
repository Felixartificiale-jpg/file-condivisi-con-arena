import { db } from "@/db";
import { soci } from "@/db/schema";
import { desc, eq } from "drizzle-orm";
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

type SocioRow = typeof soci.$inferSelect;

function serialize(row: SocioRow) {
  return {
    id: row.id,
    nome: row.nome,
    codicePod: row.codicePod,
    tipo: row.tipo,
    energiaCondivisaKwh: Number(row.energiaCondivisaKwh),
    consumoTotaleKwh:
      row.consumoTotaleKwh === null ? null : Number(row.consumoTotaleKwh),
    isProduttore: row.isProduttore,
    isConsumatore: row.isConsumatore,
    attivo: row.attivo,
    createdAt: row.createdAt,
  };
}

export async function GET() {
  try {
    const rows = await db
      .select()
      .from(soci)
      .orderBy(desc(soci.attivo), soci.nome);
    return NextResponse.json({ soci: rows.map(serialize) });
  } catch (err) {
    console.error("GET /api/soci", err);
    return NextResponse.json({ error: "Errore di lettura" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();

    const nome = String(body.nome ?? "").trim();
    if (!nome) {
      return NextResponse.json(
        { error: "Il nome del socio è obbligatorio." },
        { status: 400 },
      );
    }

    const energia = Number(body.energiaCondivisaKwh);
    if (Number.isNaN(energia) || energia < 0) {
      return NextResponse.json(
        { error: "L'energia condivisa deve essere un numero non negativo." },
        { status: 400 },
      );
    }

    const consumoRaw = body.consumoTotaleKwh;
    const consumo =
      consumoRaw === "" || consumoRaw === null || consumoRaw === undefined
        ? null
        : Number(consumoRaw);

    const [created] = await db
      .insert(soci)
      .values({
        nome,
        codicePod:
          body.codicePod && String(body.codicePod).trim() !== ""
            ? String(body.codicePod).trim()
            : null,
        tipo: body.tipo === "persona_giuridica" ? "persona_giuridica" : "persona_fisica",
        energiaCondivisaKwh: energia.toString(),
        consumoTotaleKwh: consumo === null || Number.isNaN(consumo) ? null : consumo.toString(),
        isProduttore: body.isProduttore === true,
        isConsumatore: body.isConsumatore === true,
        attivo: body.attivo === false ? false : true,
        createdAt: new Date().toISOString(),
      })
      .returning();

    return NextResponse.json({ socio: serialize(created) }, { status: 201 });
  } catch (err) {
    console.error("POST /api/soci", err);
    return NextResponse.json({ error: "Errore di salvataggio" }, { status: 500 });
  }
}
