import { cn } from "@/lib/cn";

/** One grey bar standing in for text or a control. */
export function Bone({ className }: { className?: string }) {
  return <div className={cn("h-4 rounded-md bg-crease/60", className)} />;
}

/** Wraps a skeleton: announces it once to screen readers and hides the bars. */
export function Skeleton({ children, className, label = "Cargando…" }: { children: React.ReactNode; className?: string; label?: string }) {
  return (
    <div role="status" className={className}>
      <span className="sr-only">{label}</span>
      <div aria-hidden="true" className="animate-pulse motion-reduce:animate-none">{children}</div>
    </div>
  );
}

export function TitleBone({ aside, className }: { aside?: boolean; className?: string }) {
  return (
    <div className={cn("mb-8 flex items-end justify-between gap-4", className)}>
      <Bone className="h-10 w-56 rounded-xl sm:h-12" />
      {aside && <Bone className="w-28" />}
    </div>
  );
}

/** Same frame as <Panel>, with a title and a few lines. */
export function PanelBone({ lines = 3, className, children }: { lines?: number; className?: string; children?: React.ReactNode }) {
  return (
    <div className={cn("rounded-2xl border-2 border-crease bg-white/60 p-5 sm:p-6", className)}>
      <Bone className="mb-5 h-5 w-40" />
      {children ?? (
        <div className="space-y-3">
          {Array.from({ length: lines }, (_, i) => <Bone key={i} className={i % 3 === 2 ? "w-2/3" : "w-full"} />)}
        </div>
      )}
    </div>
  );
}

/** A label with its control below. */
export function FieldBone({ className }: { className?: string }) {
  return (
    <div className={className}>
      <Bone className="mb-2 w-24" />
      <Bone className="h-11 w-full rounded-xl" />
    </div>
  );
}

export function RowsBone({ rows = 6, className }: { rows?: number; className?: string }) {
  return (
    <div className={cn("divide-y divide-crease overflow-hidden rounded-2xl border-2 border-crease bg-paper", className)}>
      <div className="h-11 bg-paper-2" />
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="flex items-center gap-6 px-4 py-4">
          <Bone className="w-24 shrink-0" />
          <Bone className="flex-1" />
          <Bone className="w-20 shrink-0" />
        </div>
      ))}
    </div>
  );
}
