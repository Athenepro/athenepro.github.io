"use client";

import { Badge, Text } from "@mantine/core";
import { AlertTriangle } from "lucide-react";
import { useTranslation } from "react-i18next";
import { uiTokens } from "@/styles/theme";
import { BREB_KEY, PAYMENT_QR_DATA_URI } from "../constants";
import classes from "./payment-qr-panel.styles.module.css";

export function PaymentQrPanel({ compact = false }: { compact?: boolean }) {
  const { t } = useTranslation();

  return (
    <aside
      className={[classes.qrPanel, compact ? classes.qrPanelCompact : ""]
        .filter(Boolean)
        .join(" ")}
      aria-label={t("payments.qr.title")}
    >
      <div className={classes.qrHead}>
        <div className={classes.qrHeadText}>
          <Text fw={700} size="sm">
            {t("payments.qr.title")}
          </Text>
          <Text size="xs" c="dimmed">
            {t("payments.qr.subtitle")}
          </Text>
        </div>
        <Badge color="yellow" variant="light" size="xs" radius="sm">
          {t("payments.qr.badge")}
        </Badge>
      </div>
      <div className={classes.qrFrame}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={PAYMENT_QR_DATA_URI}
          alt={t("payments.qr.alt")}
          className={classes.qrImage}
        />
      </div>
      <div className={classes.brebKeyBox}>
        <Text size="xs" c="dimmed" fw={600}>
          {t("payments.qr.keyLabel")}
        </Text>
        <Text size="sm" fw={700} className={classes.brebKey}>
          {BREB_KEY}
        </Text>
        <Text size="xs" c="dimmed">
          {t("payments.qr.keyHint")}
        </Text>
      </div>
      <Text size="xs" c="dimmed" className={classes.qrCaption}>
        {t("payments.qr.caption")}
      </Text>
      <div className={classes.qrWarning} role="note">
        <AlertTriangle size={uiTokens.icons.detail} aria-hidden="true" />
        <Text size="xs" component="span">
          {t("payments.qr.warning")}
        </Text>
      </div>
    </aside>
  );
}
