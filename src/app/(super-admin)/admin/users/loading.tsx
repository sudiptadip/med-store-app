import { TablePageSkeleton } from "@/components/shared/page-skeletons";

export default function AdminUsersLoading() {
  return <TablePageSkeleton rows={6} actions={1} />;
}
