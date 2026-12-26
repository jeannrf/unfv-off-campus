import type { Metadata } from "next";
import { requireAdmin } from "@/lib/auth";
import { signOutAction } from "../actions";
import { AdminNav } from "./nav";

export const metadata: Metadata = { robots: { index: false, follow: false } };

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const admin = await requireAdmin();
  return (
    <div className="min-h-dvh bg-paper text-ink lg:grid lg:grid-cols-[16rem_1fr]">
      <aside className="field-flat sticky top-0 z-30 text-white shadow-[0_10px_30px_-18px_rgb(60_15_0/0.7)] lg:h-dvh lg:shadow-none">
        <AdminNav
          role={admin.role}
          who={admin.displayName ?? admin.email ?? ""}
          signOut={
            <form action={signOutAction}>
              <button className="rounded-full border-2 border-white/80 px-4 py-1.5 font-semibold pointer-coarse:min-h-11 hover:bg-white hover:text-ember">Cerrar sesión</button>
            </form>
          }
        />
      </aside>
      <div className="min-w-0">
        <main id="contenido" className="on-paper mx-auto max-w-6xl px-4 py-7 sm:px-8 sm:py-10">{children}</main>
      </div>
    </div>
  );
}
