import type { Metadata } from "next";
import { SiteHeader } from "@/components/site/header";
import { evidenceUploadsEnabled } from "@/lib/env";
import { ReportWizard } from "./report-wizard";

export const metadata: Metadata = { title: "Compartir mi experiencia", robots: { index: false } };

export default function ReportarPage() {
  return (
    <div className="field min-h-dvh pb-20">
      <SiteHeader showCta={false} />
      <main id="contenido" className="mx-auto mt-4 max-w-3xl px-4 sm:mt-12 sm:px-8">
        <ReportWizard evidence={evidenceUploadsEnabled()} />
      </main>
    </div>
  );
}
