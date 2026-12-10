import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Wordmark } from "@/components/brand/wordmark";
import { getAdminState } from "@/lib/auth";
import { LoginFlow } from "./login-flow";

export const metadata: Metadata = { title: "Acceso administrativo", robots: { index: false, follow: false } };

export default async function AdminLoginPage({ searchParams }: PageProps<"/admin/login">) {
  const state = await getAdminState();
  const { error } = await searchParams;
  if (state.kind === "ok") redirect("/admin/dashboard");

  return (
    <div className="field-flat grid min-h-dvh place-items-center px-4 py-12">
      <main className="w-full max-w-md">
        <div className="mb-8 flex justify-center">
          <Wordmark />
        </div>
        <div className="note paper-plain note-long on-paper px-6 pt-9 pb-8 sm:px-9">
          <h1 className="text-[1.9rem] leading-tight font-extrabold">Acceso administrativo</h1>
          <p className="mt-2 mb-7 text-[0.97rem] text-ink-soft">Solo para administradores autorizados. Cada acceso queda registrado.</p>
          <LoginFlow error={typeof error === "string" ? error : undefined} />
        </div>
      </main>
    </div>
  );
}
