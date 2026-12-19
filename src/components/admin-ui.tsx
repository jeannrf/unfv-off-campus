import { cn } from "@/lib/cn";
import { statusLabel } from "@/lib/domain";

export function PageTitle({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <h1 className="text-[2rem] leading-tight font-extrabold sm:text-[2.4rem]">{title}</h1>
      {children}
    </div>
  );
}

const STATUS_TONE: Record<string, string> = {
  RECEIVED: "bg-[#fde6d6] text-[#7a2a0c]",
  UNDER_REVIEW: "bg-[#fff0c7] text-[#6b4a00]",
  RESOLVED: "bg-[#ddf1e4] text-[#1d4d31]",
  CLOSED: "bg-ink/8 text-ink-soft",
};

export function StatusBadge({ status }: { status: string }) {
  return (
    <span className={cn("inline-flex items-center rounded-full px-2.5 py-0.5 text-[0.8rem] font-semibold whitespace-nowrap", STATUS_TONE[status])}>
      {statusLabel(status)}
    </span>
  );
}

export function Panel({ title, children, className, id }: { title?: string; children: React.ReactNode; className?: string; id?: string }) {
  return (
    <section id={id} className={cn("rounded-2xl border-2 border-crease bg-white/60 p-5 sm:p-6", className)}>
      {title && <h2 className="mb-4 text-[1.15rem] font-bold">{title}</h2>}
      {children}
    </section>
  );
}

export const fmtDate = (iso: string, withTime = false) =>
  new Date(iso).toLocaleString("es-PE", withTime ? { dateStyle: "medium", timeStyle: "short", timeZone: "America/Lima" } : { dateStyle: "medium", timeZone: "America/Lima" });
