import { ConfigError, serverConfig } from "@/lib/env";
import { jsonError, jsonOk } from "@/lib/http";
import { createServiceClient } from "@/lib/supabase/server";
import { safeEqual } from "@/lib/tokens";

const MAX_ROUNDS = 20; // of up to 500 files
const BATCH = 100; // files per request to Storage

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
  let removedFiles = 0;
  // Each call returns the next pending files. They stay queued in the database
  // until Storage confirms, so whatever fails is tried again the next day.
  for (let round = 0; round < MAX_ROUNDS; round++) {
    const { data, error } = await service.rpc("purge_expired_reports");
    if (error) return jsonError(500, "purge failed", { removedFiles });
    const paths = ((data ?? []) as { storage_path: string }[]).map((r) => r.storage_path);
    if (!paths.length) break;
    for (let i = 0; i < paths.length; i += BATCH) {
      const batch = paths.slice(i, i + BATCH);
      const removed = await service.storage.from("evidence").remove(batch);
      const failed = removed.error ?? (await service.rpc("evidence_purged", { p_paths: batch })).error;
      if (failed) {
        const pendingFiles = paths.length - i;
        console.error("retention: evidence files still pending", { count: pendingFiles });
        return jsonError(500, "some files were not removed", { removedFiles, pendingFiles });
      }
      removedFiles += batch.length;
    }
  }
  return jsonOk({ removedFiles });
}
