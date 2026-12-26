"use client";

import { createContext, use, useEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from "react";
import { ChevronLeft, ChevronRight, Download, Eye, Loader2, Play, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Callout } from "@/components/ui/field";

const TALL = 2; // from this height/width ratio on, it is a long capture: scroll it

// The dialog fills the screen and is its own dark background, so the sheet
// inside is always centred. Written here because it must never look broken.
const BACKDROP: CSSProperties = {
  width: "100vw", height: "100dvh", maxWidth: "none", maxHeight: "none", margin: 0, padding: 0, border: 0,
  background: "rgb(42 20 11 / 0.72)",
};

export type EvidenceItem = { id: string; label: string; audio: boolean };
type File = { url?: string; failed?: boolean; ready?: boolean; tall?: boolean };

const OpenEvidence = createContext<(id: string) => void>(() => {});

/**
 * One window for all the pictures and audios of a report, with arrows to go
 * from one to the next. Each file is requested only when it is reached, never
 * ahead, because each opening is recorded. It then stays in memory: going back
 * to it is instant and nothing is written to the computer.
 */
export function EvidenceGallery({ items, children }: { items: EvidenceItem[]; children: React.ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const requested = useRef(new Set<string>());
  const urls = useRef<string[]>([]);
  const [current, setCurrent] = useState<string | null>(null); // null: closed
  const [files, setFiles] = useState<Record<string, File>>({});

  useEffect(() => () => {
    urls.current.forEach((u) => URL.revokeObjectURL(u));
    urls.current = [];
  }, []);

  const update = (id: string, file: File) => setFiles((all) => ({ ...all, [id]: { ...all[id], ...file } }));

  function fail(id: string) {
    requested.current.delete(id);
    update(id, { url: undefined, ready: false, failed: true });
  }

  async function load(id: string) {
    if (requested.current.has(id)) return;
    requested.current.add(id);
    update(id, { failed: false });
    try {
      const res = await fetch(`/api/admin/evidence/${id}?view=1`, { cache: "no-store" });
      if (!res.ok) throw new Error();
      const url = URL.createObjectURL(await res.blob());
      urls.current.push(url);
      update(id, { url });
    } catch {
      fail(id);
    }
  }

  function show(id: string) {
    setCurrent(id);
    if (!dialog.current?.open) dialog.current?.showModal();
    load(id);
  }

  const index = items.findIndex((x) => x.id === current);
  const item = items[index];
  const file = (item && files[item.id]) ?? {};
  const many = items.length > 1;
  const step = (by: number) => show(items[(index + by + items.length) % items.length].id);

  function onKeyDown(e: KeyboardEvent) {
    // Inside the player the arrows move through the audio.
    if (!many || !item || e.target instanceof HTMLAudioElement) return;
    if (e.key === "ArrowLeft") step(-1);
    if (e.key === "ArrowRight") step(1);
  }

  return (
    <OpenEvidence value={show}>
      {children}
      <dialog ref={dialog} tabIndex={-1} className="outline-none" aria-label={item?.label ?? "Evidencia"} onClose={() => setCurrent(null)} onKeyDown={onKeyDown} style={BACKDROP}>
        {item && (
          <div className="grid h-full place-items-center p-3" onClick={(e) => e.target === e.currentTarget && dialog.current?.close()}>
            {/* With several files the size is fixed, so the arrows never move. */}
            <div className="flex w-full flex-col overflow-hidden rounded-2xl bg-paper text-ink" style={{ maxWidth: item.audio && !many ? "28rem" : "48rem", maxHeight: "94dvh", height: many ? "80dvh" : undefined }}>
              <div className="flex items-center justify-between gap-3 border-b-2 border-crease py-2 pr-2 pl-5">
                <h2 className="text-[1.15rem] font-bold" aria-live="polite">
                  {item.label}
                  {many && <span className="ml-2 text-sm font-normal text-ink-soft">{index + 1} de {items.length}</span>}
                </h2>
                <button type="button" onClick={() => dialog.current?.close()} className="grid size-11 place-items-center rounded-full text-ink-soft hover:bg-ink/6 hover:text-ink" aria-label="Cerrar">
                  <X className="size-5" aria-hidden="true" />
                </button>
              </div>
              <div className="relative flex min-h-0 flex-1 flex-col">
                <div key={item.id} className="flex min-h-0 flex-1 flex-col overflow-y-auto p-4" style={many && (item.audio || file.failed) ? { paddingInline: "4rem" } : undefined}>
                  <div className="my-auto">
                    {!file.failed && !file.ready && !(item.audio && file.url) && (
                      <div role="status" className="flex flex-col items-center justify-center gap-3 text-ink-soft" style={{ minHeight: item.audio ? "7rem" : "16rem" }}>
                        <Loader2 className="size-9 animate-spin motion-reduce:animate-none text-ember" aria-hidden="true" />
                        <span className="text-sm font-semibold">{item.audio ? "Abriendo audio…" : "Abriendo imagen…"}</span>
                      </div>
                    )}
                    {file.failed && (
                      <Callout tone="bad">
                        No se pudo abrir. Revisa tu conexión o vuelve a iniciar sesión.
                        <Button type="button" variant="outline" size="sm" className="mt-3 flex" onClick={() => {
                          // This button goes away: keep the arrow keys working.
                          dialog.current?.focus();
                          load(item.id);
                        }}>Reintentar</Button>
                      </Callout>
                    )}
                    {file.url && (item.audio ? (
                      <audio src={file.url} controls autoPlay className="w-full" />
                    ) : (
                      // eslint-disable-next-line @next/next/no-img-element -- a private file in memory, nothing to optimise
                      <img
                        src={file.url}
                        alt={`${item.label} adjunta al reporte`}
                        onLoad={(e) => update(item.id, { ready: true, tall: e.currentTarget.naturalHeight / e.currentTarget.naturalWidth >= TALL })}
                        onError={() => fail(item.id)}
                        hidden={!file.ready}
                        className="mx-auto h-auto max-w-full rounded-lg"
                        style={file.tall ? undefined : { maxHeight: many ? "calc(80dvh - 6.5rem)" : "calc(94dvh - 6.5rem)", width: "auto" }}
                      />
                    ))}
                  </div>
                </div>
                {many && (
                  <>
                    <Arrow side="left" onClick={() => step(-1)} />
                    <Arrow side="right" onClick={() => step(1)} />
                  </>
                )}
              </div>
            </div>
          </div>
        )}
      </dialog>
    </OpenEvidence>
  );
}

function Arrow({ side, onClick }: { side: "left" | "right"; onClick: () => void }) {
  const Icon = side === "left" ? ChevronLeft : ChevronRight;
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={side === "left" ? "Evidencia anterior" : "Evidencia siguiente"}
      className="grid size-11 place-items-center rounded-full border-2 border-ink/80 bg-paper text-ink hover:bg-ink hover:text-paper"
      style={{ position: "absolute", top: "calc(50% - 1.375rem)", [side]: "0.5rem" }}
    >
      <Icon className="size-5 shrink-0" aria-hidden="true" />
    </button>
  );
}

export function EvidenceViewButton({ id, label, audio }: EvidenceItem) {
  const open = use(OpenEvidence);
  return (
    <Button type="button" variant="primary" size="sm" onClick={() => open(id)}>
      {audio ? <Play className="size-4" aria-hidden="true" /> : <Eye className="size-4" aria-hidden="true" />}
      {audio ? "Escuchar" : "Ver"}<span className="sr-only"> {label}</span>
    </Button>
  );
}

export function EvidenceDownload({ id, label }: { id: string; label: string }) {
  return (
    <a href={`/api/admin/evidence/${id}`} title="Descargar" aria-label={`Descargar ${label}`} className="grid size-11 shrink-0 place-items-center rounded-full border-2 border-ink/80 bg-paper text-ink no-underline hover:bg-ink hover:text-paper">
      <Download className="size-5 shrink-0" aria-hidden="true" />
    </a>
  );
}
