import type { Metadata } from "next";
import Link from "next/link";
import { PageTitle } from "@/components/admin-ui";
import { TableScroll } from "@/components/table-scroll";
import { ButtonLink } from "@/components/ui/button";
import { Callout } from "@/components/ui/field";
import { requireAdmin } from "@/lib/auth";

export const metadata: Metadata = { title: "Historial de cambios" };

const PAGE = 50;

// "10 dic, 11:28" — short enough to keep the table narrow on a phone.
const shortDate = (iso: string) =>
  new Date(iso).toLocaleString("es-PE", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", hour12: false, timeZone: "America/Lima" }).replace(".", "");
const LABELS: Record<string, string> = {
  "report.view": "Abrió un testimonio",
  "contact.view": "Vio datos de contacto",
  "evidence.download": "Descargó una evidencia",
  "report.status_change": "Cambió un estado",
  "report.referral": "Derivó un caso",
  "report.note": "Añadió una nota",
  "tracking.revoke": "Revocó un código de seguimiento",
  "admin.create": "Creó un administrador",
  "admin.update": "Modificó un administrador",
  "admin.bootstrap": "Alta inicial del superadministrador",
  "settings.update": "Cambió la configuración",
  "retention.purge": "Eliminación por plazo de conservación",
};

type Row = { id: string; admin_id: string | null; report_id: string | null; action: string; metadata: Record<string, unknown>; created_at: string };

export default async function AuditPage({ searchParams }: PageProps<"/admin/audit">) {
  const admin = await requireAdmin(["super_admin"]);
  const sp = await searchParams;
  const page = Math.max(1, Number(Array.isArray(sp.page) ? sp.page[0] : sp.page) || 1);

  const [{ data, error, count }, { data: admins }] = await Promise.all([
    admin.supabase.from("access_audit").select("id, admin_id, report_id, action, metadata, created_at", { count: "exact" })
      .order("created_at", { ascending: false }).range((page - 1) * PAGE, page * PAGE - 1),
    admin.supabase.rpc("admin_list_admins"),
  ]);
  const names = new Map(((admins ?? []) as { user_id: string; email: string; display_name: string | null }[]).map((a) => [a.user_id, a.display_name ?? a.email]));
  const who = (r: Row) => (r.admin_id ? names.get(r.admin_id) ?? "Cuenta eliminada" : "Sistema");
  const rows = (data ?? []) as Row[];
  const pages = Math.max(1, Math.ceil((count ?? 0) / PAGE));

  return (
    <>
      <PageTitle title="Historial de cambios">
        <p className="max-w-md text-sm text-ink-soft">Quién hizo qué y cuándo. Nadie puede editar ni borrar estas entradas.</p>
      </PageTitle>
      {error ? (
        <Callout tone="bad">No se pudo cargar el registro.</Callout>
      ) : rows.length === 0 ? (
        <p className="text-ink-soft">Sin actividad registrada.</p>
      ) : (
        <>
        {/* Phones: one row per entry, no sideways scrolling. */}
        <ul className="divide-y divide-crease rounded-2xl border-2 border-crease bg-paper sm:hidden">
          {rows.map((r) => (
            <li key={r.id} className="flex items-center gap-3 px-4 py-2.5">
              <div className="min-w-0 flex-1">
                <p className="font-semibold">{LABELS[r.action] ?? r.action}</p>
                <p className="text-sm break-words text-ink-soft"><span className="tabular">{shortDate(r.created_at)}</span> · {who(r)}</p>
              </div>
              {r.report_id && (
                <Link href={`/admin/reports/${r.report_id}`} className="-mr-2 inline-flex min-h-11 shrink-0 items-center px-2 font-semibold text-ember">Abrir<span className="sr-only"> reporte</span></Link>
              )}
            </li>
          ))}
        </ul>
        <TableScroll label="Historial de cambios" className="hidden sm:block">
          <table className="w-full min-w-[32rem] text-left text-[0.93rem]">
            <thead className="bg-paper-2 text-sm text-ink-soft">
              <tr>{["Cuándo", "Quién", "Qué hizo", ""].map((h, i) => <th key={i} scope="col" className="px-4 py-3 font-semibold">{h || <span className="sr-only">Reporte</span>}</th>)}</tr>
            </thead>
            <tbody className="divide-y divide-crease bg-paper">
              {rows.map((r) => (
                <tr key={r.id} className="align-top">
                  <td className="tabular px-4 py-3 whitespace-nowrap">{shortDate(r.created_at)}</td>
                  <td className="max-w-[14rem] truncate px-4 py-3" title={r.admin_id ? names.get(r.admin_id) : undefined}>
                    {who(r)}
                  </td>
                  <td className="px-4 py-3">{LABELS[r.action] ?? r.action}</td>
                  <td className="px-4 py-3">{r.report_id ? <Link href={`/admin/reports/${r.report_id}`} className="-my-2 inline-flex min-h-9 items-center font-semibold text-ember pointer-coarse:min-h-11">Abrir</Link> : null}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </TableScroll>
        </>
      )}
      {pages > 1 && (
        <nav aria-label="Paginación" className="mt-6 flex items-center justify-between">
          {page > 1 ? <ButtonLink href={`/admin/audit?page=${page - 1}`} variant="outline" size="sm">Anterior</ButtonLink> : <span />}
          <span className="tabular text-sm text-ink-soft">Página {page} de {pages}</span>
          {page < pages ? <ButtonLink href={`/admin/audit?page=${page + 1}`} variant="outline" size="sm">Siguiente</ButtonLink> : <span />}
        </nav>
      )}
    </>
  );
}
