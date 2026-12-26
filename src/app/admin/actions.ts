"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { adminErrorMessage, adminForAction } from "@/lib/auth";
import { serverConfig } from "@/lib/env";
import { createServiceClient, createSessionClient } from "@/lib/supabase/server";
import { decryptContact } from "@/lib/tokens";
import {
  fieldErrors, intakeSchema, inviteSchema, messageSchema, profileUpdateSchema, settingSchema, statusChangeSchema,
} from "@/lib/validation";

export type ActionState = { ok?: boolean; message?: string; fields?: Record<string, string> };

const DENIED: ActionState = { ok: false, message: "Tu sesión expiró o no tienes permiso. Vuelve a iniciar sesión." };

function str(form: FormData, key: string) {
  const v = form.get(key);
  // Browsers send a line break as two characters; the field counted one.
  return typeof v === "string" ? v.replace(/\r\n/g, "\n") : undefined;
}

export async function changeStatusAction(_: ActionState, form: FormData): Promise<ActionState> {
  const admin = await adminForAction();
  if (!admin) return DENIED;
  const parsed = statusChangeSchema.safeParse({
    reportId: str(form, "reportId"),
    newStatus: str(form, "newStatus"),
    internalNote: str(form, "internalNote"),
  });
  if (!parsed.success) return { ok: false, message: "Revisa los campos.", fields: fieldErrors(parsed.error) };
  const d = parsed.data;
  const { error } = await admin.supabase.rpc("admin_change_status", {
    p_report_id: d.reportId,
    p_new_status: d.newStatus,
    p_internal_note: d.internalNote ?? null,
    p_public_message: null,
  });
  if (error) return { ok: false, message: adminErrorMessage(error) };
  revalidatePath(`/admin/reports/${d.reportId}`);
  return { ok: true, message: "Estado actualizado." };
}

/** Shown to the reporter in /seguimiento. It never changes the status. */
export async function sendMessageAction(_: ActionState, form: FormData): Promise<ActionState> {
  const admin = await adminForAction();
  if (!admin) return DENIED;
  const parsed = messageSchema.safeParse({ reportId: str(form, "reportId"), publicMessage: str(form, "publicMessage") });
  if (!parsed.success) return { ok: false, fields: fieldErrors(parsed.error) };
  const { error } = await admin.supabase.rpc("admin_add_note", {
    p_report_id: parsed.data.reportId,
    p_kind: "follow_up",
    p_internal_note: null,
    p_public_message: parsed.data.publicMessage,
  });
  if (error) return { ok: false, message: adminErrorMessage(error) };
  revalidatePath(`/admin/reports/${parsed.data.reportId}`);
  return { ok: true, message: "Mensaje enviado." };
}

/** Decrypts the contact on demand; the database call writes the audit row. */
export async function revealContactAction(reportId: string): Promise<{ ok: boolean; type?: string; value?: string; message?: string }> {
  const admin = await adminForAction();
  if (!admin) return { ok: false, message: "No tienes permiso para ver datos de contacto." };
  if (!/^[0-9a-f-]{36}$/i.test(reportId)) return { ok: false, message: "Identificador no válido." };
  const { data, error } = await admin.supabase.rpc("admin_get_contact", { p_report_id: reportId });
  if (error) return { ok: false, message: adminErrorMessage(error) };
  if (!data) return { ok: false, message: "Este reporte no tiene contacto." };
  try {
    const row = data as { contact_type: string; encrypted_value: string };
    return { ok: true, type: row.contact_type, value: decryptContact(row.encrypted_value, serverConfig().contactKey) };
  } catch {
    return { ok: false, message: "No se pudo descifrar el contacto. Avisa a quien administra el sistema." };
  }
}

export async function revokeTrackingAction(_: ActionState, form: FormData): Promise<ActionState> {
  const admin = await adminForAction();
  if (!admin) return DENIED;
  const reportId = str(form, "reportId") ?? "";
  const { error } = await admin.supabase.rpc("admin_revoke_tracking", { p_report_id: reportId });
  if (error) return { ok: false, message: adminErrorMessage(error) };
  revalidatePath(`/admin/reports/${reportId}`);
  return { ok: true, message: "Código de seguimiento revocado." };
}

export async function inviteAdminAction(_: ActionState, form: FormData): Promise<ActionState> {
  const admin = await adminForAction(["super_admin"]);
  if (!admin) return DENIED;
  const parsed = inviteSchema.safeParse({
    email: str(form, "email"),
    role: str(form, "role"),
    displayName: str(form, "displayName"),
  });
  if (!parsed.success) return { ok: false, message: "Revisa los campos.", fields: fieldErrors(parsed.error) };
  const d = parsed.data;

  // No e-mail is sent and no password is set: the account exists only so
  // that the person's Google sign-in links to it. Public sign-ups stay off, so
  // an e-mail that is not on this list cannot sign in at all.
  const service = createServiceClient();
  const email = d.email.toLowerCase();
  let userId: string | null = null;
  let created = false;
  const made = await service.auth.admin.createUser({ email, email_confirm: true });
  if (made.data.user) {
    userId = made.data.user.id;
    created = true;
  } else {
    userId = await findUserIdByEmail(service, email);
  }
  if (!userId) return { ok: false, message: "No se pudo autorizar ese correo. Inténtalo nuevamente." };

  // The role is granted by the database, which re-checks that the caller is
  // a super_admin signed in with Google and writes the audit row.
  const { error } = await admin.supabase.rpc("admin_create_profile", {
    p_user_id: userId,
    p_role: d.role,
    p_display_name: d.displayName ?? null,
  });
  if (error) {
    if (created) await service.auth.admin.deleteUser(userId);
    return { ok: false, message: error.code === "23505" ? "Ese correo ya es administrador." : adminErrorMessage(error) };
  }
  revalidatePath("/admin/users");
  return { ok: true, message: `Listo. ${email} ya puede entrar con Google en /admin/login.` };
}

async function findUserIdByEmail(service: ReturnType<typeof createServiceClient>, email: string): Promise<string | null> {
  for (let page = 1; page <= 20; page++) {
    const { data, error } = await service.auth.admin.listUsers({ page, perPage: 200 });
    if (error) return null;
    const hit = data.users.find((u) => u.email?.toLowerCase() === email);
    if (hit) return hit.id;
    if (data.users.length < 200) return null;
  }
  return null;
}

export async function updateAdminAction(_: ActionState, form: FormData): Promise<ActionState> {
  const admin = await adminForAction(["super_admin"]);
  if (!admin) return DENIED;
  const parsed = profileUpdateSchema.safeParse({
    userId: str(form, "userId"),
    role: str(form, "role"),
    active: str(form, "active") === "true",
  });
  if (!parsed.success) return { ok: false, message: "Datos no válidos." };
  const d = parsed.data;
  const { error } = await admin.supabase.rpc("admin_update_profile", {
    p_user_id: d.userId,
    p_role: d.role,
    p_active: d.active,
  });
  if (error) return { ok: false, message: adminErrorMessage(error) };
  revalidatePath("/admin/users");
  return { ok: true, message: "Perfil actualizado." };
}

export async function setIntakeAction(_: ActionState, form: FormData): Promise<ActionState> {
  const admin = await adminForAction(["super_admin"]);
  if (!admin) return DENIED;
  const parsed = intakeSchema.safeParse({ open: str(form, "open"), message: str(form, "message") ?? "" });
  if (!parsed.success) return { ok: false, message: "No se guardó. Revisa el mensaje de la pausa.", fields: fieldErrors(parsed.error) };
  const { error } = await admin.supabase.rpc("admin_set_intake", { p_open: parsed.data.open, p_message: parsed.data.message });
  if (error) return { ok: false, message: adminErrorMessage(error) };
  revalidatePath("/admin/settings");
  return { ok: true, message: parsed.data.open ? "La recepción está abierta." : "La recepción está en pausa." };
}

export async function updateSettingAction(_: ActionState, form: FormData): Promise<ActionState> {
  const admin = await adminForAction(["super_admin"]);
  if (!admin) return DENIED;
  const parsed = settingSchema.safeParse({ key: str(form, "key"), value: str(form, "value") });
  if (!parsed.success) return { ok: false, message: fieldErrors(parsed.error).value ?? "Valor no válido." };
  const { error } = await admin.supabase.rpc("admin_update_setting", { p_key: parsed.data.key, p_value: parsed.data.value });
  if (error) return { ok: false, message: adminErrorMessage(error) };
  revalidatePath("/admin/settings");
  return { ok: true, message: "Configuración guardada." };
}

export async function signOutAction() {
  const supabase = await createSessionClient();
  if (supabase) await supabase.auth.signOut();
  redirect("/admin/login");
}
