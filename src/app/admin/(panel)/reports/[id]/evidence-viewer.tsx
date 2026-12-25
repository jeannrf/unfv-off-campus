"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { Download, Eye, Loader2, Play, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Callout } from "@/components/ui/field";

const TALL = 2; // from this height/width ratio on, it is a long capture: scroll it

// The dialog fills the screen and is its own dark background, so the sheet
// inside is always centred. Written here because it must never look broken.
const BACKDROP: CSSProperties = {
  width: "100vw", height: "100dvh", maxWidth: "none", maxHeight: "none", margin: 0, padding: 0, border: 0,
  background: "rgb(42 20 11 / 0.72)",
};

/**
 * Opens a picture or an audio inside the panel. The file is requested only on
 * click, because each opening is recorded, and it stays in memory: nothing is
 * written to the computer.
 */
export function EvidenceViewer({ id, label, audio }: { id: string; label: string; audio: boolean }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const player = useRef<HTMLAudioElement>(null);
  const [url, setUrl] = useState<string>();
  const [state, setState] = useState<"idle" | "loading" | "failed">("idle");
  const [tall, setTall] = useState(false);
  const [shown, setShown] = useState(false); // decoded and on screen

  useEffect(() => () => {
    if (url) URL.revokeObjectURL(url);
  }, [url]);

  async function load() {
    setState("loading");
    try {
      const res = await fetch(`/api/admin/evidence/${id}?view=1`, { cache: "no-store" });
      if (!res.ok) throw new Error();
      setUrl(URL.createObjectURL(await res.blob()));
      if (audio) setShown(true);
      setState("idle");
    } catch {
      setState("failed");
    }
  }

  function open() {
    dialog.current?.showModal();
    if (!url && state !== "loading") load();
  }

  return (
    <>
      <Button type="button" variant="primary" size="sm" onClick={open}>
        {audio ? <Play className="size-4" aria-hidden="true" /> : <Eye className="size-4" aria-hidden="true" />}
        {audio ? "Escuchar" : "Ver"}<span className="sr-only"> {label}</span>
      </Button>
      <dialog
        ref={dialog}
        aria-label={label}
        onClose={() => player.current?.pause()}
        style={BACKDROP}
      >
        <div className="grid h-full place-items-center p-3" onClick={(e) => e.target === e.currentTarget && dialog.current?.close()}>
          <div className="flex w-full flex-col overflow-hidden rounded-2xl bg-paper text-ink" style={{ maxWidth: audio ? "28rem" : "48rem", maxHeight: "94dvh" }}>
            <div className="flex items-center justify-between gap-3 border-b-2 border-crease py-2 pr-2 pl-5">
              <h2 className="text-[1.15rem] font-bold">{label}</h2>
              <button type="button" onClick={() => dialog.current?.close()} className="grid size-11 place-items-center rounded-full text-ink-soft hover:bg-ink/6 hover:text-ink" aria-label="Cerrar">
                <X className="size-5" aria-hidden="true" />
              </button>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto p-4">
              {!shown && state !== "failed" && (
                <div role="status" className="flex flex-col items-center justify-center gap-3 text-ink-soft" style={{ minHeight: audio ? "7rem" : "16rem" }}>
                  <Loader2 className="size-9 animate-spin text-ember" aria-hidden="true" />
                  <span className="text-sm font-semibold">{audio ? "Abriendo audio…" : "Abriendo imagen…"}</span>
                </div>
              )}
              {state === "failed" && (
                <Callout tone="bad">
                  No se pudo abrir. Revisa tu conexión o vuelve a iniciar sesión.
                  <Button type="button" variant="outline" size="sm" className="mt-3 flex" onClick={load}>Reintentar</Button>
                </Callout>
              )}
              {url && (audio ? (
                <audio ref={player} src={url} controls autoPlay className="w-full" />
              ) : (
                // eslint-disable-next-line @next/next/no-img-element -- a private file in memory, nothing to optimise
                <img
                  src={url}
                  alt={`${label} adjunta al reporte`}
                  onLoad={(e) => {
                    setTall(e.currentTarget.naturalHeight / e.currentTarget.naturalWidth >= TALL);
                    setShown(true);
                  }}
                  onError={() => {
                    setUrl(undefined);
                    setState("failed");
                  }}
                  hidden={!shown}
                  className="mx-auto h-auto max-w-full rounded-lg"
                  style={tall ? undefined : { maxHeight: "calc(94dvh - 6.5rem)", width: "auto" }}
                />
              ))}
            </div>
          </div>
        </div>
      </dialog>
    </>
  );
}

export function EvidenceDownload({ id, label }: { id: string; label: string }) {
  return (
    <a href={`/api/admin/evidence/${id}`} title="Descargar" aria-label={`Descargar ${label}`} className="grid size-11 shrink-0 place-items-center rounded-full border-2 border-ink/80 bg-paper text-ink no-underline hover:bg-ink hover:text-paper">
      <Download className="size-5 shrink-0" aria-hidden="true" />
    </a>
  );
}
