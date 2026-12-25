import Link from "next/link";
import { ArrowRight, EyeOff, FileLock2, KeyRound, Mail, ShieldCheck, UserX } from "lucide-react";
import { Scribble } from "@/components/brand/scribble";
import { Spark, SparkCluster } from "@/components/brand/sparks";
import { SiteFooter } from "@/components/site/footer";
import { SiteHeader } from "@/components/site/header";
import { ButtonLink } from "@/components/ui/button";
import { OPEN_CATEGORIES } from "@/lib/domain";
import { evidenceUploadsEnabled } from "@/lib/env";

const EVIDENCE_PROMISE = { icon: FileLock2, title: "Tus evidencias quedan guardadas en privado.", body: "Los archivos se analizan, se guardan con nombres aleatorios y solo se abren con enlaces que caducan en un minuto." };
// Shown instead while files are not accepted; the layout needs five promises.
const CONTACT_PROMISE = { icon: Mail, title: "Tu correo va aparte.", body: "Si decides dejarlo, se guarda cifrado y separado de tu relato. El equipo estudiantil no puede verlo." };

const promises = (evidence: boolean) => [
  { icon: EyeOff, title: "No es una publicación.", body: "Nada de lo que envías aparece en la web. No hay muro, ni comentarios, ni perfiles." },
  { icon: ShieldCheck, title: "Solo lo lee quien debe leerlo.", body: "Únicamente administradores autorizados uno por uno pueden abrir los reportes, y cada lectura queda registrada." },
  { icon: UserX, title: "Puedes no decir quién eres.", body: "No pedimos nombre ni teléfono, y no necesitas crear una cuenta. Dejar un correo de contacto es opcional." },
  evidence ? EVIDENCE_PROMISE : CONTACT_PROMISE,
  { icon: KeyRound, title: "Un código solo para ti.", body: "Al enviar recibes un código privado para consultar el estado. No lo guardamos en texto: si lo pierdes, no podemos recuperarlo." },
];

function PromiseItem({ icon: Icon, title, body, className = "" }: ReturnType<typeof promises>[number] & { className?: string }) {
  return (
    <li className={`flex flex-wrap items-start gap-5 ${className}`}>
      <span className="grid size-11 shrink-0 place-items-center rounded-full bg-ember/10 text-ember">
        <Icon className="size-5" aria-hidden="true" />
      </span>
      <div className="min-w-0 flex-1">
        <h3 className="text-[1.25rem] leading-snug font-bold text-ink">{title}</h3>
        <p className="mt-1.5 text-[1rem] leading-relaxed text-ink-soft">{body}</p>
      </div>
    </li>
  );
}

export default function Home() {
  const evidence = evidenceUploadsEnabled();
  const PROMISES = promises(evidence);
  return (
    <>
      <div className="field relative overflow-hidden">
        <SiteHeader />

        {/* First viewport: one folded note addressed to the visitor. */}
        <main id="contenido">
          <section aria-labelledby="hero-title" className="relative mx-auto max-w-6xl px-5 pt-12 pb-20 sm:px-8 sm:pt-16 lg:pt-20 lg:pb-28">
            <div className="relative mx-auto max-w-[44rem]">
              <SparkCluster className="absolute -top-9 -right-2 z-10 w-16 sm:-top-12 sm:-right-10 sm:w-24" />

              <div className="note paper anim-land px-6 pt-10 pb-9 sm:px-12 sm:pt-14 sm:pb-12 [--tilt:-1.2deg]" style={{ transform: "rotate(-1.2deg)" }}>
                <h1 id="hero-title" className="text-[2.65rem] leading-[0.98] font-extrabold text-ink sm:text-[4.1rem] [font-variation-settings:'opsz'_96]">
                  Lo que el campus no&nbsp;cuenta.
                </h1>
                <p className="mt-6 max-w-[34rem] text-[1.08rem] leading-relaxed text-ink-soft sm:text-[1.15rem]">
                  Un espacio confidencial para compartir experiencias, visibilizar situaciones y hacer que las voces de la comunidad villarrealina sean escuchadas.
                </p>
                <div className="relative z-10 mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
                  <ButtonLink href="/reportar" size="lg" className="group">
                    Compartir mi experiencia
                    <ArrowRight className="size-5 transition-transform duration-300 group-hover:translate-x-1" aria-hidden="true" />
                  </ButtonLink>
                  <ButtonLink href="/seguimiento" variant="outline" size="lg">
                    Consultar mi reporte
                  </ButtonLink>
                </div>
              </div>

              {/* Margin notes, as if scribbled around the paper (desktop). */}
              <Scribble arrow="right" className="absolute top-24 -left-56 hidden min-[1360px]:flex">sin crear cuenta</Scribble>
              <Scribble arrow="down-right" className="absolute -bottom-2 -left-60 hidden min-[1360px]:flex" arrowClassName="mt-6">anónimo si prefieres</Scribble>
              <Scribble arrow="left" className="absolute top-[58%] -right-[19.5rem] hidden min-[1360px]:flex">te damos un código privado</Scribble>
            </div>

            {/* Same three facts, inline on smaller screens. */}
            <ul className="hand mx-auto mt-10 flex max-w-[44rem] flex-wrap justify-center gap-x-6 gap-y-1 text-[1.25rem] text-white min-[1360px]:hidden" aria-label="Lo esencial">
              <li className="flex items-center gap-1.5"><Spark className="size-3.5" />sin crear cuenta</li>
              <li className="flex items-center gap-1.5"><Spark className="size-3.5" />anónimo si prefieres</li>
              <li className="flex items-center gap-1.5"><Spark className="size-3.5" />código privado</li>
            </ul>
          </section>

          {/* What you can report */}
          <section aria-labelledby="que-contar" className="relative mx-auto max-w-6xl px-5 pb-24 sm:px-8">
            <div className="grid gap-10 lg:gap-12">
              <div className="grid gap-5 lg:grid-cols-2 lg:items-end lg:gap-16">
                <h2 id="que-contar" className="text-[2.2rem] leading-[1.02] font-extrabold text-white sm:text-[2.9rem]">
                  Si te pasó, o lo viste, se puede contar.
                </h2>
                <p className="max-w-md text-[1.08rem] leading-relaxed text-cream">
                  OFF CAMPUS recibe situaciones que afectan la convivencia en la universidad. No decide culpables: hace que lo ocurrido llegue a personas que pueden revisarlo.
                </p>
              </div>
              {/* One column on mobile; two on desktop. Each row carries its own
                  top rule so both columns stay aligned. */}
              <ul className="grid border-b border-white/25 lg:grid-cols-2 lg:gap-x-16">
                {OPEN_CATEGORIES.map((c) => (
                  <li key={c.value} className="group flex items-baseline gap-4 border-t border-white/25 py-4 lg:last:odd:col-span-2 lg:last:odd:justify-center">
                    <Spark className="size-3.5 shrink-0 translate-y-0.5 transition-transform duration-500 group-hover:rotate-90" />
                    <div>
                      <p className="font-display text-[1.3rem] leading-tight font-bold text-white sm:text-[1.45rem]">{c.label}</p>
                      <p className="mt-1 text-[0.98rem] leading-snug text-cream">{c.hint}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </section>

          {/* How it works: the sequence carries meaning, so it is numbered. */}
          <section id="como-funciona" aria-labelledby="como-title" className="relative mx-auto max-w-6xl px-5 pb-28 sm:px-8">
            <h2 id="como-title" className="mx-auto max-w-2xl text-center text-[2.2rem] leading-[1.02] font-extrabold text-white sm:text-[2.9rem]">
              Tres pasos, unos minutos.
            </h2>
            <ol className="mx-auto mt-12 grid max-w-md gap-12 text-center md:max-w-none md:grid-cols-3 md:gap-8">
              {[
                { n: "1", t: "Cuenta lo que pasó", b: "Qué ocurrió, dónde y cuándo. No hace falta nombrar a nadie." },
                evidence
                  ? { n: "2", t: "Suma lo que quieras", b: "Fotos o PDF que lo respalden, y un correo si quieres que te escriban. Todo es opcional." }
                  : { n: "2", t: "Revisa y envía", b: "Puedes dejar un correo si quieres que te escriban. Es opcional: sin él, tu reporte es anónimo." },
                { n: "3", t: "Guarda tu código", b: "Te mostramos un código privado una sola vez. Con él consultas el estado de tu reporte cuando quieras." },
              ].map((s, i) => (
                <li key={s.n} className="relative">
                  <div className="flex justify-center">
                    <span className="grid size-14 shrink-0 place-items-center rounded-full bg-paper font-display text-[1.6rem] font-extrabold text-ember shadow-[0_8px_18px_-10px_rgb(60_15_0/0.8)]">
                      {s.n}
                    </span>
                    {i < 2 && <span className="dash-line absolute top-7 left-[calc(50%+2.5rem)] hidden w-[calc(100%-3rem)] text-white/60 md:block" aria-hidden="true" />}
                  </div>
                  <h3 className="mt-5 text-[1.4rem] font-bold text-white">{s.t}</h3>
                  <p className="mx-auto mt-2 max-w-xs text-[1rem] leading-relaxed text-cream">{s.b}</p>
                </li>
              ))}
            </ol>
          </section>
        </main>
      </div>

      {/* Privacy: a full sheet of paper, ink on cream. */}
      <section aria-labelledby="privacidad-title" className="field-flat px-4 pb-24 sm:px-8">
        <div className="note paper note-long on-paper mx-auto max-w-6xl px-6 py-14 sm:px-12 sm:py-20">
          <div className="grid gap-12 lg:grid-cols-[0.85fr_1.15fr] lg:gap-20">
            <div>
              <h2 id="privacidad-title" className="text-[2.3rem] leading-[1.02] font-extrabold text-ink sm:text-[3rem]">
                Lo que escribes no se publica.
              </h2>
              <p className="hand mt-5 text-[1.4rem] text-ember">y eso no es negociable.</p>
              <p className="mt-6 max-w-md text-[1rem] leading-relaxed text-ink-soft">
                Para ser honestos: como todo servicio en internet, la infraestructura registra datos técnicos mínimos para funcionar y protegerse. No los usamos para identificarte, y no prometemos un anonimato absoluto que ninguna plataforma puede garantizar.
              </p>
              <Link href="/privacidad" className="mt-4 inline-flex min-h-11 items-center gap-1.5 font-semibold text-ember">
                Leer la política de privacidad <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
              {/* On desktop the last promise fills the space under the intro so
                  both columns end at a similar height. */}
              <ul className="mt-10 hidden border-t-2 border-dashed border-crease pt-8 lg:block">
                <PromiseItem {...PROMISES[PROMISES.length - 1]} />
              </ul>
            </div>
            {/* On desktop the four rows share the column height equally, so the list
                ends level with the left column instead of leaving a gap. */}
            <ul className="lg:grid lg:grid-rows-4">
              {PROMISES.map((p, i) => (
                <PromiseItem
                  key={p.title}
                  {...p}
                  className={`border-b-2 border-dashed border-crease py-6 first:pt-0 last:border-0 lg:content-center lg:first:content-start ${
                    i === PROMISES.length - 1 ? "lg:hidden" : i === PROMISES.length - 2 ? "lg:content-end lg:border-0 lg:pb-0" : ""
                  }`}
                />
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* Close */}
      <section aria-labelledby="cierre-title" className="field-flat">
        <div className="mx-auto flex max-w-3xl flex-col items-center gap-8 px-5 pt-8 pb-28 text-center sm:px-8 sm:pb-36">
          <div className="relative">
            <SparkCluster className="absolute -top-10 -left-14 hidden w-14 -scale-x-100 sm:block" />
            <SparkCluster className="absolute -right-16 -bottom-4 hidden w-12 sm:block" />
            <h2 id="cierre-title" className="text-[2.3rem] leading-[1.02] font-extrabold text-white sm:text-[3.2rem]">
              ¿Te pasó algo?
            </h2>
            <p className="mx-auto mt-4 max-w-md text-[1.08rem] leading-relaxed text-cream">
              Cuéntalo a tu ritmo. Nada se envía hasta que lo confirmes en el último paso.
            </p>
          </div>
          <div className="flex w-full flex-col items-stretch gap-3 sm:w-auto sm:flex-row sm:justify-center">
            <ButtonLink href="/reportar" variant="light" size="lg">
              Compartir mi experiencia <ArrowRight className="size-5" aria-hidden="true" />
            </ButtonLink>
            <ButtonLink href="/seguimiento" variant="outline-light" size="lg">
              Consultar mi reporte
            </ButtonLink>
          </div>
          <ul className="hand flex flex-wrap justify-center gap-x-6 gap-y-1 text-[1.2rem] text-white" aria-label="Lo esencial">
            <li className="flex items-center gap-1.5"><Spark className="size-3" />sin crear cuenta</li>
            <li className="flex items-center gap-1.5"><Spark className="size-3" />anónimo si prefieres</li>
            <li className="flex items-center gap-1.5"><Spark className="size-3" />código privado</li>
          </ul>
        </div>
      </section>
      <SiteFooter />
    </>
  );
}
