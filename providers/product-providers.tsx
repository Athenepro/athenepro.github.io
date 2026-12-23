"use client";
import {
  useBanners,
  BannerQueryContext,
} from "@/features/customization/public";
import { BannerContext } from "@/components/shared/banner";
import type { ReactNode } from "react";
export function ProductProviders({ children }: { children: ReactNode }) {
  const { banners, query } = useBanners();
  return (
    <BannerQueryContext.Provider value={query}>
      <BannerContext.Provider value={banners}>
        {children}
      </BannerContext.Provider>
    </BannerQueryContext.Provider>
  );
}
