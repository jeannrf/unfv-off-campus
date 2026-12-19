"use client";

import { useEffect, useState } from "react";

/** Fixed top bar: transparent over the hero, solid ember with a shadow once the page scrolls. A white hairline always marks its lower edge. */
export function StickyBar({ children }: { children: React.ReactNode }) {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const update = () => setScrolled(window.scrollY > 12);
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, []);

  return (
    <div
      data-scrolled={scrolled || undefined}
      className="fixed inset-x-0 top-0 z-30 border-b border-white/25 transition-[background-color,box-shadow] duration-300 data-[scrolled]:bg-ember/95 data-[scrolled]:shadow-[0_10px_30px_-14px_rgb(60_15_0/0.7)] data-[scrolled]:backdrop-blur-md"
    >
      {children}
    </div>
  );
}
