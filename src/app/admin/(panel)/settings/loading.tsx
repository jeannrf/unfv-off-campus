import { Bone, FieldBone, Skeleton, TitleBone } from "@/components/skeleton";

export default function SettingsLoading() {
  return (
    <Skeleton>
      <TitleBone />
      <div className="max-w-3xl">
        <div className="space-y-6 rounded-2xl border-2 border-crease bg-white/60 p-5 sm:p-6">
          <Bone className="w-44" />
          <div className="grid gap-2 sm:grid-cols-2">{[0, 1].map((i) => <Bone key={i} className="h-20 w-full rounded-xl" />)}</div>
          <Bone className="ml-auto h-11 w-28 rounded-full" />
          {[0, 1].map((i) => <FieldBone key={i} />)}
        </div>
      </div>
    </Skeleton>
  );
}
