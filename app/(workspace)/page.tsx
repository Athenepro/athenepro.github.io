import type { Metadata } from "next";
import es from "@/lib/i18n/locales/es/common.json";
import { AuthPage } from "@/features/auth/components/auth-page";

export const metadata: Metadata = { title: es.auth.title };

function getLocalLoginDefaults() {
  if (process.env.NODE_ENV !== "development") return undefined;

  const email = process.env.FIREBASE_TEST_EMAIL?.trim() ?? "";
  const password = process.env.FIREBASE_TEST_PASSWORD ?? "";
  return email && password ? { email, password } : undefined;
}

export default function Page() {
  return <AuthPage loginDefaults={getLocalLoginDefaults()} />;
}
