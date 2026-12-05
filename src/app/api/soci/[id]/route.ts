import { db } from "@/db";
import { soci } from "@/db/schema";
import { eq } from "drizzle-orm";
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
    attivo: row.attivo,
    createdAt: row.createdAt,
  };
}

export async function PUT(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await params;
    const socioId = Number(id);
    if (Number.isNaN(socioId)) {
      return NextResponse.json({ error: "ID non valido" }, { status: 400 });
    }

    const body = await req.json();
    const values: Partial<typeof soci.$inferInsert> = {};

    if (body.nome !== undefined) {
      const nome = String(body.nome).trim();
      if (!nome) {
        return NextResponse.json(
          { error: "Il nome del socio è obbligatorio." },
          { status: 400 },
        );
      }
      values.nome = nome;
    }
    if (body.codicePod !== undefined) {
      const pod = String(body.codicePod).trim();
      values.codicePod = pod === "" ? null : pod;
    }
    if (body.tipo !== undefined) {
      values.tipo =
        body.tipo === "persona_giuridica"
          ? "persona_giuridica"
          : "persona_fisica";
    }
    if (body.energiaCondivisaKwh !== undefined) {
      const energia = Number(body.energiaCondivisaKwh);
      if (Number.isNaN(energia) || energia < 0) {
        return NextResponse.json(
          { error: "L'energia condivisa non è valida." },
          { status: 400 },
        );
      }
      values.energiaCondivisaKwh = energia.toString();
    }
    if (body.consumoTotaleKwh !== undefined) {
      const consumoRaw = body.consumoTotaleKwh;
      const consumo =
        consumoRaw === "" || consumoRaw === null || consumoRaw === undefined
          ? null
          : Number(consumoRaw);
      values.consumoTotaleKwh =
        consumo === null || Number.isNaN(consumo) ? null : consumo.toString();
    }
    if (body.attivo !== undefined) {
      values.attivo = Boolean(body.attivo);
    }
    if (body.isProduttore !== undefined) {
      values.isProduttore = Boolean(body.isProduttore);
    }
    if (body.isConsumatore !== undefined) {
      values.isConsumatore = Boolean(body.isConsumatore);
    }

    const [updated] = await db
      .update(soci)
      .set(values)
      .where(eq(soci.id, socioId))
      .returning();

    if (!updated) {
      return NextResponse.json(
        { error: "Socio non trovato." },
        { status: 404 },
      );
    }

    return NextResponse.json({ socio: serialize(updated) });
  } catch (err) {
    console.error("PUT /api/soci/[id]", err);
    return NextResponse.json({ error: "Errore di aggiornamento" }, { status: 500 });
  }
}

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await params;
    const socioId = Number(id);
    if (Number.isNaN(socioId)) {
      return NextResponse.json({ error: "ID non valido" }, { status: 400 });
    }

    // Verifica se il socio è presente in ripartizioni storiche.
    const [ref] = await db
      .select({ count: soci.id })
      .from(soci)
      .where(eq(soci.id, socioId))
      .limit(1);

    if (!ref) {
      return NextResponse.json(
        { error: "Socio non trovato." },
        { status: 404 },
      );
    }

    await db.delete(soci).where(eq(soci.id, socioId));
    return NextResponse.json({ ok: true });
  } catch (err: unknown) {
    const message =
      err instanceof Error && /violates foreign key/i.test(err.message)
        ? "Impossibile eliminare: il socio è presente in ripartizioni storiche."
        : "Errore di eliminazione";
    console.error("DELETE /api/soci/[id]", err);
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
