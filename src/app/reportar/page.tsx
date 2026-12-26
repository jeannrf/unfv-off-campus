import type { Metadata } from "next";
import { connection } from "next/server";
import { SiteHeader } from "@/components/site/header";
import { ButtonLink } from "@/components/ui/button";
import { intakeState, type Intake } from "@/lib/settings";
import { createServiceClient } from "@/lib/supabase/server";
import { ReportWizard } from "./report-wizard";

export const metadata: Metadata = { title: "Compartir mi experiencia", robots: { index: false } };

/** Null when the service is down or not configured: the form then explains it on sending. */
async function readIntake(): Promise<Intake | null> {
  try {
    return await intakeState(createServiceClient(), { quick: true });
  } catch {
    return null;
  }
}

export default async function ReportarPage() {
  await connection(); // a pause must show at once, not after the next build
  const intake = await readIntake();
  return (
    <div className="field min-h-dvh pb-6 sm:pb-20">
      <SiteHeader showCta={false} />
      <main id="contenido" className="mx-auto mt-4 max-w-3xl px-4 sm:mt-12 sm:px-8">
        {intake && !intake.open ? <Paused message={intake.message} /> : <ReportWizard />}
      </main>
    </div>
  );
}

function Paused({ message }: { message: string }) {
  return (
    <div className="note paper on-paper note-on-paper px-5 pt-8 pb-8 sm:px-10 sm:pt-10 sm:pb-10">
      <h1 className="text-[2rem] leading-[1.05] font-extrabold text-ink sm:text-[2.5rem]">La recepción de reportes está en pausa</h1>
      <p className="mt-5 leading-relaxed break-words whitespace-pre-line text-ink">{message}</p>
      <p className="mt-4 leading-relaxed text-ink-soft">Si ya enviaste un reporte, puedes seguir consultándolo con tu código privado.</p>
      <p className="mt-4 leading-relaxed text-ink-soft">
        Si estás en peligro inmediato, llama a la <a href="tel:105" className="font-semibold text-ember">Central 105</a> de la Policía. Para orientación ante situaciones de violencia, está la <a href="tel:100" className="font-semibold text-ember">Línea 100</a>.
      </p>
      <ButtonLink href="/seguimiento" className="mt-7">Consultar mi reporte</ButtonLink>
    </div>
  );
}
