import type { Metadata } from "next";
import es from "@/lib/i18n/locales/es/common.json";
import { UsersPage } from "@/features/users/public";

export const metadata: Metadata = { title: es.users.title };

export default function Page() {
  return <UsersPage />;
}
