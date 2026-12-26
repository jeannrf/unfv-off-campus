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

export const DEFAULT_REVIEW_DAYS = 7;
export const DEFAULT_PAUSE_MESSAGE = "Por ahora no estamos recibiendo reportes. Vuelve a intentarlo más adelante.";

export type Intake = { open: boolean; message: string };

/**
 * Whether the public form receives reports. Throws when it cannot be read.
 * `quick` is for showing the page: it gives up after two seconds, where
 * sending a report may wait and retry.
 */
export async function intakeState(service: SupabaseClient, { quick = false } = {}): Promise<Intake> {
  const { data, error } = await service.from("app_settings").select("key, value").in("key", ["intake_open", "intake_message"])
    .retry(!quick).abortSignal(AbortSignal.timeout(quick ? 2_000 : 10_000));
  if (error) throw new Error("intake settings unavailable");
  const get = (k: string) => data?.find((r) => r.key === k)?.value as unknown;
  const message = get("intake_message");
  return {
    open: get("intake_open") !== false,
    message: (typeof message === "string" && message.trim()) || DEFAULT_PAUSE_MESSAGE,
  };
}

/** A report «En revisión» whose last news is older than this is late. */
export async function lateSince(supabase: SupabaseClient): Promise<{ days: number; before: string }> {
  const { data } = await supabase.from("app_settings").select("value").eq("key", "review_days").maybeSingle();
  const days = Number(data?.value) || DEFAULT_REVIEW_DAYS;
  return { days, before: new Date(Date.now() - days * 86_400_000).toISOString() };
}
