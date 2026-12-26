import { describe, expect, it } from "vitest";
import { caretAfterDigits, dateTextToIso, isoToDateText, maskDate } from "./date-text";
import { limaToday, reportSchema, SETTING_LIMITS, settingSchema } from "./validation";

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

  it("incident dates must be real, from 2000 on, and not after today in Lima", () => {
    const at = (incidentDate: string) => reportSchema.safeParse({ ...base, incidentDate }).success;
    expect(at("2026-01-15")).toBe(true);
    expect(at("2000-01-01")).toBe(true);
    expect(at("")).toBe(true);
    expect(at("0021-02-21")).toBe(false);
    expect(at("1999-12-31")).toBe(false);
    expect(at("2026-02-31")).toBe(false);
    expect(at("9999-01-01")).toBe(false);
    // 21:30 in Lima is already the next day in UTC: Lima's date decides.
    expect(limaToday(new Date("2026-12-18T02:30:00Z"))).toBe("2026-12-17");
  });

  it("retired categories are not accepted for new reports", () => {
    expect(reportSchema.safeParse({ ...base, category: "discrimination" }).success).toBe(false);
    expect(reportSchema.safeParse({ ...base, category: "academic_irregularity" }).success).toBe(false);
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

describe("typed dates", () => {
  it("masks digits as dd/mm/aaaa and drops the rest", () => {
    expect(maskDate("3")).toBe("3");
    expect(maskDate("310")).toBe("31/0");
    expect(maskDate("31072025")).toBe("31/07/2025");
    expect(maskDate("31/07/20259")).toBe("31/07/2025");
    expect(maskDate("ab31-07")).toBe("31/07");
  });
  it("removing the last digit keeps the others", () => {
    expect(maskDate("31/07/202")).toBe("31/07/202");
    expect(maskDate("31/0")).toBe("31/0");
    expect(maskDate("31/")).toBe("31");
  });
  it("converts only finished dates", () => {
    expect(dateTextToIso("")).toBe("");
    expect(dateTextToIso("31/07/2025")).toBe("2025-07-31");
    expect(dateTextToIso("31/07/20")).toBeNull();
    expect(isoToDateText("2025-07-31")).toBe("31/07/2025");
  });
  it("puts the caret after the same digits", () => {
    expect(caretAfterDigits("31/07/2025", 2)).toBe(2);
    expect(caretAfterDigits("31/07/2025", 3)).toBe(4);
    expect(caretAfterDigits("31/07/2025", 0)).toBe(0);
  });
});

describe("settingSchema", () => {
  it.each(Object.entries(SETTING_LIMITS))("keeps %s inside its range", (key, { min, max }) => {
    const ok = (value: string) => settingSchema.safeParse({ key, value }).success;
    expect([ok(String(min)), ok(String(max))]).toEqual([true, true]);
    expect([ok(String(min - 1)), ok(String(max + 1)), ok(""), ok("abc"), ok(`${min}.5`)]).toEqual([false, false, false, false, false]);
  });
});
