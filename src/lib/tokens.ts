import { createCipheriv, createDecipheriv, createHmac, randomBytes, timingSafeEqual } from "node:crypto";

// Crockford base32 (no I, L, O, U): easy to read aloud and to type on a phone.
const ALPHABET = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";

function base32(bytes: Buffer, length: number): string {
  let out = "";
  let bits = 0;
  let value = 0;
  for (const byte of bytes) {
    value = (value << 8) | byte;
    bits += 8;
    while (bits >= 5 && out.length < length) {
      out += ALPHABET[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }
  return out;
}

/**
 * Private tracking code: 8 base32 chars = 40 bits from the CSPRNG, shown as
 * XXXX-XXXX so it can be copied by hand (owner's decision, 2026-12-26). Guessing
 * is stopped by the rate limit, and a leaked database does not help without the
 * pepper. It is independent from the report UUID and reference.
 */
export function generateTrackingCode(): string {
  return base32(randomBytes(5), 8).match(/.{4}/g)!.join("-");
}

/**
 * Normalises user input: uppercase, strip spaces/dashes, map look-alikes.
 * Codes given before 2026-12-26 have 25 characters and still work.
 */
export function normalizeTrackingCode(input: string): string | null {
  const cleaned = input
    .toUpperCase()
    .replace(/[\s-]/g, "")
    .replace(/O/g, "0")
    .replace(/[IL]/g, "1");
  if (!/^(?:[0-9A-HJKMNP-TV-Z]{8}|[0-9A-HJKMNP-TV-Z]{25})$/.test(cleaned)) return null;
  return cleaned.match(cleaned.length === 8 ? /.{4}/g : /.{5}/g)!.join("-");
}

/** Only this HMAC is stored. The pepper lives outside the database. */
export function hashTrackingCode(code: string, pepper: string): string {
  return createHmac("sha256", pepper).update(code).digest("hex");
}

/** Short human reference shown to admins and to the reporter (not secret). */
export function generateReference(): string {
  return `OC-${base32(randomBytes(4), 6)}`;
}

// ---------------------------------------------------------------------------
// Contact encryption (AES-256-GCM). Format: v1:<iv>.<tag>.<ciphertext> base64url
// ---------------------------------------------------------------------------
export function encryptContact(plain: string, key: Buffer): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  const ct = Buffer.concat([cipher.update(plain, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `v1:${iv.toString("base64url")}.${tag.toString("base64url")}.${ct.toString("base64url")}`;
}

export function decryptContact(payload: string, key: Buffer): string {
  const m = /^v1:([\w-]+)\.([\w-]+)\.([\w-]+)$/.exec(payload);
  if (!m) throw new Error("Unsupported contact payload");
  const decipher = createDecipheriv("aes-256-gcm", key, Buffer.from(m[1], "base64url"));
  decipher.setAuthTag(Buffer.from(m[2], "base64url"));
  return Buffer.concat([decipher.update(Buffer.from(m[3], "base64url")), decipher.final()]).toString("utf8");
}

export function safeEqual(a: string, b: string): boolean {
  const ab = Buffer.from(a);
  const bb = Buffer.from(b);
  return ab.length === bb.length && timingSafeEqual(ab, bb);
}
