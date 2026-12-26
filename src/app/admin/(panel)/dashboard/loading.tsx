import { Bone, PanelBone, Skeleton, TitleBone } from "@/components/skeleton";

export default function DashboardLoading() {
  return (
    <Skeleton>
      <TitleBone aside />
      <div className="grid grid-cols-3 gap-px overflow-hidden rounded-2xl border-2 border-crease bg-crease">
        {[0, 1, 2].map((i) => (
          <div key={i} className="bg-paper px-3 py-4 sm:px-4">
            <Bone className="w-16" />
            <Bone className="mt-2 h-8 w-12" />
          </div>
        ))}
      </div>
      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
        <PanelBone className="lg:col-span-2"><div style={{ height: "9rem" }}><Bone className="h-full w-full rounded-xl" /></div></PanelBone>
        <PanelBone lines={4} className="lg:col-span-2" />
      </div>
    </Skeleton>
  );
}
