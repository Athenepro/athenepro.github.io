"use client";

import { useEffect, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { useTranslation } from "react-i18next";
import { LoadingState } from "@/components/shared/loading-state";
import { useFirebase } from "@/providers/firebase-provider";

export function DashboardRouteGuard({ children }: { children: ReactNode }) {
  const { status } = useFirebase();
  const router = useRouter();
  const { t } = useTranslation();

  useEffect(() => {
    if (
      status === "unauthenticated" ||
      status === "disabled" ||
      status === "error"
    ) {
      router.replace("/");
    }
  }, [router, status]);

  if (status !== "authenticated") {
    return <LoadingState label={t("common.loading")} />;
  }

  return <>{children}</>;
}
