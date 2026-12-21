"use client";
import { useTranslation } from "react-i18next";
import { useContext } from "react";
import { Image } from "@mantine/core";
import {
  Activity,
  Dumbbell,
  HeartPulse,
  Mountain,
  Target,
  Zap,
  Timer,
  Medal,
} from "lucide-react";
import { type Visual, marks } from "@/lib/banners";
import { uiTokens } from "@/styles/theme";
import { BannerContext } from "./banner";
import c from "./brand-logo.styles.module.css";

const icons = {
  pulse: Activity,
  dumbbell: Dumbbell,
  heart: HeartPulse,
  mountain: Mountain,
  target: Target,
  bolt: Zap,
  timer: Timer,
  medal: Medal,
};

export function BrandLogo({
  login = false,
  preview,
}: {
  login?: boolean;
  preview?: Visual | null;
}) {
  const saved = useContext(BannerContext).logo;
  const logo = preview === undefined ? saved : preview;
  if (logo && "image" in logo)
    return <Image className={c.upload} src={logo.image} alt="" />;
  const mark = marks.find((key) => key === logo?.art) ?? "pulse";
  const Icon = icons[mark];
  return (
    <Icon
      className={c.mark}
      data-login={login}
      size={login ? uiTokens.icons.empty : uiTokens.icons.feature}
      aria-hidden
    />
  );
}

export function ProjectName() {
  const { t } = useTranslation();
  const { identity } = useContext(BannerContext);
  return (
    <span data-long={(identity?.name.length ?? 0) > 18 || undefined}>
      {identity?.name || t("app.brandName")}
    </span>
  );
}
