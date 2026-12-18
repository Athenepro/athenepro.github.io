import type { Metadata } from "next";
import es from "@/lib/i18n/locales/es/common.json";
import { DashboardPage } from "@/features/dashboard/public";

export const metadata: Metadata = { title: es.nav.dashboard };
export default function Page() {
  return <DashboardPage />;
}
