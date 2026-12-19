"use client";
import { createContext, useContext } from "react";
import { Image } from "@mantine/core";
import {
  artwork,
  type Banners,
  type Banner as BannerData,
  type Location,
} from "@/lib/banners";
import c from "./banner.styles.module.css";

export const BannerContext = createContext<Banners>({});
export function BannerImage({
  location,
  banner,
}: {
  location: Location;
  banner?: BannerData | null;
}) {
  const upload = banner && "image" in banner ? banner : null;
  const illustration =
    banner && "art" in banner ? banner.art : artwork[location];
  return (
    <span
      aria-hidden
      className={c.layer}
      data-art={upload ? undefined : illustration}
    >
      {upload && (
        <Image
          alt=""
          src={upload.image}
          className={c.image}
          data-position={upload.position}
        />
      )}
    </span>
  );
}
export function Banner({ location }: { location: Location }) {
  const banner = useContext(BannerContext)[location];
  return <BannerImage location={location} banner={banner} />;
}

export function PageBanner({
  location,
  children,
}: {
  location: "dashboard" | "users" | "ratings" | "payments";
  children: React.ReactNode;
}) {
  return (
    <div className={c.page}>
      <Banner location={location} />
      {children}
    </div>
  );
}
