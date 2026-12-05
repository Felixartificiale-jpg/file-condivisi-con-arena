import { NextResponse } from "next/server";
import {
  SESSION_COOKIE,
  verifyPassword,
  isPasswordConfigured,
  createSession,
  getSetting,
} from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  if (!isPasswordConfigured()) {
    return NextResponse.json(
      { error: "Password non ancora configurata." },
      { status: 400 },
    );
  }
  const body = await req.json().catch(() => ({}));
  const password = String(body.password ?? "");
  const hash = getSetting("admin_password_hash");
  if (!verifyPassword(password, hash)) {
    return NextResponse.json(
      { error: "Password non corretta." },
      { status: 401 },
    );
  }
  const token = createSession();
  const res = NextResponse.json({ ok: true });
  res.cookies.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
  });
  return res;
}
