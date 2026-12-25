import { ConfigError, serverConfig } from "@/lib/env";
import { cleanEvidence, evidencePath } from "@/lib/evidence";
import { isSameOrigin, jsonError, jsonOk } from "@/lib/http";
import { allow, limiterKey } from "@/lib/rate-limit";
import { evidenceSettings } from "@/lib/settings";
import { createServiceClient } from "@/lib/supabase/server";
import { hashTrackingCode, normalizeTrackingCode } from "@/lib/tokens";

export const maxDuration = 60;

/** GET — answers nothing; the form calls it early to wake the function up. */
export function GET() {
  return new Response(null, { status: 204 });
}

/**
 * POST /api/evidence (multipart: code, file) — attaches ONE picture or audio to the
 * report that owns the private code, within the upload window. Only a clean
 * re-encoded copy is stored, privately and under a random name; the uploaded
 * file itself is discarded (see cleanEvidence).
 */
export async function POST(request: Request) {
  if (!isSameOrigin(request)) return jsonError(403, "Origen no permitido.");
  let cfg;
  try {
    cfg = serverConfig();
  } catch (e) {
    if (e instanceof ConfigError) return jsonError(503, "La carga de evidencias aún no está configurada.", { code: "not_configured" });
    throw e;
  }

  const length = Number(request.headers.get("content-length") ?? 0);
  if (length > 4.5 * 1024 * 1024) return jsonError(413, "El archivo supera el máximo permitido.");

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return jsonError(400, "Formato no válido.");
  }
  const code = normalizeTrackingCode(String(form.get("code") ?? ""));
  const file = form.get("file");
  const tokenHash = code ? hashTrackingCode(code, cfg.trackingPepper) : null;

  // Asked together to save round trips; the limit is still checked first.
  const service = createServiceClient();
  let allowed, tracking, settings;
  try {
    [allowed, { data: tracking }, settings] = await Promise.all([
      allow(service, "evidence", limiterKey(request, cfg.rateLimitSecret)),
      tokenHash
        ? service.from("report_tracking").select("report_id").eq("token_hash", tokenHash).is("revoked_at", null).maybeSingle()
        : { data: null },
      evidenceSettings(service),
    ]);
  } catch {
    return jsonError(503, "El servicio no está disponible en este momento.");
  }
  if (!allowed) return jsonError(429, "Demasiadas cargas. Espera un momento.");
  if (!tokenHash || !(file instanceof File)) return jsonError(400, "Falta el archivo o el código.");
  if (!tracking) return jsonError(404, "Código no válido.");

  const check = await cleanEvidence(Buffer.from(await file.arrayBuffer()), settings.maxMb * 1024 * 1024);
  if (!check.ok) return jsonError(422, check.reason);

  const path = evidencePath(tracking.report_id, check.ext);
  const upload = await service.storage.from("evidence").upload(path, check.bytes, {
    contentType: check.mime,
    upsert: false,
  });
  if (upload.error) return jsonError(500, "No se pudo guardar el archivo.");

  // Only the form's own numbering is accepted: a real file name may say who
  // sent it ("foto de Ana.jpg") and is never stored.
  const number = /^(?:imagen|audio)(-[1-9])$/.exec(file.name)?.[1] ?? "";
  const name = `${check.kind}${number}.${check.ext}`;

  const { data: evidenceId, error } = await service.rpc("register_evidence", {
    p_token_hash: tokenHash,
    p_storage_path: path,
    p_original_filename: name,
    p_mime_type: check.mime,
    p_file_size: check.bytes.length,
    p_sha256: check.sha256,
  });
  if (error) {
    await service.storage.from("evidence").remove([path]);
    if (error.message?.includes("too many files")) return jsonError(422, `Puedes adjuntar hasta ${settings.maxFiles} archivos.`);
    if (error.message?.includes("upload window")) return jsonError(422, "El plazo para adjuntar archivos a este reporte terminó.");
    if (error.message?.includes("too large")) return jsonError(422, "El archivo supera el tamaño permitido.");
    return jsonError(500, "No se pudo registrar el archivo.");
  }

  // The stored copy is safe to open, so it is released at once. If that fails,
  // nobody could ever download it: undo and let the person retry.
  const released = await service.rpc("set_evidence_scan", { p_evidence_id: evidenceId, p_status: "clean" });
  if (released.error) {
    await service.from("evidence").delete().eq("id", evidenceId);
    await service.storage.from("evidence").remove([path]);
    return jsonError(500, "No se pudo guardar el archivo.");
  }

  return jsonOk({ ok: true, name }, 201);
}
