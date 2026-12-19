import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowDown, ArrowLeft, Download, FileText, ImageIcon, ShieldAlert } from "lucide-react";
import { Panel, StatusBadge, fmtDate } from "@/components/admin-ui";
import { Callout } from "@/components/ui/field";
import { requireAdmin } from "@/lib/auth";
import { allowedTransitions, categoryLabel, statusLabel, type ReportStatus } from "@/lib/domain";
import { ContactReveal, NoteForm, RevokeForm, StatusForm } from "./forms";

export const metadata: Metadata = { title: "Detalle del reporte" };

type Report = {
  id: string; reference: string; category: string; category_detail: string | null; description: string; faculty: string | null; location: string | null;
  incident_date: string | null; involved_parties: string | null; status: ReportStatus; submission_type: string;
  created_at: string; updated_at: string; has_contact: boolean;
};
type Evidence = { id: string; original_filename: string; mime_type: string; file_size: number; scan_status: string; created_at: string };
type History = {
  id: string; admin_id: string | null; action: string; previous_status: string | null; new_status: string | null;
  internal_note: string | null; public_message: string | null; referred_to: string | null; created_at: string;
};

const ACTION_LABEL: Record<string, string> = {
  status_change: "Cambio de estado", internal_note: "Nota interna", follow_up: "Seguimiento", referral: "Derivación",
};
const SCAN_LABEL: Record<string, string> = {
  pending: "En cuarentena: análisis pendiente", clean: "Analizado", infected: "Bloqueado: no pasó el análisis", error: "En cuarentena: error de análisis",
};

export default async function ReportDetailPage({ params }: PageProps<"/admin/reports/[id]">) {
  const admin = await requireAdmin();
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();

  // admin_get_report checks role + Google session and writes the "report.view" audit row.
  const { data, error } = await admin.supabase.rpc("admin_get_report", { p_report_id: id });
  if (error) return <Callout tone="bad">No se pudo abrir el reporte.</Callout>;
  if (!data) notFound();
  const r = data as Report;

  const [{ data: ev }, { data: hist }] = await Promise.all([
    admin.supabase.from("evidence").select("id, original_filename, mime_type, file_size, scan_status, created_at").eq("report_id", id).order("created_at"),
    admin.supabase.from("report_history").select("id, admin_id, action, previous_status, new_status, internal_note, public_message, referred_to, created_at").eq("report_id", id).order("created_at", { ascending: false }),
  ]);
  const evidence = (ev ?? []) as Evidence[];
  const history = (hist ?? []) as History[];
  const senior = admin.role === "institutional_admin" || admin.role === "super_admin";

  return (
    <>
      <div className="-mt-3 flex items-center justify-between gap-4 text-sm font-semibold">
        <Link href="/admin/reports" className="inline-flex min-h-11 items-center gap-1.5 text-ember"><ArrowLeft className="size-4" aria-hidden="true" /> Reportes</Link>
        {/* Below xl the actions sit after the testimony; this skips the long scroll. */}
        {allowedTransitions(admin.role, r.status).length > 0 && (
          <a href="#cambiar-estado" className="inline-flex min-h-11 items-center gap-1.5 text-ember xl:hidden">
            Cambiar estado <ArrowDown className="size-4" aria-hidden="true" />
          </a>
        )}
      </div>
      <div className="mt-1 mb-8 flex flex-wrap items-center gap-3">
        <h1 className="font-mono text-[1.9rem] font-extrabold sm:text-[2.2rem]">{r.reference}</h1>
        <StatusBadge status={r.status} />
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[1.35fr_1fr]">
        <div className="space-y-6">
          <Panel title="Información general">
            <dl className="grid gap-x-6 gap-y-4 text-[0.95rem] sm:grid-cols-2">
              {[
                ["Categoría", r.category_detail ? `${categoryLabel(r.category)}: ${r.category_detail}` : categoryLabel(r.category)],
                ["Modalidad", r.submission_type === "anonymous" ? "Anónimo" : "Confidencial"],
                ["Recibido", fmtDate(r.created_at, true)],
                ["Última actualización", fmtDate(r.updated_at, true)],
                ["Facultad o dependencia", r.faculty ?? "Sin indicar"],
                ["Fecha aproximada del incidente", r.incident_date ? fmtDate(`${r.incident_date}T12:00:00Z`) : "Sin indicar"],
                ["Lugar", r.location ?? "Sin indicar"],
                ["Personas o cargos involucrados", r.involved_parties ?? "Sin indicar"],
              ].map(([k, v]) => (
                <div key={k}><dt className="text-sm text-ink-soft">{k}</dt><dd className="mt-0.5 break-words">{v}</dd></div>
              ))}
            </dl>
          </Panel>

          <Panel title="Testimonio">
            <p className="max-w-prose text-[1rem] leading-relaxed whitespace-pre-line break-words">{r.description}</p>
          </Panel>

          <Panel title="Evidencias">
            {evidence.length === 0 ? (
              <p className="text-sm text-ink-soft">Sin archivos adjuntos.</p>
            ) : (
              <ul className="divide-y divide-crease">
                {evidence.map((e) => (
                  <li key={e.id} className="flex flex-wrap items-center gap-3 py-3">
                    {e.mime_type === "application/pdf" ? <FileText className="size-5 text-ember" aria-hidden="true" /> : <ImageIcon className="size-5 text-ember" aria-hidden="true" />}
                    <div className="min-w-0 flex-1 basis-48">
                      <p className="font-medium break-all">{e.original_filename}</p>
                      <p className="text-sm text-ink-soft">{(e.file_size / 1048576).toFixed(2)} MB · {SCAN_LABEL[e.scan_status]}</p>
                    </div>
                    {e.scan_status === "clean" ? (
                      <a href={`/api/admin/evidence/${e.id}`} className="inline-flex items-center gap-1.5 rounded-full border-2 border-ink/80 px-3 py-1.5 pointer-coarse:min-h-11 text-sm font-semibold text-ink no-underline hover:bg-ink hover:text-paper">
                        <Download className="size-4" aria-hidden="true" /> Descargar
                      </a>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 text-sm text-warn"><ShieldAlert className="size-4" aria-hidden="true" /> No disponible</span>
                    )}
                  </li>
                ))}
              </ul>
            )}
            <p className="mt-3 text-xs text-ink-faint">Cada descarga genera un enlace de 60 segundos y queda en el historial de cambios.</p>
          </Panel>

          <Panel title="Historial">
            <ol className="space-y-4">
              {history.map((h) => (
                <li key={h.id} className="border-l-2 border-dashed border-crease pl-4">
                  <p className="text-sm text-ink-soft">
                    {fmtDate(h.created_at, true)} · {h.admin_id ? (h.admin_id === admin.userId ? "Tú" : "Administrador") : "Sistema"}
                  </p>
                  <p className="font-semibold">
                    {ACTION_LABEL[h.action]}
                    {h.new_status && `: ${h.previous_status ? `${statusLabel(h.previous_status)} → ` : ""}${statusLabel(h.new_status)}`}
                    {h.referred_to && ` a ${h.referred_to}`}
                  </p>
                  {h.internal_note && <p className="mt-1 text-[0.95rem] whitespace-pre-line"><span className="text-ink-soft">Interna: </span>{h.internal_note}</p>}
                  {h.public_message && <p className="mt-1 text-[0.95rem] whitespace-pre-line"><span className="text-ink-soft">Visible en seguimiento: </span>{h.public_message}</p>}
                </li>
              ))}
            </ol>
          </Panel>
        </div>

        <div className="space-y-6">
          <Panel title="Cambiar estado" id="cambiar-estado">
            <StatusForm reportId={r.id} status={r.status} role={admin.role} />
          </Panel>
          <Panel title="Añadir nota"><NoteForm reportId={r.id} /></Panel>
          {senior && (
            <Panel title="Datos de contacto">
              {r.has_contact ? <ContactReveal reportId={r.id} /> : <p className="text-sm text-ink-soft">{r.submission_type === "anonymous" ? "Reporte anónimo: no hay contacto." : "Quien reportó no dejó contacto."}</p>}
            </Panel>
          )}
          {senior && <RevokeForm reportId={r.id} />}
        </div>
      </div>
    </>
  );
}
