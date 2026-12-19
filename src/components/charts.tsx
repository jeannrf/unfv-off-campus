// Plain HTML charts, one series each: a single ember color, no legend, values
// as text in ink. Hover shows the exact value; the lists double as the table view.

export function BarList({ rows, label }: { rows: { label: string; value: number }[]; label: string }) {
  const max = Math.max(1, ...rows.map((r) => r.value));
  if (rows.every((r) => r.value === 0)) return <p className="text-sm text-ink-soft">Sin datos todavía.</p>;
  return (
    <ul className="space-y-3" aria-label={label}>
      {rows.map((r) => (
        <li key={r.label} className="group" title={`${r.label}: ${r.value}`}>
          <div className="flex items-baseline justify-between gap-3 text-[0.9rem]">
            <span className="min-w-0 break-words">{r.label}</span>
            <span className="tabular font-semibold">{r.value.toLocaleString("es-PE")}</span>
          </div>
          <div className="mt-1 h-2.5 rounded-r-[4px] bg-ink/6">
            <div
              className="h-full rounded-r-[4px] bg-ember transition-[filter] group-hover:brightness-110"
              style={{ width: `${(r.value / max) * 100}%`, minWidth: r.value > 0 ? 4 : 0 }}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}

export function WeekColumns({ weeks }: { weeks: { week: string; count: number }[] }) {
  // Always show the last 12 weeks, filling empty ones with 0.
  const map = new Map(weeks.map((w) => [w.week, w.count]));
  const monday = (d: Date) => {
    const x = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
    x.setUTCDate(x.getUTCDate() - ((x.getUTCDay() + 6) % 7));
    return x;
  };
  const start = monday(new Date());
  const series = Array.from({ length: 12 }, (_, i) => {
    const d = new Date(start);
    d.setUTCDate(d.getUTCDate() - (11 - i) * 7);
    const key = d.toISOString().slice(0, 10);
    return { key, label: d.toLocaleDateString("es-PE", { day: "numeric", month: "short", timeZone: "UTC" }), count: map.get(key) ?? 0 };
  });
  const max = Math.max(1, ...series.map((s) => s.count));

  return (
    <div>
      <div className="flex h-44 items-end gap-[2px] border-b border-ink/20" role="list" aria-label="Reportes recibidos por semana">
        {series.map((s) => (
          <div key={s.key} role="listitem" className="group relative flex h-full flex-1 flex-col justify-end pt-5" aria-label={`Semana del ${s.label}: ${s.count}`}>
            {/* The value is always written: touch screens have no hover. */}
            <div className="relative w-full rounded-t-[4px] bg-ember transition-[filter] group-hover:brightness-110" style={{ height: `${(s.count / max) * 100}%`, minHeight: s.count ? 4 : 0 }}>
              {s.count > 0 && <span className="tabular absolute inset-x-0 bottom-full text-center text-xs font-semibold text-ink">{s.count}</span>}
            </div>
            <span className="pointer-events-none absolute bottom-full left-1/2 mb-1 -translate-x-1/2 rounded-md bg-ink px-2 py-1 text-xs whitespace-nowrap text-paper opacity-0 transition-opacity group-hover:opacity-100">
              {s.label}: {s.count}
            </span>
          </div>
        ))}
      </div>
      <div className="mt-2 flex justify-between text-xs text-ink-faint">
        <span>{series[0].label}</span>
        <span>esta semana</span>
      </div>
    </div>
  );
}
