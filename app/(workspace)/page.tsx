import type { Metadata } from "next";
import es from "@/lib/i18n/locales/es/common.json";
import { AuthPage } from "@/features/auth/components/auth-page";

export const metadata: Metadata = { title: es.auth.title };

export default function Page() {
  return <AuthPage />;
}
