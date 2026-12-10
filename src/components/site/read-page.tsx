import { SiteFooter } from "./footer";
import { SiteHeader } from "./header";

/** Long-form pages: one plain sheet of paper on the orange field. */
export function ReadPage({ title, intro, updated, children }: { title: string; intro: React.ReactNode; updated?: string; children: React.ReactNode }) {
  return (
    <>
      <div className="field pb-16">
        <SiteHeader />
        <main id="contenido" className="mx-auto mt-10 max-w-3xl px-4 sm:mt-14 sm:px-8">
          <article className="note paper-plain note-long on-paper px-6 pt-11 pb-12 sm:px-14 sm:pt-14">
            <h1 className="text-[2.4rem] leading-[1.02] font-extrabold sm:text-[3.1rem]">{title}</h1>
            <div className="mt-4 text-[1.12rem] leading-relaxed text-ink-soft">{intro}</div>
            {updated && <p className="mt-3 text-sm text-ink-faint">Última actualización: {updated}</p>}
            <div className="prose-oc mt-10">{children}</div>
          </article>
        </main>
      </div>
      <SiteFooter />
    </>
  );
}
