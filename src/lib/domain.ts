// Shared, client-safe domain vocabulary. Values mirror the Postgres enums in
// supabase/migrations/20261210000001_schema.sql.

export const CATEGORIES = [
  { value: "harassment", label: "Acoso u hostigamiento", hint: "Insinuaciones, persecución, mensajes o contacto no deseado." },
  { value: "abuse_of_authority", label: "Abuso de autoridad", hint: "Uso del cargo para presionar, castigar o condicionar." },
  { value: "discrimination", label: "Discriminación", hint: "Trato desigual por origen, género, orientación, discapacidad u otra condición.", retired: true },
  { value: "psychological_abuse", label: "Maltrato psicológico", hint: "Humillaciones, gritos, amenazas o aislamiento.", retired: true },
  { value: "academic_irregularity", label: "Irregularidad académica", hint: "Notas alteradas, cobros indebidos, trámites condicionados.", retired: true },
  { value: "inappropriate_conduct", label: "Conducta inapropiada", hint: "Comportamientos de docentes, personal o estudiantes que no corresponden a su rol en la universidad." },
  { value: "other", label: "Otro", hint: "Algo que afecta tu bienestar y no encaja arriba." },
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

export const STATUSES = [
  { value: "RECEIVED", label: "Recibido", public: "Tu reporte llegó y está en cola para revisión." },
  { value: "UNDER_REVIEW", label: "En revisión", public: "Alguien del equipo autorizado lo está revisando." },
  { value: "RESOLVED", label: "Atendido", public: "El equipo atendió tu caso." },
  { value: "CLOSED", label: "Cerrado", public: "El equipo cerró el caso. Si tienes información nueva, puedes enviar otro reporte." },
] as const;

export type ReportStatus = (typeof STATUSES)[number]["value"];
export const STATUS_VALUES = STATUSES.map((s) => s.value) as [ReportStatus, ...ReportStatus[]];
export const statusLabel = (v: string) => STATUSES.find((s) => s.value === v)?.label ?? v;

/**
 * The public progress line: received → in review → one ending. A case ends
 * either «Atendido» (handled) or «Cerrado» (nothing more could be done).
 */
export const statusPath = (current: ReportStatus): ReportStatus[] => [
  "RECEIVED",
  "UNDER_REVIEW",
  current === "CLOSED" ? "CLOSED" : "RESOLVED",
];

export type AdminRole = "student_admin" | "institutional_admin" | "super_admin";
export const ROLE_LABELS: Record<AdminRole, string> = {
  student_admin: "Equipo estudiantil",
  institutional_admin: "Personal institucional",
  super_admin: "Superadministrador",
};

/** Mirror of app.transition_allowed() for the UI; the database decides. */
export function allowedTransitions(role: AdminRole, from: ReportStatus): ReportStatus[] {
  if (role === "student_admin") return from === "RECEIVED" ? ["UNDER_REVIEW"] : [];
  const map: Record<ReportStatus, ReportStatus[]> = {
    RECEIVED: ["UNDER_REVIEW", "CLOSED"],
    UNDER_REVIEW: ["RESOLVED", "CLOSED"],
    RESOLVED: ["CLOSED", "UNDER_REVIEW"],
    CLOSED: ["UNDER_REVIEW"],
  };
  return map[from];
}

export const FACULTIES = [
  "Facultad de Administración",
  "Facultad de Arquitectura y Urbanismo",
  "Facultad de Ciencias Económicas",
  "Facultad de Ciencias Financieras y Contables",
  "Facultad de Ciencias Naturales y Matemática",
  "Facultad de Ciencias Sociales",
  "Facultad de Derecho y Ciencia Política",
  "Facultad de Educación",
  "Facultad de Ingeniería Civil",
  "Facultad de Ingeniería Electrónica e Informática",
  "Facultad de Ingeniería Geográfica, Ambiental y Ecoturismo",
  "Facultad de Ingeniería Industrial y de Sistemas",
  "Facultad de Humanidades",
  "Facultad de Medicina «Hipólito Unanue»",
  "Facultad de Odontología",
  "Facultad de Oceanografía, Pesquería, Ciencias Alimentarias y Acuicultura",
  "Facultad de Psicología",
  "Facultad de Tecnología Médica",
  "Escuela Universitaria de Posgrado",
  "Centro preuniversitario",
  "Oficinas administrativas",
  "Otra dependencia",
] as const;

export const EVIDENCE_MIME = ["image/jpeg", "image/png", "image/webp", "application/pdf"] as const;
export const EVIDENCE_EXT: Record<(typeof EVIDENCE_MIME)[number], string[]> = {
  "image/jpeg": ["jpg", "jpeg"],
  "image/png": ["png"],
  "image/webp": ["webp"],
  "application/pdf": ["pdf"],
};
