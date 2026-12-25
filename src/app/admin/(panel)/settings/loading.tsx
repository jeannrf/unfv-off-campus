import { FieldBone, PanelBone, Skeleton, TitleBone } from "@/components/skeleton";

export default function SettingsLoading() {
  return (
    <Skeleton>
      <TitleBone />
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[1.5fr_1fr]">
        <PanelBone><div className="space-y-6">{[0, 1, 2, 3, 4].map((i) => <FieldBone key={i} />)}</div></PanelBone>
        <PanelBone lines={4} />
      </div>
    </Skeleton>
  );
}
