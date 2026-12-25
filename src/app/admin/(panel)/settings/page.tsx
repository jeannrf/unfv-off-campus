import type { Metadata } from "next";
import { PageTitle, Panel } from "@/components/admin-ui";
import { requireAdmin } from "@/lib/auth";
import { ROLE_LABELS } from "@/lib/domain";
import { SettingRow } from "./setting-row";

export const metadata: Metadata = { title: "Configuración" };

const META: Record<string, { label: string; unit: string; help: string }> = {
  tracking_token_days: { label: "Vigencia del código de seguimiento", unit: "días", help: "Se aplica a los reportes nuevos." },
  evidence_max_files: { label: "Archivos por reporte", unit: "archivos", help: "Máximo de imágenes y audios que se pueden adjuntar." },
  evidence_max_mb: { label: "Tamaño máximo por archivo", unit: "MB", help: "Las fotos y los audios se reducen solos antes de enviarse. El servidor nunca acepta más de 4 MB (límite de la plataforma)." },
  evidence_upload_window_minutes: { label: "Plazo para adjuntar archivos", unit: "minutos", help: "Tiempo tras el envío durante el que el código permite subir evidencias." },
  retention_closed_days: { label: "Conservación de reportes atendidos o cerrados", unit: "días", help: "Se cuenta desde la última actualización del reporte. Después se eliminan definitivamente con sus evidencias." },
};

export default async function SettingsPage() {
  const admin = await requireAdmin();
  const { data } = await admin.supabase.from("app_settings").select("key, value, updated_at").order("key");
  const rows = (data ?? []) as { key: string; value: number; updated_at: string }[];
  const canEdit = admin.role === "super_admin";

  return (
    <>
      <PageTitle title="Configuración" />
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[1.5fr_1fr]">
        <Panel title="Plataforma">
          {!canEdit && <p className="mb-4 text-sm text-ink-soft">Solo el superadministrador puede modificar estos valores.</p>}
          <ul className="divide-y divide-crease">
            {rows.filter((r) => META[r.key]).map((r) => (
              <li key={r.key} className="py-4">
                <SettingRow settingKey={r.key} value={Number(r.value)} canEdit={canEdit} {...META[r.key]} />
              </li>
            ))}
          </ul>
        </Panel>
        <Panel title="Tu cuenta">
          <dl className="space-y-3 text-[0.95rem]">
            <div><dt className="text-sm text-ink-soft">Correo</dt><dd className="break-words">{admin.email}</dd></div>
            <div><dt className="text-sm text-ink-soft">Rol</dt><dd>{ROLE_LABELS[admin.role]}</dd></div>
            <div><dt className="text-sm text-ink-soft">Inicio de sesión</dt><dd>Solo con Google, para correos autorizados</dd></div>
          </dl>
        </Panel>
      </div>
    </>
  );
}
