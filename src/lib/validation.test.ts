import { describe, expect, it } from "vitest";
import { reportSchema } from "./validation";

const base = {
  submissionType: "anonymous",
  category: "harassment",
  description: "Texto sintético de prueba con más de treinta caracteres.",
  acceptPrivacy: true,
  truthful: true,
};

describe("reportSchema", () => {
  it("accepts a minimal anonymous report", () => {
    expect(reportSchema.safeParse(base).success).toBe(true);
  });

  it("requires consent and truthfulness", () => {
    expect(reportSchema.safeParse({ ...base, acceptPrivacy: false }).success).toBe(false);
    expect(reportSchema.safeParse({ ...base, truthful: undefined }).success).toBe(false);
  });

  it("rejects short or oversized descriptions", () => {
    expect(reportSchema.safeParse({ ...base, description: "corto" }).success).toBe(false);
    expect(reportSchema.safeParse({ ...base, description: "x".repeat(10001) }).success).toBe(false);
  });

  it("asks what 'other' means, and only for 'other'", () => {
    expect(reportSchema.safeParse({ ...base, category: "other" }).success).toBe(false);
    expect(reportSchema.safeParse({ ...base, category: "other", categoryDetail: "  " }).success).toBe(false);
    expect(reportSchema.safeParse({ ...base, category: "other", categoryDetail: "x".repeat(121) }).success).toBe(false);
    const ok = reportSchema.safeParse({ ...base, category: "other", categoryDetail: "  Amenazas en un grupo  " });
    expect(ok.success && ok.data.categoryDetail).toBe("Amenazas en un grupo");
    expect(reportSchema.safeParse({ ...base, categoryDetail: "ignorado" }).success).toBe(true);
  });

  it("rejects unknown categories (no free-form enum values)", () => {
    expect(reportSchema.safeParse({ ...base, category: "'; drop table reports; --" }).success).toBe(false);
  });

  it("anonymous reports cannot carry contact data", () => {
    const r = reportSchema.safeParse({ ...base, contact: { type: "email", value: "a@b.invalid" } });
    expect(r.success).toBe(false);
  });

  it("confidential contact is optional but validated", () => {
    expect(reportSchema.safeParse({ ...base, submissionType: "confidential" }).success).toBe(true);
    expect(reportSchema.safeParse({ ...base, submissionType: "confidential", contact: { type: "email", value: "nope" } }).success).toBe(false);
    expect(reportSchema.safeParse({ ...base, submissionType: "confidential", contact: { type: "phone", value: "+51 912 345 678" } }).success).toBe(true);
  });

  it("rejects future incident dates", () => {
    expect(reportSchema.safeParse({ ...base, incidentDate: "2999-01-01" }).success).toBe(false);
    expect(reportSchema.safeParse({ ...base, incidentDate: "2026-01-15" }).success).toBe(true);
    expect(reportSchema.safeParse({ ...base, incidentDate: "" }).success).toBe(true);
  });

  it("strips control characters and keeps markup as plain text", () => {
    const r = reportSchema.safeParse({ ...base, description: "<script>alert(1)</script>\u0000 y luego pasó algo más." });
    expect(r.success).toBe(true);
    if (r.success) {
      expect(r.data.description).not.toContain("\u0000");
      // Stored verbatim as text; React escapes it on render.
      expect(r.data.description).toContain("<script>");
    }
  });
});
