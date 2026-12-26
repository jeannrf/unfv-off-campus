import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { TableScroll } from "@/components/table-scroll";
import { ReportFilters, type Filters } from "./filters";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { LateBadge, PageTitle, StatusBadge, fmtDate } from "@/components/admin-ui";
import { ButtonLink } from "@/components/ui/button";
import { Callout } from "@/components/ui/field";
import { requireAdmin } from "@/lib/auth";
import { isRealDate } from "@/lib/date-text";
import { lateSince } from "@/lib/settings";
import { CATEGORIES, CATEGORY_VALUES, CONTACT_FILTERS, LATE_FILTER, OPEN_CATEGORIES, STATUS_VALUES, categoryLabel, contactLabel } from "@/lib/domain";

export const metadata: Metadata = { title: "Reportes" };

const PAGE_SIZE = 25;

type Row = {
  id: string; reference: string; category: string; status: string;
  submission_type: string; created_at: string; updated_at: string;
};

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

export default async function ReportsPage({ searchParams }: PageProps<"/admin/reports">) {
  const admin = await requireAdmin();
  const sp = await searchParams;
  // Every filter value is checked against an allow-list or format before use;
  // anything else counts as "no filter".
  const oneOf = (v: string, allowed: readonly string[]) => (allowed.includes(v) ? v : "");
  const date = (v: string) => (/^\d{4}-\d{2}-\d{2}$/.test(v) && isRealDate(v) ? v : "");
  const filters: Filters = {
    q: one(sp.q).trim().toUpperCase().slice(0, 12),
    status: oneOf(one(sp.status), [...STATUS_VALUES, LATE_FILTER]),
    category: oneOf(one(sp.category), CATEGORY_VALUES),
    type: oneOf(one(sp.type), CONTACT_FILTERS.map((c) => c.value)),
    from: date(one(sp.from)),
    to: date(one(sp.to)),
  };
  const f = { ...filters, page: Math.max(1, Math.floor(Number(one(sp.page))) || 1) };

  const late = await lateSince(admin.supabase);
  const isLate = (r: Row) => r.status === "UNDER_REVIEW" && Date.parse(r.updated_at) < Date.parse(late.before);

  let query = admin.supabase
    .from("reports")
    .select("id, reference, category, status, submission_type, created_at, updated_at", { count: "exact" })
    .order("created_at", { ascending: false })
    .range((f.page - 1) * PAGE_SIZE, f.page * PAGE_SIZE - 1);

  // Typed as people read it: with or without the dash, O for 0, I or L for 1.
  // The code itself never has an O, so a leading "OC" is always the prefix.
  const code = f.q.replace(/[^0-9A-Z]/g, "").replace(/^(OC|O$)/, "").replace(/O/g, "0").replace(/[IL]/g, "1");
  const unfinished = /^O?C?-?$/.test(f.q); // empty, or only the start of "OC-"
  if (code.length > 6 || (!code && !unfinished)) query = query.in("id", []); // cannot be a code: no results
  else if (code) query = query.ilike("reference", `OC-%${code}%`);
  if (f.status === LATE_FILTER) query = query.eq("status", "UNDER_REVIEW").lt("updated_at", late.before);
  else if (f.status) query = query.eq("status", f.status);
  if (f.category) query = query.eq("category", f.category);
  if (f.type) query = query.eq("submission_type", f.type);
  if (f.from) query = query.gte("created_at", `${f.from}T00:00:00-05:00`);
  if (f.to) query = query.lt("created_at", new Date(Date.parse(`${f.to}T00:00:00-05:00`) + 86_400_000).toISOString());

  // Same categories as the report form, plus a retired one only while some
  // older report still has it.
  const retired = CATEGORIES.filter((c) => "retired" in c);
  const [{ data, count, error }, ...older] = await Promise.all([
    query,
    ...retired.map((c) => admin.supabase.from("reports").select("id").eq("category", c.value).limit(1)),
  ]);
  const inUse = retired.filter((c, i) => older[i].data?.length || c.value === f.category);
  const categories = [...OPEN_CATEGORIES, ...inUse].map(({ value, label }) => ({ value, label }));

  const rows = (data ?? []) as Row[];
  const total = count ?? 0;
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const activeFilters = Object.values(filters).filter(Boolean).length;
  const hasFilters = activeFilters > 0;

  const pageHref = (p: number) => {
    const params = new URLSearchParams();
    for (const [k, v] of Object.entries(f)) if (k !== "page" && v) params.set(k, String(v));
    params.set("page", String(p));
    return `/admin/reports?${params}`;
  };

  // The list got shorter (someone attended them): go back to where there are rows.
  if (f.page > 1 && (error ? error.code === "PGRST103" : rows.length === 0)) redirect(pageHref(1));

  return (
    <>
      <PageTitle title="Reportes">
        <p role="status" className="text-ink-soft tabular">{total.toLocaleString("es-PE")} {total === 1 ? "resultado" : "resultados"}</p>
      </PageTitle>

      <ReportFilters applied={filters} active={activeFilters} categories={categories} />

      {error ? (
        <Callout tone="bad" className="mt-6">No se pudieron cargar los reportes.</Callout>
      ) : rows.length === 0 ? (
        <p className="mt-10 text-center text-ink-soft">{hasFilters ? "Ningún reporte coincide con los filtros." : "Aún no hay reportes."}</p>
      ) : (
        <>
        {/* Phones and tablets: one card per report, no sideways scrolling. */}
        <ul className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:hidden">
          {rows.map((r) => (
            <li key={r.id}>
              <Link
                href={`/admin/reports/${r.id}`}
                className="block rounded-2xl border-2 border-crease bg-paper p-4 text-ink no-underline active:bg-paper-2"
              >
                <div className="flex items-center justify-between gap-3">
                  <span className="font-mono font-semibold whitespace-nowrap">{r.reference}</span>
                  <span className="flex flex-wrap justify-end gap-1.5">{isLate(r) && <LateBadge />}<StatusBadge status={r.status} /></span>
                </div>
                <p className="mt-2 font-semibold">{categoryLabel(r.category)}</p>
                <div className="mt-3 flex items-center justify-between text-sm text-ink-soft">
                  <span className="tabular">{fmtDate(r.created_at)} · {contactLabel(r.submission_type)}</span>
                  <ChevronRight className="size-5 text-ember" aria-hidden="true" />
                </div>
              </Link>
            </li>
          ))}
        </ul>
        <TableScroll label="Lista de reportes" className="mt-6 hidden lg:block">
          <table className="w-full min-w-[46rem] text-left text-[0.93rem]">
            <thead className="bg-paper-2 text-sm text-ink-soft">
              <tr>
                {["Código", "Categoría", "Recibido", "Contacto", "Estado", "Actualizado", ""].map((h) => (
                  <th key={h} scope="col" className="px-4 py-3 font-semibold">{h || <span className="sr-only">Acciones</span>}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-crease bg-paper">
              {rows.map((r) => (
                <tr key={r.id} className="hover:bg-paper-2/60">
                  <td className="px-4 py-3 font-mono font-semibold whitespace-nowrap"><Link href={`/admin/reports/${r.id}`} className="text-ink">{r.reference}</Link></td>
                  <td className="px-4 py-3">{categoryLabel(r.category)}</td>
                  <td className="tabular px-4 py-3 whitespace-nowrap">{fmtDate(r.created_at)}</td>
                  <td className="px-4 py-3">{contactLabel(r.submission_type)}</td>
                  <td className="px-4 py-3"><span className="flex gap-1.5"><StatusBadge status={r.status} />{isLate(r) && <LateBadge />}</span></td>
                  <td className="tabular px-4 py-3 whitespace-nowrap text-ink-soft">{fmtDate(r.updated_at)}</td>
                  <td className="px-4 py-3 text-right"><Link href={`/admin/reports/${r.id}`} className="font-semibold text-ember">Abrir<span className="sr-only"> {r.reference}</span></Link></td>
                </tr>
              ))}
            </tbody>
          </table>
        </TableScroll>
        </>
      )}

      {pages > 1 && (
        <nav aria-label="Paginación" className="mt-6 flex items-center justify-between">
          {f.page > 1 ? <ButtonLink href={pageHref(f.page - 1)} variant="outline" size="sm"><ChevronLeft className="size-4" aria-hidden="true" /> Anterior</ButtonLink> : <span />}
          <span className="tabular text-sm text-ink-soft">Página {f.page} de {pages}</span>
          {f.page < pages ? <ButtonLink href={pageHref(f.page + 1)} variant="outline" size="sm">Siguiente <ChevronRight className="size-4" aria-hidden="true" /></ButtonLink> : <span />}
        </nav>
      )}
    </>
  );
}
