import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { PageTitle } from "@/components/admin-ui";
import { TableScroll } from "@/components/table-scroll";
import { ButtonLink } from "@/components/ui/button";
import { Callout } from "@/components/ui/field";
import { requireAdmin } from "@/lib/auth";
import { statusLabel } from "@/lib/domain";

export const metadata: Metadata = { title: "Historial de cambios" };

const PAGE = 50;

// "10 dic, 11:28" — short enough for a phone; the year only when it is not this one.
const limaYear = (d: Date) => d.toLocaleDateString("en-US", { year: "numeric", timeZone: "America/Lima" });
const shortDate = (iso: string) => {
  const d = new Date(iso);
  return d.toLocaleString("es-PE", {
    day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", hour12: false, timeZone: "America/Lima",
    ...(limaYear(d) === limaYear(new Date()) ? {} : { year: "numeric" }),
  }).replace(".", "");
};
const LABELS: Record<string, string> = {
  "report.view": "Entró a un reporte",
  "contact.view": "Vio datos de contacto",
  "evidence.download": "Abrió una evidencia",
  "report.status_change": "Cambió un estado",
  "report.referral": "Derivó un caso",
  "report.note": "Envió un mensaje",
  "tracking.revoke": "Revocó un código de seguimiento",
  "admin.create": "Creó un administrador",
  "admin.update": "Modificó un administrador",
  "admin.bootstrap": "Alta inicial del superadministrador",
  "settings.update": "Cambió la configuración",
  "retention.purge": "Eliminación por plazo de conservación",
};

type Row = { id: string; admin_id: string | null; report_id: string | null; action: string; metadata: Record<string, unknown>; created_at: string; reports: { reference: string } | null };
type Entry = Row & { times: number; viewed?: boolean };

function settingText({ key, from, to }: Record<string, unknown>) {
  if (key === "intake_open") {
    if (from === to) return "Cambió el mensaje de recepción";
    return to ? "Abrió la recepción de reportes" : "Pausó la recepción de reportes";
  }
  if (key === "review_days") return `Cambió el plazo de atención a ${to} ${to === 1 ? "día" : "días"}`;
  if (key === "retention_closed_days") return `Cambió la conservación a ${to} días`;
  return null;
}

function what(r: Entry) {
  const to = r.metadata?.to;
  const setting = r.action === "settings.update" ? settingText(r.metadata) : null;
  const text = setting ?? (r.action === "report.status_change" && typeof to === "string" ? `Cambió el estado a «${statusLabel(to)}»` : LABELS[r.action] ?? r.action);
  if (r.viewed) return `${text} y vio el reporte`;
  return r.times > 1 ? `${text} (${r.times} veces)` : text;
}

/** Actions that reload the report page, which records one more "report.view". */
const RELOADS = new Set(["report.status_change", "report.note", "tracking.revoke"]);

/** Views further apart than this are separate visits. */
const VISIT_GAP = 10 * 60_000;

/**
 * Display only; every row stays in the database. The view that the page reload
 * records right after an action is told in the same line as that action, and
 * views of the same report by the same person within a few minutes are joined.
 * `rows` come newest first.
 */
function tidy(rows: Row[]): Entry[] {
  const out: Entry[] = [];
  let lastView = 0; // when the oldest view joined so far happened
  let viewed = false; // the next (older) row is an action followed by a view
  rows.forEach((r, i) => {
    const at = Date.parse(r.created_at);
    if (r.action === "report.view" && r.report_id) {
      const same = (o?: Row) => o?.admin_id === r.admin_id && o?.report_id === r.report_id;
      const before = rows[i + 1];
      if (before && same(before) && RELOADS.has(before.action) && at - Date.parse(before.created_at) < 10_000) {
        viewed = true;
        return;
      }
      const last = out.at(-1);
      const joins = last?.action === "report.view" && same(last) && lastView - at < VISIT_GAP;
      lastView = at;
      if (last && joins) {
        last.times += 1;
        return;
      }
    }
    out.push({ ...r, times: 1, viewed });
    viewed = false;
  });
  return out;
}

export default async function AuditPage({ searchParams }: PageProps<"/admin/audit">) {
  const admin = await requireAdmin(["super_admin"]);
  const sp = await searchParams;
  const page = Math.max(1, Math.floor(Number(Array.isArray(sp.page) ? sp.page[0] : sp.page)) || 1);

  const [{ data, error, count }, { data: admins, error: adminsError }] = await Promise.all([
    admin.supabase.from("access_audit").select("id, admin_id, report_id, action, metadata, created_at, reports(reference)", { count: "exact" })
      .order("created_at", { ascending: false }).range((page - 1) * PAGE, page * PAGE - 1),
    admin.supabase.rpc("admin_list_admins"),
  ]);
  const names = new Map(((admins ?? []) as { user_id: string; email: string; display_name: string | null }[]).map((a) => [a.user_id, a.display_name ?? a.email]));
  const who = (r: Row) => (r.admin_id ? names.get(r.admin_id) ?? (adminsError ? "Administrador" : "Cuenta eliminada") : "Sistema");
  const found = (data ?? []) as unknown as Row[];
  if (page > 1 && (error ? error.code === "PGRST103" : found.length === 0)) redirect("/admin/audit");
  const rows = tidy(found);
  const pages = Math.max(1, Math.ceil((count ?? 0) / PAGE));

  return (
    <>
      <PageTitle title="Historial de cambios" className="mb-4 gap-y-1">
        <p className="max-w-md text-sm text-ink-soft">Quién hizo qué y cuándo.</p>
      </PageTitle>
      {error ? (
        <Callout tone="bad">No se pudo cargar el historial.</Callout>
      ) : rows.length === 0 ? (
        <p className="text-ink-soft">Sin actividad registrada.</p>
      ) : (
        <>
        {/* Phones: one row per entry, no sideways scrolling. */}
        <ul className="divide-y divide-crease rounded-2xl border-2 border-crease bg-paper sm:hidden">
          {rows.map((r) => (
            <li key={r.id} className="flex items-center gap-3 px-4 py-2.5">
              <div className="min-w-0 flex-1">
                <p className="font-semibold">{what(r)}</p>
                <p className="text-sm break-words text-ink-soft"><span className="tabular">{shortDate(r.created_at)}</span> · {who(r)}</p>
              </div>
              {r.report_id && (
                <Link href={`/admin/reports/${r.report_id}`} className="-mr-2 inline-flex min-h-11 shrink-0 items-center px-2 font-semibold text-ember"><span className="sr-only">Ver reporte </span>{r.reports?.reference ?? "Ver"}</Link>
              )}
            </li>
          ))}
        </ul>
        <TableScroll label="Historial de cambios" className="hidden sm:block">
          <table className="w-full min-w-[32rem] text-left text-[0.93rem]">
            <thead className="bg-paper-2 text-sm text-ink-soft">
              <tr>{["Cuándo", "Quién", "Qué hizo", "Reporte"].map((h, i) => <th key={i} scope="col" className="px-4 py-3 font-semibold">{h}</th>)}</tr>
            </thead>
            <tbody className="divide-y divide-crease bg-paper">
              {rows.map((r) => (
                <tr key={r.id} className="align-top">
                  <td className="tabular px-4 py-3 whitespace-nowrap">{shortDate(r.created_at)}</td>
                  <td className="max-w-[14rem] truncate px-4 py-3" title={r.admin_id ? names.get(r.admin_id) : undefined}>
                    {who(r)}
                  </td>
                  <td className="px-4 py-3">{what(r)}</td>
                  <td className="px-4 py-3">{r.report_id ? <Link href={`/admin/reports/${r.report_id}`} className="-my-2 inline-flex min-h-9 items-center font-semibold text-ember pointer-coarse:min-h-11"><span className="sr-only">Ver reporte </span>{r.reports?.reference ?? "Ver"}</Link> : null}</td>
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
