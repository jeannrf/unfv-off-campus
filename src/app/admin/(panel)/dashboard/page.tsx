import type { Metadata } from "next";
import Link from "next/link";
import { Panel, PageTitle } from "@/components/admin-ui";
import { BarList, WeekColumns } from "@/components/charts";
import { Callout } from "@/components/ui/field";
import { requireAdmin } from "@/lib/auth";
import { CATEGORIES, STATUSES } from "@/lib/domain";

export const metadata: Metadata = { title: "Panel" };

type Stats = {
  total: number;
  by_status: Record<string, number>;
  by_category: Record<string, number>;
  by_faculty: { faculty: string; count: number }[];
  by_week: { week: string; count: number }[];
};

export default async function DashboardPage({ searchParams }: PageProps<"/admin/dashboard">) {
  const admin = await requireAdmin();
  const { denied } = await searchParams;
  const { data, error } = await admin.supabase.rpc("admin_dashboard_stats");
  const stats = data as Stats | null;

  return (
    <>
      <PageTitle title="Panel">
        <Link href="/admin/reports" className="inline-flex min-h-11 items-center font-semibold text-ember">Ver todos los reportes →</Link>
      </PageTitle>
      {denied && <Callout tone="warn" className="mb-6">No tienes permiso para abrir esa sección.</Callout>}
      {error || !stats ? (
        <Callout tone="bad">No se pudieron cargar las estadísticas.</Callout>
      ) : (
        <>
          <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-2xl border-2 border-crease bg-crease sm:grid-cols-5">
            <div className="col-span-2 bg-paper p-4 sm:col-span-1">
              <dt className="text-sm text-ink-soft">Total de reportes</dt>
              <dd className="tabular mt-1 font-display text-[2rem] leading-none font-extrabold">{stats.total}</dd>
            </div>
            {STATUSES.map((s) => (
              <div key={s.value} className="relative bg-paper p-4 has-[a:active]:bg-paper-2">
                <dt className="text-sm text-ink-soft">{s.label}</dt>
                <dd className="tabular mt-1 font-display text-[2rem] leading-none font-extrabold">
                  <Link href={`/admin/reports?status=${s.value}`} className="text-ink no-underline after:absolute after:inset-0 hover:text-ember">{stats.by_status[s.value] ?? 0}<span className="sr-only"> reportes: {s.label}</span></Link>
                </dd>
              </div>
            ))}
          </dl>

          {stats.total === 0 && (
            <p className="mt-6 text-ink-soft">Aún no hay reportes. Cuando lleguen, aquí verás cómo se distribuyen. Las estadísticas nunca incluyen datos personales.</p>
          )}

          <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
            <Panel title="Reportes recibidos por semana (últimas 12)" className="lg:col-span-2">
              <WeekColumns weeks={stats.by_week} />
            </Panel>
            <Panel title="Por categoría">
              <BarList label="Reportes por categoría" rows={CATEGORIES.map((c) => ({ label: c.label, value: stats.by_category[c.value] ?? 0, retired: "retired" in c })).filter((r) => !r.retired || r.value > 0)} />
            </Panel>
            <Panel title="Por estado">
              <BarList label="Reportes por estado" rows={STATUSES.map((s) => ({ label: s.label, value: stats.by_status[s.value] ?? 0 }))} />
            </Panel>
            <Panel title="Por facultad o dependencia" className="lg:col-span-2">
              <BarList label="Reportes por facultad" rows={stats.by_faculty.map((f) => ({ label: f.faculty, value: f.count }))} />
            </Panel>
          </div>
        </>
      )}
    </>
  );
}
