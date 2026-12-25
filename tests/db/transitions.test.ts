// The UI's nextStatus() must mirror app.transition_allowed() exactly.
import { afterAll, describe, expect, it } from "vitest";
import { nextStatus, ROLE_LABELS, STATUS_VALUES } from "@/lib/domain";
import { closeDb, createAdmin, root, submitReport } from "./helpers";

afterAll(closeDb);

describe("status transitions", () => {
  it("UI and database agree for every role and pair", async () => {
    const rows = await root<{ role: string; f: string; t: string; ok: boolean }>(`
      select r::text as role, f::text as f, t::text as t, app.transition_allowed(r, f, t) as ok
      from unnest(enum_range(null::public.admin_role)) r,
           unnest(enum_range(null::public.report_status)) f,
           unnest(enum_range(null::public.report_status)) t`);
    expect(rows.length).toBe(3 * 4 ** 2); // two statuses and one role are retired
    for (const row of rows) {
      const ui = row.role in ROLE_LABELS && (STATUS_VALUES as string[]).includes(row.f) && nextStatus(row.f as never) === row.t;
      expect({ ...row, ui }).toEqual({ ...row, ui: row.ok });
    }
  });
});

describe("migration 0010", () => {
  it("turns institutional accounts into plain admins and blocks that role", async () => {
    const { readFileSync, readdirSync } = await import("node:fs");
    const file = readdirSync("supabase/migrations").find((f) => f.endsWith("_two_roles.sql"))!;
    await root("alter table public.admin_profiles drop constraint admin_profiles_two_roles");
    const id = await createAdmin("old-inst@test.invalid", "institutional_admin");
    await root(readFileSync(`supabase/migrations/${file}`, "utf8"));
    expect(await root("select role from public.admin_profiles where user_id = $1", [id])).toEqual([{ role: "student_admin" }]);
    await expect(createAdmin("new-inst@test.invalid", "institutional_admin")).rejects.toThrow(/two_roles/);
  });
});

describe("migration 0009", () => {
  it("converts old statuses without touching dates or history", async () => {
    const { readFileSync, readdirSync } = await import("node:fs");
    const file = readdirSync("supabase/migrations").find((f) => f.endsWith("_two_statuses.sql"))!;
    const ids: string[] = [];
    await root("alter table public.reports disable trigger reports_touch");
    for (const [i, status] of ["RECEIVED", "UNDER_REVIEW", "RESOLVED", "CLOSED"].entries()) {
      const id = await submitReport({ token: `tok-two-${i}` });
      await root("update public.reports set status = $2::public.report_status, updated_at = '2026-01-02' where id = $1", [id, status]);
      ids.push(id);
    }
    await root("alter table public.reports enable trigger reports_touch");
    const history = () => root("select id, new_status from public.report_history order by id");
    const before = await history();

    await root(readFileSync(`supabase/migrations/${file}`, "utf8"));
    const roles = readdirSync("supabase/migrations").find((f) => f.endsWith("_two_roles.sql"))!;
    await root(readFileSync(`supabase/migrations/${roles}`, "utf8")); // 0009 replaced its rule

    const rows = await root<{ id: string; status: string; same: boolean }>("select id, status, updated_at = '2026-01-02' as same from public.reports where id = any($1::uuid[])", [ids]);
    expect(ids.map((id) => rows.find((r) => r.id === id)!.status)).toEqual(["UNDER_REVIEW", "UNDER_REVIEW", "RESOLVED", "RESOLVED"]);
    expect(rows.every((r) => r.same)).toBe(true);
    expect(await history()).toEqual(before);
  });
});
