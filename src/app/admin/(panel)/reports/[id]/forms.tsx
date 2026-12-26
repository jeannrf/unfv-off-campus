"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { ChevronDown, Eye, Loader2 } from "lucide-react";
import { StatusBadge } from "@/components/admin-ui";
import { Button } from "@/components/ui/button";
import { Callout, FieldError, Hint, Label, Textarea } from "@/components/ui/field";
import { submitKeepingValues } from "@/lib/keep-values";
import { safely } from "@/lib/safely";
import { nextStatus, type ReportStatus } from "@/lib/domain";
import {
  changeStatusAction, revealContactAction, revokeTrackingAction, sendMessageAction, type ActionState,
} from "../../../actions";

const changeStatus = safely(changeStatusAction);
const sendMessage = safely(sendMessageAction);
const revokeTracking = safely(revokeTrackingAction);

function Result({ state }: { state: ActionState }) {
  if (!state.message) return null;
  return <Callout tone={state.ok ? "ok" : "bad"} className="mt-3 text-sm"><span role="status">{state.message}</span></Callout>;
}

export function StatusForm({ reportId, status }: { reportId: string; status: ReportStatus }) {
  const [state, action, pending] = useActionState(changeStatus, {});
  const formRef = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state.ok) formRef.current?.reset();
  }, [state]);
  const next = nextStatus(status);
  return (
    <form ref={formRef} onSubmit={submitKeepingValues(action)} className="-mt-2 space-y-3">
      <p className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <StatusBadge status={status} />
        <span role="status" className="text-sm font-semibold text-ok">{state.ok && !pending && state.message}</span>
      </p>
      <input type="hidden" name="reportId" value={reportId} />
      <input type="hidden" name="newStatus" value={next} />
      <details className="group">
        <summary className="inline-flex min-h-11 cursor-pointer list-none items-center gap-1.5 text-sm font-semibold text-ink-soft [&::-webkit-details-marker]:hidden">
          <ChevronDown className="size-4 transition-transform group-open:rotate-180" aria-hidden="true" /> Agregar nota interna (opcional)
        </summary>
        <Label htmlFor="st-note" className="sr-only">Nota interna</Label>
        <Textarea id="st-note" name="internalNote" rows={3} maxLength={4000} className="mt-1 min-h-24" />
        <Hint>Solo la ven administradores. Se guarda al cambiar el estado. No copies aquí el testimonio ni datos que identifiquen a alguien.</Hint>
        <FieldError message={state.fields?.internalNote} />
      </details>
      <Button type="submit" loading={pending} className="w-full sm:w-auto">{next === "RESOLVED" ? "Marcar como revisado" : "Volver a «En revisión»"}</Button>
      {!state.ok && <Result state={state} />}
    </form>
  );
}

export function MessageForm({ reportId }: { reportId: string }) {
  const [state, action, pending] = useActionState(sendMessage, {});
  const formRef = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state.ok) formRef.current?.reset();
  }, [state]);
  return (
    <form
      ref={formRef}
      onSubmit={(e) => {
        const text = String(new FormData(e.currentTarget).get("publicMessage") ?? "").trim();
        if (pending || (text && !window.confirm("Quien reportó podrá leer este mensaje y no se puede editar ni borrar. ¿Enviar?"))) e.preventDefault();
        submitKeepingValues(action)(e);
      }}
      className="space-y-3"
    >
      <input type="hidden" name="reportId" value={reportId} />
      <div>
        <Label htmlFor="msg-pub">Nuevo mensaje</Label>
        <Textarea id="msg-pub" name="publicMessage" rows={3} maxLength={600} required className="min-h-24" />
        <FieldError message={state.fields?.publicMessage} />
      </div>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <Button type="submit" loading={pending} className="w-full sm:w-auto">Enviar mensaje</Button>
        <span role="status" className="text-sm font-semibold text-ok">{state.ok && !pending && state.message}</span>
      </div>
      {!state.ok && <Result state={state} />}
    </form>
  );
}

export function ContactReveal({ reportId }: { reportId: string }) {
  const [state, setState] = useState<{ loading?: boolean; value?: string; type?: string; error?: string }>({});
  async function reveal() {
    if (!window.confirm("Ver el contacto queda registrado en el historial de cambios. ¿Continuar?")) return;
    setState({ loading: true });
    try {
      const r = await revealContactAction(reportId);
      setState(r.ok ? { value: r.value, type: r.type } : { error: r.message });
    } catch {
      setState({ error: "No se pudo cargar. Revisa tu conexión e inténtalo otra vez." });
    }
  }
  if (state.value) {
    const label = state.type === "email" ? "Correo" : state.type === "phone" ? "Teléfono" : "Contacto";
    return <p className="rounded-xl bg-paper-2 px-4 py-3"><span className="text-sm text-ink-soft">{label}: </span><span className="font-semibold break-all select-all">{state.value}</span></p>;
  }
  return (
    <div>
      <Button type="button" variant="outline" size="sm" onClick={reveal} disabled={state.loading}>
        {state.loading ? <Loader2 className="size-4 animate-spin motion-reduce:animate-none" aria-hidden="true" /> : <Eye className="size-4" aria-hidden="true" />} Mostrar contacto
      </Button>
      <FieldError message={state.error} />
    </div>
  );
}

export function RevokeForm({ reportId }: { reportId: string }) {
  const [state, action, pending] = useActionState(revokeTracking, {});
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
