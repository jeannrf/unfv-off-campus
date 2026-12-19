import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/cn";

const control =
  "w-full rounded-xl border-2 border-ink/15 bg-paper px-3.5 py-2.5 text-[1rem] text-ink placeholder:text-ink-faint transition-[border-color,box-shadow] duration-150 hover:border-ink/30 focus:border-ember focus:shadow-[0_0_0_4px_rgb(196_64_26/0.15)] focus:outline-none aria-[invalid=true]:border-bad disabled:opacity-60";

export function Label({ className, ...props }: React.LabelHTMLAttributes<HTMLLabelElement>) {
  return <label className={cn("mb-1.5 block text-[0.95rem] font-semibold text-ink", className)} {...props} />;
}

export function Hint({ id, children, className }: { id?: string; children: React.ReactNode; className?: string }) {
  return (
    <p id={id} className={cn("mt-1.5 text-sm text-ink-soft", className)}>
      {children}
    </p>
  );
}

export function FieldError({ id, message, className }: { id?: string; message?: string; className?: string }) {
  if (!message) return null;
  return (
    <p id={id} role="alert" className={cn("mt-1.5 text-sm font-medium text-bad", className)}>
      {message}
    </p>
  );
}

export function Input({ className, ...props }: React.ComponentProps<"input">) {
  return <input className={cn(control, "h-12", className)} {...props} />;
}

export function Textarea({ className, ...props }: React.ComponentProps<"textarea">) {
  return <textarea className={cn(control, "min-h-40 resize-y leading-relaxed", className)} {...props} />;
}

export function Select({ className, children, ...props }: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <div className="relative">
      <select className={cn(control, "h-12 cursor-pointer appearance-none pr-11", className)} {...props}>
        {children}
      </select>
      <ChevronDown
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 right-3.5 size-5 -translate-y-1/2 text-ink-soft"
        strokeWidth={2.2}
      />
    </div>
  );
}

export function Callout({ tone = "info", children, className }: { tone?: "info" | "warn" | "bad" | "ok"; children: React.ReactNode; className?: string }) {
  const tones = {
    info: "border-ink/15 bg-paper-2 text-ink",
    warn: "border-warn/40 bg-[#fff3df] text-[#6b3d00]",
    bad: "border-bad/40 bg-[#fdecea] text-[#7a1a12]",
    ok: "border-ok/40 bg-[#e9f5ee] text-[#1d4d31]",
  } as const;
  return <div className={cn("rounded-xl border-2 px-4 py-3 text-[0.95rem] leading-relaxed", tones[tone], className)}>{children}</div>;
}
