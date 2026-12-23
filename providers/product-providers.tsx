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
    <BannerQueryContext value={query}>
      <BannerContext value={banners}>{children}</BannerContext>
    </BannerQueryContext>
  );
}
