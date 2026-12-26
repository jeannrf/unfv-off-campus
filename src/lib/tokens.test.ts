import { randomBytes } from "node:crypto";
import { describe, expect, it } from "vitest";
import { decryptContact, encryptContact, generateReference, generateTrackingCode, hashTrackingCode, normalizeTrackingCode } from "./tokens";
import { trackingSchema } from "./validation";

describe("tracking codes", () => {
  it("are 8 Crockford base32 chars in two groups", () => {
    const code = generateTrackingCode();
    expect(code).toMatch(/^[0-9A-HJKMNP-TV-Z]{4}-[0-9A-HJKMNP-TV-Z]{4}$/);
  });

  it("do not repeat (CSPRNG, 40 bits)", () => {
    const set = new Set(Array.from({ length: 1000 }, generateTrackingCode));
    expect(set.size).toBe(1000);
  });

  it("normalise user input: case, spaces, dashes and look-alikes", () => {
    const code = generateTrackingCode();
    const messy = ` ${code.toLowerCase().replace(/-/g, " ")} `;
    expect(normalizeTrackingCode(messy)).toBe(code);
    expect(normalizeTrackingCode("oilo 1a2b")).toBe("0110-1A2B");
    expect(normalizeTrackingCode("UUUU-UUUU")).toBeNull();
    // The longer codes given before.
    expect(normalizeTrackingCode("OOOOO-IIIII-LLLLL-00000-11111")).toBe("00000-11111-11111-00000-11111");
    expect(normalizeTrackingCode("short")).toBeNull();
    expect(normalizeTrackingCode("UUUUU-UUUUU-UUUUU-UUUUU-UUUUU")).toBeNull();
  });

  it("pass the server check with and without the hyphen, old and new", () => {
    for (const code of [generateTrackingCode(), "1H3PG-VWJCB-VSBFJ-CZAWG-YHTE3"]) {
      for (const typed of [code, code.replace(/-/g, "")]) {
        expect(normalizeTrackingCode(trackingSchema.parse({ code: typed }).code)).toBe(code);
      }
    }
  });

  it("hash with a pepper: same code, different pepper, different hash", () => {
    const code = generateTrackingCode();
    const a = hashTrackingCode(code, "p".repeat(32));
    expect(a).toMatch(/^[0-9a-f]{64}$/);
    expect(hashTrackingCode(code, "q".repeat(32))).not.toBe(a);
    expect(hashTrackingCode(code, "p".repeat(32))).toBe(a);
  });

  it("references match the database check", () => {
    for (let i = 0; i < 200; i++) expect(generateReference()).toMatch(/^OC-[0-9A-HJKMNP-TV-Z]{6}$/);
  });
});

describe("contact encryption", () => {
  const key = randomBytes(32);

  it("round-trips and never stores plaintext", () => {
    const enc = encryptContact("persona@example.invalid", key);
    expect(enc.startsWith("v1:")).toBe(true);
    expect(enc).not.toContain("persona");
    expect(decryptContact(enc, key)).toBe("persona@example.invalid");
  });

  it("uses a fresh IV each time", () => {
    expect(encryptContact("x", key)).not.toBe(encryptContact("x", key));
  });

  it("rejects tampering and wrong keys", () => {
    const enc = encryptContact("+51 999 999 999", key);
    const tampered = enc.slice(0, -2) + (enc.endsWith("A") ? "BB" : "AA");
    expect(() => decryptContact(tampered, key)).toThrow();
    expect(() => decryptContact(enc, randomBytes(32))).toThrow();
  });
});
