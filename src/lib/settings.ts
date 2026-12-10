import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";

export type EvidenceSettings = { maxFiles: number; maxMb: number; windowMinutes: number };

export async function evidenceSettings(service: SupabaseClient): Promise<EvidenceSettings> {
  const { data } = await service
    .from("app_settings")
    .select("key, value")
    .in("key", ["evidence_max_files", "evidence_max_mb", "evidence_upload_window_minutes"]);
  const get = (k: string, d: number) => Number(data?.find((r) => r.key === k)?.value ?? d);
  return {
    maxFiles: get("evidence_max_files", 5),
    // Vercel Functions cap request bodies at 4.5 MB; never allow more than 4.
    maxMb: Math.min(get("evidence_max_mb", 4), 4),
    windowMinutes: get("evidence_upload_window_minutes", 60),
  };
}
