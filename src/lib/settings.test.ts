import { describe, expect, it } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";
import { DEFAULT_PAUSE_MESSAGE, intakeState } from "./settings";

const service = (data: { key: string; value: unknown }[] | null, error: unknown = null) => {
  const query = { select: () => query, in: () => query, retry: () => query, abortSignal: async () => ({ data, error }) };
  return { from: () => query } as unknown as SupabaseClient;
};

describe("intakeState", () => {
  it("is open unless it was paused", async () => {
    expect((await intakeState(service([]))).open).toBe(true);
    expect((await intakeState(service([{ key: "intake_open", value: true }]))).open).toBe(true);
  });

  it("fails when it cannot be read, so a pause is never skipped", async () => {
    await expect(intakeState(service(null, { code: "500" }))).rejects.toThrow();
  });

  it("is paused with the team's message, or the default one", async () => {
    const paused = { key: "intake_open", value: false };
    expect(await intakeState(service([paused, { key: "intake_message", value: "Volvemos en marzo." }]))).toEqual({ open: false, message: "Volvemos en marzo." });
    expect(await intakeState(service([paused, { key: "intake_message", value: "" }]))).toEqual({ open: false, message: DEFAULT_PAUSE_MESSAGE });
  });
});
