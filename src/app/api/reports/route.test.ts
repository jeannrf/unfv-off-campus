import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { decryptContact } from "@/lib/tokens";
import { POST } from "./route";

const ORIGIN = "http://localhost:3000";
const KEY = Buffer.alloc(32, 1);
const report = {
  submissionType: "anonymous",
  category: "harassment",
  description: "Texto sintético de prueba con más de treinta caracteres.",
  acceptPrivacy: true,
  truthful: true,
};

/** What the fake database answers, by the last part of the address. */
let answers: Record<string, { status?: number; body: unknown }>;
let calls: { name: string; body: Record<string, unknown> }[];

beforeEach(() => {
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://db.invalid");
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "anon");
  vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "service");
  vi.stubEnv("CONTACT_ENCRYPTION_KEY", KEY.toString("base64"));
  vi.stubEnv("TRACKING_TOKEN_PEPPER", "p".repeat(32));
  vi.stubEnv("RATE_LIMIT_SECRET", "r".repeat(32));
  vi.spyOn(console, "error").mockImplementation(() => {});
  calls = [];
  answers = { app_settings: { body: [{ key: "intake_open", value: true }] }, rate_limit_hit: { body: true }, submit_report: { body: null } };
  vi.stubGlobal("fetch", async (input: RequestInfo | URL, init?: RequestInit) => {
    const name = new URL(String(input)).pathname.split("/").pop()!;
    calls.push({ name, body: init?.body ? JSON.parse(String(init.body)) : {} });
    const { status = 200, body } = answers[name];
    return new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
  });
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const send = (body: unknown) =>
  POST(new Request(`${ORIGIN}/api/reports`, { method: "POST", body: JSON.stringify(body), headers: { host: "localhost:3000", origin: ORIGIN } }));
const saved = () => calls.filter((c) => c.name === "submit_report").map((c) => c.body);

describe("POST /api/reports", () => {
  it("does not save anything while the intake is paused", async () => {
    answers.app_settings.body = [{ key: "intake_open", value: false }];
    const res = await send(report);
    expect(res.status).toBe(503);
    expect((await res.json()).code).toBe("paused");
    expect(saved()).toEqual([]);
  });

  it("does not save when it cannot tell whether the intake is paused", async () => {
    answers.app_settings = { status: 500, body: { code: "XX000", message: "down" } };
    expect((await send(report)).status).toBe(503);
    expect(saved()).toEqual([]);
  });

  it("does not save over the rate limit", async () => {
    answers.rate_limit_hit.body = false;
    expect((await send(report)).status).toBe(429);
    expect(saved()).toEqual([]);
  });

  it("saves an anonymous report without contact, and only the hash of its code", async () => {
    const res = await send(report);
    expect(res.status).toBe(201);
    const { trackingCode } = await res.json();
    expect(saved()).toHaveLength(1);
    expect(saved()[0]).toMatchObject({ p_submission_type: "anonymous", p_contact_type: null, p_contact_cipher: null });
    expect(saved()[0].p_token_hash).toMatch(/^[0-9a-f]{64}$/);
    expect(JSON.stringify(calls)).not.toContain(trackingCode);
  });

  it("rejects contact data in an anonymous report", async () => {
    expect((await send({ ...report, contact: { type: "email", value: "persona@prueba.invalid" } })).status).toBe(422);
    expect(calls).toEqual([]);
  });

  it("sends the contact encrypted, never as written", async () => {
    const value = "persona@prueba.invalid";
    expect((await send({ ...report, submissionType: "confidential", contact: { type: "email", value } })).status).toBe(201);
    expect(JSON.stringify(calls)).not.toContain(value);
    expect(decryptContact(String(saved()[0].p_contact_cipher), KEY)).toBe(value);
  });

  it("tries another reference if it was taken, and gives up on other errors", async () => {
    answers.submit_report = { status: 409, body: { code: "23505", message: "duplicate" } };
    expect((await send(report)).status).toBe(500);
    expect(new Set(saved().map((b) => b.p_reference)).size).toBe(3);
    calls = [];
    answers.submit_report = { status: 400, body: { code: "22023", message: "bad" } };
    expect((await send(report)).status).toBe(500);
    expect(saved()).toHaveLength(1);
  });
});
