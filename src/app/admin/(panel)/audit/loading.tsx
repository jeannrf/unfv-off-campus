import { RowsBone, Skeleton, TitleBone } from "@/components/skeleton";

export default function AuditLoading() {
  return (
    <Skeleton>
      <TitleBone aside />
      <RowsBone rows={10} />
    </Skeleton>
  );
}
