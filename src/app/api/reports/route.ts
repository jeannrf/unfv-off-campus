import { ConfigError, serverConfig } from "@/lib/env";
import { NOT_CONFIGURED, isSameOrigin, jsonError, jsonOk } from "@/lib/http";
import { allow, limiterKey } from "@/lib/rate-limit";
import { intakeState } from "@/lib/settings";
import { createServiceClient } from "@/lib/supabase/server";
import { encryptContact, generateReference, generateTrackingCode, hashTrackingCode } from "@/lib/tokens";
import { fieldErrors, reportSchema } from "@/lib/validation";

const MAX_BODY = 64 * 1024;

/** GET — answers nothing; the form calls it early to wake the function up. */
export function GET() {
  return new Response(null, { status: 204 });
}

/** POST /api/reports — receives a report. Returns the private code ONCE. */
export async function POST(request: Request) {
  if (!isSameOrigin(request)) return jsonError(403, "Origen no permitido.");

  let cfg;
  try {
    cfg = serverConfig();
  } catch (e) {
    if (e instanceof ConfigError) return jsonError(503, NOT_CONFIGURED, { code: "not_configured" });
    throw e;
  }

  const raw = await request.text();
  if (raw.length > MAX_BODY) return jsonError(413, "El reporte es demasiado largo.");
  let body: unknown;
  try {
    body = JSON.parse(raw);
  } catch {
    return jsonError(400, "Formato no válido.");
  }

  const parsed = reportSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(422, "Revisa los campos marcados.", { fields: fieldErrors(parsed.error) });
  }
  const data = parsed.data;

  const service = createServiceClient();
  try {
    // Someone may have opened the form before the pause.
    if (!(await intakeState(service)).open) {
      return jsonError(503, "La recepción de reportes está en pausa. Tu reporte no se envió. Si quieres conservar lo que escribiste, cópialo antes de salir.", { code: "paused" });
    }
    if (!(await allow(service, "submit", limiterKey(request, cfg.rateLimitSecret)))) {
      return jsonError(429, "Recibimos varios reportes desde esta conexión. Espera un momento e inténtalo otra vez.");
    }
  } catch {
    return jsonError(503, "El servicio no está disponible en este momento. Tu reporte no se envió.");
  }

  const contact =
    data.submissionType === "confidential" && data.contact
      ? { type: data.contact.type, cipher: encryptContact(data.contact.value, cfg.contactKey) }
      : null;

  // Retry only when the reference or the code is already taken (very unlikely).
  for (let attempt = 0; attempt < 3; attempt++) {
    const reference = generateReference();
    const code = generateTrackingCode();
    const { error } = await service.rpc("submit_report", {
      p_reference: reference,
      p_category: data.category,
      p_description: data.description,
      p_faculty: null, // no longer asked; kept for older reports,
      p_location: data.location ?? null,
      p_incident_date: data.incidentDate ?? null,
      p_involved_parties: null,
      p_submission_type: data.submissionType,
      p_token_hash: hashTrackingCode(code, cfg.trackingPepper),
      p_contact_type: contact?.type ?? null,
      p_contact_cipher: contact?.cipher ?? null,
      p_category_detail: data.category === "other" ? (data.categoryDetail ?? null) : null,
    });
    if (!error) {
      return jsonOk({ reference, trackingCode: code }, 201);
    }
    if (error.code !== "23505") {
      // Log the code only, never the payload.
      console.error("submit_report failed", { code: error.code });
      return jsonError(500, "No pudimos guardar tu reporte. Inténtalo nuevamente.");
    }
  }
  return jsonError(500, "No pudimos guardar tu reporte. Inténtalo nuevamente.");
}
