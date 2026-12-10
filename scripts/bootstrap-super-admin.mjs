#!/usr/bin/env node
// Creates the FIRST super_admin. Run once, from a trusted machine, never from
// the web app. Refuses to run if a super_admin already exists (the database
// function public.bootstrap_super_admin enforces it too).
//
//   SUPABASE_URL=… SUPABASE_SERVICE_ROLE_KEY=… node scripts/bootstrap-super-admin.mjs persona@dominio
//
// No password is set: the person signs in at /admin/login with "Entrar con
// Google" using this same e-mail, and Supabase links the Google identity.
import { createClient } from "@supabase/supabase-js";

const email = process.argv[2];
const url = process.env.SUPABASE_URL ?? process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!email || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
  console.error("Uso: node scripts/bootstrap-super-admin.mjs <correo>");
  process.exit(1);
}
if (!url || !key) {
  console.error("Faltan SUPABASE_URL (o NEXT_PUBLIC_SUPABASE_URL) y SUPABASE_SERVICE_ROLE_KEY en el entorno.");
  process.exit(1);
}

const supabase = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });

const { count, error: countError } = await supabase
  .from("admin_profiles")
  .select("user_id", { count: "exact", head: true })
  .eq("role", "super_admin");
if (countError) {
  console.error("No se pudo consultar admin_profiles. ¿Aplicaste las migraciones?", countError.message);
  process.exit(1);
}
if (count && count > 0) {
  console.error("Ya existe un super_admin. Usa el panel /admin/users para invitar a más administradores.");
  process.exit(1);
}

const { data, error } = await supabase.auth.admin.createUser({ email: email.toLowerCase(), email_confirm: true });
if (error || !data.user) {
  console.error("No se pudo crear el usuario:", error?.message);
  process.exit(1);
}

const { error: rpcError } = await supabase.rpc("bootstrap_super_admin", { p_user_id: data.user.id });
if (rpcError) {
  await supabase.auth.admin.deleteUser(data.user.id);
  console.error("No se pudo asignar el rol:", rpcError.message);
  process.exit(1);
}

console.log(`\nsuper_admin creado: ${email}`);
console.log("Entra en /admin/login con «Entrar con Google» usando esa misma cuenta de Google.\n");
