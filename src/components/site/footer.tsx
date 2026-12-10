import Link from "next/link";
import { Wordmark } from "@/components/brand/wordmark";

export function SiteFooter() {
  return (
    <footer className="bg-night text-cream">
      <div className="mx-auto grid max-w-6xl gap-10 px-5 py-14 sm:px-8 md:grid-cols-[1.4fr_1fr_1fr]">
        <div>
          <Wordmark />
          <p className="mt-4 max-w-sm text-[0.95rem] leading-relaxed">
            Un proyecto estudiantil para la comunidad de la Universidad Nacional Federico Villarreal. No es un canal oficial de la universidad.
          </p>
        </div>
        <nav aria-label="Información" className="text-[0.95rem]">
          <ul className="space-y-2.5">
            <li><Link href="/ayuda" className="text-cream hover:text-white">¿Cómo funciona?</Link></li>
            <li><Link href="/privacidad" className="text-cream hover:text-white">Política de privacidad</Link></li>
            <li><Link href="/terminos" className="text-cream hover:text-white">Términos de uso</Link></li>
          </ul>
        </nav>
        <nav aria-label="Acciones" className="text-[0.95rem]">
          <ul className="space-y-2.5">
            <li><Link href="/reportar" className="text-cream hover:text-white">Compartir mi experiencia</Link></li>
            <li><Link href="/seguimiento" className="text-cream hover:text-white">Consultar mi reporte</Link></li>
          </ul>
        </nav>
      </div>
      <div className="border-t border-white/10">
        <p className="mx-auto max-w-6xl px-5 py-5 text-sm sm:px-8">
          Si estás en peligro inmediato, llama a la Central de Emergencias 105 de la Policía Nacional del Perú.
        </p>
      </div>
    </footer>
  );
}
