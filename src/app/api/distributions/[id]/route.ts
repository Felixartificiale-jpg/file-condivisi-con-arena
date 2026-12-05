import { asc, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "@/db";
import { distributionAllocations, distributions } from "@/db/schema";

export const dynamic = "force-dynamic";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(_request: Request, context: RouteContext) {
  try {
    const { id } = await context.params;
    const [distribution] = await db
      .select()
      .from(distributions)
      .where(eq(distributions.id, id))
      .limit(1);

    if (!distribution) {
      return NextResponse.json(
        { error: "Riparto non trovato." },
        { status: 404 },
      );
    }

    const allocations = await db
      .select()
      .from(distributionAllocations)
      .where(eq(distributionAllocations.distributionId, id))
      .orderBy(asc(distributionAllocations.memberName));

    return NextResponse.json({ ...distribution, allocations });
  } catch (error) {
    console.error("GET /api/distributions/[id]", error);
    return NextResponse.json(
      { error: "Impossibile caricare il dettaglio del riparto." },
      { status: 500 },
    );
  }
}

export async function DELETE(_request: Request, context: RouteContext) {
  try {
    const { id } = await context.params;
    const [distribution] = await db
      .delete(distributions)
      .where(eq(distributions.id, id))
      .returning({ id: distributions.id });

    if (!distribution) {
      return NextResponse.json(
        { error: "Riparto non trovato." },
        { status: 404 },
      );
    }
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("DELETE /api/distributions/[id]", error);
    return NextResponse.json(
      { error: "Impossibile eliminare il riparto." },
      { status: 500 },
    );
  }
}