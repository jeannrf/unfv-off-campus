// The UI's allowedTransitions() must mirror app.transition_allowed() exactly.
import { afterAll, describe, expect, it } from "vitest";
import { allowedTransitions, STATUS_VALUES, type AdminRole } from "@/lib/domain";
import { closeDb, root } from "./helpers";

afterAll(closeDb);

describe("status transitions", () => {
  it("UI and database agree for every role and pair", async () => {
    const rows = await root<{ role: AdminRole; f: string; t: string; ok: boolean }>(`
      select r::text as role, f::text as f, t::text as t, app.transition_allowed(r, f, t) as ok
      from unnest(enum_range(null::public.admin_role)) r,
           unnest(enum_range(null::public.report_status)) f,
           unnest(enum_range(null::public.report_status)) t`);
    expect(rows.length).toBe(3 * STATUS_VALUES.length ** 2);
    for (const row of rows) {
      const ui = allowedTransitions(row.role, row.f as never).includes(row.t as never);
      expect({ ...row, ui }).toEqual({ ...row, ui: row.ok });
    }
  });
});
