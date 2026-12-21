"use client";
import { useTranslation } from "react-i18next";
import { useContext } from "react";
import { useMediaQuery } from "@mantine/hooks";
import type { Visual, LoginDevice, Identity } from "@/lib/banners";
import { BannerContext, BannerImage } from "./banner";
import { BrandLogo } from "./brand-logo";
import c from "./login-cover.styles.module.css";

export function LoginCover({
  device,
  image,
  identity,
}: {
  device?: LoginDevice;
  image?: Visual | null;
  identity?: Identity;
}) {
  const { t } = useTranslation();
  const { identity: saved, login } = useContext(BannerContext);
  const desktop = useMediaQuery("(min-width: 75em)");
  const tablet = useMediaQuery("(min-width: 48em)");
  const layout = device ?? (desktop ? "desktop" : tablet ? "tablet" : "mobile");
  const text = identity ?? saved;
  const name = text?.name.trim() || t("auth.brand");
  const tagline = text?.tagline.trim() || t("auth.tagline");
  return (
    <div
      className={c.landscape}
      data-device={device}
      data-layout={layout}
      data-long={tagline.length > 35}
      data-name-long={name.length > 16}
    >
      <BannerImage
        location="login"
        banner={device ? image : login}
        device={layout}
      />
      <div className={c.brand}>
        <BrandLogo login />
        <span>{name}</span>
      </div>
      <p className={c.tagline}>{tagline}</p>
    </div>
  );
}
