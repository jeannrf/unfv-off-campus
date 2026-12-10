"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle, ArrowLeft, ArrowRight, Check, Copy, Download, FileText, ImageIcon, Lock, Paperclip, ShieldCheck, Trash2, UserRound, UserX,
} from "lucide-react";
import { Spark } from "@/components/brand/sparks";
import { Button, ButtonLink } from "@/components/ui/button";
import { Callout, FieldError, Hint, Input, Label, Select, Textarea } from "@/components/ui/field";
import { cn } from "@/lib/cn";
import { CATEGORIES, FACULTIES, categoryLabel } from "@/lib/domain";
import { fieldErrors, reportSchema } from "@/lib/validation";

const OTHER_FACULTY = "Otra dependencia";
const STEPS = ["Modalidad", "Situación", "Descripción", "Evidencias", "Confirmación"] as const;
const MAX_FILES = 5;
const MAX_MB = 4;
const ACCEPT = ".jpg,.jpeg,.png,.webp,.pdf";
const ALLOWED_EXT = ["jpg", "jpeg", "png", "webp", "pdf"];

type Form = {
  submissionType: "anonymous" | "confidential" | "";
  contactType: "email" | "phone" | "other";
  contactValue: string;
  category: string;
  categoryDetail: string;
  description: string;
  location: string;
  incidentDate: string;
  faculty: string;
  facultyOther: string;
  involvedParties: string;
  acceptPrivacy: boolean;
  truthful: boolean;
};

const EMPTY: Form = {
  submissionType: "",
  contactType: "email",
  contactValue: "",
  category: "",
  categoryDetail: "",
  description: "",
  location: "",
  incidentDate: "",
  faculty: "",
  facultyOther: "",
  involvedParties: "",
  acceptPrivacy: false,
  truthful: false,
};

type UploadState = { file: File; status: "queued" | "uploading" | "done" | "failed"; message?: string };
type Result = { reference: string; trackingCode: string };

function toPayload(f: Form) {
  return {
    submissionType: f.submissionType || undefined,
    category: f.category || undefined,
    categoryDetail: f.category === "other" ? f.categoryDetail : undefined,
    description: f.description,
    location: f.location || undefined,
    incidentDate: f.incidentDate || undefined,
    faculty: (f.faculty === OTHER_FACULTY ? f.facultyOther.trim() || f.faculty : f.faculty) || undefined,
    involvedParties: f.involvedParties || undefined,
    contact:
      f.submissionType === "confidential" && f.contactValue.trim()
        ? { type: f.contactType, value: f.contactValue.trim() }
        : undefined,
    acceptPrivacy: f.acceptPrivacy || undefined,
    truthful: f.truthful || undefined,
  };
}

// Which fields each step is responsible for, to validate step by step.
const STEP_FIELDS: string[][] = [
  ["submissionType", "contact", "contact.value"],
  ["category", "categoryDetail"],
  ["description", "location", "incidentDate", "faculty", "involvedParties"],
  [],
  ["acceptPrivacy", "truthful"],
];

export function ReportWizard() {
  const [step, setStep] = useState(0);
  const [form, setForm] = useState<Form>(EMPTY);
  const [files, setFiles] = useState<File[]>([]);
  const [fileError, setFileError] = useState<string>();
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState<string>();
  const [result, setResult] = useState<Result | null>(null);
  const [uploads, setUploads] = useState<UploadState[]>([]);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const today = useMemo(() => new Date().toISOString().slice(0, 10), []);
  const uid = useId();

  const dirty = !result && (form.description.length > 0 || form.category !== "" || files.length > 0);

  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  useEffect(() => {
    headingRef.current?.focus();
  }, [step, result]);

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
    const mine = Object.fromEntries(Object.entries(all).filter(([k]) => STEP_FIELDS[index].includes(k)));
    setErrors(mine);
    return Object.keys(mine).length === 0;
  }

  function next() {
    if (!validateStep(step)) return;
    setStep((s) => Math.min(s + 1, STEPS.length - 1));
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function back() {
    setErrors({});
    setStep((s) => Math.max(s - 1, 0));
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function addFiles(list: FileList | null) {
    if (!list) return;
    setFileError(undefined);
    const incoming = Array.from(list);
    const accepted: File[] = [];
    for (const f of incoming) {
      const ext = f.name.toLowerCase().split(".").pop() ?? "";
      if (!ALLOWED_EXT.includes(ext)) {
        setFileError(`«${f.name}» no es un formato permitido. Usa JPG, PNG, WEBP o PDF.`);
        continue;
      }
      if (f.size > MAX_MB * 1024 * 1024) {
        setFileError(`«${f.name}» pesa más de ${MAX_MB} MB.`);
        continue;
      }
      accepted.push(f);
    }
    setFiles((cur) => {
      const merged = [...cur, ...accepted].slice(0, MAX_FILES);
      if (cur.length + accepted.length > MAX_FILES) setFileError(`Puedes adjuntar hasta ${MAX_FILES} archivos.`);
      return merged;
    });
  }

  async function uploadAll(code: string, queue: File[]) {
    const states: UploadState[] = queue.map((file) => ({ file, status: "queued" }));
    setUploads(states);
    for (let i = 0; i < queue.length; i++) {
      setUploads((u) => u.map((s, j) => (j === i ? { ...s, status: "uploading" } : s)));
      const body = new FormData();
      body.set("code", code);
      body.set("file", queue[i]);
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
      setUploads((u) => u.map((s, j) => (j === i ? { ...s, status, message } : s)));
    }
  }

  async function submit() {
    setServerError(undefined);
    const parsed = reportSchema.safeParse(toPayload(form));
    if (!parsed.success) {
      const errs = fieldErrors(parsed.error);
      setErrors(errs);
      const firstStep = STEP_FIELDS.findIndex((fields) => fields.some((f) => errs[f]));
      if (firstStep >= 0 && firstStep !== step) setStep(firstStep);
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch("/api/reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(toPayload(form)),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        if (json.fields) setErrors(json.fields);
        setServerError(json.error ?? "No pudimos enviar tu reporte. Inténtalo nuevamente.");
        return;
      }
      const r = json as Result;
      setResult(r);
      window.scrollTo({ top: 0 });
      if (files.length) await uploadAll(r.trackingCode, files);
    } catch {
      setServerError("No hay conexión. Tu reporte no se envió; revisa tu internet e inténtalo otra vez.");
    } finally {
      setSubmitting(false);
    }
  }

  if (result) {
    return <Receipt result={result} uploads={uploads} onRetry={(failed) => uploadAll(result.trackingCode, failed)} headingRef={headingRef} />;
  }

  const err = (k: string) => errors[k];
  const describedBy = (...ids: (string | false | undefined)[]) => ids.filter(Boolean).join(" ") || undefined;

  return (
    <div className="note paper note-long anim-unfold note-on-paper px-5 pt-8 pb-8 sm:px-10 sm:pt-10 sm:pb-10">
      <Stepper step={step} />

      <div className="mt-8 sm:mt-10">
        <h1 ref={headingRef} tabIndex={-1} className="text-[2rem] leading-[1.05] font-extrabold text-ink outline-none sm:text-[2.5rem]">
          {[
            "¿Cómo quieres reportar?",
            "¿Qué tipo de situación fue?",
            "Cuéntanos qué pasó",
            "¿Tienes evidencias?",
            "Revisa y envía",
          ][step]}
        </h1>
      </div>

      <form
        className="mt-7"
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          if (step < STEPS.length - 1) next();
          else submit();
        }}
      >
        {step === 0 && (
          <fieldset>
            <legend className="sr-only">Modalidad del reporte</legend>
            <div className="grid gap-4 md:grid-cols-2">
              <ModeOption
                name={`${uid}-mode`}
                checked={form.submissionType === "anonymous"}
                onChange={() => set("submissionType", "anonymous")}
                icon={<UserX className="size-6" aria-hidden="true" />}
                title="Anónimo"
                points={["No pedimos nombre, correo ni teléfono.", "No creas una cuenta.", "Recibes un código privado para el seguimiento."]}
              />
              <ModeOption
                name={`${uid}-mode`}
                checked={form.submissionType === "confidential"}
                onChange={() => set("submissionType", "confidential")}
                icon={<UserRound className="size-6" aria-hidden="true" />}
                title="Confidencial"
                points={[
                  "Puedes dejar un medio de contacto (opcional).",
                  "Se guarda cifrado y separado de tu testimonio.",
                  "Solo lo ve personal institucional autorizado.",
                ]}
              />
            </div>
            <FieldError message={err("submissionType")} />

            {form.submissionType === "confidential" && (
              <div className="mt-7 rounded-2xl border-2 border-dashed border-crease bg-paper/80 p-5">
                <p className="font-semibold">Contacto (opcional)</p>
                <p className="mt-1 text-sm text-ink-soft">Déjalo vacío si prefieres que nadie te escriba.</p>
                <div className="mt-4 grid gap-4 sm:grid-cols-[11rem_1fr]">
                  <div>
                    <Label htmlFor={`${uid}-ctype`}>Medio</Label>
                    <Select id={`${uid}-ctype`} value={form.contactType} onChange={(e) => set("contactType", e.target.value as Form["contactType"])}>
                      <option value="email">Correo</option>
                      <option value="phone">Teléfono</option>
                      <option value="other">Otro</option>
                    </Select>
                  </div>
                  <div>
                    <Label htmlFor={`${uid}-cval`}>{form.contactType === "email" ? "Correo" : form.contactType === "phone" ? "Teléfono" : "¿Cómo te contactamos?"}</Label>
                    <Input
                      id={`${uid}-cval`}
                      type={form.contactType === "email" ? "email" : form.contactType === "phone" ? "tel" : "text"}
                      autoComplete="off"
                      placeholder={form.contactType === "other" ? "Ej.: Instagram @usuario" : undefined}
                      value={form.contactValue}
                      onChange={(e) => set("contactValue", e.target.value)}
                      aria-invalid={!!err("contact.value")}
                      aria-describedby={describedBy(err("contact.value") && `${uid}-cval-e`)}
                    />
                    <FieldError id={`${uid}-cval-e`} message={err("contact.value")} />
                  </div>
                </div>
              </div>
            )}
          </fieldset>
        )}

        {step === 1 && (
          <fieldset>
            <legend className="sr-only">Tipo de situación</legend>
            <div className="grid gap-2.5 sm:grid-cols-2">
              {CATEGORIES.map((c) => {
                const checked = form.category === c.value;
                return (
                  <label
                    key={c.value}
                    className={cn(
                      "group flex cursor-pointer gap-3 rounded-2xl border-2 bg-paper p-4 transition-[border-color,background-color,box-shadow] duration-150",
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
            <FieldError message={err("category")} />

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

        {step === 2 && (
          <div className="space-y-6">
            <Callout tone="warn" className="flex gap-3">
              <AlertTriangle className="mt-0.5 size-5 shrink-0" aria-hidden="true" />
              <span>Describe los hechos de manera objetiva. Evita incluir información personal innecesaria de terceros.</span>
            </Callout>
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
            <div className="grid gap-6 sm:grid-cols-2">
              <div>
                <Label htmlFor={`${uid}-loc`}>¿Dónde ocurrió?</Label>
                <Input id={`${uid}-loc`} value={form.location} onChange={(e) => set("location", e.target.value)} maxLength={200} placeholder="Aula, pabellón, oficina, en línea…" aria-invalid={!!err("location")} />
                <FieldError message={err("location")} />
              </div>
              <div>
                <Label htmlFor={`${uid}-date`}>¿Cuándo ocurrió?</Label>
                <Input id={`${uid}-date`} type="date" max={today} value={form.incidentDate} onChange={(e) => set("incidentDate", e.target.value)} aria-invalid={!!err("incidentDate")} aria-describedby={`${uid}-date-h`} />
                <Hint id={`${uid}-date-h`}>Una fecha aproximada basta. Déjala vacía si no la recuerdas.</Hint>
                <FieldError message={err("incidentDate")} />
              </div>
            </div>
            <div>
              <Label htmlFor={`${uid}-fac`}>Facultad o dependencia relacionada</Label>
              <Select id={`${uid}-fac`} value={form.faculty} onChange={(e) => set("faculty", e.target.value)}>
                <option value="">Prefiero no indicarla</option>
                {FACULTIES.map((f) => (
                  <option key={f} value={f}>{f}</option>
                ))}
              </Select>
              {form.faculty === OTHER_FACULTY && (
                <div className="mt-3">
                  <Label htmlFor={`${uid}-faco`}>¿Cuál? <span className="font-normal text-ink-soft">(opcional)</span></Label>
                  <Input
                    id={`${uid}-faco`}
                    autoFocus
                    value={form.facultyOther}
                    onChange={(e) => set("facultyOther", e.target.value)}
                    maxLength={120}
                    placeholder="Ej.: biblioteca, comedor"
                  />
                </div>
              )}
            </div>
            <div>
              <Label htmlFor={`${uid}-inv`}>Personas o cargos involucrados <span className="font-normal text-ink-soft">(opcional)</span></Label>
              <Input id={`${uid}-inv`} value={form.involvedParties} onChange={(e) => set("involvedParties", e.target.value)} maxLength={500} placeholder="Por ejemplo: docente del curso, personal de ventanilla" aria-describedby={`${uid}-inv-h`} />
              <Hint id={`${uid}-inv-h`}>No es obligatorio dar nombres. Un cargo o una descripción puede ser suficiente.</Hint>
              <FieldError message={err("involvedParties")} />
            </div>
          </div>
        )}

        {step === 3 && (
          <div>
            <p className="max-w-prose text-[1rem] leading-relaxed text-ink-soft">
              Fotos, capturas o documentos que respalden lo ocurrido. Son opcionales. Se guardan en privado, se analizan antes de que alguien pueda abrirlos y nunca tienen un enlace público.
            </p>
            <label
              htmlFor={`${uid}-files`}
              className="mt-5 flex cursor-pointer flex-col items-center gap-2 rounded-2xl border-2 border-dashed border-ink/25 bg-paper px-5 py-9 text-center transition-colors hover:border-ember hover:bg-[#fff6ee] has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-ink"
            >
              <Paperclip className="size-7 text-ember" aria-hidden="true" />
              <span className="font-semibold">Elegir archivos</span>
              <span className="text-sm text-ink-soft">JPG, PNG, WEBP o PDF · hasta {MAX_MB} MB cada uno · máximo {MAX_FILES}</span>
              <input id={`${uid}-files`} type="file" multiple accept={ACCEPT} className="sr-only" onChange={(e) => { addFiles(e.target.files); e.target.value = ""; }} />
            </label>
            <FieldError message={fileError} />
            {files.length > 0 && (
              <ul className="mt-5 divide-y divide-crease rounded-2xl border-2 border-crease bg-paper">
                {files.map((f, i) => (
                  <li key={`${f.name}-${i}`} className="flex items-center gap-3 px-4 py-3">
                    {f.type === "application/pdf" ? <FileText className="size-5 shrink-0 text-ember" aria-hidden="true" /> : <ImageIcon className="size-5 shrink-0 text-ember" aria-hidden="true" />}
                    <span className="min-w-0 flex-1 truncate">{f.name}</span>
                    <span className="tabular shrink-0 text-sm text-ink-faint">{(f.size / 1048576).toFixed(1)} MB</span>
                    <button type="button" onClick={() => setFiles((cur) => cur.filter((_, j) => j !== i))} className="grid size-9 place-items-center rounded-full text-ink-soft hover:bg-ink/6 hover:text-bad" aria-label={`Quitar ${f.name}`}>
                      <Trash2 className="size-4" aria-hidden="true" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
            <p className="mt-4 text-sm text-ink-soft">Consejo: revisa que las fotos no muestren datos de otras personas que no sean necesarios.</p>
          </div>
        )}

        {step === 4 && (
          <div className="space-y-6">
            <dl className="divide-y-2 divide-dashed divide-crease rounded-2xl border-2 border-crease bg-paper">
              <Summary label="Modalidad" value={form.submissionType === "anonymous" ? "Anónimo" : `Confidencial${form.contactValue ? " · con contacto" : " · sin contacto"}`} onEdit={() => setStep(0)} />
              <Summary label="Situación" value={form.category === "other" && form.categoryDetail.trim() ? `Otro · ${form.categoryDetail.trim()}` : categoryLabel(form.category)} onEdit={() => setStep(1)} />
              <Summary label="Qué sucedió" value={form.description} onEdit={() => setStep(2)} long />
              <Summary label="Dónde y cuándo" value={[form.location, form.incidentDate && new Date(`${form.incidentDate}T12:00:00`).toLocaleDateString("es-PE", { dateStyle: "long" })].filter(Boolean).join(" · ") || "Sin indicar"} onEdit={() => setStep(2)} />
              <Summary label="Facultad o dependencia" value={toPayload(form).faculty || "Sin indicar"} onEdit={() => setStep(2)} />
              <Summary label="Evidencias" value={files.length ? `${files.length} archivo${files.length > 1 ? "s" : ""}` : "Ninguna"} onEdit={() => setStep(3)} />
            </dl>

            <div className="space-y-3">
              <Check2 id={`${uid}-priv`} checked={form.acceptPrivacy} onChange={(v) => set("acceptPrivacy", v)} error={err("acceptPrivacy")}>
                Leí y acepto la <Link href="/privacidad" target="_blank" className="font-semibold text-ember">política de privacidad</Link>.
              </Check2>
              <Check2 id={`${uid}-truth`} checked={form.truthful} onChange={(v) => set("truthful", v)} error={err("truthful")}>
                Declaro que la información es veraz según mi conocimiento.
              </Check2>
            </div>

            {serverError && (
              <Callout tone="bad" className="flex gap-3" >
                <AlertTriangle className="mt-0.5 size-5 shrink-0" aria-hidden="true" />
                <span role="alert">{serverError}</span>
              </Callout>
            )}
          </div>
        )}

        <div className="mt-9 flex flex-col-reverse gap-3 border-t-2 border-dashed border-crease pt-6 sm:flex-row sm:items-center sm:justify-between">
          {step > 0 ? (
            <Button type="button" variant="ghost" onClick={back} disabled={submitting}>
              <ArrowLeft className="size-4" aria-hidden="true" /> Atrás
            </Button>
          ) : (
            <ButtonLink href="/" variant="ghost">Cancelar</ButtonLink>
          )}
          {step < STEPS.length - 1 ? (
            <Button type="submit" size="lg">
              Continuar <ArrowRight className="size-5" aria-hidden="true" />
            </Button>
          ) : (
            <Button type="submit" size="lg" loading={submitting}>
              <Lock className="size-4" aria-hidden="true" /> Enviar reporte
            </Button>
          )}
        </div>
      </form>
    </div>
  );
}

function Stepper({ step }: { step: number }) {
  return (
    <ol className="flex items-center gap-1.5 sm:gap-2" aria-label="Progreso del reporte">
      {STEPS.map((label, i) => {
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

function ModeOption({ name, checked, onChange, icon, title, points }: {
  name: string; checked: boolean; onChange: () => void; icon: React.ReactNode; title: string; points: string[];
}) {
  return (
    <label
      className={cn(
        "relative flex cursor-pointer flex-col rounded-2xl border-2 bg-paper p-5 transition-[border-color,background-color,box-shadow] duration-150 has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ink",
        checked ? "border-ember bg-[#fff1e6] shadow-[0_0_0_3px_rgb(196_64_26/0.12)]" : "border-ink/12 hover:border-ink/30",
      )}
    >
      <input type="radio" name={name} checked={checked} onChange={onChange} className="sr-only" />
      <span className="flex items-center justify-between">
        <span className={cn("grid size-11 place-items-center rounded-full", checked ? "bg-ember text-white" : "bg-ember/10 text-ember")}>{icon}</span>
        <span className={cn("grid size-6 place-items-center rounded-full border-2", checked ? "border-ember bg-ember" : "border-ink/30")}>
          {checked && <Check className="size-3.5 text-white" strokeWidth={3.5} aria-hidden="true" />}
        </span>
      </span>
      <span className="mt-4 font-display text-[1.45rem] font-extrabold">{title}</span>
      <ul className="mt-2 space-y-1.5 text-[0.95rem] leading-snug text-ink-soft">
        {points.map((p) => (
          <li key={p} className="flex gap-2">
            <Check className="mt-0.5 size-4 shrink-0 text-ok" aria-hidden="true" />
            {p}
          </li>
        ))}
      </ul>
    </label>
  );
}

function Summary({ label, value, onEdit, long }: { label: string; value: string; onEdit: () => void; long?: boolean }) {
  return (
    <div className="flex gap-4 px-4 py-3.5 sm:px-5">
      <div className="min-w-0 flex-1">
        <dt className="text-sm font-semibold text-ink-soft">{label}</dt>
        <dd className={cn("mt-0.5 text-[1rem] break-words", long && "line-clamp-4 whitespace-pre-line")}>{value}</dd>
      </div>
      <button type="button" onClick={onEdit} className="self-start rounded-full px-3 py-1 text-sm font-semibold text-ember hover:bg-ember/10">
        Editar<span className="sr-only"> {label}</span>
      </button>
    </div>
  );
}

function Check2({ id, checked, onChange, error, children }: { id: string; checked: boolean; onChange: (v: boolean) => void; error?: string; children: React.ReactNode }) {
  return (
    <div>
      <label htmlFor={id} className="flex cursor-pointer items-start gap-3 text-[1rem] leading-snug">
        <input
          id={id}
          type="checkbox"
          checked={checked}
          onChange={(e) => onChange(e.target.checked)}
          aria-invalid={!!error}
          className="mt-0.5 size-5 shrink-0 cursor-pointer accent-[#c4401a]"
        />
        <span>{children}</span>
      </label>
      <FieldError message={error} />
    </div>
  );
}

function Receipt({ result, uploads, onRetry, headingRef }: {
  result: Result;
  uploads: UploadState[];
  onRetry: (files: File[]) => void;
  headingRef: React.RefObject<HTMLHeadingElement | null>;
}) {
  const [copied, setCopied] = useState(false);
  const failed = uploads.filter((u) => u.status === "failed");
  const busy = uploads.some((u) => u.status === "queued" || u.status === "uploading");

  async function copy() {
    try {
      await navigator.clipboard.writeText(result.trackingCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopied(false);
    }
  }

  function download() {
    const text = [
      "OFF CAMPUS — Código privado de seguimiento",
      "",
      `Reporte: ${result.reference}`,
      `Código privado: ${result.trackingCode}`,
      "",
      "Consulta el estado en /seguimiento.",
      "Guárdalo en un lugar seguro. No se puede recuperar si lo pierdes.",
    ].join("\n");
    const url = URL.createObjectURL(new Blob([text], { type: "text/plain;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `off-campus-${result.reference}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="mx-auto max-w-xl">
      <div className="note paper anim-land px-6 pt-10 pb-8 sm:px-10 [--tilt:1deg]">
        <Spark className="absolute -top-4 left-8 size-8" animated />
        <h1 ref={headingRef} tabIndex={-1} className="text-[2rem] leading-[1.05] font-extrabold outline-none sm:text-[2.4rem]">
          Tu experiencia ha sido recibida.
        </h1>
        <p className="mt-3 text-[1.05rem] leading-relaxed text-ink-soft">
          Guarda tu código privado para consultar el estado de tu reporte. Solo lo verás esta vez.
        </p>

        <div className="mt-6 rounded-2xl border-2 border-ink bg-paper p-5">
          <p className="text-sm font-semibold text-ink-soft">Código privado</p>
          <p className="tabular mt-1 font-mono text-[1.15rem] font-bold tracking-wide break-all sm:text-[1.3rem]" aria-label={`Código privado: ${result.trackingCode.split("").join(" ")}`}>
            {result.trackingCode}
          </p>
          <p className="mt-3 text-sm text-ink-soft">Referencia del reporte: <span className="font-semibold text-ink">{result.reference}</span></p>
          <div className="mt-4 flex flex-col gap-2 sm:flex-row">
            <Button type="button" onClick={copy} size="sm">
              {copied ? <Check className="size-4" aria-hidden="true" /> : <Copy className="size-4" aria-hidden="true" />}
              {copied ? "Copiado" : "Copiar código"}
            </Button>
            <Button type="button" variant="outline" onClick={download} size="sm">
              <Download className="size-4" aria-hidden="true" /> Descargar .txt
            </Button>
          </div>
          <span className="sr-only" aria-live="polite">{copied ? "Código copiado" : ""}</span>
        </div>

        {uploads.length > 0 && (
          <div className="mt-6">
            <p className="font-semibold">Evidencias</p>
            <ul className="mt-2 space-y-1.5 text-[0.95rem]" aria-live="polite">
              {uploads.map((u, i) => (
                <li key={i} className="flex items-start gap-2">
                  <span className={cn("mt-1.5 size-2 shrink-0 rounded-full", u.status === "done" ? "bg-ok" : u.status === "failed" ? "bg-bad" : "animate-pulse bg-warn")} aria-hidden="true" />
                  <span className="min-w-0">
                    <span className="break-all">{u.file.name}</span>
                    <span className="text-ink-soft"> — {u.status === "done" ? "recibido, en análisis de seguridad" : u.status === "failed" ? u.message : "subiendo…"}</span>
                  </span>
                </li>
              ))}
            </ul>
            {failed.length > 0 && !busy && (
              <Button type="button" variant="outline" size="sm" className="mt-3" onClick={() => onRetry(failed.map((f) => f.file))}>
                Reintentar archivos fallidos
              </Button>
            )}
          </div>
        )}

        <div className="mt-7 flex items-start gap-3 rounded-xl bg-paper-2 p-4 text-[0.95rem] leading-relaxed">
          <ShieldCheck className="mt-0.5 size-5 shrink-0 text-ok" aria-hidden="true" />
          <span>Tu reporte no es público. Solo administradores autorizados pueden leerlo. Si pierdes el código, no podemos recuperarlo porque no lo guardamos.</span>
        </div>
      </div>
      <div className="mt-8 flex flex-col items-center gap-3 sm:flex-row sm:justify-center">
        <ButtonLink href="/seguimiento" variant="light">Ir a seguimiento</ButtonLink>
        <ButtonLink href="/" variant="outline-light">Volver al inicio</ButtonLink>
      </div>
    </div>
  );
}
