"use client";

import { Button } from "@/components/ui/button";

export default function PageError({ retry }: { error: unknown; retry: () => void }) {
  return (
    <div className="field min-h-dvh">
      <main id="contenido" className="mx-auto max-w-lg px-5 pt-16">
        <div className="note paper on-paper px-7 pt-10 pb-9">
          <h1 className="text-[2.2rem] leading-tight font-extrabold">Algo no cargó</h1>
          <p role="alert" className="mt-3 text-ink-soft">Revisa tu conexión e inténtalo otra vez.</p>
          <Button type="button" className="mt-7" onClick={() => retry()}>Reintentar</Button>
        </div>
      </main>
    </div>
  );
}
