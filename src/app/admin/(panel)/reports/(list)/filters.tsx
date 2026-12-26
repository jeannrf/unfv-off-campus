"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ChevronDown, Loader2, SlidersHorizontal, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DateField } from "@/components/ui/date-field";
import { FieldError, Input, Label, Select } from "@/components/ui/field";
import { dateTextToIso, isRealDate, isoToDateText } from "@/lib/date-text";
import { CONTACT_FILTERS, LATE_FILTER, STATUSES } from "@/lib/domain";

export type Filters = { q: string; status: string; category: string; type: string; from: string; to: string };

const NONE: Filters = { q: "", status: "", category: "", type: "", from: "", to: "" };
const TYPING_DELAY = 400;

const toText = (f: Filters): Filters => ({ ...f, from: isoToDateText(f.from), to: isoToDateText(f.to) });
const validIso = (text: string) => {
  const iso = dateTextToIso(text);
  return iso && isRealDate(iso) ? iso : "";
};
/** What is applied: an unfinished or impossible date does not filter. */
const toQuery = (f: Filters) => {
  const applied: Filters = { ...f, q: f.q.trim().toUpperCase(), from: validIso(f.from), to: validIso(f.to) };
  return new URLSearchParams(Object.entries(applied).filter(([, v]) => v)).toString();
};
const dateMessage = (text: string) => (dateTextToIso(text) && !validIso(text) ? "Fecha no válida." : undefined);

/**
 * Filters apply by themselves: lists at once, typed fields after a short pause.
 * On phones they fold away behind one button.
 */
export function ReportFilters({ applied, active, categories }: {
  applied: Filters;
  active: number;
  categories: { value: string; label: string }[];
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(() => toText(applied));
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  // The address can change from outside (menu link, back button). Follow it,
  // but never overwrite what is being typed because of our own navigation.
  const incoming = toQuery(toText(applied));
  const [seen, setSeen] = useState(incoming);
  const [sent, setSent] = useState(incoming);
  if (!pending && incoming !== seen) {
    setSeen(incoming);
    if (incoming !== sent) {
      setSent(incoming);
      setForm(toText(applied));
    }
  }

  useEffect(() => () => clearTimeout(timer.current), []);

  function change(patch: Partial<Filters>, delay = 0) {
    const next = { ...form, ...patch };
    setForm(next);
    clearTimeout(timer.current);
    const apply = () => {
      const query = toQuery(next);
      if (query === sent) return;
      setSent(query);
      startTransition(() => router.replace(`/admin/reports${query ? `?${query}` : ""}`, { scroll: false }));
    };
    if (delay) timer.current = setTimeout(apply, delay);
    else apply();
  }

  const empty = Object.values(form).every((v) => !v);
  const fromError = dateMessage(form.from);
  const toError = dateMessage(form.to);

  return (
    <div>
      <button
        type="button"
        aria-expanded={open}
        aria-controls="report-filters"
        onClick={() => setOpen((v) => !v)}
        className="flex h-12 w-full items-center justify-between gap-3 rounded-2xl border-2 border-crease bg-white/60 px-4 font-semibold sm:hidden"
      >
        <span className="flex items-center gap-2">
          <SlidersHorizontal className="size-4.5" aria-hidden="true" />
          Filtros
          {active > 0 && <span className="tabular rounded-full bg-ember px-2 py-0.5 text-xs text-white">{active}</span>}
        </span>
        <ChevronDown className={`size-5 transition-transform ${open ? "rotate-180" : ""}`} aria-hidden="true" />
      </button>
      <div id="report-filters" className={open ? "mt-3 block" : "hidden sm:block"}>
        <form
          role="search"
          aria-label="Filtrar reportes"
          aria-busy={pending}
          onSubmit={(e) => {
            e.preventDefault();
            change({});
          }}
          className="grid gap-3 rounded-2xl border-2 border-crease bg-white/60 p-4 sm:grid-cols-2 lg:grid-cols-4"
        >
          <div>
            <Label htmlFor="q">Código</Label>
            <Input id="q" value={form.q} onChange={(e) => change({ q: e.target.value }, TYPING_DELAY)} maxLength={12} autoComplete="off" placeholder="OC-XXXXXX" className="h-11 font-mono uppercase" />
          </div>
          <div>
            <Label htmlFor="status">Estado</Label>
            <Select id="status" value={form.status} onChange={(e) => change({ status: e.target.value })} className="h-11">
              <option value="">Todos</option>
              {STATUSES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
              <option value={LATE_FILTER}>Atrasados</option>
            </Select>
          </div>
          <div>
            <Label htmlFor="category">Categoría</Label>
            <Select id="category" value={form.category} onChange={(e) => change({ category: e.target.value })} className="h-11">
              <option value="">Todas</option>
              {categories.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
            </Select>
          </div>
          <div>
            <Label htmlFor="type">Correo de contacto</Label>
            <Select id="type" value={form.type} onChange={(e) => change({ type: e.target.value })} className="h-11">
              <option value="">Todos</option>
              {CONTACT_FILTERS.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
            </Select>
          </div>
          <div>
            <Label htmlFor="from">Recibido desde</Label>
            <DateField id="from" value={form.from} onValueChange={(from) => change({ from }, TYPING_DELAY)} className="h-11" aria-invalid={!!fromError} aria-describedby={fromError && "from-e"} />
            <FieldError id="from-e" message={fromError} />
          </div>
          <div>
            <Label htmlFor="to">Recibido hasta</Label>
            <DateField id="to" value={form.to} onValueChange={(to) => change({ to }, TYPING_DELAY)} className="h-11" aria-invalid={!!toError} aria-describedby={toError && "to-e"} />
            <FieldError id="to-e" message={toError} />
          </div>
          <div className="flex flex-wrap items-center gap-3 self-start sm:col-span-2 sm:pt-[1.85rem]">
            <Button type="button" variant="outline" disabled={empty} onClick={() => change(NONE)} className="w-full sm:w-auto">
              <X className="size-4" aria-hidden="true" /> Borrar filtros
            </Button>
            {pending && <span className="inline-flex items-center gap-2 text-sm text-ink-soft"><Loader2 className="size-4 animate-spin motion-reduce:animate-none" aria-hidden="true" /> Buscando…</span>}
          </div>
        </form>
      </div>
    </div>
  );
}
