import { PanelBone, Skeleton, TitleBone } from "@/components/skeleton";

/** Fallback for any panel section without its own skeleton. */
export default function PanelLoading() {
  return (
    <Skeleton>
      <TitleBone />
      <PanelBone lines={6} />
    </Skeleton>
  );
}
