"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { Eye, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Callout, FieldError, Hint, Label, Select, Textarea } from "@/components/ui/field";
import { submitKeepingValues } from "@/lib/keep-values";
import { allowedTransitions, statusLabel, type AdminRole, type ReportStatus } from "@/lib/domain";
import {
  changeStatusAction, revealContactAction, revokeTrackingAction, type ActionState,
} from "../../../actions";

function Result({ state }: { state: ActionState }) {
  if (!state.message) return null;
  return <Callout tone={state.ok ? "ok" : "bad"} className="mt-3 text-sm"><span role="status">{state.message}</span></Callout>;
}

export function StatusForm({ reportId, status, role }: { reportId: string; status: ReportStatus; role: AdminRole }) {
  const [state, action, pending] = useActionState(changeStatusAction, {});
  const formRef = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state.ok) formRef.current?.reset();
  }, [state]);
  const options = allowedTransitions(role, status);
  if (options.length === 0) return <p className="text-sm text-ink-soft">Tu rol no puede cambiar el estado desde «{statusLabel(status)}».</p>;
  return (
    <form ref={formRef} onSubmit={submitKeepingValues(action)} className="space-y-4">
      <input type="hidden" name="reportId" value={reportId} />
      <div>
        <Label htmlFor="newStatus">Nuevo estado</Label>
        <Select id="newStatus" name="newStatus" required defaultValue={options[0]}>
          {options.map((s) => <option key={s} value={s}>{statusLabel(s)}</option>)}
        </Select>
      </div>
      <div>
        <Label htmlFor="st-note">Observación interna <span className="font-normal text-ink-soft">(opcional)</span></Label>
        <Textarea id="st-note" name="internalNote" rows={3} maxLength={4000} className="min-h-24" />
        <Hint>Solo la ven administradores.</Hint>
      </div>
      <div>
        <Label htmlFor="st-pub">Mensaje para quien reportó <span className="font-normal text-ink-soft">(opcional)</span></Label>
        <Textarea id="st-pub" name="publicMessage" rows={2} maxLength={600} className="min-h-20" />
        <Hint>Aparece en /seguimiento. No incluyas datos personales ni nombres.</Hint>
        <FieldError message={state.fields?.publicMessage} />
      </div>
      <Button type="submit" loading={pending} className="w-full sm:w-auto">Cambiar estado</Button>
      <Result state={state} />
    </form>
  );
}

export function ContactReveal({ reportId }: { reportId: string }) {
  const [state, setState] = useState<{ loading?: boolean; value?: string; type?: string; error?: string }>({});
  async function reveal() {
    if (!window.confirm("Ver el contacto queda registrado en el historial de cambios. ¿Continuar?")) return;
    setState({ loading: true });
    const r = await revealContactAction(reportId);
    setState(r.ok ? { value: r.value, type: r.type } : { error: r.message });
  }
  if (state.value) {
    const label = state.type === "email" ? "Correo" : state.type === "phone" ? "Teléfono" : "Contacto";
    return <p className="rounded-xl bg-paper-2 px-4 py-3"><span className="text-sm text-ink-soft">{label}: </span><span className="font-semibold break-all select-all">{state.value}</span></p>;
  }
  return (
    <div>
      <Button type="button" variant="outline" size="sm" onClick={reveal} disabled={state.loading}>
        {state.loading ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : <Eye className="size-4" aria-hidden="true" />} Mostrar contacto
      </Button>
      <FieldError message={state.error} />
    </div>
  );
}

export function RevokeForm({ reportId }: { reportId: string }) {
  const [state, action, pending] = useActionState(revokeTrackingAction, {});
  return (
    <form
      action={action}
      onSubmit={(e) => {
        if (!window.confirm("Quien reportó ya no podrá consultar el estado con su código. ¿Revocar?")) e.preventDefault();
      }}
    >
      <input type="hidden" name="reportId" value={reportId} />
      <Button type="submit" variant="ghost" size="sm" loading={pending} className="text-bad">Revocar código de seguimiento</Button>
      <Result state={state} />
    </form>
  );
}
