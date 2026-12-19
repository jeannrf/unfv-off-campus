"use client";

import { useLinkStatus } from "next/link";

/** Marks its parent link (see `has-data-pending:` in buttonStyles) while a slow navigation is on its way. */
export function LinkPending() {
  const { pending } = useLinkStatus();
  return pending ? <span data-pending="" role="status" className="sr-only">Cargando…</span> : null;
}
