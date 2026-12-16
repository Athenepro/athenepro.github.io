import type { Metadata } from "next";
import es from "@/lib/i18n/locales/es/common.json";
import { PaymentsPage } from "@/features/payments/components/payments-page";

export const metadata: Metadata = { title: es.payments.title };

export default function Page() {
  return <PaymentsPage />;
}
