import type { ReactNode } from "react";
import { DashboardRouteGuard } from "@/features/dashboard/public";
import { DashboardShell } from "@/features/dashboard/public";

export default function DashboardLayout({ children }: { children: ReactNode }) {
  return (
    <DashboardRouteGuard>
      <DashboardShell>{children}</DashboardShell>
    </DashboardRouteGuard>
  );
}
