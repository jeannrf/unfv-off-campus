"use client";

import { useActionState, useState } from "react";
import { Button } from "@/components/ui/button";
import { FieldError, Label, Textarea } from "@/components/ui/field";
import { submitKeepingValues } from "@/lib/keep-values";
import { safely } from "@/lib/safely";
import { MAX_INTAKE_MESSAGE } from "@/lib/validation";
import { setIntakeAction } from "../../actions";

const setIntake = safely(setIntakeAction);

const OPTIONS = [
  { value: true, label: "Abierta", help: "Cualquiera puede enviar un reporte." },
  { value: false, label: "En pausa", help: "Nadie puede enviar reportes. Los ya enviados se pueden seguir consultando." },
];

export function IntakeForm({ open: saved, message, fallback }: { open: boolean; message: string; fallback: string }) {
  const [state, action, pending] = useActionState(setIntake, {});
  const [open, setOpen] = useState(saved);
  const [edited, setEdited] = useState(false); // since the last save
  const error = state.fields?.message;
  return (
    <form
      onChange={() => setEdited(true)}
      onSubmit={(e) => {
        setEdited(false);
        submitKeepingValues(action)(e);
      }}
    >
      <fieldset>
        <legend className="text-[0.95rem] font-semibold">Recepción de reportes</legend>
        <div className="mt-2 grid gap-2 sm:grid-cols-2">
          {OPTIONS.map((o) => (
            <label key={o.label} className="flex cursor-pointer gap-3 rounded-xl border-2 border-ink/15 bg-paper px-3.5 py-3 has-checked:border-ember has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ember">
              <input type="radio" name="open" value={String(o.value)} checked={open === o.value} onChange={() => setOpen(o.value)} className="mt-1 size-4 shrink-0 accent-ember outline-none" />
              <span>
                <span className="block font-semibold">{o.label}</span>
                <span className="block text-sm text-ink-soft">{o.help}</span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>
      {/* Only hidden while open, so the text is kept for the next pause. */}
      <div className={open ? "hidden" : "mt-4"}>
        <Label htmlFor="intake-message">Mensaje para quien entre al formulario</Label>
        <Textarea
          id="intake-message"
          name="message"
          defaultValue={message}
          maxLength={MAX_INTAKE_MESSAGE}
          placeholder={fallback}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? "intake-message-error" : "intake-message-hint"}
          className="min-h-24"
        />
        <p id="intake-message-hint" className="mt-1 text-sm text-ink-soft">Opcional, hasta {MAX_INTAKE_MESSAGE} caracteres. Si lo dejas vacío, se muestra el texto de ejemplo.</p>
        <FieldError id="intake-message-error" message={error} />
      </div>
      <div className="mt-4 flex items-center justify-end gap-3">
        {state.message && !edited && !pending && <p role="status" className={state.ok ? "text-sm text-ok" : "text-sm text-bad"}>{state.message}</p>}
        <Button type="submit" variant="outline" loading={pending}>Guardar</Button>
      </div>
    </form>
  );
}
