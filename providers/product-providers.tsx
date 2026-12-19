"use client";
import { useBanners } from "@/features/customization/public";
import { BannerContext } from "@/components/shared/banner";
import type { ReactNode } from "react";
export function ProductProviders({ children }: { children: ReactNode }) {
  const banners = useBanners();
  return (
    <BannerContext.Provider value={banners}>{children}</BannerContext.Provider>
  );
}
