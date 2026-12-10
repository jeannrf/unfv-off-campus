"use client";

import { useState } from "react";
import { ChevronDown, SlidersHorizontal } from "lucide-react";

/** On phones the filters fold away behind one button; from sm up they are always shown. */
export function FiltersToggle({ active, children }: { active: number; children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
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
        {children}
      </div>
    </div>
  );
}
