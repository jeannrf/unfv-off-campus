import "server-only";

/**
 * Server configuration. Nothing here is ever sent to the browser except the
 * two NEXT_PUBLIC_* values, which are public by design (the anon key grants no
 * table access: see supabase/migrations/*_security.sql).
 */
export type ServerConfig = {
  supabaseUrl: string;
  supabaseAnonKey: string;
  serviceRoleKey: string;
  contactKey: Buffer; // 32 bytes, AES-256-GCM
  trackingPepper: string;
  rateLimitSecret: string;
  clamav: { host: string; port: number } | null;
  cronSecret: string | null;
};

export class ConfigError extends Error {
  constructor(public missing: string[]) {
    super(`Missing server configuration: ${missing.join(", ")}`);
  }
}

const REQUIRED = [
  "NEXT_PUBLIC_SUPABASE_URL",
  "NEXT_PUBLIC_SUPABASE_ANON_KEY",
  "SUPABASE_SERVICE_ROLE_KEY",
  "CONTACT_ENCRYPTION_KEY",
  "TRACKING_TOKEN_PEPPER",
  "RATE_LIMIT_SECRET",
] as const;

export function missingConfig(): string[] {
  return REQUIRED.filter((k) => !process.env[k] || process.env[k]!.trim() === "");
}

export function isConfigured(): boolean {
  return missingConfig().length === 0;
}

export function serverConfig(): ServerConfig {
  const missing = missingConfig();
  if (missing.length) throw new ConfigError(missing);

  const contactKey = Buffer.from(process.env.CONTACT_ENCRYPTION_KEY!, "base64");
  if (contactKey.length !== 32) throw new ConfigError(["CONTACT_ENCRYPTION_KEY (must be 32 bytes, base64)"]);
  if (process.env.TRACKING_TOKEN_PEPPER!.length < 32) throw new ConfigError(["TRACKING_TOKEN_PEPPER (min 32 chars)"]);
  if (process.env.RATE_LIMIT_SECRET!.length < 32) throw new ConfigError(["RATE_LIMIT_SECRET (min 32 chars)"]);

  const clamHost = process.env.CLAMAV_HOST?.trim();
  return {
    supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL!,
    supabaseAnonKey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    serviceRoleKey: process.env.SUPABASE_SERVICE_ROLE_KEY!,
    contactKey,
    trackingPepper: process.env.TRACKING_TOKEN_PEPPER!,
    rateLimitSecret: process.env.RATE_LIMIT_SECRET!,
    clamav: clamHost ? { host: clamHost, port: Number(process.env.CLAMAV_PORT ?? 3310) } : null,
    cronSecret: process.env.CRON_SECRET?.trim() || null,
  };
}

/**
 * Evidence uploads are offered only when they are switched on AND a malware
 * scanner exists: without one, files would stay quarantined and nobody on the
 * team could open them. Off by default.
 */
export function evidenceUploadsEnabled(): boolean {
  return process.env.EVIDENCE_UPLOADS_ENABLED?.trim() === "true" && !!process.env.CLAMAV_HOST?.trim();
}

/** Public values only; safe in the browser bundle. */
export function publicSupabaseConfig() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  return url && key ? { url, key } : null;
}
