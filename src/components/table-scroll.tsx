"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/cn";

/**
 * Horizontal scroller for wide tables with a slider that is ALWAYS visible
 * when the content overflows (mobile browsers hide their native scrollbar
 * until you touch it, so people don't notice they can slide).
 */
export function TableScroll({ children, className, label }: { children: React.ReactNode; className?: string; label: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [bar, setBar] = useState<{ width: number; left: number } | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const update = () => {
      const { scrollWidth, clientWidth, scrollLeft } = el;
      if (scrollWidth <= clientWidth + 1) return setBar(null);
      const width = (clientWidth / scrollWidth) * 100;
      setBar({ width, left: (scrollLeft / (scrollWidth - clientWidth)) * (100 - width) });
    };
    update();
    el.addEventListener("scroll", update, { passive: true });
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => {
      el.removeEventListener("scroll", update);
      ro.disconnect();
    };
  }, []);

  return (
    <div className={className}>
      <div
        ref={ref}
        tabIndex={0}
        role="region"
        aria-label={label}
        className="no-native-scrollbar relative overflow-x-auto rounded-2xl border-2 border-crease focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ink"
      >
        {children}
      </div>
      {bar && (
        <div className="mt-2.5 flex items-center gap-3" aria-hidden="true">
          <div className="relative h-2 flex-1 rounded-full bg-crease/70">
            <div
              className="absolute inset-y-0 rounded-full bg-ember transition-[left] duration-75"
              style={{ width: `${bar.width}%`, left: `${bar.left}%` }}
            />
          </div>
          <span className={cn("text-xs font-semibold whitespace-nowrap text-ink-soft")}>Desliza ↔</span>
        </div>
      )}
    </div>
  );
}
