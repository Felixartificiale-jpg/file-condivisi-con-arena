import {
  createCipheriv,
  createDecipheriv,
  scryptSync,
  randomBytes,
} from "crypto";

export const ARCHIVE_EXT = "cer";
export const ARCHIVE_MIME = "application/x-cer-backup";
const ARCHIVE_MAGIC = "CERARCH1"; // 8 byte di intestazione

/**
 * Cifra un payload JSON in un buffer binario con AES-256-GCM usando una password.
 * Formato: MAGIC (8) | salt (16) | iv (12) | tag (16) | ciphertext
 */
export function encryptArchive(
  plaintext: string,
  password: string,
): Buffer {
  const salt = randomBytes(16);
  const key = scryptSync(password, salt, 32);
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  const enc = Buffer.concat([cipher.update(plaintext, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();

  return Buffer.concat([
    Buffer.from(ARCHIVE_MAGIC, "ascii"),
    salt,
    iv,
    tag,
    enc,
  ]);
}

/** Decifra un archivio .cer prodotto da encryptArchive. */
export function decryptArchive(
  data: Buffer,
  password: string,
): string {
  const magicLen = Buffer.byteLength(ARCHIVE_MAGIC, "ascii");
  if (data.length < magicLen + 16 + 12 + 16) {
    throw new Error("File non valido o troppo corto.");
  }
  const magic = data.subarray(0, magicLen).toString("ascii");
  if (magic !== ARCHIVE_MAGIC) {
    throw new Error("File non riconosciuto (intestazione errata).");
  }
  let off = magicLen;
  const salt = data.subarray(off, off + 16); off += 16;
  const iv = data.subarray(off, off + 12); off += 12;
  const tag = data.subarray(off, off + 16); off += 16;
  const enc = data.subarray(off);

  const key = scryptSync(password, salt, 32);
  const decipher = createDecipheriv("aes-256-gcm", key, iv);
  decipher.setAuthTag(tag);
  const dec = Buffer.concat([decipher.update(enc), decipher.final()]);
  return dec.toString("utf8");
}
