"use client";

import { useActionState, useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Callout, FieldError, Input, Label, Select } from "@/components/ui/field";
import { submitKeepingValues } from "@/lib/keep-values";
import { safely } from "@/lib/safely";
import { ROLE_LABELS, type AdminRole } from "@/lib/domain";
import { inviteAdminAction, updateAdminAction, type ActionState } from "../../actions";

const inviteAdmin = safely(inviteAdminAction);
const updateAdmin = safely(updateAdminAction);

function Result({ state }: { state: ActionState }) {
  if (!state.message) return null;
  return <Callout tone={state.ok ? "ok" : "bad"} className="mt-3 text-sm"><span role="status">{state.message}</span></Callout>;
}

export function InviteForm() {
  const [state, action, pending] = useActionState(inviteAdmin, {});
  const formRef = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state.ok) formRef.current?.reset();
  }, [state]);
  return (
    <form ref={formRef} onSubmit={submitKeepingValues(action)} className="space-y-4">
      <div>
        <Label htmlFor="inv-email">Correo</Label>
        <Input id="inv-email" name="email" type="email" required autoComplete="off" aria-invalid={!!state.fields?.email} />
        <FieldError message={state.fields?.email} />
      </div>
      <div>
        <Label htmlFor="inv-name">Nombre visible <span className="font-normal text-ink-soft">(opcional)</span></Label>
        <Input id="inv-name" name="displayName" maxLength={80} />
      </div>
      <div>
        <Label htmlFor="inv-role">Rol</Label>
        <Select id="inv-role" name="role" defaultValue="student_admin">
          {(Object.keys(ROLE_LABELS) as AdminRole[]).map((r) => <option key={r} value={r}>{ROLE_LABELS[r]}</option>)}
        </Select>
      </div>
      <Button type="submit" loading={pending} className="w-full sm:w-auto">Autorizar correo</Button>
      <Result state={state} />
    </form>
  );
}

export function ProfileRow({ userId, email, displayName, role, active, isSelf, meta, idPrefix = "p" }: {
  userId: string; email: string; displayName: string | null; role: AdminRole; active: boolean; isSelf: boolean; meta: string; idPrefix?: string;
}) {
  const [state, action, pending] = useActionState(updateAdmin, {});
  return (
    <div>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div className="min-w-0">
          <p className="truncate font-semibold">{displayName ?? email} {isSelf && <span className="text-sm font-normal text-ink-soft">(tú)</span>}</p>
          {displayName && <p className="truncate text-sm text-ink-soft">{email}</p>}
          <p className="text-xs text-ink-faint">{meta}</p>
        </div>
        {!active && <span className="rounded-full bg-ink/8 px-2.5 py-0.5 text-xs font-semibold text-ink-soft">Desactivado</span>}
      </div>
      {isSelf ? (
        <p className="mt-2 text-sm text-ink-soft">{ROLE_LABELS[role]} · No puedes modificar tu propio perfil.</p>
      ) : (
        <form
          className="mt-3 grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-end"
          onSubmit={(e) => {
            const data = new FormData(e.currentTarget);
            if (data.get("active") === "false" && active && !window.confirm(`¿Desactivar a ${email}? Perderá el acceso de inmediato.`)) e.preventDefault();
            submitKeepingValues(action)(e);
          }}
        >
          <input type="hidden" name="userId" value={userId} />
          <div className="col-span-2 sm:col-span-1">
            <Label htmlFor={`${idPrefix}-role-${userId}`} className="sr-only">Rol</Label>
            <Select id={`${idPrefix}-role-${userId}`} name="role" defaultValue={role} className="h-11 sm:w-56 sm:text-sm">
              {(Object.keys(ROLE_LABELS) as AdminRole[]).map((r) => <option key={r} value={r}>{ROLE_LABELS[r]}</option>)}
            </Select>
          </div>
          <div>
            <Label htmlFor={`${idPrefix}-active-${userId}`} className="sr-only">Acceso</Label>
            <Select id={`${idPrefix}-active-${userId}`} name="active" defaultValue={String(active)} className="h-11 sm:w-40 sm:text-sm">
              <option value="true">Activo</option>
              <option value="false">Desactivado</option>
            </Select>
          </div>
          <Button type="submit" variant="outline" loading={pending} className="h-11">Guardar</Button>
        </form>
      )}
      <Result state={state} />
    </div>
  );
}
