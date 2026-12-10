import { ConfigError, serverConfig } from "@/lib/env";
import { jsonError, jsonOk } from "@/lib/http";
import { scanWithClamd } from "@/lib/scanner";
import { createServiceClient } from "@/lib/supabase/server";
import { safeEqual } from "@/lib/tokens";

export const maxDuration = 300;

/** Scheduled: scans quarantined evidence. Auth: Bearer CRON_SECRET. */
export async function GET(request: Request) {
  let cfg;
  try {
    cfg = serverConfig();
  } catch (e) {
    if (e instanceof ConfigError) return jsonError(503, "not configured");
    throw e;
  }
  const auth = request.headers.get("authorization") ?? "";
  if (!cfg.cronSecret || !safeEqual(auth, `Bearer ${cfg.cronSecret}`)) return jsonError(401, "unauthorized");
  if (!cfg.clamav) return jsonOk({ scanned: 0, note: "CLAMAV_HOST not configured; files stay quarantined" });

  const service = createServiceClient();
  const { data: pending, error } = await service.rpc("pending_evidence", { p_limit: 20 });
  if (error) return jsonError(500, "query failed");

  let scanned = 0;
  for (const item of (pending ?? []) as { id: string; storage_path: string }[]) {
    const file = await service.storage.from("evidence").download(item.storage_path);
    if (file.error) continue;
    const verdict = await scanWithClamd(Buffer.from(await file.data.arrayBuffer()), cfg.clamav);
    if (verdict === "clean" || verdict === "infected" || verdict === "error") {
      await service.rpc("set_evidence_scan", { p_evidence_id: item.id, p_status: verdict });
      if (verdict === "infected") await service.storage.from("evidence").remove([item.storage_path]);
      scanned++;
    }
  }
  return jsonOk({ scanned });
}
