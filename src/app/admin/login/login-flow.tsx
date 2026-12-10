"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Callout } from "@/components/ui/field";
import { createBrowserSupabase } from "@/lib/supabase/browser";

const ERRORS: Record<string, string> = {
  not_authorized: "No pudimos darte acceso con esa cuenta.",
  inactive: "No pudimos darte acceso con esa cuenta.",
  failed: "No se pudo completar el inicio de sesión. Inténtalo nuevamente.",
};

function GoogleMark() {
  return (
    <svg viewBox="0 0 48 48" className="size-5" aria-hidden="true">
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
      <path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
    </svg>
  );
}

export function LoginFlow({ error }: { error?: string }) {
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState(error ? ERRORS[error] ?? ERRORS.failed : "");

  async function signIn() {
    const supabase = createBrowserSupabase();
    if (!supabase) {
      setMessage("La plataforma todavía no está conectada a Supabase.");
      return;
    }
    setPending(true);
    setMessage("");
    const { error: oauthError } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${window.location.origin}/admin/auth/callback`,
        queryParams: { prompt: "select_account" },
      },
    });
    // On success the browser is already navigating to Google.
    if (oauthError) {
      setPending(false);
      setMessage(ERRORS.failed);
    }
  }

  return (
    <div className="space-y-4">
      {message && (
        <Callout tone="bad" className="text-sm">
          <span role="alert">{message}</span>
        </Callout>
      )}
      <Button type="button" variant="outline" size="lg" className="w-full" loading={pending} onClick={signIn}>
        {!pending && <GoogleMark />}
        Entrar con Google
      </Button>
      <p className="text-sm text-ink-soft">
        Acceso exclusivo para el equipo de OFF CAMPUS.
      </p>
    </div>
  );
}
