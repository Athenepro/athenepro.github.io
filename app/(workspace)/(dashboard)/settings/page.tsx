import type { Metadata } from "next";
import es from "@/lib/i18n/locales/es/common.json";
import { SettingsPage } from "@/features/customization/public";

export const metadata: Metadata = { title: es.nav.settings };

export default function Page() {
  return <SettingsPage />;
}
