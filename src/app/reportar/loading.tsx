import { Bone, Skeleton } from "@/components/skeleton";
import { SiteHeader } from "@/components/site/header";

export default function ReportarLoading() {
  return (
    <div className="field min-h-dvh pb-6 sm:pb-20">
      <SiteHeader showCta={false} />
      <main id="contenido" className="mx-auto mt-4 max-w-3xl px-4 sm:mt-12 sm:px-8">
        <Skeleton label="Abriendo el formulario…" className="bg-paper px-5 pt-8 pb-8 sm:px-10 sm:pt-10 sm:pb-10">
          <div className="flex justify-between">{[0, 1, 2, 3].map((i) => <Bone key={i} className="size-8 rounded-full sm:size-9" />)}</div>
          <Bone className="mt-6 h-9 w-3/4 rounded-xl sm:mt-10" />
          <div className="mt-7 grid gap-2.5 sm:grid-cols-2">
            {[0, 1, 2, 3].map((i) => <Bone key={i} className="h-24 w-full rounded-2xl" />)}
          </div>
          <div className="mt-9 flex justify-between"><Bone className="h-11 w-24 rounded-full" /><Bone className="h-13 w-40 rounded-full" /></div>
        </Skeleton>
      </main>
    </div>
  );
}
