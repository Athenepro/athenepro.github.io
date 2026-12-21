"use client";
import { createContext, useContext } from "react";
import { Image } from "@mantine/core";
import {
  defaultArtwork,
  type Banners,
  type LoginDevice,
  type Visual,
  type Location,
} from "@/lib/banners";
import c from "./banner.styles.module.css";

export const BannerContext = createContext<Banners>({});
export function BannerImage({
  location,
  banner,
  device,
}: {
  device?: LoginDevice;
  location: Location;
  banner?: Visual | null;
}) {
  const upload = banner && "image" in banner ? banner : null;
  const illustration =
    banner && "art" in banner ? banner.art : defaultArtwork(location);
  if (!upload && !illustration) return null;
  return (
    <span
      aria-hidden
      className={c.layer}
      data-banner
      data-art={upload ? undefined : (illustration ?? undefined)}
    >
      {upload && (
        <Image
          alt=""
          src={upload.image}
          className={c.image}
          data-position={
            device
              ? (upload.framing?.[device] ?? upload.position)
              : upload.position
          }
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

export function PageActions({ children }: { children: React.ReactNode }) {
  return <div className={c.actions}>{children}</div>;
}
