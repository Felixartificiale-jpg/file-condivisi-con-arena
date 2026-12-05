import { randomBytes, scryptSync, timingSafeEqual } from "crypto";
import { db } from "@/db";
import { impostazioni } from "@/db/schema";
import { eq } from "drizzle-orm";

export const SESSION_COOKIE = "cer_session";

export function hashPassword(pw: string): string {
  const salt = randomBytes(16).toString("hex");
  const h = scryptSync(pw, salt, 64).toString("hex");
  return `${salt}:${h}`;
}

export function verifyPassword(
  pw: string,
  stored: string | null | undefined,
): boolean {
  if (!stored) return false;
  const [salt, h] = stored.split(":");
  if (!salt || !h) return false;
  const hBuf = scryptSync(pw, salt, 64);
  const storedBuf = Buffer.from(h, "hex");
  return (
    hBuf.length === storedBuf.length && timingSafeEqual(hBuf, storedBuf)
  );
}

export function getSetting(key: string): string | null {
  const row = db
    .select({ value: impostazioni.value })
    .from(impostazioni)
    .where(eq(impostazioni.key, key))
    .get();
  return row?.value ?? null;
}

export function setSetting(key: string, value: string) {
  db.insert(impostazioni)
    .values({ key, value })
    .onConflictDoUpdate({ target: impostazioni.key, set: { value } });
}

export function isPasswordConfigured(): boolean {
  return !!getSetting("admin_password_hash");
}

export function createSession(): string {
  const token = randomBytes(32).toString("hex");
  setSetting("session_token", token);
  return token;
}

export function clearSession() {
  setSetting("session_token", "");
}

export function getSessionTokenFromRequest(req: Request): string | undefined {
  const header = req.headers.get("cookie");
  if (!header) return undefined;
  for (const part of header.split(";")) {
    const idx = part.indexOf("=");
    if (idx === -1) continue;
    const name = part.slice(0, idx).trim();
    const value = part.slice(idx + 1).trim();
    if (name === SESSION_COOKIE) return value;
  }
  return undefined;
}

export function isAuthenticated(req: Request): boolean {
  const token = getSessionTokenFromRequest(req);
  if (!token) return false;
  const stored = getSetting("session_token");
  return !!stored && stored === token;
}
