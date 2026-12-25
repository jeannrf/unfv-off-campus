import type { Metadata } from "next";
import { ChevronDown } from "lucide-react";
import { PageTitle, Panel, fmtDate } from "@/components/admin-ui";
import { Callout } from "@/components/ui/field";
import { requireAdmin } from "@/lib/auth";
import type { AdminRole } from "@/lib/domain";
import { InviteForm, ProfileRow } from "./forms";

export const metadata: Metadata = { title: "Administradores" };

type AdminRow = { user_id: string; email: string; role: AdminRole; active: boolean; display_name: string | null; created_at: string; last_sign_in_at: string | null };

export default async function UsersPage() {
  const admin = await requireAdmin(["super_admin"]);
  const { data, error } = await admin.supabase.rpc("admin_list_admins");
  const rows = (data ?? []) as AdminRow[];
  const active = rows.filter((r) => r.active).length;

  return (
    <>
      <PageTitle title="Administradores" />
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[1fr_1.4fr]">
        <Panel title="Autorizar administrador">
          <InviteForm />
        </Panel>

        {error ? (
          <Panel><Callout tone="bad">No se pudo cargar la lista.</Callout></Panel>
        ) : (
          <>
            {/* Phones and tablets: folded behind «Ver todas». */}
            <Panel className="xl:hidden">
              <details className="group">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-3 rounded-xl [&::-webkit-details-marker]:hidden">
                  <AccountsHeading count={rows.length} active={active} />
                  <span className="flex shrink-0 items-center gap-1.5 rounded-full border-2 border-ink/15 px-3.5 py-1.5 text-sm font-semibold group-open:border-ember group-open:text-ember">
                    <span className="group-open:hidden">Ver todas</span>
                    <span className="hidden group-open:inline">Ocultar</span>
                    <ChevronDown className="size-4 transition-transform group-open:rotate-180" aria-hidden="true" />
                  </span>
                </summary>
                <AccountList rows={rows} selfId={admin.userId} idPrefix="m" className="mt-3 border-t border-crease" />
              </details>
            </Panel>

            {/* Desktop: always open, exactly as tall as the form beside it;
                the list scrolls inside when there are many accounts. */}
            <div className="relative hidden xl:block">
              <Panel className="absolute inset-0 flex flex-col">
                <AccountsHeading count={rows.length} active={active} />
                <AccountList rows={rows} selfId={admin.userId} idPrefix="d" className="-mr-3 mt-3 min-h-0 flex-1 overflow-y-auto border-t border-crease pr-3" />
              </Panel>
            </div>
          </>
        )}
      </div>
    </>
  );
}

function AccountsHeading({ count, active }: { count: number; active: number }) {
  return (
    <span className="block">
      <span className="block text-[1.15rem] font-bold">Cuentas</span>
      <span className="block text-sm text-ink-soft">
        {count} {count === 1 ? "cuenta" : "cuentas"} · {active} {active === 1 ? "activa" : "activas"}
      </span>
    </span>
  );
}

function AccountList({ rows, selfId, idPrefix, className }: { rows: AdminRow[]; selfId: string; idPrefix: string; className?: string }) {
  return (
    <ul className={`divide-y divide-crease ${className ?? ""}`}>
      {rows.map((r) => (
        <li key={r.user_id} className="py-4">
          <ProfileRow
            idPrefix={idPrefix}
            userId={r.user_id}
            email={r.email}
            displayName={r.display_name}
            role={r.role}
            active={r.active}
            isSelf={r.user_id === selfId}
            meta={`Alta ${fmtDate(r.created_at)} · ${r.last_sign_in_at ? `último acceso ${fmtDate(r.last_sign_in_at)}` : "nunca ingresó"}`}
          />
        </li>
      ))}
    </ul>
  );
}
