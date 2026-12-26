// Shared, client-safe domain vocabulary. Values mirror the Postgres enums in
// supabase/migrations/20261210000001_schema.sql.

export const CATEGORIES = [
  { value: "harassment", label: "Acoso u hostigamiento", hint: "Insinuaciones, persecución, mensajes o contacto no deseado." },
  { value: "abuse_of_authority", label: "Abuso de autoridad", hint: "Uso del cargo para presionar, castigar o condicionar." },
  { value: "discrimination", label: "Discriminación", hint: "Trato desigual por origen, género, orientación, discapacidad u otra condición.", retired: true },
  { value: "psychological_abuse", label: "Maltrato psicológico", hint: "Humillaciones, gritos, amenazas o aislamiento.", retired: true },
  { value: "academic_irregularity", label: "Irregularidad académica", hint: "Notas alteradas, cobros indebidos, trámites condicionados.", retired: true },
  { value: "inappropriate_conduct", label: "Conducta inapropiada", hint: "Comportamientos de docentes, personal o estudiantes que no corresponden a su rol en la universidad." },
  { value: "other", label: "Otro", hint: "Algo que afecta tu bienestar, etc." },
] as const;

export type Category = (typeof CATEGORIES)[number]["value"];
export const CATEGORY_VALUES = CATEGORIES.map((c) => c.value) as [Category, ...Category[]];
/**
 * Categories offered for new reports. Retired ones are no longer offered but
 * stay above (and in the Postgres enum) so older reports keep their label and
 * the admin panel can still filter them.
 */
export const OPEN_CATEGORIES = CATEGORIES.filter((c) => !("retired" in c && c.retired));
export const OPEN_CATEGORY_VALUES = OPEN_CATEGORIES.map((c) => c.value) as [Category, ...Category[]];
export const categoryLabel = (v: string) => CATEGORIES.find((c) => c.value === v)?.label ?? v;

/** Every report starts «En revisión» and ends «Revisado»; it can be reopened. */
export const STATUSES = [
  { value: "UNDER_REVIEW", label: "En revisión", public: "Tu reporte llegó y está en manos del equipo autorizado, que lo revisará." },
  { value: "RESOLVED", label: "Revisado", public: "El equipo terminó de revisar tu reporte. Si tienes información nueva, puedes enviar otro." },
] as const;

/** Not a status: the list filter for reports past the review deadline. */
export const LATE_FILTER = "LATE";

export type ReportStatus = (typeof STATUSES)[number]["value"];
export const STATUS_VALUES = STATUSES.map((s) => s.value) as [ReportStatus, ...ReportStatus[]];

/** Retired on 2026-12-25; they only appear in the history of older reports. */
const OLD_STATUS_LABELS: Record<string, string> = { RECEIVED: "Recibido", CLOSED: "Cerrado" };
export const statusLabel = (v: string) => STATUSES.find((s) => s.value === v)?.label ?? OLD_STATUS_LABELS[v] ?? v;

/**
 * Nobody picks a mode any more: leaving an e-mail stores the report as
 * "confidential", leaving none as "anonymous". The panel says just that.
 */
export const CONTACT_FILTERS = [
  { value: "confidential", label: "Con correo" },
  { value: "anonymous", label: "Sin correo" },
] as const;
export const contactLabel = (submissionType: string) => CONTACT_FILTERS.find((c) => c.value === submissionType)?.label ?? submissionType;

export type AdminRole = "student_admin" | "super_admin";
export const ROLE_LABELS: Record<AdminRole, string> = {
  student_admin: "Administrador",
  super_admin: "Superadministrador",
};

/** Mirror of app.transition_allowed() for the UI; the database decides. */
export function nextStatus(from: ReportStatus): ReportStatus {
  return from === "UNDER_REVIEW" ? "RESOLVED" : "UNDER_REVIEW";
}

export const EVIDENCE_MIME = ["image/jpeg", "image/png", "image/webp"] as const;
