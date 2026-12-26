import { cn } from "@/lib/cn";
import { statusLabel } from "@/lib/domain";

export function PageTitle({ title, className, children }: { title: string; className?: string; children?: React.ReactNode }) {
  return (
    <div className={cn("mb-8 flex flex-wrap items-end justify-between gap-4", className)}>
      <h1 className="text-[2rem] leading-tight font-extrabold sm:text-[2.4rem]">{title}</h1>
      {children}
    </div>
  );
}

const STATUS_TONE: Record<string, string> = {
  UNDER_REVIEW: "bg-[#fff0c7] text-[#6b4a00]",
  RESOLVED: "bg-[#ddf1e4] text-[#1d4d31]",
};

export function StatusBadge({ status }: { status: string }) {
  return (
    <span className={cn("inline-flex items-center rounded-full px-2.5 py-0.5 text-[0.8rem] font-semibold whitespace-nowrap", STATUS_TONE[status])}>
      {statusLabel(status)}
    </span>
  );
}

/** «En revisión» for longer than the review deadline without any news. */
export function LateBadge() {
  return <span className="inline-flex items-center rounded-full bg-[#fdecea] px-2.5 py-0.5 text-[0.8rem] font-semibold whitespace-nowrap text-[#7a1a12]">Atrasado</span>;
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
