"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/field";
import { submitKeepingValues } from "@/lib/keep-values";
import { updateSettingAction } from "../../actions";

export function SettingRow({ settingKey, value, canEdit, label, unit, help }: {
  settingKey: string; value: number; canEdit: boolean; label: string; unit: string; help: string;
}) {
  const [state, action, pending] = useActionState(updateSettingAction, {});
  return (
    <form onSubmit={submitKeepingValues(action)} className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between sm:gap-6">
      <input type="hidden" name="key" value={settingKey} />
      <div className="min-w-0 sm:flex-1">
        <Label htmlFor={`set-${settingKey}`} className="mb-0.5">{label}</Label>
        <p className="text-sm text-ink-soft">{help}</p>
        {state.message && <p role="status" className={state.ok ? "mt-1 text-sm text-ok" : "mt-1 text-sm text-bad"}>{state.message}</p>}
      </div>
      <div className="flex items-center gap-2 sm:shrink-0">
        <div className="relative flex-1 sm:w-36 sm:flex-none">
          <Input
            id={`set-${settingKey}`}
            name="value"
            type="number"
            inputMode="numeric"
            min={1}
            max={3650}
            defaultValue={value}
            disabled={!canEdit}
            className="tabular h-11 pr-20"
          />
          <span className="pointer-events-none absolute top-1/2 right-3.5 -translate-y-1/2 text-sm text-ink-soft">{unit}</span>
        </div>
        {canEdit && <Button type="submit" variant="outline" loading={pending} className="h-11 shrink-0">Guardar</Button>}
      </div>
    </form>
  );
}
