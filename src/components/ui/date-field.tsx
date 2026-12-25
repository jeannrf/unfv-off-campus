"use client";

import { useRef } from "react";
import { CalendarDays } from "lucide-react";
import { Input } from "@/components/ui/field";
import { cn } from "@/lib/cn";
import { caretAfterDigits, dateTextToIso, isoToDateText, maskDate } from "@/lib/date-text";

type Props = Omit<React.ComponentProps<"input">, "value" | "onChange" | "type" | "min" | "max"> & {
  /** The text as shown: dd/mm/aaaa, possibly unfinished. */
  value: string;
  onValueChange: (text: string) => void;
  /** YYYY-MM-DD bounds for the calendar. */
  min?: string;
  max?: string;
};

/**
 * A date typed digit by digit (Backspace removes one digit, not the whole day,
 * month or year as the browser's own date field does), with a button that
 * still opens the system calendar.
 */
export function DateField({ value, onValueChange, min, max, id, className, ...props }: Props) {
  const picker = useRef<HTMLInputElement>(null);
  const text = useRef<HTMLInputElement>(null);

  function openPicker() {
    const input = picker.current;
    if (!input) return;
    input.value = dateTextToIso(value) ?? "";
    try {
      input.showPicker();
    } catch {
      text.current?.focus();
    }
  }

  return (
    <div className="relative">
      <Input
        {...props}
        ref={text}
        id={id}
        type="text"
        inputMode="numeric"
        autoComplete="off"
        placeholder="dd/mm/aaaa"
        maxLength={10}
        value={value}
        className={cn("pr-14 tabular-nums", className)}
        onChange={(e) => {
          const el = e.currentTarget;
          const caret = el.selectionStart ?? el.value.length;
          const digitsBefore = el.value.slice(0, caret).replace(/\D/g, "").length;
          const masked = maskDate(el.value);
          onValueChange(masked);
          // Typing or deleting in the middle keeps the caret where the person left it.
          if (caret < el.value.length) {
            requestAnimationFrame(() => {
              const at = caretAfterDigits(masked, digitsBefore);
              text.current?.setSelectionRange(at, at);
            });
          }
        }}
      />
      <button
        type="button"
        onClick={openPicker}
        aria-label="Elegir en el calendario"
        className="absolute inset-y-0 right-0 flex w-12 items-center justify-center rounded-r-[10px] text-ink-soft hover:text-ink focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-ink"
      >
        <CalendarDays className="size-5" aria-hidden />
      </button>
      <input
        ref={picker}
        type="date"
        min={min}
        max={max}
        tabIndex={-1}
        aria-hidden
        className="pointer-events-none absolute right-0 bottom-0 size-px opacity-0"
        onChange={(e) => {
          if (!e.target.value) return;
          onValueChange(isoToDateText(e.target.value));
          text.current?.focus();
        }}
      />
    </div>
  );
}
