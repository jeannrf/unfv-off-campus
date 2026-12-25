import "server-only";
import { createHash, randomUUID } from "node:crypto";
import { fileTypeFromBuffer } from "file-type";
import sharp from "sharp";
import { AUDIO_FRAME_BYTES } from "./audio-format";
import { EVIDENCE_MIME } from "./domain";

export type EvidenceResult =
  | { ok: true; bytes: Buffer; kind: "imagen"; mime: "image/jpeg"; ext: "jpg"; sha256: string }
  | { ok: true; bytes: Buffer; kind: "audio"; mime: "audio/mpeg"; ext: "mp3"; sha256: string }
  | { ok: false; reason: string };

const MAX_INPUT_PIXELS = 64_000_000; // refuses decompression bombs
const MAX_OUTPUT_PIXELS = 16_000_000;
const BAD_AUDIO = "No pudimos leer este audio. Vuelve a elegirlo e inténtalo otra vez.";
const UNREADABLE = "No pudimos leer esta imagen. Prueba con una captura de pantalla de ella.";

const sha256 = (bytes: Buffer) => createHash("sha256").update(bytes).digest("hex");

/** Header of an MPEG-2 Layer III frame: 32 kbps, 16 kHz, mono, no padding. */
const isOurAudioFrame = (b: Buffer, at: number) =>
  at + AUDIO_FRAME_BYTES <= b.length && b[at] === 0xff && (b[at + 1] & 0xfe) === 0xf2 && (b[at + 2] & 0xfe) === 0x48 && (b[at + 3] & 0xc0) === 0xc0;

/**
 * The form sends audio already compressed to one exact format (compress-audio).
 * Every frame must match it from the first byte to the last, so a file of
 * another kind, titles, pictures or appended data have no place to hide.
 */
function cleanAudio(input: Buffer): EvidenceResult {
  if (input.length % AUDIO_FRAME_BYTES !== 0) return { ok: false, reason: BAD_AUDIO };
  for (let at = 0; at < input.length; at += AUDIO_FRAME_BYTES) {
    if (!isOurAudioFrame(input, at)) return { ok: false, reason: BAD_AUDIO };
  }
  return { ok: true, bytes: input, kind: "audio", mime: "audio/mpeg", ext: "mp3", sha256: sha256(input) };
}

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

  if (isOurAudioFrame(input, 0)) return cleanAudio(input);

  const detected = await fileTypeFromBuffer(input);
  if (!detected || !(EVIDENCE_MIME as readonly string[]).includes(detected.mime)) {
    return { ok: false, reason: "Formato no permitido. Usa una imagen JPG, PNG o WEBP, o un audio." };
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
    // 82 looks the same and weighs about 40 % less than 90. mozjpeg would save
    // a bit more, but takes over a second per photo.
    for (const quality of [82, 70, 55, 40]) {
      const bytes = await picture.clone().jpeg({ quality }).toBuffer();
      if (bytes.length > maxBytes) continue;
      return {
        ok: true,
        bytes,
        kind: "imagen",
        mime: "image/jpeg",
        ext: "jpg",
        sha256: sha256(bytes),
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
