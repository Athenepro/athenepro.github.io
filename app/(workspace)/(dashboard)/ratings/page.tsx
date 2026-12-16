import type { Metadata } from "next";
import es from "@/lib/i18n/locales/es/common.json";
import { RatingsPage } from "@/features/ratings/components/ratings-page";

export const metadata: Metadata = { title: es.ratings.title };

export default function Page() {
  return <RatingsPage />;
}
