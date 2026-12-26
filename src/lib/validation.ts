import { z } from "zod";
import { isRealDate } from "./date-text";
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
          // Counted like Postgres does: an emoji is one character, not two.
          .refine((s) => [...s].length >= 30, "Cuéntanos un poco más: al menos 30 caracteres.")
          .max(10000, "Máximo 10 000 caracteres."),
      ),
    location: optionalText(200),
    incidentDate: incidentDateSchema,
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
    if (val.category === "other" && (!val.categoryDetail || [...val.categoryDetail].length < 3)) {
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
});

export const messageSchema = z.object({
  reportId: z.uuid(),
  publicMessage: z.string().trim().min(1, "Escribe el mensaje.").max(600, "Máximo 600 caracteres."),
});

export const inviteSchema = z.object({
  email: z.email("Correo no válido.").max(200),
  role: z.enum(["student_admin", "super_admin"]),
  displayName: optionalText(80),
});

export const profileUpdateSchema = z.object({
  userId: z.uuid(),
  role: z.enum(["student_admin", "super_admin"]),
  active: z.boolean(),
});

/** Numbers a super_admin can change. The other values in app_settings are fixed. */
export const SETTING_KEYS = ["review_days", "retention_closed_days"] as const;

/**
 * Allowed range of each setting; app.setting_range() enforces the same one.
 * The 90-day minimum is there because the purge is irreversible.
 */
export const SETTING_LIMITS: Record<(typeof SETTING_KEYS)[number], { min: number; max: number }> = {
  review_days: { min: 1, max: 90 },
  retention_closed_days: { min: 90, max: 3650 },
};

export const MAX_INTAKE_MESSAGE = 300;

/** Mirrors admin_set_intake(). */
export const intakeSchema = z.object({
  open: z.enum(["true", "false"]).transform((v) => v === "true"),
  message: z.string().trim().max(MAX_INTAKE_MESSAGE, `Máximo ${MAX_INTAKE_MESSAGE} caracteres.`),
});

export const settingSchema = z.object({
  key: z.enum(SETTING_KEYS),
  value: z.coerce.number().int(),
}).superRefine(({ key, value }, ctx) => {
  const { min, max } = SETTING_LIMITS[key];
  if (value < min || value > max) ctx.addIssue({ code: "custom", path: ["value"], message: `Escribe un número entero entre ${min} y ${max}.` });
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
