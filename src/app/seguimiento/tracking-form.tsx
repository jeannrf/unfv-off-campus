"use client";

import { useId, useRef, useState } from "react";
import { Check, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FieldError, Hint, Input, Label } from "@/components/ui/field";
import { cn } from "@/lib/cn";
import { STATUSES, statusLabel, statusPath, type ReportStatus } from "@/lib/domain";

type Tracking = {
  reference: string;
  status: ReportStatus;
  created_at: string;
  updated_at: string;
  messages: { message: string; created_at: string }[];
};

const fmt = (iso: string) => new Date(iso).toLocaleString("es-PE", { dateStyle: "long", timeStyle: "short", timeZone: "America/Lima" });

export function TrackingForm() {
  const uid = useId();
  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string>();
  const [report, setReport] = useState<Tracking | null>(null);
  const resultRef = useRef<HTMLDivElement>(null);

  async function lookup(e: React.FormEvent) {
    e.preventDefault();
    setError(undefined);
    setReport(null);
    if (code.replace(/[\s-]/g, "").length < 20) {
      setError("El código tiene 25 caracteres, en grupos de cinco.");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/tracking", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(json.error ?? "No pudimos consultar el estado.");
        return;
      }
      setReport(json.report as Tracking);
      requestAnimationFrame(() => resultRef.current?.focus());
    } catch {
      setError("No hay conexión. Inténtalo nuevamente.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div>
      <form onSubmit={lookup} noValidate className="flex flex-col gap-3 sm:flex-row sm:items-start">
        <div className="flex-1">
          <Label htmlFor={`${uid}-code`} className="sr-only">Código privado</Label>
          <Input
            id={`${uid}-code`}
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="XXXXX-XXXXX-XXXXX-XXXXX-XXXXX"
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck={false}
            className="font-mono tracking-wide uppercase"
            aria-invalid={!!error}
            aria-describedby={`${uid}-hint ${error ? `${uid}-err` : ""}`}
          />
          <Hint id={`${uid}-hint`}>Lo recibiste al enviar tu reporte. No distingue mayúsculas ni guiones.</Hint>
          <FieldError id={`${uid}-err`} message={error} />
        </div>
        <Button type="submit" size="lg" loading={loading} className="sm:h-12">
          <Search className="size-4" aria-hidden="true" /> Consultar
        </Button>
      </form>

      {report && <Result report={report} innerRef={resultRef} />}
    </div>
  );
}

function Result({ report, innerRef }: { report: Tracking; innerRef: React.RefObject<HTMLDivElement | null> }) {
  const current = STATUSES.find((s) => s.value === report.status);
  const path = statusPath(report.status);
  const pathIndex = path.indexOf(report.status);

  return (
    <div ref={innerRef} tabIndex={-1} className="mt-9 outline-none" aria-live="polite">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-[1.7rem] font-extrabold">Reporte {report.reference}</h2>
        <p className="text-sm text-ink-soft">Recibido el {fmt(report.created_at)}</p>
      </div>

      <div className="mt-5 rounded-2xl border-2 border-ink bg-paper p-5">
        <p className="text-sm font-semibold text-ink-soft">Estado actual</p>
        <p className="mt-0.5 font-display text-[1.6rem] font-extrabold text-ember">{statusLabel(report.status)}</p>
        <p className="mt-1 text-[1rem] text-ink-soft">{current?.public}</p>
        <p className="mt-3 text-sm text-ink-faint">Última actualización: {fmt(report.updated_at)}</p>

        <ol className="mt-6 grid grid-cols-3 gap-1.5" aria-label="Recorrido del reporte">
          {path.map((s, i) => {
            const state = i < pathIndex ? "done" : i === pathIndex ? "current" : "todo";
            return (
              <li key={s} className="flex flex-col gap-2" aria-current={state === "current" ? "step" : undefined}>
                <span className={cn("h-2 rounded-full", state === "todo" ? "dash-line h-[2px] text-ink/25 mt-[3px]" : state === "current" ? "bg-ember" : "bg-ink")} />
                <span className={cn("text-[0.72rem] leading-tight sm:text-sm", state === "current" ? "font-bold text-ink" : "text-ink-faint")}>
                  {state === "done" && <Check className="mr-0.5 inline size-3" aria-hidden="true" />}
                  {statusLabel(s)}
                </span>
              </li>
            );
          })}
        </ol>
      </div>

      <h3 className="mt-8 text-[1.25rem] font-bold">Mensajes del equipo</h3>
      {report.messages.length === 0 ? (
        <p className="mt-2 text-ink-soft">Aún no hay mensajes.</p>
      ) : (
        <ul className="mt-3 space-y-3">
          {report.messages.map((m, i) => (
            <li key={i} className="rounded-xl bg-paper-2 px-4 py-3">
              <p className="text-[1rem] leading-relaxed whitespace-pre-line">{m.message}</p>
              <p className="mt-1 text-sm text-ink-faint">{fmt(m.created_at)}</p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
