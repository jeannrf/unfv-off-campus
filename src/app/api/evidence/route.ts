import { ConfigError, evidenceUploadsEnabled, serverConfig } from "@/lib/env";
import { evidencePath, inspectEvidence } from "@/lib/evidence";
import { isSameOrigin, jsonError, jsonOk } from "@/lib/http";
import { allow, limiterKey } from "@/lib/rate-limit";
import { scanWithClamd } from "@/lib/scanner";
import { evidenceSettings } from "@/lib/settings";
import { createServiceClient } from "@/lib/supabase/server";
import { hashTrackingCode, normalizeTrackingCode } from "@/lib/tokens";

export const maxDuration = 60;

/**
 * POST /api/evidence (multipart: code, file) — attaches ONE file to the report
 * that owns the private code, within the upload window. The file is validated
 * by its bytes, stored privately under a random name, and stays quarantined
 * until the malware scan marks it clean.
 */
export async function POST(request: Request) {
  if (!isSameOrigin(request)) return jsonError(403, "Origen no permitido.");
  if (!evidenceUploadsEnabled()) {
    return jsonError(503, "Por ahora no recibimos archivos.", { code: "uploads_disabled" });
  }
  let cfg;
  try {
    cfg = serverConfig();
  } catch (e) {
    if (e instanceof ConfigError) return jsonError(503, "La carga de evidencias aún no está configurada.", { code: "not_configured" });
    throw e;
  }

  const length = Number(request.headers.get("content-length") ?? 0);
  if (length > 4.5 * 1024 * 1024) return jsonError(413, "El archivo supera el máximo permitido.");

  const service = createServiceClient();
  try {
    if (!(await allow(service, "evidence", limiterKey(request, cfg.rateLimitSecret)))) {
      return jsonError(429, "Demasiadas cargas. Espera un momento.");
    }
  } catch {
    return jsonError(503, "El servicio no está disponible en este momento.");
  }

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return jsonError(400, "Formato no válido.");
  }
  const code = normalizeTrackingCode(String(form.get("code") ?? ""));
  const file = form.get("file");
  if (!code || !(file instanceof File)) return jsonError(400, "Falta el archivo o el código.");

  const tokenHash = hashTrackingCode(code, cfg.trackingPepper);
  const { data: tracking } = await service
    .from("report_tracking")
    .select("report_id")
    .eq("token_hash", tokenHash)
    .is("revoked_at", null)
    .maybeSingle();
  if (!tracking) return jsonError(404, "Código no válido.");

  const settings = await evidenceSettings(service);
  const bytes = Buffer.from(await file.arrayBuffer());
  const check = await inspectEvidence(file.name, bytes, settings.maxMb * 1024 * 1024);
  if (!check.ok) return jsonError(422, check.reason);

  const path = evidencePath(tracking.report_id, check.ext);
  const upload = await service.storage.from("evidence").upload(path, bytes, {
    contentType: check.mime,
    upsert: false,
  });
  if (upload.error) return jsonError(500, "No se pudo guardar el archivo.");

  const { data: evidenceId, error } = await service.rpc("register_evidence", {
    p_token_hash: tokenHash,
    p_storage_path: path,
    p_original_filename: check.safeName,
    p_mime_type: check.mime,
    p_file_size: bytes.length,
    p_sha256: check.sha256,
  });
  if (error) {
    await service.storage.from("evidence").remove([path]);
    if (error.message?.includes("too many files")) return jsonError(422, `Puedes adjuntar hasta ${settings.maxFiles} archivos.`);
    if (error.message?.includes("upload window")) return jsonError(422, "El plazo para adjuntar archivos a este reporte terminó.");
    if (error.message?.includes("too large")) return jsonError(422, "El archivo supera el tamaño permitido.");
    return jsonError(500, "No se pudo registrar el archivo.");
  }

  // Inline scan when a scanner is configured; otherwise the file waits in
  // quarantine for /api/cron/scan.
  const verdict = await scanWithClamd(bytes, cfg.clamav);
  if (verdict === "clean" || verdict === "infected") {
    await service.rpc("set_evidence_scan", { p_evidence_id: evidenceId, p_status: verdict });
    if (verdict === "infected") await service.storage.from("evidence").remove([path]);
  }
  if (verdict === "infected") return jsonError(422, "El archivo no pasó el análisis de seguridad y fue descartado.");

  return jsonOk({ ok: true, name: check.safeName }, 201);
}
