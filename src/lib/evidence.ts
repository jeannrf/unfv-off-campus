import "server-only";
import { createHash, randomUUID } from "node:crypto";
import { fileTypeFromBuffer } from "file-type";
import sharp from "sharp";
import { EVIDENCE_MIME } from "./domain";

export type EvidenceResult =
  | { ok: true; bytes: Buffer; mime: "image/jpeg"; ext: "jpg"; sha256: string }
  | { ok: false; reason: string };

const MAX_INPUT_PIXELS = 64_000_000; // refuses decompression bombs
const MAX_OUTPUT_PIXELS = 16_000_000;
const UNREADABLE = "No pudimos leer esta imagen. Prueba con una captura de pantalla de ella.";

/**
 * Turns an uploaded picture into a brand-new JPEG made only of its pixels; the
 * original bytes are never stored. That drops anything hidden in the file
 * (malware, scripts, appended data) and its metadata (GPS position, phone
 * model, date), so no antivirus is needed. The declared type and the extension
 * are ignored: only the real bytes count.
 */
export async function cleanEvidence(input: Buffer, maxBytes: number): Promise<EvidenceResult> {
  if (input.length === 0) return { ok: false, reason: "El archivo está vacío." };
  if (input.length > maxBytes) return { ok: false, reason: `Supera el máximo de ${Math.round(maxBytes / 1048576)} MB.` };

  const detected = await fileTypeFromBuffer(input);
  if (!detected || !(EVIDENCE_MIME as readonly string[]).includes(detected.mime)) {
    return { ok: false, reason: "Formato no permitido. Usa una imagen JPG, PNG o WEBP." };
  }

  try {
    const source = sharp(input, { limitInputPixels: MAX_INPUT_PIXELS, failOn: "error" });
    const { width, height, orientation = 1 } = await source.metadata();
    const uprightWidth = orientation >= 5 ? height : width; // 5 to 8 swap the sides
    const scale = Math.min(1, Math.sqrt(MAX_OUTPUT_PIXELS / (width * height)));
    // sharp writes no metadata unless asked to. autoOrient() applies the
    // camera rotation first, because that hint is dropped as well.
    const picture = source.autoOrient().flatten({ background: "#ffffff" });
    // By area, not by side: long chat screenshots must stay readable.
    if (scale < 1) picture.resize({ width: Math.max(1, Math.round(uprightWidth * scale)) });
    for (const quality of [90, 80, 65, 45]) {
      const bytes = await picture.clone().jpeg({ quality, chromaSubsampling: quality > 80 ? "4:4:4" : "4:2:0" }).toBuffer();
      if (bytes.length > maxBytes) continue;
      return {
        ok: true,
        bytes,
        mime: "image/jpeg",
        ext: "jpg",
        sha256: createHash("sha256").update(bytes).digest("hex"),
      };
    }
    return { ok: false, reason: "La imagen es demasiado grande. Prueba con una captura de pantalla de ella." };
  } catch {
    return { ok: false, reason: UNREADABLE };
  }
}

/** Random object key, never derived from user input. */
export function evidencePath(reportId: string, ext: string): string {
  return `reports/${reportId}/${randomUUID()}.${ext}`;
}
