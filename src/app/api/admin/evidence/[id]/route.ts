import { NextResponse } from "next/server";
import { jsonError } from "@/lib/http";
import { createServiceClient, createSessionClient } from "@/lib/supabase/server";

const VIEWABLE: Record<string, string> = { jpg: "image/jpeg", png: "image/png", webp: "image/webp", mp3: "audio/mpeg" };

/**
 * GET /api/admin/evidence/:id — redirects an authorised admin to a signed URL
 * valid for 60 seconds. The database checks role + Google session + clean scan status and
 * writes the audit row before any URL is minted.
 *
 * With ?view=1 the file itself is returned, for the viewer inside the panel.
 */
export async function GET(request: Request, ctx: RouteContext<"/api/admin/evidence/[id]">) {
  const { id } = await ctx.params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) return jsonError(400, "Identificador no válido.");

  // Only the signature of the session is checked here (no round trip): the
  // database function below checks the active profile, role and Google sign-in.
  const session = await createSessionClient();
  if (!session) return jsonError(503, "No disponible.");
  const { data: auth } = await session.auth.getClaims();
  if (!auth?.claims.sub) return jsonError(401, "No autorizado.");

  const { data: path, error } = await session.rpc("admin_authorize_evidence", { p_evidence_id: id });
  if (error || typeof path !== "string") {
    return jsonError(error?.code === "42501" ? 403 : 404, "No disponible.");
  }
  const bucket = createServiceClient().storage.from("evidence");

  if (new URL(request.url).searchParams.get("view") === "1") {
    const type = VIEWABLE[path.split(".").pop() ?? ""];
    if (!type) return jsonError(415, "Este archivo solo se puede descargar.");
    const file = await bucket.download(path).asStream(); // sent on as it arrives
    if (file.error) return jsonError(500, "No se pudo abrir el archivo.");
    return new Response(file.data, {
      headers: { "Content-Type": type, "Content-Disposition": "inline", "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff", "Cross-Origin-Resource-Policy": "same-origin" },
    });
  }

  const signed = await bucket.createSignedUrl(path, 60, { download: true });
  if (signed.error) return jsonError(500, "No se pudo generar el enlace.");
  return NextResponse.redirect(signed.data.signedUrl, { status: 303, headers: { "Cache-Control": "no-store" } });
}
