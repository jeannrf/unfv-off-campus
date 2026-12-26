"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { FileText, LayoutDashboard, Menu, ScrollText, Settings, Users, X } from "lucide-react";
import { Wordmark } from "@/components/brand/wordmark";
import { cn } from "@/lib/cn";
import { ROLE_LABELS, type AdminRole } from "@/lib/domain";

const ITEMS: { href: string; label: string; icon: typeof FileText; roles?: AdminRole[] }[] = [
  { href: "/admin/dashboard", label: "Panel", icon: LayoutDashboard },
  { href: "/admin/reports", label: "Reportes", icon: FileText },
  { href: "/admin/users", label: "Administradores", icon: Users, roles: ["super_admin"] },
  { href: "/admin/audit", label: "Historial de cambios", icon: ScrollText, roles: ["super_admin"] },
  { href: "/admin/settings", label: "Configuración", icon: Settings, roles: ["super_admin"] },
];

function Links({ role, right }: { role: AdminRole; right?: boolean }) {
  const path = usePathname();
  return (
    <>
      {ITEMS.filter((i) => !i.roles || i.roles.includes(role)).map(({ href, label, icon: Icon }) => {
        const active = path === href || path.startsWith(`${href}/`);
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex items-center gap-2.5 rounded-xl px-3 py-3 text-[1rem] font-semibold no-underline transition-colors lg:py-2.5 lg:text-[0.95rem]",
              right && "flex-row-reverse py-3.5 text-[1.05rem]",
              active ? "bg-paper text-ink" : "text-white hover:bg-white/12",
            )}
          >
            <Icon className="size-4.5" aria-hidden="true" />
            {label}
          </Link>
        );
      })}
    </>
  );
}

/**
 * Desktop: sidebar. Mobile: a bar pinned to the top with a menu button, so
 * every section is one tap away instead of a sideways-scrolling strip.
 */
export function AdminNav({ role, who, signOut }: { role: AdminRole; who: string; signOut: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  // The menu outlives the page, so the back button must close it as well.
  const path = usePathname();
  const [seenPath, setSeenPath] = useState(path);
  if (path !== seenPath) {
    setSeenPath(path);
    setOpen(false);
  }
  const panelId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      buttonRef.current?.focus();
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

  const account = (right?: boolean) => (
    <div className={cn("text-sm", right && "flex flex-col items-end text-right")}>
      <p className="max-w-full truncate font-semibold">{who}</p>
      <p className="text-cream">{ROLE_LABELS[role]}</p>
      <div className="mt-3">{signOut}</div>
    </div>
  );

  return (
    <>
      {/* Mobile */}
      <div
        ref={rootRef}
        className="relative lg:hidden"
        // Any link closes it, the logo included; so does tabbing out of it.
        onClick={(e) => (e.target as Element).closest("a") && setOpen(false)}
        onBlur={(e) => e.relatedTarget && !e.currentTarget.contains(e.relatedTarget) && setOpen(false)}
      >
        <div className="field-flat flex h-16 items-center justify-between px-4">
          <Wordmark href="/admin/dashboard" />
          <button
            ref={buttonRef}
            type="button"
            aria-expanded={open}
            aria-controls={panelId}
            aria-label={open ? "Cerrar menú" : "Abrir menú"}
            onClick={() => setOpen((v) => !v)}
            className="grid size-11 place-items-center rounded-full text-white hover:bg-white/12 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          >
            {open ? <X className="size-6" aria-hidden="true" /> : <Menu className="size-6" aria-hidden="true" />}
          </button>
        </div>
        {/* Out of flow, so it covers the page instead of pushing it down. It
            slides out from behind the bar, and stays mounted to slide back;
            `invisible` keeps it away from taps, the keyboard and screen readers
            while closed. */}
        <div
          id={panelId}
          className={cn(
            "field-flat absolute inset-x-0 top-full -z-10 max-h-[calc(100dvh-4rem)] overflow-y-auto overscroll-contain rounded-b-2xl border-t border-white/20 px-4 pt-3 pb-5 shadow-[0_18px_40px_-12px_rgb(60_20_5/0.45)] transition-[translate,visibility] motion-reduce:transition-none",
            open ? "visible translate-y-0 duration-400 ease-out-expo" : "invisible -translate-y-full duration-200 ease-in",
          )}
        >
          <nav aria-label="Panel administrativo" className="flex flex-col gap-1">
            <Links role={role} right />
          </nav>
          <div className="mt-4 border-t border-white/20 pt-4">{account(true)}</div>
        </div>
      </div>

      {/* Desktop */}
      <div className="hidden h-full flex-col gap-8 px-5 py-7 lg:flex">
        <Wordmark href="/admin/dashboard" className="self-start" />
        <nav aria-label="Panel administrativo" className="-mx-1 flex flex-col gap-1">
          <Links role={role} />
        </nav>
        <div className="mt-auto border-t border-white/20 pt-4">{account()}</div>
      </div>
    </>
  );
}
