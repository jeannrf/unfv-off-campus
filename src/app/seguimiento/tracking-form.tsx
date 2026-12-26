"use client";

import { useId, useRef, useState } from "react";
import { Check, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FieldError, Hint, Label, Textarea } from "@/components/ui/field";
import { Bone, Skeleton } from "@/components/skeleton";
import { cn } from "@/lib/cn";
import { STATUSES, STATUS_VALUES, statusLabel, type ReportStatus } from "@/lib/domain";

type Tracking = {
  reference: string;
  status: ReportStatus;
  created_at: string;
  updated_at: string;
  messages: { message: string; created_at: string }[];
};

const CODE_LENGTH = 25;

const fmt = (iso: string) => new Date(iso).toLocaleString("es-PE", { dateStyle: "long", timeStyle: "short", timeZone: "America/Lima" });

export function TrackingForm() {
  const uid = useId();
  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string>();
  const [report, setReport] = useState<Tracking | null>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const resultRef = useRef<HTMLDivElement>(null);

  async function lookup(e: React.FormEvent) {
    e.preventDefault();
    if (loading) return; // Enter ignores the disabled button
    setError(undefined);
    setReport(null);
    const typed = code.replace(/[\s-]/g, "").length;
    if (typed !== CODE_LENGTH) {
      setError(typed === 0 ? "Escribe o pega tu código privado." : `El código tiene ${CODE_LENGTH} caracteres y escribiste ${typed}. Revísalo.`);
      inputRef.current?.focus();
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
          <Label htmlFor={`${uid}-code`} >Código privado</Label>
          {/* Two rows on phones so the whole code can be checked at a glance. */}
          <Textarea
            ref={inputRef}
            rows={1}
            id={`${uid}-code`}
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\n/g, ""))}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                e.currentTarget.form?.requestSubmit();
              }
            }}
            enterKeyHint="search"
            maxLength={60}
            placeholder="XXXXX-XXXXX-XXXXX-XXXXX-XXXXX"
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck={false}
            className="h-20 min-h-0 resize-none font-mono uppercase sm:h-12"
            aria-invalid={!!error}
            aria-describedby={`${uid}-hint ${error ? `${uid}-err` : ""}`}
          />
          <FieldError id={`${uid}-err`} message={error} />
          <Hint id={`${uid}-hint`}>Lo recibiste al enviar tu reporte. No distingue mayúsculas ni guiones.</Hint>
        </div>
        <Button type="submit" size="lg" loading={loading} className="sm:mt-7 sm:h-12">
          {!loading && <Search className="size-4" aria-hidden="true" />} {loading ? "Consultando…" : "Consultar"}
        </Button>
      </form>

      {loading && (
        <Skeleton label="Consultando…" className="mt-9">
          <Bone className="h-8 w-56 rounded-xl" />
          <div className="mt-5 space-y-3 rounded-2xl border-2 border-crease bg-paper p-5">
            <Bone className="w-24" />
            <Bone className="h-7 w-40" />
            <Bone className="w-3/4" />
            <Bone className="mt-6 h-2 w-full rounded-full" />
          </div>
        </Skeleton>
      )}
      {report && <Result report={report} innerRef={resultRef} />}
    </div>
  );
}

function Result({ report, innerRef }: { report: Tracking; innerRef: React.RefObject<HTMLDivElement | null> }) {
  const current = STATUSES.find((s) => s.value === report.status);
  const pathIndex = STATUS_VALUES.indexOf(report.status);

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

        <ol className="mt-6 grid grid-cols-2 gap-1.5" aria-label="Recorrido del reporte">
          {STATUS_VALUES.map((s, i) => {
            const state = i < pathIndex ? "done" : i === pathIndex ? "current" : "todo";
            return (
              <li key={s} className="flex flex-col gap-2" aria-current={state === "current" ? "step" : undefined}>
                <span className={cn("h-2 rounded-full", state === "todo" ? "dash-line h-[2px] text-ink/25 mt-[3px]" : state === "current" ? "bg-ember" : "bg-ink")} />
                <span className={cn("text-[0.82rem] leading-tight sm:text-sm", state === "current" ? "font-bold text-ink" : "text-ink-faint")}>
                  {state === "done" && <Check className="mr-0.5 inline size-3" aria-hidden="true" />}
                  {statusLabel(s)}
                </span>
              </li>
            );
          })}
        </ol>
      </div>

      <h3 className="mt-8 text-[1.25rem] font-bold">Mensajes del equipo</h3>
      <p className="mt-1 text-ink-soft">Vuelve a consultar de vez en cuando: aquí verás las novedades.</p>
      {report.messages.length === 0 ? (
        <p className="mt-2 text-ink-soft">Aún no hay mensajes.</p>
      ) : (
        <ul className="mt-3 space-y-3">
          {report.messages.map((m, i) => (
            <li key={i} className="rounded-xl bg-paper-2 px-4 py-3">
              <p className="text-[1rem] leading-relaxed break-words whitespace-pre-line">{m.message}</p>
              <p className="mt-1 text-sm text-ink-faint">{fmt(m.created_at)}</p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
