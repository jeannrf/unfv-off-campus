import { NextResponse } from "next/server";
import { getAdminState } from "@/lib/auth";
import { jsonError } from "@/lib/http";
import { createServiceClient } from "@/lib/supabase/server";

/**
 * GET /api/admin/evidence/:id — redirects an authorised admin to a signed URL
 * valid for 60 seconds. The database checks role + Google session + clean scan status and
 * writes the audit row before any URL is minted.
 */
export async function GET(_request: Request, ctx: RouteContext<"/api/admin/evidence/[id]">) {
  const { id } = await ctx.params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) return jsonError(400, "Identificador no válido.");

  const state = await getAdminState();
  if (state.kind !== "ok") return jsonError(401, "No autorizado.");

  const { data: path, error } = await state.session.supabase.rpc("admin_authorize_evidence", { p_evidence_id: id });
  if (error || typeof path !== "string") {
    return jsonError(error?.code === "42501" ? 403 : 404, "No disponible.");
  }
  const signed = await createServiceClient().storage.from("evidence").createSignedUrl(path, 60, { download: true });
  if (signed.error) return jsonError(500, "No se pudo generar el enlace.");
  return NextResponse.redirect(signed.data.signedUrl, { status: 303, headers: { "Cache-Control": "no-store" } });
}
