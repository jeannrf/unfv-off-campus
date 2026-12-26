import type { Metadata } from "next";
import { SiteHeader } from "@/components/site/header";
import { TrackingForm } from "./tracking-form";

export const metadata: Metadata = { title: "Consultar mi reporte", robots: { index: false } };

export default function SeguimientoPage() {
  return (
    <div className="field min-h-dvh pb-20">
      <SiteHeader />
      <main id="contenido" className="mx-auto mt-4 max-w-2xl px-4 sm:mt-14 sm:px-8">
        <div className="note paper on-paper note-long anim-unfold px-6 pt-10 pb-9 sm:px-10">
          <h1 className="text-[2.2rem] leading-[1.03] font-extrabold sm:text-[2.7rem]">Consultar mi reporte</h1>
          <p className="mt-3 mb-7 max-w-prose text-[1.05rem] leading-relaxed text-ink-soft">
            Escribe tu código privado. Verás el estado y los mensajes del equipo; nunca el contenido de tu testimonio ni tus archivos.
          </p>
          <TrackingForm />
        </div>
      </main>
    </div>
  );
}
