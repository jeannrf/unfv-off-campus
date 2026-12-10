import { ConfigError, serverConfig } from "@/lib/env";
import { isSameOrigin, jsonError, jsonOk } from "@/lib/http";
import { allow, limiterKey } from "@/lib/rate-limit";
import { createServiceClient } from "@/lib/supabase/server";
import { hashTrackingCode, normalizeTrackingCode } from "@/lib/tokens";
import { trackingSchema } from "@/lib/validation";

const NOT_FOUND = "No encontramos un reporte con ese código, o el código ya no está vigente.";

/** POST /api/tracking — status only. Never testimony, evidence or contacts. */
export async function POST(request: Request) {
  if (!isSameOrigin(request)) return jsonError(403, "Origen no permitido.");
  let cfg;
  try {
    cfg = serverConfig();
  } catch (e) {
    if (e instanceof ConfigError) {
      return jsonError(503, "El seguimiento aún no está conectado a la base de datos.", { code: "not_configured" });
    }
    throw e;
  }

  const parsed = trackingSchema.safeParse(await request.json().catch(() => null));
  const code = parsed.success ? normalizeTrackingCode(parsed.data.code) : null;

  const service = createServiceClient();
  try {
    // Count the attempt before validating the format, so guessing is throttled.
    if (!(await allow(service, "tracking", limiterKey(request, cfg.rateLimitSecret)))) {
      return jsonError(429, "Demasiados intentos. Espera unos minutos.");
    }
  } catch {
    return jsonError(503, "El servicio no está disponible en este momento.");
  }
  if (!code) return jsonError(404, NOT_FOUND);

  const { data, error } = await service.rpc("tracking_status", {
    p_token_hash: hashTrackingCode(code, cfg.trackingPepper),
  });
  if (error) return jsonError(500, "No pudimos consultar el estado. Inténtalo nuevamente.");
  if (!data) return jsonError(404, NOT_FOUND);
  return jsonOk({ report: data });
}
