import "server-only";
import { createServerClient } from "@supabase/ssr";
import { createClient as createPlainClient, type SupabaseClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { publicSupabaseConfig, serverConfig } from "@/lib/env";

/** Supabase client bound to the visitor's session cookies (admin panel). */
export async function createSessionClient(): Promise<SupabaseClient | null> {
  const cfg = publicSupabaseConfig();
  if (!cfg) return null;
  const store = await cookies();
  return createServerClient(cfg.url, cfg.key, {
    cookies: {
      getAll: () => store.getAll(),
      setAll: (list) => {
        try {
          for (const { name, value, options } of list) store.set(name, value, options);
        } catch {
          // Called from a Server Component: the proxy refreshes the session.
        }
      },
    },
  });
}

/**
 * service_role client. SERVER ONLY. Bypasses RLS, so it is used exclusively to
 * call the server-only functions after the route handler has validated input
 * and applied rate limits, and to sign Storage URLs after the database
 * authorised the admin.
 */
export function createServiceClient(): SupabaseClient {
  const cfg = serverConfig();
  return createPlainClient(cfg.supabaseUrl, cfg.serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
