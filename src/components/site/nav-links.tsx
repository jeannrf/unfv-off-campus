"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/cn";

export const NAV_LINKS = [
  { href: "/ayuda", label: "¿Cómo funciona?" },
  { href: "/privacidad", label: "Privacidad" },
  { href: "/seguimiento", label: "Consultar mi reporte" },
];

/** The public sections, marking the one the visitor is in. */
export function NavLinks({ className, activeClassName, onNavigate }: { className: string; activeClassName: string; onNavigate?: () => void }) {
  const path = usePathname();
  return NAV_LINKS.map((l) => {
    const active = path === l.href;
    return (
      <li key={l.href}>
        <Link href={l.href} onClick={onNavigate} aria-current={active ? "page" : undefined} className={cn(className, active && activeClassName)}>
          {l.label}
        </Link>
      </li>
    );
  });
}
