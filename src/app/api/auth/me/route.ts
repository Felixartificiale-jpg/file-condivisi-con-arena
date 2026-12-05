import { NextResponse } from "next/server";
import { isPasswordConfigured, isAuthenticated } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  return NextResponse.json({
    configured: isPasswordConfigured(),
    authenticated: isAuthenticated(req),
  });
}
