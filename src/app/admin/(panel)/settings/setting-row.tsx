"use client";

import { useActionState, useState } from "react";
import { Button } from "@/components/ui/button";
import { FieldError, Input, Label } from "@/components/ui/field";
import { submitKeepingValues } from "@/lib/keep-values";
import { safely } from "@/lib/safely";
import { updateSettingAction } from "../../actions";

const updateSetting = safely(updateSettingAction);

export function SettingRow({ settingKey, value, min, max, label, unit, help, confirmLower }: {
  settingKey: string; value: number; min: number; max: number; label: string; unit: string; help: string;
  /** Asked before saving a lower value than the stored one. */
  confirmLower?: string;
}) {
  const [state, action, pending] = useActionState(updateSetting, {});
  const [text, setText] = useState(String(value));
  const [left, setLeft] = useState(false);
  const [edited, setEdited] = useState(false); // since the last save

  // Digits only: the browser reports "" for anything that is not a number.
  const n = /^\d+$/.test(text) ? Number(text) : NaN;
  const invalid = !(n >= min && n <= max);
  // Saving is blocked at once, but an empty or low number only turns red after leaving
  // the field: "90" starts as "9".
  const showError = invalid && (left || (text !== "" && !(n < min)));
  const errorId = `set-${settingKey}-error`;
  const helpId = `set-${settingKey}-help`;

  function submit(e: React.FormEvent<HTMLFormElement>) {
    if (invalid || (confirmLower && n < value && !window.confirm(confirmLower))) return e.preventDefault();
    setEdited(false);
    submitKeepingValues(action)(e);
  }
  return (
    <form noValidate onSubmit={submit} className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between sm:gap-6">
      <input type="hidden" name="key" value={settingKey} />
      <div className="min-w-0 sm:flex-1">
        <Label htmlFor={`set-${settingKey}`} className="mb-0.5">{label}</Label>
        <p id={helpId} className="text-sm text-ink-soft">{help}</p>
        {state.message && !edited && !pending && <p role="status" className={state.ok ? "mt-1 text-sm text-ok" : "mt-1 text-sm text-bad"}>{state.message}</p>}
      </div>
      <div className="sm:shrink-0">
        <div className="flex items-center gap-2">
          <div className="relative flex-1 sm:w-36 sm:flex-none">
            <Input
              id={`set-${settingKey}`}
              name="value"
              type="number"
              inputMode="numeric"
              min={min}
              max={max}
              step={1}
              value={text}
              onChange={(e) => { setText(e.target.value); setLeft(false); setEdited(true); }}
              onBlur={() => setLeft(true)}
              aria-invalid={showError || undefined}
              aria-describedby={showError ? `${helpId} ${errorId}` : helpId}
              className="tabular h-11 [appearance:textfield] pr-18 [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none aria-[invalid=true]:bg-[#fdecea]"
            />
            <span className="pointer-events-none absolute top-1/2 right-3.5 -translate-y-1/2 text-sm text-ink-soft">{unit}</span>
          </div>
          <Button type="submit" variant="outline" loading={pending} disabled={pending || invalid} className="h-11 shrink-0">Guardar</Button>
        </div>
        <FieldError id={errorId} message={showError ? `Inválido: debe ser entre ${min} y ${max}.` : undefined} />
      </div>
    </form>
  );
}
