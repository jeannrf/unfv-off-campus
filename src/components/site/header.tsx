import { Wordmark } from "@/components/brand/wordmark";
import { ButtonLink } from "@/components/ui/button";
import { MobileMenu } from "./mobile-menu";
import { NavLinks } from "./nav-links";
import { StickyBar } from "./sticky-bar";

export function SiteHeader({ showCta = true }: { showCta?: boolean }) {
  return (
    <header className="relative z-30">
      <a href="#contenido" className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-40 focus:rounded-full focus:bg-paper focus:px-4 focus:py-2 focus:text-ink">
        Saltar al contenido
      </a>
      {/* Keeps the page from sliding under the fixed bar. */}
      <div aria-hidden="true" className="h-18 sm:h-22" />
      <StickyBar>
        <div className="mx-auto flex h-18 max-w-6xl items-center justify-between gap-4 px-5 sm:h-22 sm:px-8">
          <Wordmark />
          <nav aria-label="Principal" className="flex items-center gap-1 sm:gap-2">
            <ul className="hidden items-center gap-1 md:flex lg:gap-2">
              <NavLinks
                className="inline-flex items-center rounded-full px-3 py-2 text-[0.95rem] font-medium text-white no-underline hover:bg-white/12 pointer-coarse:min-h-11"
                activeClassName="underline decoration-gold decoration-2 underline-offset-8"
              />
            </ul>
            {showCta && (
              <ButtonLink href="/reportar" prefetch variant="light" size="sm" className="ml-1">
                <span className="lg:hidden">Reportar</span>
                <span className="hidden lg:inline">Reportar una situación</span>
              </ButtonLink>
            )}
            <MobileMenu />
          </nav>
        </div>
      </StickyBar>
    </header>
  );
}
