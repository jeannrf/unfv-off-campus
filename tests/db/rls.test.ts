// Authorization tests against the real migrations (see tests/db/apply.ts).
// They prove that visitors and unauthorized users cannot read or alter data.
import { readFileSync } from "node:fs";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { closeDb, createAdmin, createUser, db, hash, root, run, submitReport } from "./helpers";

let student: string;
let reviewer: string;
let superAdmin: string;
let otherSuper: string;
let plainUser: string;
let inactive: string;
let anonReport: string;
let confReport: string;

beforeAll(async () => {
  student = await createAdmin("student@test.invalid", "student_admin");
  reviewer = await createAdmin("inst@test.invalid", "super_admin");
  superAdmin = await createAdmin("super@test.invalid", "super_admin");
  otherSuper = await createAdmin("super2@test.invalid", "super_admin");
  inactive = await createAdmin("inactive@test.invalid", "super_admin", false);
  plainUser = await createUser("user@test.invalid");
  anonReport = await submitReport({ token: "tok-anon" });
  confReport = await submitReport({ token: "tok-conf", type: "confidential", contact: "cipher" });
});

afterAll(closeDb);

const deny = /permission denied|forbidden|row-level security|not allowed|cannot modify your own/;

describe("visitors (anon key)", () => {
  for (const table of [
    "reports", "evidence", "report_contacts", "admin_profiles", "report_history",
    "report_tracking", "access_audit", "app_settings", "rate_limits",
  ]) {
    it(`cannot read ${table}`, async () => {
      await expect(run({ kind: "anon" }, `select * from public.${table}`)).rejects.toThrow(deny);
    });
  }

  it("cannot insert a report directly", async () => {
    await expect(
      run({ kind: "anon" }, `insert into public.reports (reference, category, description, submission_type)
                             values ('OC-AAAAAA', 'other', repeat('x', 40), 'anonymous')`),
    ).rejects.toThrow(deny);
  });

  it("cannot pause the intake", async () => {
    await expect(run({ kind: "anon" }, "select public.admin_set_intake(false, '')")).rejects.toThrow(deny);
  });

  it("cannot call server-only functions with the public key", async () => {
    await expect(run({ kind: "anon" }, "select public.tracking_status($1)", [hash("tok-anon")])).rejects.toThrow(deny);
    await expect(
      run({ kind: "anon" }, "select public.rate_limit_hit('x', 'y', 1, 60)"),
    ).rejects.toThrow(deny);
  });

  it("cannot call admin functions", async () => {
    await expect(run({ kind: "anon" }, "select public.admin_get_report($1)", [anonReport])).rejects.toThrow(deny);
  });
});

describe("authenticated user without an admin profile", () => {
  const me = () => ({ kind: "user" as const, id: plainUser });

  it("sees zero reports", async () => {
    const rows = await run(me(), "select id from public.reports");
    expect(rows).toHaveLength(0);
  });

  it("cannot open a report through the function", async () => {
    await expect(run(me(), "select public.admin_get_report($1)", [anonReport])).rejects.toThrow(deny);
  });

  it("gets no profile from whoami", async () => {
    const [row] = await run<{ w: unknown }>(me(), "select public.admin_whoami() as w");
    expect(row.w).toBeNull();
  });

  it("cannot grant itself a role", async () => {
    await expect(
      run(me(), "insert into public.admin_profiles (user_id, role) values ($1, 'super_admin')", [plainUser]),
    ).rejects.toThrow(deny);
    await expect(
      run(me(), "select public.admin_create_profile($1, 'super_admin')", [plainUser]),
    ).rejects.toThrow(deny);
  });
});

describe("Google sign-in is required", () => {
  it.each(["password", "otp"] as const)("an admin with a %s session sees nothing", async (method) => {
    const me = { kind: "user" as const, id: reviewer, method };
    expect(await run(me, "select id from public.reports")).toHaveLength(0);
    await expect(run(me, "select public.admin_get_report($1)", [anonReport])).rejects.toThrow(deny);
    const [{ w }] = await run<{ w: { oauth: boolean } }>(me, "select public.admin_whoami() as w");
    expect(w.oauth).toBe(false);
  });

  it("a session with no amr claim sees nothing", async () => {
    expect(await run({ kind: "user", id: reviewer, method: null }, "select id from public.reports")).toHaveLength(0);
  });

  it("the same admin signed in with Google does see reports", async () => {
    expect((await run({ kind: "user", id: reviewer }, "select id from public.reports")).length).toBeGreaterThan(0);
  });
});

describe("deactivated admin", () => {
  it("loses every permission", async () => {
    const me = { kind: "user" as const, id: inactive };
    expect(await run(me, "select id from public.reports")).toHaveLength(0);
    await expect(run(me, "select public.admin_get_contact($1)", [confReport])).rejects.toThrow(deny);
  });
});

describe("student_admin", () => {
  const me = () => ({ kind: "user" as const, id: student });

  it("lists all reports (non-sensitive columns)", async () => {
    const rows = await run(me(), "select id, reference, status from public.reports");
    expect(rows.length).toBeGreaterThanOrEqual(2);
  });

  it("cannot select the testimony column directly", async () => {
    await expect(run(me(), "select description from public.reports")).rejects.toThrow(deny);
  });

  it("reads the testimony through the audited function", async () => {
    const before = await root<{ n: string }>(
      "select count(*) n from public.access_audit where admin_id = $1 and action = 'report.view'", [student]);
    const [row] = await run<{ r: { description: string } }>(me(), "select public.admin_get_report($1) as r", [anonReport]);
    expect(row.r.description).toContain("Descripción de prueba");
    const after = await root<{ n: string }>(
      "select count(*) n from public.access_audit where admin_id = $1 and action = 'report.view'", [student]);
    expect(Number(after[0].n)).toBe(Number(before[0].n) + 1);
  });

  it("reads contact data only through the audited function", async () => {
    await expect(run(me(), "select * from public.report_contacts")).rejects.toThrow(deny);
    const [row] = await run<{ c: { encrypted_value: string } }>(me(), "select public.admin_get_contact($1) as c", [confReport]);
    expect(row.c.encrypted_value).toBe("v1:cipher");
    expect(await root("select 1 from public.access_audit where admin_id = $1 and action = 'contact.view'", [student])).toHaveLength(1);
  });

  it("cannot change settings", async () => {
    await expect(run(me(), "select public.admin_update_setting('review_days', 7)")).rejects.toThrow(deny);
    await expect(run(me(), "select public.admin_set_intake(false, '')")).rejects.toThrow(deny);
  });

  it("can revoke a tracking code", async () => {
    const id = await submitReport({ token: "tok-student-revoke" });
    await run(me(), "select public.admin_revoke_tracking($1)", [id]);
    expect(await root("select 1 from public.report_tracking where report_id = $1 and revoked_at is not null", [id])).toHaveLength(1);
  });

  it("cannot read the audit log", async () => {
    expect(await run(me(), "select id from public.access_audit")).toHaveLength(0);
  });

  it("can mark a report as reviewed and reopen it, and nothing else", async () => {
    const status = async () => (await root<{ status: string }>("select status from public.reports where id = $1", [confReport]))[0].status;
    expect(await status()).toBe("UNDER_REVIEW"); // where every report starts
    await run(me(), "select public.admin_change_status($1, 'RESOLVED')", [confReport]);
    expect(await status()).toBe("RESOLVED");
    await run(me(), "select public.admin_change_status($1, 'UNDER_REVIEW')", [confReport]);
    for (const to of ["CLOSED", "RECEIVED"]) {
      await expect(run(me(), "select public.admin_change_status($1, $2)", [confReport, to])).rejects.toThrow(deny);
    }
  });

  it("can message the reporter after the review, without changing the status", async () => {
    const id = await submitReport({ token: "tok-message" });
    await run(me(), "select public.admin_change_status($1, 'RESOLVED')", [id]);
    await run(me(), "select public.admin_add_note($1, 'follow_up', null, 'Se tomaron medidas.')", [id]);
    const [{ t }] = await run<{ t: { status: string; messages: { message: string }[] } }>({ kind: "service" }, "select public.tracking_status($1) as t", [hash("tok-message")]);
    expect(t.status).toBe("RESOLVED");
    expect(t.messages.map((m) => m.message)).toEqual(["Recibimos tu reporte.", "Se tomaron medidas."]);
    expect(await root("select 1 from public.access_audit where report_id = $1 and action = 'report.note'", [id])).toHaveLength(1);
  });

  it("the removed statuses and referral no longer exist", async () => {
    await expect(run(me(), "select public.admin_change_status($1, 'REFERRED')", [anonReport])).rejects.toThrow(/invalid input value for enum/);
    await expect(run(me(), "select public.admin_change_status($1, 'NEEDS_INFORMATION')", [anonReport])).rejects.toThrow(/invalid input value for enum/);
    await expect(run(me(), "select public.admin_refer($1, 'x')", [anonReport])).rejects.toThrow(/does not exist/);
  });

  it("cannot manage admins", async () => {
    await expect(run(me(), "select * from public.admin_list_admins()")).rejects.toThrow(deny);
    await expect(run(me(), "select public.admin_update_profile($1, 'super_admin', true)", [student])).rejects.toThrow(deny);
  });

  it("cannot write tables directly", async () => {
    await expect(run(me(), "update public.reports set status = 'CLOSED' where id = $1", [anonReport])).rejects.toThrow(deny);
    await expect(run(me(), "delete from public.report_history")).rejects.toThrow(deny);
    await expect(run(me(), "update public.admin_profiles set role = 'super_admin' where user_id = $1", [student])).rejects.toThrow(deny);
  });
});

describe("super_admin on a report", () => {
  const me = () => ({ kind: "user" as const, id: reviewer });

  it("reads contact data and the read is audited", async () => {
    const [row] = await run<{ c: { encrypted_value: string } }>(me(), "select public.admin_get_contact($1) as c", [confReport]);
    expect(row.c.encrypted_value).toBe("v1:cipher");
    const audit = await root("select 1 from public.access_audit where admin_id = $1 and action = 'contact.view'", [reviewer]);
    expect(audit.length).toBe(1);
  });

  it("can mark a case as reviewed, reopen it, and history records it", async () => {
    await run(me(), "select public.admin_change_status($1, 'RESOLVED')", [anonReport]);
    await run(me(), "select public.admin_change_status($1, 'UNDER_REVIEW')", [anonReport]);
    await expect(run(me(), "select public.admin_change_status($1, 'CLOSED')", [anonReport])).rejects.toThrow(deny);
    await run(me(), "select public.admin_change_status($1, 'RESOLVED', 'hablamos con la autoridad', 'Tu caso fue atendido.')", [anonReport]);
    const [r] = await root<{ status: string }>("select status from public.reports where id = $1", [anonReport]);
    expect(r.status).toBe("RESOLVED");
    const hist = await root<{ admin_id: string }>("select admin_id from public.report_history where report_id = $1 and admin_id is not null", [anonReport]);
    expect(hist.map((h) => h.admin_id)).toEqual([reviewer, reviewer, reviewer]);
  });

  it("cannot change its own role nor manage admins", async () => {
    await expect(run(me(), "select public.admin_update_profile($1, 'super_admin', true)", [reviewer])).rejects.toThrow(deny);
  });
});

describe("super_admin", () => {
  const me = () => ({ kind: "user" as const, id: superAdmin });

  it("lists admins and reads the audit log", async () => {
    const admins = await run(me(), "select * from public.admin_list_admins()");
    expect(admins.length).toBeGreaterThanOrEqual(5);
    expect((await run(me(), "select id from public.access_audit")).length).toBeGreaterThan(0);
  });

  it("cannot modify its own profile", async () => {
    await expect(run(me(), "select public.admin_update_profile($1, 'super_admin', false)", [superAdmin])).rejects.toThrow(deny);
  });

  it("can deactivate another admin, who then loses access", async () => {
    await run(me(), "select public.admin_update_profile($1, 'super_admin', false)", [otherSuper]);
    expect(await run({ kind: "user", id: otherSuper }, "select id from public.reports")).toHaveLength(0);
  });

  it.each([
    ["review_days", 1, 90],
    ["retention_closed_days", 90, 3650],
  ])("keeps %s between %i and %i", async (key, min, max) => {
    const set = (v: number) => run(me(), "select public.admin_update_setting($1, $2)", [key, v]);
    const [{ value }] = await root<{ value: number }>("select value from public.app_settings where key = $1", [key]);
    await expect(set(min - 1)).rejects.toThrow(/value out of range/);
    await expect(set(max + 1)).rejects.toThrow(/value out of range/);
    await set(min);
    await set(max);
    await set(value); // other tests rely on the default
  });

  it("cannot change the fixed technical settings", async () => {
    for (const key of ["evidence_max_files", "evidence_max_mb", "evidence_upload_window_minutes", "tracking_token_days", "intake_open"]) {
      await expect(run(me(), "select public.admin_update_setting($1, 1)", [key])).rejects.toThrow(/unknown setting/);
    }
  });

  it("can pause and reopen the intake, and it is audited", async () => {
    const read = async () => Object.fromEntries((await root<{ key: string; value: unknown }>("select key, value from public.app_settings where key like 'intake_%'")).map((r) => [r.key, r.value]));
    await run(me(), "select public.admin_set_intake(false, '  Volvemos en marzo.  ')");
    expect(await read()).toEqual({ intake_open: false, intake_message: "Volvemos en marzo." });
    await expect(run(me(), "select public.admin_set_intake(true, repeat('x', 301))")).rejects.toThrow(/value out of range/);
    await run(me(), "select public.admin_set_intake(true, '')");
    await run(me(), "select public.admin_set_intake(true, '')"); // no change, no entry
    expect(await read()).toEqual({ intake_open: true, intake_message: "" });
    expect(await root("select 1 from public.access_audit where admin_id = $1 and metadata ->> 'key' = 'intake_open'", [superAdmin])).toHaveLength(2);
  });

  it("cannot delete audit rows", async () => {
    await expect(run(me(), "delete from public.access_audit")).rejects.toThrow(deny);
  });
});

describe("what each key can reach", () => {
  // Fails when a new function is left open by mistake.
  const callable = (role: string) => root<{ name: string }>(
    `select p.proname as name from pg_proc p join pg_namespace n on n.oid = p.pronamespace
     where n.nspname = 'public' and has_function_privilege($1, p.oid, 'execute') order by 1`, [role]);

  it("visitors run nothing, and signed-in users only the admin functions", async () => {
    expect(await callable("anon")).toEqual([]);
    expect((await callable("authenticated")).filter((f) => !f.name.startsWith("admin_"))).toEqual([]);
  });

  it("what the reporter wrote is never read without a trace", async () => {
    for (const column of ["description", "involved_parties", "category_detail", "location", "incident_date", "faculty"]) {
      await expect(run({ kind: "user", id: superAdmin }, `select ${column} from public.reports`)).rejects.toThrow(deny);
    }
    const [{ r }] = await run<{ r: { location: string } }>({ kind: "user", id: superAdmin }, "select public.admin_get_report($1) as r", [anonReport]);
    expect(r.location).toBe("Aula 204");
  });

  it("two super admins cannot deactivate each other at once", async () => {
    const ids = [await createAdmin("race-a@test.invalid", "super_admin"), await createAdmin("race-b@test.invalid", "super_admin")];
    const [a, b] = [await db().connect(), await db().connect()];
    const off = "select public.admin_update_profile($1, 'super_admin', false)";
    try {
      for (const [i, c] of [a, b].entries()) {
        await c.query("begin");
        await c.query("set local role authenticated");
        await c.query("select set_config('request.jwt.claims', $1, true)", [JSON.stringify({ sub: ids[i], amr: [{ method: "oauth" }] })]);
      }
      await a.query(off, [ids[1]]); // not committed yet: the second one must wait
      const second = b.query(off, [ids[0]]).then(() => "done", (e: Error) => e.message);
      await new Promise((r) => setTimeout(r, 300));
      await a.query("commit");
      expect(await second).toBe("forbidden");
    } finally {
      await a.query("rollback");
      await b.query("rollback");
      a.release();
      b.release();
    }
  });
});

describe("append-only even for the server key", () => {
  it("history and audit cannot be rewritten by service_role", async () => {
    await expect(run({ kind: "service" }, "delete from public.access_audit")).rejects.toThrow(/append_only/);
    await expect(run({ kind: "service" }, "update public.report_history set internal_note = 'x'")).rejects.toThrow(/append_only/);
  });
});

describe("tracking", () => {
  it("returns status but never the testimony or internal notes", async () => {
    const [row] = await run<{ t: Record<string, unknown> }>({ kind: "service" }, "select public.tracking_status($1) as t", [hash("tok-anon")]);
    const json = JSON.stringify(row.t);
    expect(row.t.status).toBe("RESOLVED");
    expect(json).not.toContain("Descripción de prueba");
    expect(json).not.toContain("nota interna");
    expect(json).not.toContain("hablamos con la autoridad");
    expect(json).toContain("Tu caso fue atendido.");
  });

  it("rejects an unknown code", async () => {
    const [row] = await run<{ t: unknown }>({ kind: "service" }, "select public.tracking_status($1) as t", [hash("nope")]);
    expect(row.t).toBeNull();
  });

  it("rejects a revoked code", async () => {
    await run({ kind: "user", id: reviewer }, "select public.admin_revoke_tracking($1)", [confReport]);
    const [row] = await run<{ t: unknown }>({ kind: "service" }, "select public.tracking_status($1) as t", [hash("tok-conf")]);
    expect(row.t).toBeNull();
  });

  it("anonymous reports cannot carry contact data", async () => {
    await expect(
      run({ kind: "service" }, `select public.submit_report('OC-ZZZZZZ', 'other', repeat('x', 40), null, null, null, null,
        'anonymous', $1, 'email', 'v1:x')`, [hash("t3")]),
    ).rejects.toThrow(/anonymous/);
  });

  it("keeps the 'other' detail only for the 'other' category", async () => {
    const [{ id }] = await run<{ id: string }>({ kind: "service" }, `select public.submit_report('OC-YYYYYY', 'other', repeat('x', 40), null, null, null, null,
      'anonymous', $1, null, null, '  amenazas en un grupo  ') as id`, [hash("t4")]);
    const [{ id: id2 }] = await run<{ id: string }>({ kind: "service" }, `select public.submit_report('OC-XXXXXX', 'harassment', repeat('x', 40), null, null, null, null,
      'anonymous', $1, null, null, 'no debería guardarse') as id`, [hash("t5")]);
    const rows = await run<{ id: string; category_detail: string | null }>({ kind: "service" },
      "select id, category_detail from public.reports where id in ($1, $2)", [id, id2]);
    expect(rows.find((r) => r.id === id)?.category_detail).toBe("amenazas en un grupo");
    expect(rows.find((r) => r.id === id2)?.category_detail).toBeNull();
  });
});

describe("evidence", () => {
  it("is quarantined until scanned clean and storage paths are never exposed", async () => {
    const [{ id }] = await run<{ id: string }>({ kind: "service" },
      "select public.register_evidence($1, 'q/a.pdf', 'a.pdf', 'application/pdf', 1000, $2) as id",
      [hash("tok-anon"), "a".repeat(64)]);
    const me = { kind: "user" as const, id: student };
    await expect(run(me, "select storage_path from public.evidence")).rejects.toThrow(deny);
    await expect(run(me, "select public.admin_authorize_evidence($1)", [id])).rejects.toThrow(/quarantined/);
    await run({ kind: "service" }, "select public.set_evidence_scan($1, 'clean')", [id]);
    const [row] = await run<{ p: string }>(me, "select public.admin_authorize_evidence($1) as p", [id]);
    expect(row.p).toBe("q/a.pdf");
  });

  it("enforces the per-report file limit", async () => {
    const token = "tok-files";
    await submitReport({ token });
    for (let i = 0; i < 5; i++) {
      await run({ kind: "service" },
        "select public.register_evidence($1, $2, 'f.png', 'image/png', 10, $3)",
        [hash(token), `q/files-${i}.png`, "b".repeat(64)]);
    }
    await expect(
      run({ kind: "service" }, "select public.register_evidence($1, 'q/files-x.png', 'f.png', 'image/png', 10, $2)",
        [hash(token), "b".repeat(64)]),
    ).rejects.toThrow(/too many files/);
  });

  it("accepts compressed audio", async () => {
    const token = "tok-audio";
    await submitReport({ token });
    const [row] = await run<{ id: string }>({ kind: "service" },
      "select public.register_evidence($1, 'q/a.mp3', 'audio-1.mp3', 'audio/mpeg', 10, $2) as id", [hash(token), "d".repeat(64)]);
    expect(row.id).toBeTruthy();
  });

  it("rejects disallowed MIME types at the database level", async () => {
    await expect(
      run({ kind: "service" }, "select public.register_evidence($1, 'q/x.html', 'x.html', 'text/html', 10, $2)",
        [hash("tok-anon"), "c".repeat(64)]),
    ).rejects.toThrow(/check constraint/);
  });
});

describe("retention", () => {
  const purge = () => run<{ storage_path: string }>({ kind: "service" }, "select storage_path from public.purge_expired_reports()");

  /** Sets status and age directly; the touch trigger would reset updated_at. */
  async function aged(token: string, status: string, days: number) {
    const id = await submitReport({ token });
    await root("alter table public.reports disable trigger reports_touch");
    try {
      await root("update public.reports set status = $2::public.report_status, updated_at = now() - make_interval(days => $3) where id = $1", [id, status, days]);
    } finally {
      await root("alter table public.reports enable trigger reports_touch");
    }
    return id;
  }

  it("deletes expired resolved and closed reports with their files, and nothing else", async () => {
    const resolved = await aged("tok-ret-resolved", "RESOLVED", 731);
    const closed = await aged("tok-ret-closed", "CLOSED", 731);
    const recent = await aged("tok-ret-recent", "RESOLVED", 729);
    const received = await aged("tok-ret-received", "RECEIVED", 2000);
    const open = await aged("tok-ret-open", "UNDER_REVIEW", 2000);
    await root(
      `insert into public.evidence (report_id, storage_path, original_filename, mime_type, file_size, sha256)
       values ($1, 'q/ret-old.png', 'a.png', 'image/png', 10, $3), ($2, 'q/ret-new.png', 'b.png', 'image/png', 10, $3)`,
      [resolved, recent, "d".repeat(64)],
    );

    const audits = async () => (await root("select 1 from public.access_audit where action = 'retention.purge'")).length;
    const before = await audits();
    expect((await purge()).map((r) => r.storage_path)).toEqual(["q/ret-old.png"]);
    expect(await audits()).toBe(before + 1);
    // Still pending until Storage confirms, and nothing else is recorded.
    expect((await purge()).map((r) => r.storage_path)).toEqual(["q/ret-old.png"]);
    await run({ kind: "service" }, "select public.evidence_purged($1)", [["q/ret-old.png"]]);
    expect(await purge()).toEqual([]);
    expect(await audits()).toBe(before + 1);
    const left = await root<{ id: string }>("select id from public.reports where id = any($1::uuid[])", [[resolved, closed, recent, received, open]]);
    expect(left.map((r) => r.id).sort()).toEqual([recent, received, open].sort());
    expect(await root("select 1 from public.report_history where report_id = $1", [resolved])).toHaveLength(0);
  });

  // The very SQL a developer copies from docs/PRIVACY.md.
  it("the documented deletion on request works", async () => {
    const [contactOnly, whole] = [...readFileSync("docs/PRIVACY.md", "utf8").matchAll(/```sql\n([\s\S]*?)```/g)].map((m) => m[1]);
    const id = await submitReport({ token: "tok-erase", type: "confidential", contact: "erase" });
    const [{ reference }] = await root<{ reference: string }>("select reference from public.reports where id = $1", [id]);
    const total = async () => (await root("select 1 from public.reports")).length;
    const before = await total();
    await root("insert into public.evidence (report_id, storage_path, original_filename, mime_type, file_size, sha256) values ($1, 'q/erase.png', 'a.png', 'image/png', 10, $2)", [id, "e".repeat(64)]);

    await db().query(contactOnly.replaceAll("OC-XXXXXX", reference));
    expect(await root("select 1 from public.report_contacts where report_id = $1", [id])).toHaveLength(0);
    expect(await root("select submission_type from public.reports where id = $1", [id])).toEqual([{ submission_type: "anonymous" }]);

    await db().query(whole.replaceAll("OC-XXXXXX", reference));
    expect(await total()).toBe(before - 1);
    expect(await root("select 1 from public.evidence where report_id = $1", [id])).toHaveLength(0);
    expect((await purge()).map((r) => r.storage_path)).toEqual(["q/erase.png"]);
    await run({ kind: "service" }, "select public.evidence_purged($1)", [["q/erase.png"]]);
  });

  it("can only be run by the server", async () => {
    for (const actor of [{ kind: "anon" as const }, { kind: "user" as const, id: superAdmin }]) {
      await expect(run(actor, "select public.purge_expired_reports()")).rejects.toThrow(deny);
    }
  });
});

describe("rate limiter", () => {
  it("allows up to the limit within a window", async () => {
    const results: boolean[] = [];
    for (let i = 0; i < 4; i++) {
      const [r] = await run<{ ok: boolean }>({ kind: "service" }, "select public.rate_limit_hit('test', 'k', 3, 600) as ok");
      results.push(r.ok);
    }
    expect(results).toEqual([true, true, true, false]);
  });
});
