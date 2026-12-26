"use client";

import { useEffect, useId, useRef, useState } from "react";
import { cn } from "@/lib/cn";
import { NavLinks } from "./nav-links";

export function MobileMenu() {
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        buttonRef.current?.focus();
      }
    };
    const onClick = (e: MouseEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onClick);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onClick);
    };
  }, [open]);

  return (
    <div ref={rootRef} className="relative md:hidden">
      <button
        ref={buttonRef}
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        aria-label={open ? "Cerrar menú" : "Abrir menú"}
        onClick={() => setOpen((v) => !v)}
        className="grid size-11 place-items-center rounded-full text-white hover:bg-white/12 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
      >
        <MenuIcon open={open} />
      </button>
      {/* Stays mounted so it can also animate on the way out; `invisible` keeps
          it away from taps, the keyboard and screen readers while closed. */}
      <div
        id={panelId}
        className={cn(
          "on-paper absolute top-full right-0 z-20 mt-2 w-60 origin-top-right rounded-2xl bg-paper p-2 text-ink shadow-[0_18px_40px_-12px_rgb(60_20_5/0.45)] transition-[opacity,translate,scale,visibility] motion-reduce:transition-none",
          open ? "visible scale-100 opacity-100 duration-300 ease-out-expo" : "invisible -translate-y-2 scale-90 opacity-0 duration-150 ease-in",
        )}
      >
        <ul>
          <NavLinks
            onNavigate={() => setOpen(false)}
            className="block rounded-xl px-4 py-3.5 text-right text-base font-medium text-ink no-underline hover:bg-paper-2 active:bg-paper-2"
            activeClassName="bg-paper-2 font-semibold text-ember"
          />
        </ul>
      </div>
    </div>
  );
}

/** Three bars that cross into an X, and back. */
function MenuIcon({ open }: { open: boolean }) {
  const bar = "absolute left-0 h-0.5 w-5 rounded-full bg-current transition-[translate,rotate,scale,opacity] duration-300 ease-out-expo motion-reduce:transition-none";
  return (
    <span aria-hidden="true" className="relative block h-4 w-5">
      <span className={cn(bar, "top-0", open && "translate-y-[7px] rotate-45")} />
      <span className={cn(bar, "top-[7px]", open && "scale-x-0 opacity-0")} />
      <span className={cn(bar, "top-[14px]", open && "-translate-y-[7px] -rotate-45")} />
    </span>
  );
}
