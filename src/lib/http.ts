import "server-only";
import { NextResponse } from "next/server";

export function jsonError(status: number, message: string, extra: Record<string, unknown> = {}) {
  return NextResponse.json({ error: message, ...extra }, { status, headers: { "Cache-Control": "no-store" } });
}

export function jsonOk(body: Record<string, unknown>, status = 200) {
  return NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });
}

/**
 * CSRF defence for the public JSON/multipart endpoints: browsers always send
 * Origin on cross-site POSTs, so we require it to match our own host. Requests
 * without Origin (curl, scripts) are rejected too: the public API is only for
 * our own pages.
 */
export function isSameOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return false;
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

/** Best-effort client IP. Only ever used as input to an HMAC, never stored. */
export function clientIp(request: Request): string {
  const fwd = request.headers.get("x-forwarded-for");
  if (fwd) return fwd.split(",")[0]!.trim();
  return request.headers.get("x-real-ip") ?? "unknown";
}

export const NOT_CONFIGURED =
  "OFF CAMPUS todavía no está conectado a su base de datos. Tu reporte no se envió. Intenta más tarde.";
