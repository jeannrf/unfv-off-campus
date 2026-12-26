import { SiteHeader } from "@/components/site/header";
import { ButtonLink } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="field min-h-dvh">
      <SiteHeader />
      <main id="contenido" className="mx-auto mt-5 max-w-lg px-5 sm:mt-16">
        <div className="note paper on-paper px-7 pt-10 pb-9 [transform:rotate(1.5deg)]">
          <h1 className="text-[2.4rem] leading-tight font-extrabold">Página no encontrada</h1>
          <p className="mt-3 text-ink-soft">La dirección no existe o cambió.</p>
          <ButtonLink href="/" className="mt-7">Volver al inicio</ButtonLink>
        </div>
      </main>
    </div>
  );
}
