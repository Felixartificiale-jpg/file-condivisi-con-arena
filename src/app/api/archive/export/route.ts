import { db } from "@/db";
import { soci, ripartizioni, quoteRipartizione } from "@/db/schema";
import { isAuthenticated } from "@/lib/auth";
import { encryptArchive } from "@/lib/archive";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  if (!isAuthenticated(req)) {
    return Response.json({ error: "Non autorizzato" }, { status: 401 });
  }

  const body = await req.json().catch(() => ({}));
  const password = String(body.password ?? "");
  if (password.length < 4) {
    return Response.json(
      { error: "Password di almeno 4 caratteri." },
      { status: 400 },
    );
  }

  const sociRows = await db.select().from(soci);
  const ripartRows = await db.select().from(ripartizioni);
  const quoteRows = await db.select().from(quoteRipartizione);

  const payload = {
    app: "cer-ripartizione-tip",
    version: 1,
    exportedAt: new Date().toISOString(),
    soci: sociRows,
    ripartizioni: ripartRows.map((r) => ({
      ...r,
      quote: quoteRows.filter((q) => q.ripartizioneId === r.id),
    })),
  };

  const buf = encryptArchive(JSON.stringify(payload), password);
  const filename = `cer-archivio-${new Date().toISOString().slice(0, 10)}.cer`;

  return new Response(new Uint8Array(buf), {
    headers: {
      "Content-Type": "application/x-cer-backup",
      "Content-Disposition": `attachment; filename="${filename}"`,
    },
  });
}
