import type { Metadata } from "next";
import Link from "next/link";
import { TableScroll } from "@/components/table-scroll";
import { FiltersToggle } from "./filters-toggle";
import { ChevronLeft, ChevronRight, Search } from "lucide-react";
import { PageTitle, StatusBadge, fmtDate } from "@/components/admin-ui";
import { Button, ButtonLink } from "@/components/ui/button";
import { Callout, Input, Label, Select } from "@/components/ui/field";
import { requireAdmin } from "@/lib/auth";
import { CATEGORIES, CATEGORY_VALUES, FACULTIES, STATUSES, STATUS_VALUES, categoryLabel } from "@/lib/domain";

export const metadata: Metadata = { title: "Reportes" };

const PAGE_SIZE = 25;

type Row = {
  id: string; reference: string; category: string; faculty: string | null; status: string;
  submission_type: string; created_at: string; updated_at: string;
};

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

export default async function ReportsPage({ searchParams }: PageProps<"/admin/reports">) {
  const admin = await requireAdmin();
  const sp = await searchParams;
  const f = {
    q: one(sp.q).trim().toUpperCase().slice(0, 12),
    status: one(sp.status),
    category: one(sp.category),
    faculty: one(sp.faculty),
    type: one(sp.type),
    from: one(sp.from),
    to: one(sp.to),
    page: Math.max(1, Number(one(sp.page)) || 1),
  };

  let query = admin.supabase
    .from("reports")
    .select("id, reference, category, faculty, status, submission_type, created_at, updated_at", { count: "exact" })
    .order("created_at", { ascending: false })
    .range((f.page - 1) * PAGE_SIZE, f.page * PAGE_SIZE - 1);

  // Every filter value is checked against an allow-list or format before use.
  if (/^(OC-)?[0-9A-Z]{1,6}$/.test(f.q)) query = query.ilike("reference", `%${f.q.replace(/^OC-/, "")}%`);
  if ((STATUS_VALUES as string[]).includes(f.status)) query = query.eq("status", f.status);
  if ((CATEGORY_VALUES as string[]).includes(f.category)) query = query.eq("category", f.category);
  if ((FACULTIES as readonly string[]).includes(f.faculty)) query = query.eq("faculty", f.faculty);
  if (f.type === "anonymous" || f.type === "confidential") query = query.eq("submission_type", f.type);
  if (/^\d{4}-\d{2}-\d{2}$/.test(f.from)) query = query.gte("created_at", `${f.from}T00:00:00-05:00`);
  if (/^\d{4}-\d{2}-\d{2}$/.test(f.to)) query = query.lte("created_at", `${f.to}T23:59:59-05:00`);

  const { data, count, error } = await query;
  const rows = (data ?? []) as Row[];
  const total = count ?? 0;
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const activeFilters = [f.q, f.status, f.category, f.faculty, f.type, f.from, f.to].filter(Boolean).length;
  const hasFilters = activeFilters > 0;

  const pageHref = (p: number) => {
    const params = new URLSearchParams();
    for (const [k, v] of Object.entries(f)) if (k !== "page" && v) params.set(k, String(v));
    params.set("page", String(p));
    return `/admin/reports?${params}`;
  };

  return (
    <>
      <PageTitle title="Reportes">
        <p className="text-ink-soft tabular">{total.toLocaleString("es-PE")} {total === 1 ? "resultado" : "resultados"}</p>
      </PageTitle>

      <FiltersToggle active={activeFilters}>
      <form method="get" className="grid gap-3 rounded-2xl border-2 border-crease bg-white/60 p-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="sm:col-span-2 lg:col-span-1">
          <Label htmlFor="q">Código</Label>
          <Input id="q" name="q" defaultValue={f.q} placeholder="OC-XXXXXX" className="h-11 font-mono uppercase" />
        </div>
        <div>
          <Label htmlFor="status">Estado</Label>
          <Select id="status" name="status" defaultValue={f.status} className="h-11">
            <option value="">Todos</option>
            {STATUSES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
          </Select>
        </div>
        <div>
          <Label htmlFor="category">Categoría</Label>
          <Select id="category" name="category" defaultValue={f.category} className="h-11">
            <option value="">Todas</option>
            {CATEGORIES.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
          </Select>
        </div>
        <div>
          <Label htmlFor="type">Modalidad</Label>
          <Select id="type" name="type" defaultValue={f.type} className="h-11">
            <option value="">Todas</option>
            <option value="anonymous">Anónimo</option>
            <option value="confidential">Confidencial</option>
          </Select>
        </div>
        <div className="sm:col-span-2">
          <Label htmlFor="faculty">Facultad o dependencia</Label>
          <Select id="faculty" name="faculty" defaultValue={f.faculty} className="h-11">
            <option value="">Todas</option>
            {FACULTIES.map((x) => <option key={x} value={x}>{x}</option>)}
          </Select>
        </div>
        <div>
          <Label htmlFor="from">Desde</Label>
          <Input id="from" name="from" type="date" defaultValue={f.from} className="h-11" />
        </div>
        <div>
          <Label htmlFor="to">Hasta</Label>
          <Input id="to" name="to" type="date" defaultValue={f.to} className="h-11" />
        </div>
        <div className="flex gap-2 sm:col-span-2 lg:col-span-4 lg:justify-end">
          {hasFilters && <ButtonLink href="/admin/reports" variant="ghost" className="flex-1 sm:flex-none">Limpiar</ButtonLink>}
          <Button type="submit" className="flex-1 sm:flex-none"><Search className="size-4" aria-hidden="true" /> Filtrar</Button>
        </div>
      </form>
      </FiltersToggle>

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
                  <span className="font-mono font-semibold">{r.reference}</span>
                  <StatusBadge status={r.status} />
                </div>
                <p className="mt-2 font-semibold">{categoryLabel(r.category)}</p>
                <p className="mt-0.5 truncate text-sm text-ink-soft">{r.faculty ?? "Sin facultad indicada"}</p>
                <div className="mt-3 flex items-center justify-between text-sm text-ink-soft">
                  <span className="tabular">{fmtDate(r.created_at)} · {r.submission_type === "anonymous" ? "Anónimo" : "Confidencial"}</span>
                  <ChevronRight className="size-5 text-ember" aria-hidden="true" />
                </div>
              </Link>
            </li>
          ))}
        </ul>
        <TableScroll label="Lista de reportes" className="mt-6 hidden lg:block">
          <table className="w-full min-w-[56rem] text-left text-[0.93rem]">
            <thead className="bg-paper-2 text-sm text-ink-soft">
              <tr>
                {["Código", "Categoría", "Facultad", "Recibido", "Modalidad", "Estado", "Actualizado", ""].map((h) => (
                  <th key={h} scope="col" className="px-4 py-3 font-semibold">{h || <span className="sr-only">Acciones</span>}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-crease bg-paper">
              {rows.map((r) => (
                <tr key={r.id} className="hover:bg-paper-2/60">
                  <td className="px-4 py-3 font-mono font-semibold whitespace-nowrap"><Link href={`/admin/reports/${r.id}`} className="text-ink">{r.reference}</Link></td>
                  <td className="px-4 py-3">{categoryLabel(r.category)}</td>
                  <td className="max-w-[14rem] truncate px-4 py-3 text-ink-soft" title={r.faculty ?? undefined}>{r.faculty ?? "—"}</td>
                  <td className="tabular px-4 py-3 whitespace-nowrap">{fmtDate(r.created_at)}</td>
                  <td className="px-4 py-3">{r.submission_type === "anonymous" ? "Anónimo" : "Confidencial"}</td>
                  <td className="px-4 py-3"><StatusBadge status={r.status} /></td>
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
