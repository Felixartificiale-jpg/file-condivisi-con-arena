import { NextResponse } from "next/server";
import {
  SESSION_COOKIE,
  hashPassword,
  isPasswordConfigured,
  createSession,
  setSetting,
} from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  if (isPasswordConfigured()) {
    return NextResponse.json(
      { error: "Password già configurata." },
      { status: 400 },
    );
  }
  const body = await req.json().catch(() => ({}));
  const password = String(body.password ?? "");
  if (password.length < 4) {
    return NextResponse.json(
      { error: "La password deve contenere almeno 4 caratteri." },
      { status: 400 },
    );
  }
  setSetting("admin_password_hash", hashPassword(password));
  const token = createSession();
  const res = NextResponse.json({ ok: true });
  res.cookies.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
  });
  return res;
}
