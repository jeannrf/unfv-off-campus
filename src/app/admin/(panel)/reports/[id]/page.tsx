import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AudioLines, ArrowLeft, ChevronDown, FileText, ImageIcon, ShieldAlert } from "lucide-react";
import { Panel, fmtDate } from "@/components/admin-ui";
import { Callout } from "@/components/ui/field";
import { requireAdmin } from "@/lib/auth";
import { categoryLabel, statusLabel, type ReportStatus } from "@/lib/domain";
import { EvidenceDownload, EvidenceGallery, EvidenceViewButton } from "./evidence-viewer";
import { ContactReveal, MessageForm, RevokeForm, StatusForm } from "./forms";

export const metadata: Metadata = { title: "Detalle del reporte" };

type Report = {
  id: string; reference: string; category: string; category_detail: string | null; description: string; faculty: string | null; location: string | null;
  incident_date: string | null; involved_parties: string | null; status: ReportStatus; submission_type: string;
  created_at: string; updated_at: string; has_contact: boolean;
};
type Evidence = { id: string; mime_type: string; file_size: number; scan_status: string; created_at: string };
type History = {
  id: string; admin_id: string | null; action: string; previous_status: string | null; new_status: string | null;
  internal_note: string | null; public_message: string | null; referred_to: string | null; created_at: string;
};

const ACTION_LABEL: Record<string, string> = {
  status_change: "Cambio de estado", internal_note: "Nota interna", follow_up: "Mensaje enviado", referral: "Derivación",
};
const SCAN_LABEL: Record<string, string> = {
  pending: "Sin revisar: se subió antes del cambio de sistema", infected: "Bloqueado: no pasó el análisis", error: "Sin revisar",
};

/** "Imagen 1", "Imagen 2", "Audio 1"…: each kind has its own numbering. */
function numbered(evidence: Evidence[]) {
  const seen: Record<string, number> = {};
  return evidence.map((e) => {
    const [kind, icon] = e.mime_type.startsWith("audio/") ? ["Audio", AudioLines] as const : e.mime_type === "application/pdf" ? ["Archivo", FileText] as const : ["Imagen", ImageIcon] as const;
    seen[kind] = (seen[kind] ?? 0) + 1;
    return { ...e, icon, label: `${kind} ${seen[kind]}` };
  });
}

export default async function ReportDetailPage({ params }: PageProps<"/admin/reports/[id]">) {
  const admin = await requireAdmin();
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();

  // admin_get_report checks role + Google session and writes the "report.view" audit row.
  // Together, not one after the other: the page is ready in half the time.
  const [{ data, error }, { data: ev, error: evError }, { data: hist, error: histError }] = await Promise.all([
    admin.supabase.rpc("admin_get_report", { p_report_id: id }),
    admin.supabase.from("evidence").select("id, mime_type, file_size, scan_status, created_at").eq("report_id", id).order("original_filename").order("created_at"),
    admin.supabase.from("report_history").select("id, admin_id, action, previous_status, new_status, internal_note, public_message, referred_to, created_at").eq("report_id", id).order("created_at", { ascending: false }),
  ]);
  if (error) return <Callout tone="bad">No se pudo abrir el reporte.</Callout>;
  if (!data) notFound();
  const r = data as Report;

  const evidence = numbered((ev ?? []) as Evidence[]).map((e) => ({ ...e, audio: e.mime_type.startsWith("audio/") }));
  // Old PDFs can only be downloaded.
  const viewable = evidence.filter((e) => e.scan_status === "clean" && e.mime_type !== "application/pdf").map(({ id, label, audio }) => ({ id, label, audio }));
  const history = (hist ?? []) as History[];

  return (
    <>
      <div className="-mt-3 text-sm font-semibold">
        <Link href="/admin/reports" className="inline-flex min-h-11 items-center gap-1.5 text-ember"><ArrowLeft className="size-4" aria-hidden="true" /> Reportes</Link>
      </div>
      <h1 className="mb-4 text-[1.25rem] leading-tight font-extrabold sm:text-[2rem]">
        Detalles del reporte: <span className="whitespace-nowrap">{r.reference}</span>
      </h1>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[1.35fr_1fr]">
        <div className="space-y-4">
          <Panel title="Información general">
            <dl className="grid gap-x-6 gap-y-4 text-[0.95rem] sm:grid-cols-2">
              {[
                ["Categoría", r.category_detail ? `${categoryLabel(r.category)}: ${r.category_detail}` : categoryLabel(r.category)],
                ["Correo de contacto", r.has_contact ? "Sí dejó" : "No dejó"],
                ["Recibido", fmtDate(r.created_at, true)],
                ["Última actualización", fmtDate(r.updated_at, true)],
                ["Cuándo o desde cuándo (aprox.)", r.incident_date ? fmtDate(`${r.incident_date}T12:00:00Z`) : "Sin indicar"],
                ["Lugar", r.location ?? "Sin indicar"],
                // No longer asked in the form; shown only if an older report has them.
                ...(r.faculty ? [["Facultad o dependencia", r.faculty]] : []),
                ...(r.involved_parties ? [["Personas o cargos involucrados", r.involved_parties]] : []),
              ].map(([k, v]) => (
                <div key={k}><dt className="text-sm text-ink-soft">{k}</dt><dd className="mt-0.5 break-words">{v}</dd></div>
              ))}
            </dl>
          </Panel>

          <Panel title="Testimonio">
            <p className="max-w-prose text-[1rem] leading-relaxed whitespace-pre-line break-words">{r.description}</p>
          </Panel>

          <Panel title="Evidencias">
            {evError ? (
              <Callout tone="bad">No se pudieron cargar las evidencias. Recarga la página.</Callout>
            ) : evidence.length === 0 ? (
              <p className="text-sm text-ink-soft">Sin archivos adjuntos.</p>
            ) : (
              <EvidenceGallery items={viewable}>
                <ul className="divide-y divide-crease">
                  {evidence.map((e) => (
                    <li key={e.id} className="flex items-center gap-3 py-2 first:pt-0 last:pb-0">
                      <e.icon className="size-5 shrink-0 text-ember" aria-hidden="true" />
                      <div className="min-w-0 flex-1 leading-tight">
                        <p className="font-medium">{e.label}</p>
                        <p className="text-sm text-ink-soft">{(e.file_size / 1048576).toFixed(2)} MB{e.scan_status !== "clean" && ` · ${SCAN_LABEL[e.scan_status]}`}</p>
                      </div>
                      {e.scan_status === "clean" ? (
                        <div className="flex shrink-0 items-center gap-2">
                          <EvidenceDownload id={e.id} label={e.label} />
                          {e.mime_type !== "application/pdf" && <EvidenceViewButton id={e.id} label={e.label} audio={e.audio} />}
                        </div>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 text-sm text-warn"><ShieldAlert className="size-4" aria-hidden="true" /> No disponible</span>
                      )}
                    </li>
                  ))}
                </ul>
              </EvidenceGallery>
            )}
          </Panel>

          <Panel>
            <details className="group">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-3 rounded-xl [&::-webkit-details-marker]:hidden">
                <span className="min-w-0">
                  <span className="block text-[1.15rem] font-bold">Historial</span>
                  <span className="block text-sm text-ink-soft">{histError ? "No se pudo cargar. Recarga la página." : `${history.length} ${history.length === 1 ? "movimiento" : "movimientos"}`}</span>
                </span>
                <span className="flex shrink-0 items-center gap-1.5 rounded-full border-2 border-ink/15 px-3.5 py-1.5 text-sm font-semibold group-open:border-ember group-open:text-ember">
                  <span className="group-open:hidden">Ver</span>
                  <span className="hidden group-open:inline">Ocultar</span>
                  <ChevronDown className="size-4 transition-transform group-open:rotate-180" aria-hidden="true" />
                </span>
              </summary>
              <div className="mt-4 border-t border-crease pt-4">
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
                      {h.internal_note && <p className="mt-1 text-[0.95rem] break-words whitespace-pre-line"><span className="text-ink-soft">Interna: </span>{h.internal_note}</p>}
                      {h.public_message && <p className="mt-1 text-[0.95rem] break-words whitespace-pre-line"><span className="text-ink-soft">Visible en seguimiento: </span>{h.public_message}</p>}
                    </li>
                  ))}
                </ol>
              </div>
            </details>
          </Panel>
        </div>

        <div className="space-y-4">
          <Panel title="Estado">
            <StatusForm reportId={r.id} status={r.status} />
          </Panel>
          <Panel title="Mensajes para quien reportó">
            <p className="-mt-2 mb-4 text-sm text-ink-soft">Los lee con su código en «Consultar mi reporte». Los enviados quedan en «Historial».</p>
            <MessageForm reportId={r.id} />
          </Panel>
          <Panel title="Datos de contacto">
            {r.has_contact ? <ContactReveal reportId={r.id} /> : <p className="text-sm text-ink-soft">Quien reportó no dejó correo.</p>}
          </Panel>
          <RevokeForm reportId={r.id} />
        </div>
      </div>
    </>
  );
}
