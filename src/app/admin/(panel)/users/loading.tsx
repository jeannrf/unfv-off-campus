import { Bone, FieldBone, PanelBone, Skeleton, TitleBone } from "@/components/skeleton";

export default function UsersLoading() {
  return (
    <Skeleton>
      <TitleBone />
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[1fr_1.4fr]">
        <PanelBone>
          <div className="space-y-5"><FieldBone /><FieldBone /><FieldBone /><Bone className="h-11 w-40 rounded-full" /></div>
        </PanelBone>
        <PanelBone lines={5} />
      </div>
    </Skeleton>
  );
}
