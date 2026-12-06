import { OrdersManagementPageSkeleton } from "@/components/dashboard/DashboardSkeletons";

export default function Loading() {
  return <OrdersManagementPageSkeleton showTabs={false} rowCount={4} />;
}
