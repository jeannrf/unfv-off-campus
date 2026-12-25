import { afterEach, describe, expect, it, vi } from "vitest";
import { POST as postReport } from "./reports/route";
import { POST as postTracking } from "./tracking/route";
import { POST as postEvidence } from "./evidence/route";
import { GET as cronRetention } from "./cron/retention/route";
import { GET as cronScan } from "./cron/scan/route";

const URL_ = "http://localhost:3000";
const req = (path: string, body: string, headers: Record<string, string> = {}) =>
  new Request(`${URL_}${path}`, { method: "POST", body, headers: { host: "localhost:3000", "content-type": "application/json", ...headers } });

afterEach(() => vi.unstubAllEnvs());

describe("public endpoints", () => {
  it("reject cross-site requests (CSRF)", async () => {
    for (const handler of [postReport, postTracking, postEvidence]) {
      const res = await handler(req("/api/x", "{}", { origin: "https://evil.example" }));
      expect(res.status).toBe(403);
    }
  });

  it("reject requests without Origin", async () => {
    expect((await postReport(req("/api/reports", "{}"))).status).toBe(403);
  });

  it("fail honestly when the backend is not configured", async () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "");
    const res = await postReport(req("/api/reports", "{}", { origin: URL_ }));
    expect(res.status).toBe(503);
    expect((await res.json()).code).toBe("not_configured");
  });

  it("refuse evidence unless uploads are on and a scanner exists", async () => {
    for (const [on, host] of [["", "clamav.invalid"], ["true", ""], ["", ""]]) {
      vi.stubEnv("EVIDENCE_UPLOADS_ENABLED", on);
      vi.stubEnv("CLAMAV_HOST", host);
      const res = await postEvidence(req("/api/evidence", "{}", { origin: URL_ }));
      expect(res.status).toBe(503);
      expect((await res.json()).code).toBe("uploads_disabled");
    }
    vi.stubEnv("EVIDENCE_UPLOADS_ENABLED", "true");
    vi.stubEnv("CLAMAV_HOST", "clamav.invalid");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "");
    const res = await postEvidence(req("/api/evidence", "{}", { origin: URL_ }));
    expect((await res.json()).code).toBe("not_configured");
  });

  it("never cache responses", async () => {
    const res = await postTracking(req("/api/tracking", "{}", { origin: URL_ }));
    expect(res.headers.get("cache-control")).toBe("no-store");
  });
});

describe("cron endpoints", () => {
  it("require the cron secret", async () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://x.supabase.co");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "anon");
    vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "service");
    vi.stubEnv("CONTACT_ENCRYPTION_KEY", Buffer.alloc(32, 1).toString("base64"));
    vi.stubEnv("TRACKING_TOKEN_PEPPER", "p".repeat(32));
    vi.stubEnv("RATE_LIMIT_SECRET", "r".repeat(32));
    vi.stubEnv("CRON_SECRET", "s".repeat(32));
    for (const handler of [cronScan, cronRetention]) {
      const res = await handler(new Request(`${URL_}/api/cron/x`, { headers: { authorization: "Bearer wrong" } }));
      expect(res.status).toBe(401);
    }
  });
});
