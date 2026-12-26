import { RowsBone, Skeleton, TitleBone } from "@/components/skeleton";

export default function AuditLoading() {
  return (
    <Skeleton>
      <TitleBone aside className="mb-4 max-sm:flex-col max-sm:items-start max-sm:gap-2" />
      <RowsBone rows={10} />
    </Skeleton>
  );
}
