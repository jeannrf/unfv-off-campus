import { Bone, FieldBone, RowsBone, Skeleton, TitleBone } from "@/components/skeleton";

export default function ReportsLoading() {
  return (
    <Skeleton>
      <TitleBone aside />
      <Bone className="h-12 w-full rounded-2xl sm:hidden" />
      <div className="hidden gap-3 rounded-2xl border-2 border-crease bg-white/60 p-4 sm:grid sm:grid-cols-2 lg:grid-cols-4">
        {[0, 1, 2, 3, 4, 5].map((i) => <FieldBone key={i} />)}
      </div>
      <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:hidden">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="space-y-3 rounded-2xl border-2 border-crease bg-paper p-4">
            <div className="flex justify-between"><Bone className="w-24" /><Bone className="w-20" /></div>
            <Bone className="w-2/3" />
            <Bone className="w-1/2" />
          </div>
        ))}
      </div>
      <RowsBone rows={8} className="mt-6 hidden lg:block" />
    </Skeleton>
  );
}
