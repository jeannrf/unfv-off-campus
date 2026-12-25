import { Bone, PanelBone, Skeleton, TitleBone } from "@/components/skeleton";

export default function DashboardLoading() {
  return (
    <Skeleton>
      <TitleBone aside />
      <div className="grid grid-cols-2 gap-px overflow-hidden rounded-2xl border-2 border-crease bg-crease sm:grid-cols-5">
        {[0, 1, 2, 3, 4].map((i) => (
          <div key={i} className={`bg-paper p-4 ${i === 0 ? "col-span-2 sm:col-span-1" : ""}`}>
            <Bone className="w-20" />
            <Bone className="mt-2 h-8 w-12" />
          </div>
        ))}
      </div>
      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
        <PanelBone className="lg:col-span-2"><Bone className="h-44 w-full rounded-xl" /></PanelBone>
        <PanelBone lines={4} />
        <PanelBone lines={4} />
      </div>
    </Skeleton>
  );
}
