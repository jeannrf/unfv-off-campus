"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle, ArrowLeft, ArrowRight, AudioLines, Check, Copy, ImageDown, ImageIcon, Loader2, Lock, ShieldCheck, Trash2,
} from "lucide-react";
import { Spark } from "@/components/brand/sparks";
import { Button, ButtonLink } from "@/components/ui/button";
import { DateField } from "@/components/ui/date-field";
import { Callout, FieldError, Hint, Input, Label, Textarea } from "@/components/ui/field";
import { dateTextToIso } from "@/lib/date-text";
import { MAX_AUDIO_MINUTES } from "@/lib/audio-format";
import { cn } from "@/lib/cn";
import { saveCodeImage } from "@/lib/code-image";
import { compressAudio, isAudio } from "@/lib/compress-audio";
import { EVIDENCE_MIME, OPEN_CATEGORIES, categoryLabel } from "@/lib/domain";
import { shrinkImage } from "@/lib/shrink-image";
import { useLeaveGuard } from "@/lib/use-leave-guard";
import { MIN_INCIDENT_DATE, fieldErrors, incidentDateSchema, limaToday, reportSchema } from "@/lib/validation";

const MAX_FILES = 5;
const GUARD = -1; // history entry before the first step
// Kept apart from pictures: a pictures-only field opens the gallery on phones.
const ACCEPT_AUDIO = "audio/*,.opus,.ogg,.m4a,.amr";
const ACCEPT = EVIDENCE_MIME.join(","); // as MIME types, iPhones convert HEIC photos to JPG

const LEAVE_REPORT = "Tu reporte no se ha enviado. Si sales ahora, lo escrito se pierde. ¿Salir de todos modos?";
const LEAVE_CODE = "¿Ya guardaste tu código privado? No podrás verlo otra vez. ¿Salir de todos modos?";

type Form = {
  contactValue: string;
  category: string;
  categoryDetail: string;
  description: string;
  location: string;
  incidentDate: string;
  acceptPrivacy: boolean;
  truthful: boolean;
};

const EMPTY: Form = {
  contactValue: "",
  category: "",
  categoryDetail: "",
  description: "",
  location: "",
  incidentDate: "",
  acceptPrivacy: false,
  truthful: false,
};

/** `label` is the generic name sent instead of the real one: "imagen-1", "audio-1"… */
type Attachment = { file: File; label: string };

function labelled(files: File[]): Attachment[] {
  let images = 0;
  let audios = 0;
  return files.map((file) => ({ file, label: isAudio(file) ? `audio-${++audios}` : `imagen-${++images}` }));
}

type UploadState = Attachment & { status: "queued" | "uploading" | "done" | "failed"; message?: string };
type Result = { reference: string; trackingCode: string };

function toPayload(f: Form) {
  return {
    // No mode to choose: leaving an e-mail makes the report confidential,
    // leaving it empty keeps it anonymous (no identity data at all).
    submissionType: f.contactValue.trim() ? "confidential" : "anonymous",
    category: f.category || undefined,
    categoryDetail: f.category === "other" ? f.categoryDetail : undefined,
    description: f.description,
    location: f.location || undefined,
    incidentDate: dateTextToIso(f.incidentDate) || undefined,
    contact:
      f.contactValue.trim()
        ? { type: "email" as const, value: f.contactValue.trim() }
        : undefined,
    acceptPrivacy: f.acceptPrivacy || undefined,
    truthful: f.truthful || undefined,
  };
}

type StepId = "category" | "story" | "evidence" | "review";
type Step = { id: StepId; label: string; title: string; fields: string[] };

// Each step owns some fields, to validate step by step.
const STEPS: Step[] = [
  { id: "category", label: "Situación", title: "¿Qué tipo de situación fue?", fields: ["category", "categoryDetail"] },
  { id: "story", label: "Descripción", title: "Cuéntanos qué pasó", fields: ["description", "location", "incidentDate"] },
  { id: "evidence", label: "Evidencias", title: "¿Tienes evidencias?", fields: [] },
  { id: "review", label: "Confirmación", title: "Revisa y envía", fields: ["submissionType", "contact", "contact.value", "acceptPrivacy", "truthful"] },
];

export function ReportWizard() {
  const [step, setStep] = useState(0);
  const [form, setForm] = useState<Form>(EMPTY);
  const [files, setFiles] = useState<File[]>([]);
  const [fileError, setFileError] = useState<string>();
  const [preparing, setPreparing] = useState<string | null>(null); // what is being done, while it is
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState<string>();
  const [result, setResult] = useState<Result | null>(null);
  const [uploads, setUploads] = useState<UploadState[]>([]);
  const [codeSaved, setCodeSaved] = useState(false);
  const [fromReview, setFromReview] = useState(false);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const serverErrorRef = useRef<HTMLDivElement>(null);
  const firstRender = useRef(true);
  const maxStep = useRef(0); // furthest step reached, so "forward" never skips ahead
  const guarded = useRef(false); // there is an extra history entry before the first step
  const jump = useRef<"edit" | "back" | null>(null); // a history jump we started and are waiting for
  const leaving = useRef(false); // the person accepted to leave the page
  const showError = useRef(false);
  const sending = useRef(false);
  const today = useMemo(() => limaToday(), []);
  const uid = useId();

  const dirty = !result && (form.description.length > 0 || form.category !== "" || form.contactValue !== "" || files.length > 0);
  const uploading = uploads.some((u) => u.status === "queued" || u.status === "uploading");
  useLeaveGuard(dirty || (!!result && (!codeSaved || uploading)), result ? LEAVE_CODE : LEAVE_REPORT, leaving);

  // Each step is one browser-history entry, so the phone's back gesture returns
  // to the previous step instead of leaving and losing the report. Only the step
  // number is stored there, never what was written.
  useEffect(() => {
    window.history.replaceState({ ...window.history.state, reportStep: 0 }, "");
  }, []);

  // Going back from the first step does not trigger `beforeunload` when it leads
  // to another page of the site. Once there is something to lose, an extra entry
  // before that step gives the chance to ask.
  useEffect(() => {
    if (!dirty || guarded.current) return;
    guarded.current = true;
    window.history.replaceState({ ...window.history.state, reportStep: GUARD }, "");
    window.history.pushState({ reportStep: 0 }, "");
  }, [dirty]);

  useEffect(() => {
    const path = window.location.pathname;
    let stuck: ReturnType<typeof setTimeout> | undefined;
    // One entry at a time: a reload leaves old entries of this same page behind,
    // and a jump longer than the history is ignored by the browser.
    const stay = () => {
      leaving.current = false;
      if (!result && window.history.state?.reportStep === GUARD) {
        jump.current = "back";
        window.history.forward();
      }
    };
    const leave = () => {
      leaving.current = true;
      clearTimeout(stuck);
      stuck = setTimeout(stay, 400); // still here: the tab has nothing before this page
      window.history.back();
    };
    // On its way to another site, however slow that one is.
    const onUnload = () => clearTimeout(stuck);
    // Back from that site with the page kept in memory by the browser.
    const onShow = (e: PageTransitionEvent) => {
      if (e.persisted && leaving.current) stay();
    };
    const onPop = (e: PopStateEvent) => {
      if (window.location.pathname !== path) return;
      if (leaving.current) return leave();
      const target = Math.min(Number(e.state?.reportStep) || 0, maxStep.current);
      if (result) {
        // The code is shown once: leave only if it was saved or on purpose.
        if (codeSaved || window.confirm(LEAVE_CODE)) leave();
        else window.history.pushState({ reportStep: target + 1 }, "");
        return;
      }
      // Editing from the summary: "back" returns to the summary. "Forward" may
      // have reached it already, and a jump of 0 would reload the page.
      const review = STEPS.length - 1;
      if (fromReview && jump.current === null && target !== review) {
        jump.current = "back";
        window.history.go(review - target);
        return;
      }
      if (target === GUARD) {
        if (!dirty || window.confirm(LEAVE_REPORT)) {
          leave();
        } else {
          jump.current = "back";
          window.history.forward();
        }
        return;
      }
      setFromReview(jump.current === "edit");
      jump.current = null;
      if (!showError.current) setErrors({});
      setStep(target);
    };
    window.addEventListener("popstate", onPop);
    window.addEventListener("beforeunload", onUnload);
    window.addEventListener("pageshow", onShow);
    return () => {
      clearTimeout(stuck);
      window.removeEventListener("popstate", onPop);
      window.removeEventListener("beforeunload", onUnload);
      window.removeEventListener("pageshow", onShow);
    };
  }, [result, codeSaved, fromReview, dirty]);

  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    if (showError.current) {
      revealError();
      return;
    }
    headingRef.current?.focus({ preventScroll: true });
    window.scrollTo({ top: 0 });
  }, [step, result]);

  useEffect(() => {
    if (serverError) serverErrorRef.current?.scrollIntoView({ block: "center" });
  }, [serverError]);

  // Wakes the server while the person reviews, so sending does not wait for it
  // to start. Carries no data.
  const reviewing = STEPS[step].id === "review";
  const hasFiles = files.length > 0;
  useEffect(() => {
    if (!reviewing) return;
    fetch("/api/reports").catch(() => {});
    if (hasFiles) fetch("/api/evidence").catch(() => {});
  }, [reviewing, hasFiles]);

  /** Brings the first problem on screen; on a phone it is often above the fold. */
  function revealError() {
    showError.current = false;
    requestAnimationFrame(() => {
      const form = formRef.current;
      const field = form?.querySelector<HTMLElement>('[aria-invalid="true"]');
      field?.focus({ preventScroll: true });
      (field ?? form?.querySelector('[role="alert"]'))?.scrollIntoView({ block: "center" });
    });
  }

  /** Goes back `n` steps through the browser history (popstate sets the step). */
  function goBackTo(target: number, kind: "edit" | "back") {
    if (jump.current || target >= step) return;
    jump.current = kind;
    window.history.go(target - step);
  }

  const set = <K extends keyof Form>(key: K, value: Form[K]) => {
    setForm((f) => ({ ...f, [key]: value }));
    setErrors((e) => {
      const next = { ...e };
      delete next[key as string];
      if (key === "contactValue") delete next["contact.value"];
      return next;
    });
  };

  function validateStep(index: number): boolean {
    // Validate the whole form but only surface errors owned by this step.
    const parsed = reportSchema.safeParse({ ...toPayload(form), acceptPrivacy: true, truthful: true });
    const all = parsed.success ? {} : fieldErrors(parsed.error);
    const mine = Object.fromEntries(Object.entries(all).filter(([k]) => STEPS[index].fields.includes(k)));
    if (STEPS[index].id === "story" && dateTextToIso(form.incidentDate) === null) mine.incidentDate = "Fecha incompleta.";
    setErrors(mine);
    return Object.keys(mine).length === 0;
  }

  function next() {
    if (!validateStep(step)) return revealError();
    const target = fromReview ? STEPS.length - 1 : step + 1;
    for (let i = step + 1; i <= target; i++) window.history.pushState({ reportStep: i }, "");
    maxStep.current = Math.max(maxStep.current, target);
    setFromReview(false);
    setStep(target);
  }

  async function addFiles(incoming: File[]) {
    if (!incoming.length) return;
    setFileError(undefined);
    setPreparing("Preparando…");
    const accepted: File[] = [];
    const rejected: string[] = [];
    // One at a time: decoding several big files at once can crash a phone tab.
    for (const f of incoming) {
      if (files.length + accepted.length >= MAX_FILES) {
        rejected.push(`Puedes adjuntar hasta ${MAX_FILES} archivos; los demás no se añadieron.`);
        break;
      }
      if (f.type.startsWith("video/")) {
        rejected.push(`«${f.name}» es un video y no podemos recibirlo. Adjunta capturas y cuéntanos en la descripción que lo tienes.`);
      } else if (f.type === "application/pdf") {
        rejected.push(`«${f.name}» es un PDF. Adjunta capturas de sus páginas.`);
      } else if (isAudio(f)) {
        setPreparing("Comprimiendo audio…");
        const audio = await compressAudio(f, (percent) => setPreparing(`Comprimiendo audio… ${percent} %`));
        if (audio.ok) accepted.push(audio.file);
        else if (audio.reason === "long") rejected.push(`«${f.name}» dura más de ${MAX_AUDIO_MINUTES} minutos. Recorta la parte importante o divídelo.`);
        else rejected.push(`Este dispositivo no pudo leer «${f.name}». Prueba desde otro equipo o guárdalo como MP3 o M4A.`);
      } else if ((EVIDENCE_MIME as readonly string[]).includes(f.type)) {
        setPreparing("Preparando imágenes…");
        const ready = await shrinkImage(f);
        if (ready) accepted.push(ready);
        else rejected.push(`No pudimos reducir «${f.name}». Prueba con una captura de pantalla de ella.`);
      } else {
        rejected.push(`«${f.name}» no es un formato permitido. Usa imágenes JPG, PNG o WEBP, o audios.`);
      }
    }
    if (rejected.length) setFileError(rejected.join("\n"));
    setFiles((cur) => [...cur, ...accepted].slice(0, MAX_FILES));
    setPreparing(null);
  }

  async function uploadAll(code: string, queue: Attachment[]) {
    // A retry sends only some of them; the ones already received stay listed.
    const labels = new Set(queue.map((a) => a.label));
    setUploads((u) => (u.length ? u.map((s) => (labels.has(s.label) ? { ...s, status: "queued", message: undefined } : s)) : queue.map((a) => ({ ...a, status: "queued" }))));
    let nextIndex = 0;
    async function worker() {
      while (nextIndex < queue.length) await uploadOne(nextIndex++);
    }
    async function uploadOne(i: number) {
      setUploads((u) => u.map((s) => (s.label === queue[i].label ? { ...s, status: "uploading" } : s)));
      const body = new FormData();
      body.set("code", code);
      body.set("file", queue[i].file, queue[i].label); // the real name stays on the device
      let status: UploadState["status"] = "failed";
      let message: string | undefined;
      try {
        const res = await fetch("/api/evidence", { method: "POST", body });
        const json = await res.json().catch(() => ({}));
        if (res.ok) status = "done";
        else message = json.error ?? "No se pudo subir.";
      } catch {
        message = "Sin conexión. Puedes reintentar.";
      }
      setUploads((u) => u.map((s) => (s.label === queue[i].label ? { ...s, status, message } : s)));
    }
    // Two at a time: one travels while the server cleans the other.
    await Promise.all([worker(), worker()]);
  }

  /** Shows the errors, moving to the first step that owns one. */
  function showErrors(errs: Record<string, string>) {
    setErrors(errs);
    showError.current = true;
    const firstStep = STEPS.findIndex(({ fields }) => fields.some((f) => errs[f]));
    if (firstStep >= 0 && firstStep < step) goBackTo(firstStep, "edit");
    else revealError();
  }

  async function submit() {
    if (sending.current || preparing) return; // a second tap can land before the button disables
    setServerError(undefined);
    const parsed = reportSchema.safeParse(toPayload(form));
    const problems = parsed.success ? {} : fieldErrors(parsed.error);
    // toPayload() leaves out a half-typed date: say so instead of losing it.
    if (dateTextToIso(form.incidentDate) === null) problems.incidentDate = "Fecha incompleta.";
    if (Object.keys(problems).length) {
      showErrors(problems);
      return;
    }
    sending.current = true;
    setSubmitting(true);
    try {
      const res = await fetch("/api/reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(toPayload(form)),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setServerError(json.error ?? "No pudimos enviar tu reporte. Inténtalo nuevamente.");
        if (json.fields) showErrors(json.fields);
        return;
      }
      const r = json as Result;
      if (!r.trackingCode) throw new Error("incomplete answer");
      setResult(r);
      if (files.length) await uploadAll(r.trackingCode, labelled(files));
    } catch {
      setServerError("No pudimos confirmar el envío. Revisa tu internet e inténtalo otra vez: si tu reporte llega repetido, no pasa nada.");
    } finally {
      sending.current = false;
      setSubmitting(false);
    }
  }

  if (result) {
    return <Receipt onSaved={() => setCodeSaved(true)} result={result} uploads={uploads} onRetry={(failed) => uploadAll(result.trackingCode, failed)} headingRef={headingRef} />;
  }

  const current = STEPS[step].id;
  const editStep = (id: StepId) => goBackTo(STEPS.findIndex((s) => s.id === id), "edit");
  const err = (k: string) => errors[k];
  const describedBy = (...ids: (string | false | undefined)[]) => ids.filter(Boolean).join(" ") || undefined;

  return (
    <div className="note paper on-paper note-long anim-unfold note-on-paper px-5 pt-8 pb-8 sm:px-10 sm:pt-10 sm:pb-10">
      <Stepper step={step} />

      <div className="mt-6 sm:mt-10">
        <h1 ref={headingRef} tabIndex={-1} className="text-[2rem] leading-[1.05] font-extrabold text-ink outline-none sm:text-[2.5rem]">
          {STEPS[step].title}
        </h1>
      </div>

      <form
        autoComplete="off" // or the browser restores a chosen option that React does not know about
        ref={formRef}
        className="mt-5 sm:mt-7"
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          if (step < STEPS.length - 1) next();
          else submit();
        }}
      >
        {current === "category" && (
          <fieldset>
            <legend className="sr-only">Tipo de situación</legend>
            <FieldError message={err("category")} className="mt-0 mb-4" />
            <div className="grid gap-2.5 sm:grid-cols-2">
              {OPEN_CATEGORIES.map((c) => {
                const checked = form.category === c.value;
                return (
                  <label
                    key={c.value}
                    className={cn(
                      "group relative flex cursor-pointer gap-3 rounded-2xl border-2 bg-paper p-4 transition-[border-color,background-color,box-shadow] duration-150",
                      checked ? "border-ember bg-[#fff1e6] shadow-[0_0_0_3px_rgb(196_64_26/0.12)]" : "border-ink/12 hover:border-ink/30",
                    )}
                  >
                    <input type="radio" name={`${uid}-cat`} value={c.value} checked={checked} onChange={() => set("category", c.value)} className="peer sr-only" />
                    <span className={cn("mt-0.5 grid size-5 shrink-0 place-items-center rounded-full border-2 peer-focus-visible:outline-3 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ink", checked ? "border-ember bg-ember" : "border-ink/35")}>
                      {checked && <Check className="size-3 text-white" strokeWidth={3.5} aria-hidden="true" />}
                    </span>
                    <span>
                      <span className="block font-semibold leading-snug">{c.label}</span>
                      <span className="mt-0.5 block text-sm leading-snug text-ink-soft">{c.hint}</span>
                    </span>
                  </label>
                );
              })}
            </div>

            {form.category === "other" && (
              <div className="mt-5 rounded-2xl border-2 border-dashed border-crease bg-paper/80 p-5">
                <Label htmlFor={`${uid}-catd`}>¿De qué se trata?</Label>
                <Input
                  id={`${uid}-catd`}
                  autoFocus
                  value={form.categoryDetail}
                  onChange={(e) => set("categoryDetail", e.target.value)}
                  maxLength={120}
                  placeholder="Ej.: amenazas por WhatsApp"
                  aria-invalid={!!err("categoryDetail")}
                  aria-describedby={describedBy(`${uid}-catd-h`, err("categoryDetail") && `${uid}-catd-e`)}
                />
                <Hint id={`${uid}-catd-h`}>En pocas palabras. Los detalles van en el siguiente paso.</Hint>
                <FieldError id={`${uid}-catd-e`} message={err("categoryDetail")} />
              </div>
            )}
          </fieldset>
        )}

        {current === "story" && (
          <div className="space-y-6">
            <div>
              <Label htmlFor={`${uid}-desc`}>¿Qué sucedió?</Label>
              <Textarea
                id={`${uid}-desc`}
                rows={8}
                value={form.description}
                onChange={(e) => set("description", e.target.value)}
                maxLength={10000}
                aria-invalid={!!err("description")}
                aria-describedby={describedBy(`${uid}-desc-h`, err("description") && `${uid}-desc-e`)}
                placeholder="Cuenta con tus palabras lo que pasó, en el orden en que lo recuerdes."
              />
              <div className="mt-1.5 flex justify-between gap-4">
                <Hint id={`${uid}-desc-h`} className="mt-0">Mínimo 30 caracteres.</Hint>
                <span className="tabular text-sm text-ink-faint" aria-live="polite">{form.description.length.toLocaleString("es-PE")} / 10 000</span>
              </div>
              <FieldError id={`${uid}-desc-e`} message={err("description")} />
            </div>
            <div className="grid gap-6">
              <div>
                <Label htmlFor={`${uid}-loc`}>¿Dónde ocurrió? <span className="font-normal text-ink-soft">(opcional)</span></Label>
                <Input id={`${uid}-loc`} value={form.location} onChange={(e) => set("location", e.target.value)} maxLength={200} placeholder="Aula, facultad, oficina, en línea…" aria-invalid={!!err("location")} />
                <FieldError message={err("location")} />
              </div>
              <div>
                <Label htmlFor={`${uid}-date`}>¿Cuándo o desde cuándo ocurrió? <span className="font-normal text-ink-soft">(opcional)</span></Label>
                <DateField
                  id={`${uid}-date`}
                  min={MIN_INCIDENT_DATE}
                  max={today}
                  value={form.incidentDate}
                  onValueChange={(value) => {
                    setForm((f) => ({ ...f, incidentDate: value }));
                    // While a date is being retyped its old message goes away; a finished one is judged at once.
                    if (errors.incidentDate) setErrors((cur) => withDateError(cur, dateTextToIso(value) === null ? undefined : dateError(value)));
                  }}
                  onBlur={(e) => {
                    const message = dateError(e.currentTarget.value);
                    setErrors((cur) => withDateError(cur, message));
                  }}
                  aria-invalid={!!err("incidentDate")} aria-describedby={describedBy(`${uid}-date-h`, err("incidentDate") && `${uid}-date-e`)} />
                <FieldError id={`${uid}-date-e`} message={err("incidentDate")} />
                <Hint id={`${uid}-date-h`}>Una fecha aproximada basta. Si no la recuerdas, déjala vacía.</Hint>
              </div>
            </div>
          </div>
        )}

        {current === "evidence" && (
          <div>
            <p className="max-w-prose text-[1rem] leading-relaxed text-ink-soft">
              Fotos, capturas o audios que respalden lo ocurrido. Son opcionales y se guardan en privado, sin datos ocultos como la ubicación.
            </p>
            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              <FilePicker icon={ImageIcon} title="Elegir imágenes" detail="JPG, PNG o WEBP" accept={ACCEPT} disabled={!!preparing} onPick={addFiles} />
              <FilePicker icon={AudioLines} title="Elegir audios" detail={`Hasta ${MAX_AUDIO_MINUTES} minutos cada uno`} accept={ACCEPT_AUDIO} disabled={!!preparing} onPick={addFiles} />
            </div>
            <p className="mt-2 flex items-center gap-2 text-sm text-ink-soft" aria-live="polite">
              {preparing ? <><Loader2 className="size-4 animate-spin motion-reduce:animate-none" aria-hidden="true" /> {preparing}</> : `Máximo ${MAX_FILES} archivos en total.`}
            </p>
            <FieldError message={fileError} className="break-words whitespace-pre-line" />
            {files.length > 0 && (
              <ul className="mt-5 divide-y divide-crease rounded-2xl border-2 border-crease bg-paper">
                {files.map((f, i) => (
                  <li key={`${f.name}-${i}`} className="flex items-center gap-3 px-4 py-3">
                    {isAudio(f) ? <AudioLines className="size-5 shrink-0 text-ember" aria-hidden="true" /> : <ImageIcon className="size-5 shrink-0 text-ember" aria-hidden="true" />}
                    <span className="min-w-0 flex-1 truncate">{f.name}</span>
                    <span className="tabular shrink-0 text-sm text-ink-faint">{(f.size / 1048576).toFixed(1)} MB</span>
                    <button type="button" disabled={!!preparing} onClick={() => setFiles((cur) => cur.filter((_, j) => j !== i))} className="disabled:opacity-40 -my-1 -mr-2 grid size-11 shrink-0 place-items-center rounded-full text-ink-soft hover:bg-ink/6 hover:text-bad" aria-label={`Quitar ${f.name}`}>
                      <Trash2 className="size-4" aria-hidden="true" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
            <Hint className="mt-4">Guardamos una copia y descartamos el archivo: conserva tus originales. El equipo verá y escuchará todo lo que contengan: tapa en las imágenes lo que pueda identificarte.</Hint>
            {files.some(isAudio) && (
              <Callout tone="warn" className="mt-4">La voz puede identificarte, a ti o a otras personas, aunque tu reporte sea anónimo. Si te preocupa, quita el audio y cuenta en la descripción lo que se escucha.</Callout>
            )}
          </div>
        )}

        {current === "review" && (
          <div className="space-y-6">
            <dl className="divide-y-2 divide-dashed divide-crease rounded-2xl border-2 border-crease bg-paper">
              <Summary label="Situación" value={form.category === "other" && form.categoryDetail.trim() ? `Otro · ${form.categoryDetail.trim()}` : categoryLabel(form.category)} onEdit={() => editStep("category")} />
              <Summary label="Qué sucedió" value={form.description} onEdit={() => editStep("story")} long />
              <Summary label="Dónde y cuándo" value={[form.location, toPayload(form).incidentDate && new Date(`${toPayload(form).incidentDate}T12:00:00`).toLocaleDateString("es-PE", { dateStyle: "long" })].filter(Boolean).join(" · ") || "Sin indicar"} onEdit={() => editStep("story")} />
              <Summary label="Evidencias" value={files.length ? `${files.length} ${files.length > 1 ? "archivos" : "archivo"}` : "Ninguna"} onEdit={() => editStep("evidence")} />
            </dl>

            <div>
              <Label htmlFor={`${uid}-cval`}>Correo de contacto <span className="font-normal text-ink-soft">(opcional)</span></Label>
              <Input
                id={`${uid}-cval`}
                type="email"
                inputMode="email"
                autoComplete="email"
                value={form.contactValue}
                onChange={(e) => set("contactValue", e.target.value)}
                maxLength={200}
                placeholder="tucorreo@ejemplo.com"
                aria-invalid={!!err("contact.value")}
                aria-describedby={describedBy(`${uid}-cval-h`, err("contact.value") && `${uid}-cval-e`)}
              />
              <FieldError id={`${uid}-cval-e`} message={err("contact.value")} />
              <Hint id={`${uid}-cval-h`}>
                Solo si quieres que el equipo pueda escribirte.
                Si lo dejas vacío, tu reporte es anónimo.
              </Hint>
            </div>

            <div className="space-y-3">
              <Check2 id={`${uid}-priv`} checked={form.acceptPrivacy} onChange={(v) => set("acceptPrivacy", v)} error={err("acceptPrivacy")}>
                Leí y acepto la <Link href="/privacidad" target="_blank" className="font-semibold text-ember">política de privacidad</Link>.
              </Check2>
              <Check2 id={`${uid}-truth`} checked={form.truthful} onChange={(v) => set("truthful", v)} error={err("truthful")}>
                Declaro que la información es veraz según mi conocimiento.
              </Check2>
            </div>

            {serverError && (
              <div ref={serverErrorRef}>
                <Callout tone="bad" className="flex gap-3">
                  <AlertTriangle className="mt-0.5 size-5 shrink-0" aria-hidden="true" />
                  <span role="alert">{serverError}</span>
                </Callout>
              </div>
            )}
          </div>
        )}

        {/* Phones: the actions stay at the bottom edge, under either thumb, while
            the step scrolls. The last step is not pinned, so nobody sends the
            report before passing the summary and the two declarations. */}
        <div
          className={cn(
            "z-10 -mx-5 mt-8 flex items-center gap-2 border-t-2 border-dashed border-crease px-5 py-3 sm:static sm:mx-0 sm:mt-9 sm:justify-between sm:bg-transparent sm:px-0 sm:pt-6 sm:pb-0",
            step < STEPS.length - 1 && "sticky bottom-0 -mb-8 rounded-b-[6px] bg-paper sm:mb-0",
          )}
        >
          {fromReview ? null : step > 0 ? (
            <Button type="button" variant="ghost" onClick={() => goBackTo(step - 1, "back")} disabled={submitting} className="h-13 px-3 sm:h-11 sm:px-5">
              <ArrowLeft className="size-4" aria-hidden="true" /> Atrás
            </Button>
          ) : (
            <ButtonLink href="/" variant="ghost" className="h-13 px-3 sm:h-11 sm:px-5">Cancelar</ButtonLink>
          )}
          {step < STEPS.length - 1 ? (
            <Button type="submit" size="lg" disabled={!!preparing} className="flex-1 px-4 sm:ml-auto sm:flex-none sm:px-7">
              {fromReview ? "Guardar y volver a revisar" : "Continuar"} <ArrowRight className="size-5" aria-hidden="true" />
            </Button>
          ) : (
            <Button type="submit" size="lg" loading={submitting} disabled={submitting || !!preparing} className="flex-1 px-3 sm:flex-none sm:px-7">
              {!submitting && <Lock className="size-4" aria-hidden="true" />} {submitting ? "Enviando…" : "Enviar reporte"}
            </Button>
          )}
        </div>
      </form>
    </div>
  );
}

/** Sets or clears the date's message, leaving the other fields' errors alone. */
function withDateError(errors: Record<string, string>, message?: string) {
  const next = { ...errors };
  if (message) next.incidentDate = message;
  else delete next.incidentDate;
  return next;
}

/** The date field's own problem, if any, checked when the person leaves it. */
function dateError(text: string): string | undefined {
  const iso = dateTextToIso(text);
  if (iso === null) return "Fecha incompleta.";
  if (!iso) return undefined;
  const parsed = incidentDateSchema.safeParse(iso);
  return parsed.success ? undefined : parsed.error.issues[0]?.message;
}

function Stepper({ step }: { step: number }) {
  return (
    <ol className="flex items-center gap-1.5 sm:gap-2" aria-label="Progreso del reporte">
      {STEPS.map(({ label }, i) => {
        const state = i < step ? "done" : i === step ? "current" : "todo";
        return (
          <li key={label} className="flex flex-1 items-center gap-1.5 sm:gap-2" aria-current={state === "current" ? "step" : undefined}>
            <span
              className={cn(
                "grid size-8 shrink-0 place-items-center rounded-full font-display text-[0.95rem] font-bold transition-colors sm:size-9",
                state === "current" && "bg-ember text-white",
                state === "done" && "bg-ink text-paper",
                state === "todo" && "border-2 border-dashed border-ink/35 text-ink-faint",
              )}
            >
              {state === "done" ? <Check className="size-4" strokeWidth={3} aria-hidden="true" /> : i + 1}
              <span className="sr-only">
                {label}
                {state === "done" ? " (completado)" : state === "current" ? " (actual)" : ""}
              </span>
            </span>
            <span className={cn("hidden text-sm font-medium lg:inline", state === "current" ? "text-ink" : "text-ink-faint")}>{label}</span>
            {i < STEPS.length - 1 && <span className={cn("dash-line flex-1", i < step ? "text-ink/70" : "text-ink/20")} aria-hidden="true" />}
          </li>
        );
      })}
    </ol>
  );
}

function Summary({ label, value, onEdit, long }: { label: string; value: string; onEdit: () => void; long?: boolean }) {
  return (
    <div className="flex gap-4 px-4 py-3.5 sm:px-5">
      <div className="min-w-0 flex-1">
        <dt className="text-sm font-semibold text-ink-soft">{label}</dt>
        <dd className={cn("mt-0.5 text-[1rem] break-words", long && "line-clamp-4 whitespace-pre-line")}>{value}</dd>
      </div>
      <button type="button" onClick={onEdit} className="-my-1.5 -mr-2 min-h-11 self-start rounded-full px-3 text-sm font-semibold text-ember hover:bg-ember/10 active:bg-ember/10">
        Editar<span className="sr-only"> {label}</span>
      </button>
    </div>
  );
}

function Check2({ id, checked, onChange, error, children }: { id: string; checked: boolean; onChange: (v: boolean) => void; error?: string; children: React.ReactNode }) {
  return (
    <div>
      <label htmlFor={id} className="flex min-h-11 cursor-pointer items-start gap-3 py-2.5 text-[1rem] leading-snug">
        <input
          id={id}
          type="checkbox"
          checked={checked}
          onChange={(e) => onChange(e.target.checked)}
          aria-invalid={!!error}
          className="size-6 shrink-0 cursor-pointer accent-[#c4401a]"
        />
        <span>{children}</span>
      </label>
      <FieldError message={error} className="mt-0 pl-9" />
    </div>
  );
}

function FilePicker({ icon: Icon, title, detail, accept, disabled, onPick }: {
  icon: typeof ImageIcon;
  title: string;
  detail: string;
  accept: string;
  disabled: boolean;
  onPick: (files: File[]) => void;
}) {
  return (
    <label className="flex cursor-pointer flex-col items-center gap-1.5 rounded-2xl border-2 border-dashed border-ink/25 bg-paper px-4 py-6 text-center transition-colors hover:border-ember hover:bg-[#fff6ee] has-disabled:cursor-progress has-disabled:opacity-60 has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-ink">
      <Icon className="size-7 text-ember" aria-hidden="true" />
      <span className="font-semibold">{title}</span>
      <span className="text-sm text-ink-soft">{detail}</span>
      <input type="file" multiple accept={accept} disabled={disabled} className="sr-only" onChange={(e) => { onPick(Array.from(e.target.files ?? [])); e.target.value = ""; }} />
    </label>
  );
}

function Receipt({ result, uploads, onRetry, onSaved, headingRef }: {
  onSaved: () => void;
  result: Result;
  uploads: UploadState[];
  onRetry: (files: Attachment[]) => void;
  headingRef: React.RefObject<HTMLHeadingElement | null>;
}) {
  const [copied, setCopied] = useState(false);
  const [copyFailed, setCopyFailed] = useState(false);
  const [picture, setPicture] = useState<"idle" | "saving" | "saved" | "failed">("idle");
  const failed = uploads.filter((u) => u.status === "failed");
  const busy = uploads.some((u) => u.status === "queued" || u.status === "uploading");

  async function copy() {
    try {
      await navigator.clipboard.writeText(result.trackingCode);
      setCopied(true);
      setCopyFailed(false);
      onSaved();
      setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopied(false);
      setCopyFailed(true);
    }
  }

  async function savePicture() {
    setPicture("saving");
    try {
      const saved = await saveCodeImage(result);
      setPicture(saved ? "saved" : "idle");
      if (saved) onSaved();
    } catch {
      setPicture("failed");
    }
  }

  return (
    <div className="mx-auto max-w-xl">
      <div className="note paper on-paper anim-land px-6 pt-10 pb-8 sm:px-10 [--tilt:1deg]">
        <Spark className="absolute -top-4 left-8 size-8" animated />
        <h1 ref={headingRef} tabIndex={-1} className="text-[2rem] leading-[1.05] font-extrabold outline-none sm:text-[2.4rem]">
          Tu experiencia ha sido recibida.
        </h1>
        <p className="mt-3 text-[1.05rem] leading-relaxed text-ink-soft">
          Guarda tu código privado: solo lo verás esta vez. Funciona hasta un año, salvo que el equipo lo anule antes. Vuelve a consultar de vez en cuando con él, porque ahí verás las novedades.
        </p>

        <div className="mt-6 rounded-2xl border-2 border-ink bg-paper p-5">
          <p className="text-sm font-semibold text-ink-soft">Código privado</p>
          <p className="tabular mt-1 font-mono text-[1.15rem] font-bold tracking-wide select-all sm:text-[1.3rem]" aria-label={`Código privado: ${result.trackingCode.split("").join(" ")}`}>
            {/* Wraps between groups of five, never inside one. */}
            {result.trackingCode.split("-").map((group, i, all) => (
              <span key={i}><span className="whitespace-nowrap">{group}{i < all.length - 1 && "-"}</span><wbr /></span>
            ))}
          </p>
          <p className="mt-3 text-sm text-ink-soft">Referencia del reporte: <span className="font-semibold text-ink">{result.reference}</span></p>
          <div className="mt-4 flex flex-col gap-2 sm:flex-row">
            <Button type="button" onClick={copy}>
              {copied ? <Check className="size-4" aria-hidden="true" /> : <Copy className="size-4" aria-hidden="true" />}
              {copied ? "Copiado" : "Copiar código"}
            </Button>
            <Button type="button" variant="outline" onClick={savePicture} disabled={picture === "saving"}>
              {picture === "saved" ? <Check className="size-4" aria-hidden="true" /> : <ImageDown className="size-4" aria-hidden="true" />}
              {picture === "saved" ? "Foto guardada" : "Guardar como foto"}
            </Button>
          </div>
          <span className="sr-only" aria-live="polite">{copied ? "Código copiado" : picture === "saved" ? "Foto guardada" : ""}</span>
          {copyFailed && <FieldError message="No se pudo copiar. Mantén presionado el código para copiarlo, o guárdalo como foto." />}
          {picture === "failed" && <FieldError message="No se pudo guardar la foto. Haz una captura de pantalla o copia el código." />}
        </div>

        {uploads.length > 0 && (
          <div className="mt-6">
            <p className="font-semibold">Evidencias</p>
            <ul className="mt-2 space-y-1.5 text-[0.95rem]" aria-live="polite">
              {uploads.map((u, i) => (
                <li key={i} className="flex items-start gap-2">
                  <span className={cn("mt-1.5 size-2 shrink-0 rounded-full", u.status === "done" ? "bg-ok" : u.status === "failed" ? "bg-bad" : "animate-pulse bg-warn motion-reduce:animate-none")} aria-hidden="true" />
                  <span className="min-w-0">
                    <span className="break-all">{u.file.name}</span>
                    <span className="text-ink-soft"> — {u.status === "done" ? "recibido" : u.status === "failed" ? u.message : "subiendo…"}</span>
                  </span>
                </li>
              ))}
            </ul>
            {failed.length > 0 && !busy && (
              <Button type="button" variant="outline" size="sm" className="mt-3" onClick={() => onRetry(failed)}>
                Reintentar archivos fallidos
              </Button>
            )}
          </div>
        )}

        <div className="mt-7 flex items-start gap-3 rounded-xl bg-paper-2 p-4 text-[0.95rem] leading-relaxed">
          <ShieldCheck className="mt-0.5 size-5 shrink-0 text-ok" aria-hidden="true" />
          <span>Tu reporte no es público. Solo administradores autorizados pueden leerlo. Si pierdes el código, no podemos recuperarlo.</span>
        </div>
      </div>
      <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:justify-center">
        <ButtonLink href="/seguimiento" variant="light">Consultar mi reporte</ButtonLink>
        <ButtonLink href="/" variant="outline-light">Volver al inicio</ButtonLink>
      </div>
    </div>
  );
}
