/** Typed dates are shown as dd/mm/aaaa and sent as YYYY-MM-DD. */

/** Keeps the digits (8 at most) and puts the slashes between day, month and year. */
export function maskDate(raw: string): string {
  const d = raw.replace(/\D/g, "").slice(0, 8);
  if (d.length <= 2) return d;
  if (d.length <= 4) return `${d.slice(0, 2)}/${d.slice(2)}`;
  return `${d.slice(0, 2)}/${d.slice(2, 4)}/${d.slice(4)}`;
}

/** Where the caret goes in the masked text so it stays after the same number of digits. */
export function caretAfterDigits(masked: string, digits: number): number {
  if (digits <= 0) return 0;
  let seen = 0;
  for (let i = 0; i < masked.length; i++) {
    if (/\d/.test(masked[i]) && ++seen === digits) return i + 1;
  }
  return masked.length;
}

/** "31/07/2025" → "2025-07-31"; "" stays ""; anything unfinished returns null. */
export function dateTextToIso(text: string): string | null {
  if (!text) return "";
  const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(text);
  return m ? `${m[3]}-${m[2]}-${m[1]}` : null;
}

/** "2025-07-31" → "31/07/2025". */
export function isoToDateText(iso: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  return m ? `${m[3]}/${m[2]}/${m[1]}` : "";
}

/** A real calendar day (rejects 2026-02-31, which Date would roll into March). */
export function isRealDate(iso: string): boolean {
  const t = Date.parse(`${iso}T00:00:00Z`);
  return !Number.isNaN(t) && new Date(t).toISOString().slice(0, 10) === iso;
}
