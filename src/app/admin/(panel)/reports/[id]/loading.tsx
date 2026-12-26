import { Bone, FieldBone, PanelBone, Skeleton } from "@/components/skeleton";

/** Without its own file, opening a report showed nothing until it was ready. */
export default function ReportLoading() {
  return (
    <Skeleton label="Abriendo el reporte…">
      <Bone className="w-24" />
      <Bone className="mt-5 mb-4 h-8 w-72" />
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[1.35fr_1fr]">
        <div className="space-y-4">
          <PanelBone>
            <div className="grid gap-x-6 gap-y-5 sm:grid-cols-2">
              {[0, 1, 2, 3, 4, 5].map((i) => <div key={i} className="space-y-2"><Bone className="h-3.5 w-24" /><Bone className="w-40" /></div>)}
            </div>
          </PanelBone>
          <PanelBone lines={6} />
          <PanelBone lines={2} />
        </div>
        <div className="space-y-4">
          <PanelBone>
            <div className="space-y-5"><Bone className="h-6 w-24 rounded-full" /><Bone className="h-11 w-48 rounded-full" /></div>
          </PanelBone>
          <PanelBone>
            <div className="space-y-5"><FieldBone /><Bone className="h-11 w-40 rounded-full" /></div>
          </PanelBone>
        </div>
      </div>
    </Skeleton>
  );
}
