import { NextResponse, type NextRequest } from "next/server";
import { getAdminState } from "@/lib/auth";
import { createSessionClient } from "@/lib/supabase/server";

/**
 * GET /admin/auth/callback?code=…
 * Google sends the admin back here through Supabase. The PKCE code is
 * exchanged server-side for the session cookie, and the database decides
 * whether this account is an active admin. Anyone else is signed out at once.
 */
export async function GET(request: NextRequest) {
  const login = (reason: string) => NextResponse.redirect(new URL(`/admin/login?error=${reason}`, request.url));

  // Supabase reports refusals (e.g. an e-mail that was never authorized while
  // public sign-ups are off) as ?error=…; the text is not echoed back.
  if (request.nextUrl.searchParams.has("error")) return login("not_authorized");

  const code = request.nextUrl.searchParams.get("code");
  const supabase = await createSessionClient();
  if (!code || !supabase) return login("failed");

  const { error } = await supabase.auth.exchangeCodeForSession(code);
  if (error) return login("failed");

  const state = await getAdminState();
  if (state.kind === "ok") return NextResponse.redirect(new URL("/admin/dashboard", request.url));

  await supabase.auth.signOut();
  return login(state.kind === "inactive" ? "inactive" : "not_authorized");
}
