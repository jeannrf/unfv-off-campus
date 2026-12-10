import type { Metadata } from "next";
import { SiteHeader } from "@/components/site/header";
import { ReportWizard } from "./report-wizard";

export const metadata: Metadata = { title: "Compartir mi experiencia", robots: { index: false } };

export default function ReportarPage() {
  return (
    <div className="field min-h-dvh pb-20">
      <SiteHeader showCta={false} />
      <main id="contenido" className="mx-auto mt-8 max-w-3xl px-4 sm:mt-12 sm:px-8">
        <ReportWizard />
        <p className="mx-auto mt-8 max-w-xl text-center text-[0.95rem] leading-relaxed text-cream">
          No guardamos borradores: si cierras esta pestaña antes de enviar, lo escrito se pierde y nadie lo ve.
        </p>
      </main>
    </div>
  );
}
