import { createHash, randomUUID } from "node:crypto";
import { Pool } from "pg";
import { testDatabaseUrl } from "./apply";

export type Actor =
  | { kind: "anon" }
  | { kind: "service" }
  | { kind: "user"; id: string; method?: "oauth" | "password" | "otp" | null };

let pool: Pool | null = null;

export function db(): Pool {
  if (!pool) {
    const url = new URL(testDatabaseUrl());
    url.pathname = "/offcampus_test";
    pool = new Pool({ connectionString: url.toString(), max: 4 });
  }
  return pool;
}

export async function closeDb() {
  await pool?.end();
  pool = null;
}

/** Runs one statement as the given actor, exactly like PostgREST would. */
export async function run<T = Record<string, unknown>>(actor: Actor, sql: string, params: unknown[] = []): Promise<T[]> {
  const client = await db().connect();
  try {
    await client.query("begin");
    if (actor.kind === "anon") {
      await client.query("set local role anon");
      await client.query("select set_config('request.jwt.claims', $1, true)", [JSON.stringify({ role: "anon" })]);
    } else if (actor.kind === "service") {
      await client.query("set local role service_role");
      await client.query("select set_config('request.jwt.claims', $1, true)", [JSON.stringify({ role: "service_role" })]);
    } else {
      await client.query("set local role authenticated");
      await client.query("select set_config('request.jwt.claims', $1, true)", [
        JSON.stringify({
          sub: actor.id,
          role: "authenticated",
          aal: "aal1",
          ...(actor.method === null ? {} : { amr: [{ method: actor.method ?? "oauth", timestamp: 1 }] }),
        }),
      ]);
    }
    const res = await client.query(sql, params);
    await client.query("commit");
    return res.rows as T[];
  } catch (err) {
    await client.query("rollback");
    throw err;
  } finally {
    client.release();
  }
}

/** Superuser access for seeding and for asserting on state. */
export async function root<T = Record<string, unknown>>(sql: string, params: unknown[] = []): Promise<T[]> {
  const res = await db().query(sql, params);
  return res.rows as T[];
}

export function hash(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

let refCounter = 0;
export function newReference() {
  const alphabet = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";
  refCounter += 1;
  let n = Date.now() + refCounter * 7919;
  let out = "";
  for (let i = 0; i < 6; i++) {
    out += alphabet[n % 32];
    n = Math.floor(n / 32);
  }
  return `OC-${out}`;
}

export async function createUser(email: string): Promise<string> {
  const id = randomUUID();
  await root("insert into auth.users (id, email) values ($1, $2)", [id, email]);
  return id;
}

export async function createAdmin(email: string, role: string, active = true): Promise<string> {
  const id = await createUser(email);
  await root("insert into public.admin_profiles (user_id, role, active) values ($1, $2, $3)", [id, role, active]);
  return id;
}

export async function submitReport(opts: { token: string; type?: "anonymous" | "confidential"; contact?: string }) {
  const rows = await run<{ id: string }>(
    { kind: "service" },
    `select public.submit_report($1, 'harassment', $2, 'Facultad de Ingeniería', 'Aula 204', null, null, $3, $4, $5, $6) as id`,
    [
      newReference(),
      "Descripción de prueba con datos sintéticos, sin personas reales.",
      opts.type ?? "anonymous",
      hash(opts.token),
      opts.contact ? "email" : null,
      opts.contact ? `v1:${opts.contact}` : null,
    ],
  );
  return rows[0].id;
}
