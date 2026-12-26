import "server-only";
import { redirect } from "next/navigation";
import { cache } from "react";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { AdminRole } from "./domain";
import { createSessionClient } from "./supabase/server";

export type AdminSession = {
  supabase: SupabaseClient;
  userId: string;
  email: string | null;
  role: AdminRole;
  displayName: string | null;
};

type WhoAmI = { user_id: string; role: AdminRole; active: boolean; display_name: string | null; oauth: boolean } | null;

export type AdminState =
  | { kind: "unconfigured" }
  | { kind: "anonymous" }
  | { kind: "not_admin" }
  | { kind: "inactive" }
  | { kind: "needs_google" }
  | { kind: "ok"; session: AdminSession };

/**
 * Resolves the admin state from the server. The session JWT is verified with
 * getClaims (the project signs with an asymmetric key, so this is a local
 * signature check, no round trip), and role/active/Google sign-in come from
 * the database, never from the client. Postgres re-checks all of it on every
 * query anyway.
 *
 * cache(): the panel layout and the page share one lookup per request.
 */
export const getAdminState = cache(async (): Promise<AdminState> => {
  const supabase = await createSessionClient();
  if (!supabase) return { kind: "unconfigured" };

  const { data: claimsData, error: claimsError } = await supabase.auth.getClaims();
  const claims = claimsError ? null : claimsData?.claims;
  if (!claims?.sub) return { kind: "anonymous" };
  const user = { id: claims.sub, email: typeof claims.email === "string" ? claims.email : null };

  const { data, error } = await supabase.rpc("admin_whoami");
  const me = (error ? null : data) as WhoAmI;
  if (!me) return { kind: "not_admin" };
  if (!me.active) return { kind: "inactive" };

  // Signed in some other way (e.g. an old password): the database grants
  // nothing to such a session, so ask for Google again.
  if (!me.oauth) return { kind: "needs_google" };
  return {
    kind: "ok",
    session: { supabase, userId: user.id, email: user.email, role: me.role, displayName: me.display_name },
  };
});

/** Use at the top of every admin page and server action. */
export async function requireAdmin(roles?: AdminRole[]): Promise<AdminSession> {
  const state = await getAdminState();
  if (state.kind !== "ok") redirect("/admin/login");
  if (roles && !roles.includes(state.session.role)) redirect("/admin/dashboard?denied=1");
  return state.session;
}

/** Same checks for server actions, returning instead of redirecting. */
export async function adminForAction(roles?: AdminRole[]): Promise<AdminSession | null> {
  const state = await getAdminState();
  if (state.kind !== "ok") return null;
  if (roles && !roles.includes(state.session.role)) return null;
  return state.session;
}

/** Maps Postgres/PostgREST errors from admin functions to Spanish messages. */
export function adminErrorMessage(error: { code?: string; message?: string } | null): string {
  if (!error) return "Ocurrió un error inesperado.";
  if (error.code === "42501") {
    if (error.message?.includes("own profile")) return "No puedes modificar tu propio perfil.";
    if (error.message?.includes("transition")) return "El estado ya había cambiado. Recarga la página para ver el actual.";
    if (error.message?.includes("quarantined")) return "El archivo no está disponible.";
    return "No tienes permiso para esta acción.";
  }
  if (error.code === "P0002") return "No se encontró el registro.";
  if (error.code === "22023") return "Los datos enviados no son válidos.";
  if (error.code === "23505") return "Ese registro ya existe.";
  return "No se pudo completar la acción.";
}
