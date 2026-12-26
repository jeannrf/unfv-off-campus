import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { GET } from "./route";

const SECRET = "s".repeat(32);
let queue: string[]; // files the database still remembers
let purgeFails: boolean;
let storageFails: boolean;
let calls: string[];

beforeEach(() => {
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://db.invalid");
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "anon");
  vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "service");
  vi.stubEnv("CONTACT_ENCRYPTION_KEY", Buffer.alloc(32, 1).toString("base64"));
  vi.stubEnv("TRACKING_TOKEN_PEPPER", "p".repeat(32));
  vi.stubEnv("RATE_LIMIT_SECRET", "r".repeat(32));
  vi.stubEnv("CRON_SECRET", SECRET);
  vi.spyOn(console, "error").mockImplementation(() => {});
  [purgeFails, storageFails, calls] = [false, false, []];
  // Mirrors the migration: up to 500 per call, forgotten only on evidence_purged().
  vi.stubGlobal("fetch", async (input: RequestInfo | URL, init?: RequestInit) => {
    const name = new URL(String(input)).pathname.split("/").pop()!;
    const body = init?.body ? JSON.parse(String(init.body)) : {};
    calls.push(name);
    const answer = (value: unknown, status = 200) => new Response(JSON.stringify(value), { status, headers: { "content-type": "application/json" } });
    if (name === "purge_expired_reports") {
      return purgeFails ? answer({ code: "XX000", message: "down" }, 500) : answer(queue.slice(0, 500).map((storage_path) => ({ storage_path })));
    }
    if (name === "evidence_purged") {
      queue = queue.filter((p) => !body.p_paths.includes(p));
      return answer(null);
    }
    return storageFails ? answer({ message: "down" }, 500) : answer(body.prefixes.map((n: string) => ({ name: n })));
  });
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const run = () => GET(new Request("http://localhost:3000/api/cron/retention", { headers: { authorization: `Bearer ${SECRET}` } }));
const files = (n: number) => Array.from({ length: n }, (_, i) => `reports/prueba/${i}.jpg`);

describe("retention task", () => {
  it("removes every pending file, in batches", async () => {
    queue = files(1200);
    const res = await run();
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ removedFiles: 1200 });
    expect(queue).toEqual([]);
    expect(calls.filter((c) => c === "evidence")).toHaveLength(12); // 100 files per request
  });

  it("keeps the files queued when Storage fails, and finishes the next time", async () => {
    queue = files(3);
    storageFails = true;
    const res = await run();
    expect(res.status).toBe(500);
    expect(await res.json()).toMatchObject({ removedFiles: 0, pendingFiles: 3 });
    expect(calls).not.toContain("evidence_purged");
    expect(queue).toHaveLength(3);

    storageFails = false;
    expect(await (await run()).json()).toEqual({ removedFiles: 3 });
    expect(queue).toEqual([]);
  });

  it("touches no file when the database fails", async () => {
    queue = files(3);
    purgeFails = true;
    expect((await run()).status).toBe(500);
    expect(calls).toEqual(["purge_expired_reports"]);
  });
});
