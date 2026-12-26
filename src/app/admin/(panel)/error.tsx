"use client";

import { Button } from "@/components/ui/button";
import { Callout } from "@/components/ui/field";

export default function PanelError({ retry }: { error: unknown; retry: () => void }) {
  return (
    <Callout tone="bad">
      <p role="alert">No se pudo cargar esta sección. Revisa tu conexión e inténtalo otra vez.</p>
      <Button type="button" variant="outline" size="sm" className="mt-3" onClick={() => retry()}>Reintentar</Button>
    </Callout>
  );
}
