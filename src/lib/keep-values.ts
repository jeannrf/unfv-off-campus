import { startTransition, type FormEvent } from "react";

/**
 * React clears uncontrolled fields after a form `action` runs, even when the
 * server answered with an error. Submitting through this handler keeps what the
 * person typed; the form decides when to reset.
 */
export const submitKeepingValues = (action: (form: FormData) => void) => (e: FormEvent<HTMLFormElement>) => {
  if (e.defaultPrevented) return;
  e.preventDefault();
  const data = new FormData(e.currentTarget);
  startTransition(() => action(data));
};
