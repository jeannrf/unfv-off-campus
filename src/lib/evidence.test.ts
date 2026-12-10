import { describe, expect, it } from "vitest";
import { containsActivePdfContent, inspectEvidence, sanitizeFilename } from "./evidence";

const PNG = Buffer.from("89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000d4944415478da63f8ffff3f0005fe02fea7d6a4a80000000049454e44ae426082", "hex");
const PDF = Buffer.from("%PDF-1.4\n1 0 obj << /Type /Catalog >> endobj\ntrailer << /Root 1 0 R >>\n%%EOF");
const MB = 1024 * 1024;

describe("inspectEvidence", () => {
  it("accepts a real PNG and a clean PDF", async () => {
    expect((await inspectEvidence("foto.png", PNG, 4 * MB)).ok).toBe(true);
    expect((await inspectEvidence("doc.pdf", PDF, 4 * MB)).ok).toBe(true);
  });

  it("rejects HTML or scripts disguised with an allowed extension", async () => {
    const html = Buffer.from("<html><script>alert(1)</script></html>");
    expect((await inspectEvidence("foto.png", html, 4 * MB)).ok).toBe(false);
    expect((await inspectEvidence("doc.pdf", Buffer.from("#!/bin/sh\nrm -rf /"), 4 * MB)).ok).toBe(false);
  });

  it("rejects executables", async () => {
    const exe = Buffer.concat([Buffer.from("MZ"), Buffer.alloc(200)]);
    expect((await inspectEvidence("archivo.pdf", exe, 4 * MB)).ok).toBe(false);
  });

  it("rejects an extension that does not match the bytes", async () => {
    expect((await inspectEvidence("foto.pdf", PNG, 4 * MB)).ok).toBe(false);
  });

  it("rejects PDFs with JavaScript or auto-actions", async () => {
    const evil = Buffer.from("%PDF-1.4\n1 0 obj << /OpenAction << /S /JavaScript /JS (app.alert(1)) >> >> endobj\n%%EOF");
    expect(containsActivePdfContent(evil)).toBe(true);
    expect((await inspectEvidence("x.pdf", evil, 4 * MB)).ok).toBe(false);
  });

  it("enforces the size limit and rejects empty files", async () => {
    expect((await inspectEvidence("foto.png", PNG, 10)).ok).toBe(false);
    expect((await inspectEvidence("foto.png", Buffer.alloc(0), 4 * MB)).ok).toBe(false);
  });

  it("returns a sha256 of the content", async () => {
    const r = await inspectEvidence("foto.png", PNG, 4 * MB);
    expect(r.ok && r.sha256).toMatch(/^[0-9a-f]{64}$/);
  });
});

describe("sanitizeFilename", () => {
  it("drops paths and unsafe characters", () => {
    expect(sanitizeFilename("../../etc/passwd")).toBe("passwd");
    expect(sanitizeFilename("C:\\x\\captura <1>.png")).toBe("captura _1_.png");
  });
});
