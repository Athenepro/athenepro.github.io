"use client";

import { notifications } from "@mantine/notifications";
import { CircleCheck, CircleX, Info, TriangleAlert } from "lucide-react";
import { createElement } from "react";
import { i18n } from "@/lib/i18n";

export type ToastTone = "success" | "info" | "warning" | "error";

const tones = {
  success: { color: "green", icon: CircleCheck },
  info: { color: "blue", icon: Info },
  warning: { color: "yellow", icon: TriangleAlert },
  error: { color: "red", icon: CircleX },
} as const;

function toastStyles(color: string) {
  return {
    root: {
      backgroundColor: `var(--mantine-color-${color}-light)`,
      borderColor: `var(--mantine-color-${color}-light-hover)`,
    },
    icon: {
      backgroundColor: `var(--mantine-color-${color}-light-hover)`,
      color: `var(--mantine-color-${color}-light-color)`,
    },
    title: {
      color: `var(--mantine-color-${color}-light-color)`,
      fontWeight: 600,
    },
    description: {
      color: `var(--mantine-color-${color}-light-color)`,
    },
    closeButton: {
      color: `var(--mantine-color-${color}-light-color)`,
    },
  };
}

type ShowToastOptions = {
  messageKey: string;
  titleKey?: string;
  tone?: ToastTone;
  values?: Record<string, unknown>;
  id?: string;
};

/**
 * Shows transient feedback for a completed action. Local validation and storage
 * errors stay visible in the interface; toasts serve transient server responses
 * and confirmations.
 */
export function showToast({
  messageKey,
  titleKey,
  tone = "info",
  values,
  id,
}: ShowToastOptions) {
  const { color, icon } = tones[tone];
  const translationValues = values ?? {};

  return notifications.show({
    id,
    title: titleKey ? i18n.t(titleKey, translationValues) : undefined,
    message: i18n.t(messageKey, translationValues),
    color,
    icon: createElement(icon, { size: 18, "aria-hidden": true }),
    closeButtonProps: { "aria-label": i18n.t("common.close") },
    role: tone === "error" ? "alert" : "status",
    autoClose: tone === "error" ? 7000 : tone === "warning" ? 6000 : 4500,
    withBorder: true,
    radius: "lg",
    withAutoCloseProgress: true,
    styles: toastStyles(color),
    "data-toast-tone": tone,
  });
}
