import "server-only";
import { createHash, randomUUID } from "node:crypto";
import { fileTypeFromBuffer } from "file-type";
import { EVIDENCE_EXT, EVIDENCE_MIME } from "./domain";

export type EvidenceCheck =
  | { ok: true; mime: (typeof EVIDENCE_MIME)[number]; ext: string; sha256: string; safeName: string }
  | { ok: false; reason: string };

/**
 * Validates a file by its real bytes (magic number), its extension, and its
 * size. The browser-declared type is ignored.
 */
export async function inspectEvidence(name: string, bytes: Buffer, maxBytes: number): Promise<EvidenceCheck> {
  if (bytes.length === 0) return { ok: false, reason: "El archivo está vacío." };
  if (bytes.length > maxBytes) return { ok: false, reason: `Supera el máximo de ${Math.round(maxBytes / 1048576)} MB.` };

  const ext = name.toLowerCase().split(".").pop() ?? "";
  const detected = await fileTypeFromBuffer(bytes);
  if (!detected || !(EVIDENCE_MIME as readonly string[]).includes(detected.mime)) {
    return { ok: false, reason: "Formato no permitido. Usa JPG, PNG, WEBP o PDF." };
  }
  const mime = detected.mime as (typeof EVIDENCE_MIME)[number];
  if (!EVIDENCE_EXT[mime].includes(ext)) {
    return { ok: false, reason: "La extensión no coincide con el contenido del archivo." };
  }
  if (mime === "application/pdf" && containsActivePdfContent(bytes)) {
    return { ok: false, reason: "El PDF contiene scripts o acciones automáticas y no se puede aceptar." };
  }
  return {
    ok: true,
    mime,
    ext: EVIDENCE_EXT[mime][0]!,
    sha256: createHash("sha256").update(bytes).digest("hex"),
    safeName: sanitizeFilename(name),
  };
}

/** Rejects PDFs with JavaScript, auto-actions or embedded files. */
export function containsActivePdfContent(bytes: Buffer): boolean {
  const text = bytes.toString("latin1");
  return /\/(JavaScript|JS|OpenAction|AA|Launch|EmbeddedFile|RichMedia|XFA)\b/.test(text);
}

export function sanitizeFilename(name: string): string {
  const base = name.split(/[\\/]/).pop() ?? "archivo";
  const cleaned = base.normalize("NFKC").replace(/[^\p{L}\p{N}._ -]/gu, "_").slice(0, 120);
  return cleaned || "archivo";
}

/** Random object key, never derived from user input. Quarantine is tracked by scan_status. */
export function evidencePath(reportId: string, ext: string): string {
  return `reports/${reportId}/${randomUUID()}.${ext}`;
}
