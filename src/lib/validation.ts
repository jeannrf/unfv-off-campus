import { z } from "zod";
import { OPEN_CATEGORY_VALUES, STATUS_VALUES } from "./domain";

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `Máximo ${max} caracteres.`)
    .optional()
    .transform((v) => (v ? v : undefined));

/** Earliest incident date accepted; mostly catches a mistyped year (0021, 2062…). */
export const MIN_INCIDENT_DATE = "2000-01-01";

/** Today in Lima as YYYY-MM-DD: the database checks dates in that time zone too. */
export const limaToday = (now = new Date()) => now.toLocaleDateString("en-CA", { timeZone: "America/Lima" });

/** A real calendar day (rejects 2026-02-31, which Date would roll into March). */
const isRealDate = (d: string) => {
  const t = Date.parse(`${d}T00:00:00Z`);
  return !Number.isNaN(t) && new Date(t).toISOString().slice(0, 10) === d;
};

/** Optional incident date. Short messages: they also show live under the field. */
export const incidentDateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Fecha no válida.")
  .refine(isRealDate, "Fecha no válida.")
  .refine((d) => d >= MIN_INCIDENT_DATE, "Fecha no válida: revisa el año.")
  .refine((d) => d <= limaToday(), "La fecha no puede ser futura.")
  .optional()
  .or(z.literal("").transform(() => undefined));

// Strip control characters except newlines/tabs. Output is always rendered as
// text by React (never as HTML), so this is hygiene, not the XSS defence.
const clean = (s: string) => s.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "");

export const reportSchema = z
  .object({
    submissionType: z.enum(["anonymous", "confidential"], { error: "Elige una modalidad." }),
    category: z.enum(OPEN_CATEGORY_VALUES, { error: "Elige el tipo de situación." }),
    categoryDetail: z
      .string()
      .transform(clean)
      .pipe(z.string().trim().max(120, "Máximo 120 caracteres."))
      .optional()
      .transform((v) => (v ? v : undefined)),
    description: z
      .string()
      .transform(clean)
      .pipe(
        z
          .string()
          .trim()
          .min(30, "Cuéntanos un poco más: al menos 30 caracteres.")
          .max(10000, "Máximo 10 000 caracteres."),
      ),
    location: optionalText(200),
    incidentDate: incidentDateSchema,
    faculty: optionalText(120),
    involvedParties: optionalText(500),
    contact: z
      .object({
        type: z.enum(["email", "phone", "other"]),
        value: z.string().trim().min(3, "Escribe un medio de contacto válido.").max(200),
      })
      .optional(),
    acceptPrivacy: z.literal(true, { error: "Debes aceptar la política de privacidad." }),
    truthful: z.literal(true, { error: "Debes confirmar la declaración." }),
  })
  .superRefine((val, ctx) => {
    if (val.category === "other" && (!val.categoryDetail || val.categoryDetail.length < 3)) {
      ctx.addIssue({ code: "custom", path: ["categoryDetail"], message: "Cuéntanos en pocas palabras de qué se trata." });
    }
    if (val.submissionType === "anonymous" && val.contact) {
      ctx.addIssue({ code: "custom", path: ["contact"], message: "Un reporte anónimo no guarda datos de contacto." });
    }
    if (val.contact?.type === "email" && !z.email().safeParse(val.contact.value).success) {
      ctx.addIssue({ code: "custom", path: ["contact", "value"], message: "Correo no válido." });
    }
    if (val.contact?.type === "phone" && !/^\+?[\d\s()-]{6,20}$/.test(val.contact.value)) {
      ctx.addIssue({ code: "custom", path: ["contact", "value"], message: "Teléfono no válido." });
    }
  });

export type ReportInput = z.input<typeof reportSchema>;
export type ReportData = z.output<typeof reportSchema>;

export const trackingSchema = z.object({ code: z.string().trim().min(10).max(40) });

export const statusChangeSchema = z.object({
  reportId: z.uuid(),
  newStatus: z.enum(STATUS_VALUES),
  internalNote: optionalText(4000),
  publicMessage: optionalText(600),
});

export const noteSchema = z.object({
  reportId: z.uuid(),
  kind: z.enum(["internal_note", "follow_up"]),
  internalNote: optionalText(4000),
  publicMessage: optionalText(600),
});

export const inviteSchema = z.object({
  email: z.email("Correo no válido.").max(200),
  role: z.enum(["student_admin", "institutional_admin", "super_admin"]),
  displayName: optionalText(80),
});

export const profileUpdateSchema = z.object({
  userId: z.uuid(),
  role: z.enum(["student_admin", "institutional_admin", "super_admin"]),
  active: z.boolean(),
});

export const SETTING_KEYS = [
  "tracking_token_days",
  "evidence_max_files",
  "evidence_max_mb",
  "evidence_upload_window_minutes",
  "retention_closed_days",
] as const;

export const settingSchema = z.object({
  key: z.enum(SETTING_KEYS),
  value: z.coerce.number().int().min(1).max(3650),
});

/** Flattens zod issues into { "path.to.field": "message" } for forms. */
export function fieldErrors(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path.join(".") || "_form";
    out[key] ??= issue.message;
  }
  return out;
}
