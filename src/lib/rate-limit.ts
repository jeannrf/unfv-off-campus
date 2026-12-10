import "server-only";
import { createHmac } from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import { clientIp } from "./http";

export const LIMITS = {
  submit: { limit: 5, windowSeconds: 3600 },
  evidence: { limit: 30, windowSeconds: 3600 },
  tracking: { limit: 10, windowSeconds: 600 },
} as const;

/**
 * The limiter key is HMAC(secret + UTC date, ip): the database never sees an
 * IP, and keys cannot be linked across days.
 */
export function limiterKey(request: Request, secret: string, now = new Date()): string {
  const day = now.toISOString().slice(0, 10);
  return createHmac("sha256", `${secret}:${day}`).update(clientIp(request)).digest("hex");
}

export async function allow(
  service: SupabaseClient,
  bucket: keyof typeof LIMITS,
  key: string,
): Promise<boolean> {
  const { limit, windowSeconds } = LIMITS[bucket];
  const { data, error } = await service.rpc("rate_limit_hit", {
    p_bucket: bucket,
    p_key_hash: key,
    p_limit: limit,
    p_window_seconds: windowSeconds,
  });
  if (error) throw new Error("rate limiter unavailable");
  return data === true;
}
