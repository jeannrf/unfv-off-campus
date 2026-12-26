"use client";

import { useEffect, type RefObject } from "react";

/**
 * While `active`, asks before the visitor leaves the page and loses something
 * that cannot be recovered. `beforeunload` covers closing or reloading the tab;
 * the click listener covers in-app links, which never trigger `beforeunload`.
 * `accepted` is true once the person agreed elsewhere, so they are not asked twice.
 */
export function useLeaveGuard(active: boolean, message: string, accepted?: RefObject<boolean>) {
  useEffect(() => {
    if (!active) return;
    const onUnload = (e: BeforeUnloadEvent) => {
      if (!accepted?.current) e.preventDefault();
    };
    const onClick = (e: MouseEvent) => {
      if (e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
      const link = (e.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!link || link.target === "_blank" || link.hasAttribute("download")) return;
      const url = new URL(link.href);
      if (!/^https?:$/.test(url.protocol) || url.origin !== window.location.origin || url.pathname === window.location.pathname) return;
      if (!window.confirm(message)) {
        e.preventDefault();
        e.stopPropagation();
      }
    };
    window.addEventListener("beforeunload", onUnload);
    window.addEventListener("click", onClick, true);
    return () => {
      window.removeEventListener("beforeunload", onUnload);
      window.removeEventListener("click", onClick, true);
    };
  }, [active, message, accepted]);
}
