"use client";

import { useTranslation } from "react-i18next";
import { LoadingState } from "@/components/shared/loading-state";

export default function LoadingPage() {
  const { t } = useTranslation();
  return <LoadingState label={t("common.loading")} />;
}
