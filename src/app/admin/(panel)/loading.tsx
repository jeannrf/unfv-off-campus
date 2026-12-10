/** Shown at once while a panel section loads on the server. */
export default function PanelLoading() {
  return (
    <div role="status" aria-live="polite" className="animate-pulse motion-reduce:animate-none">
      <span className="sr-only">Cargando…</span>
      <div className="h-10 w-56 rounded-xl bg-crease/70" />
      <div className="mt-8 grid gap-4 sm:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className="h-24 rounded-2xl bg-crease/50" />
        ))}
      </div>
      <div className="mt-6 h-64 rounded-2xl bg-crease/40" />
    </div>
  );
}
