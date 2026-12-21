import { AlertPreferences } from "@/features/dashboard/public";
import type { Metadata } from "next";
import es from "@/lib/i18n/locales/es/common.json";
import { SettingsPage, PushSettings } from "@/features/customization/public";

export const metadata: Metadata = { title: es.nav.settings };

export default function Page() {
  return (
    <SettingsPage>
      <AlertPreferences>
        <PushSettings />
      </AlertPreferences>
    </SettingsPage>
  );
}
