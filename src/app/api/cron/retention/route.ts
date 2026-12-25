import { ConfigError, serverConfig } from "@/lib/env";
import { jsonError, jsonOk } from "@/lib/http";
import { createServiceClient } from "@/lib/supabase/server";
import { safeEqual } from "@/lib/tokens";

/** Scheduled: deletes reports resolved or closed longer than retention_closed_days, and their files. */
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

  const service = createServiceClient();
  const { data, error } = await service.rpc("purge_expired_reports");
  if (error) return jsonError(500, "purge failed");
  const paths = ((data ?? []) as { storage_path: string }[]).map((r) => r.storage_path);
  let failed = 0;
  for (let i = 0; i < paths.length; i += 100) {
    const batch = paths.slice(i, i + 100);
    const removed = await service.storage.from("evidence").remove(batch);
    if (removed.error) failed += batch.length;
  }
  // The rows are already gone, so a silent failure would leave orphan files.
  if (failed) {
    console.error("retention: evidence files not removed", { count: failed });
    return jsonError(500, "some files were not removed", { failedFiles: failed });
  }
  return jsonOk({ removedFiles: paths.length });
}
