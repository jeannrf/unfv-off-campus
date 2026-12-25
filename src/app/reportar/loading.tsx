import { Bone, Skeleton } from "@/components/skeleton";
import { SiteHeader } from "@/components/site/header";

export default function ReportarLoading() {
  return (
    <div className="field min-h-dvh pb-6 sm:pb-20">
      <SiteHeader showCta={false} />
      <main id="contenido" className="mx-auto mt-4 max-w-3xl px-4 sm:mt-12 sm:px-8">
        <Skeleton label="Abriendo el formulario…" className="rounded-2xl bg-paper p-6 sm:p-10">
          <Bone className="h-9 w-3/4 rounded-xl" />
          <div className="mt-8 space-y-3">
            {[0, 1, 2, 3, 4, 5].map((i) => <Bone key={i} className="h-14 w-full rounded-xl" />)}
          </div>
        </Skeleton>
      </main>
    </div>
  );
}
