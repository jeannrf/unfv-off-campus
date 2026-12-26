import type { Metadata } from "next";
import { PageTitle, Panel } from "@/components/admin-ui";
import { Callout } from "@/components/ui/field";
import { requireAdmin } from "@/lib/auth";
import { DEFAULT_PAUSE_MESSAGE } from "@/lib/settings";
import { SETTING_KEYS, SETTING_LIMITS } from "@/lib/validation";
import { IntakeForm } from "./intake-form";
import { SettingRow } from "./setting-row";

export const metadata: Metadata = { title: "Configuración" };

const META: Record<(typeof SETTING_KEYS)[number], { label: string; unit: string; help: string; confirmLower?: string }> = {
  review_days: { label: "Plazo de atención", unit: "días", help: "Entre 1 y 90. Un reporte en revisión que pase más días sin cambio de estado ni mensajes se marca como «Atrasado»." },
  retention_closed_days: { label: "Conservación de reportes revisados", unit: "días", help: "Entre 90 días y 10 años (3650) desde la última actualización del reporte. Después se eliminan definitivamente con sus evidencias.", confirmLower: "Al reducir este plazo, los reportes revisados que ya lo superen se eliminarán la próxima madrugada con sus evidencias. No se pueden recuperar. ¿Guardar?" },
};

export default async function SettingsPage() {
  const admin = await requireAdmin(["super_admin"]);
  const { data, error } = await admin.supabase.from("app_settings").select("key, value");
  const values = new Map(((data ?? []) as { key: string; value: unknown }[]).map((r) => [r.key, r.value]));

  return (
    <>
      <PageTitle title="Configuración" />
      {error ? (
        <Callout tone="bad">No se pudo cargar la configuración.</Callout>
      ) : (
        <div className="max-w-3xl">
          <Panel className="py-1 sm:py-2">
            <ul className="divide-y divide-crease">
              {values.has("intake_open") && (
                <li className="py-4">
                  <IntakeForm open={values.get("intake_open") !== false} message={String(values.get("intake_message") ?? "")} fallback={DEFAULT_PAUSE_MESSAGE} />
                </li>
              )}
              {SETTING_KEYS.filter((key) => values.has(key)).map((key) => (
                <li key={key} className="py-4">
                  <SettingRow settingKey={key} value={Number(values.get(key))} {...SETTING_LIMITS[key]} {...META[key]} />
                </li>
              ))}
            </ul>
          </Panel>
        </div>
      )}
    </>
  );
}
