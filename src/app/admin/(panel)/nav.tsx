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
  { href: "/admin/settings", label: "Configuración", icon: Settings },
];

function Links({ role, onNavigate, right }: { role: AdminRole; onNavigate?: () => void; right?: boolean }) {
  const path = usePathname();
  return (
    <>
      {ITEMS.filter((i) => !i.roles || i.roles.includes(role)).map(({ href, label, icon: Icon }) => {
        const active = path === href || path.startsWith(`${href}/`);
        return (
          <Link
            key={href}
            href={href}
            onClick={onNavigate}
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
      <div ref={rootRef} className="lg:hidden">
        <div className="flex h-16 items-center justify-between px-4">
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
        {open && (
          <div id={panelId} className="max-h-[calc(100dvh-4rem)] overflow-y-auto overscroll-contain border-t border-white/20 px-4 pt-3 pb-5">
            <nav aria-label="Panel administrativo" className="flex flex-col gap-1">
              <Links role={role} onNavigate={() => setOpen(false)} right />
            </nav>
            <div className="mt-4 border-t border-white/20 pt-4">{account(true)}</div>
          </div>
        )}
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
