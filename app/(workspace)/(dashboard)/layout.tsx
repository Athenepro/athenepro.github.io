import type { ReactNode } from "react";
import { DashboardRouteGuard } from "@/features/dashboard/components/dashboard-route-guard";
import { DashboardShell } from "@/features/dashboard/components/dashboard-shell";

export default function DashboardLayout({ children }: { children: ReactNode }) {
  return (
    <DashboardRouteGuard>
      <DashboardShell>{children}</DashboardShell>
    </DashboardRouteGuard>
  );
}
