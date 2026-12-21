"use client";

import { Button, Menu } from "@mantine/core";
import { Download, FileImage, FileText } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { showToast } from "@/lib/notifications";
import type { ReportEdition } from "@/styles/nord";
import { uiTokens } from "@/styles/theme";

export function ReportDownload({
  onDownload,
  errorKey,
  multiple = false,
}: {
  onDownload?: (format: "pdf" | "jpg", edition: ReportEdition) => Promise<void>;
  errorKey?: string;
  multiple?: boolean;
}) {
  const { t } = useTranslation();
  const [busy, setBusy] = useState(false);
  const download = async (format: "pdf" | "jpg", edition: ReportEdition) => {
    if (!onDownload || busy) return;
    setBusy(true);
    try {
      await onDownload(format, edition);
    } catch {
      showToast({
        tone: "error",
        titleKey: errorKey,
        messageKey: "common.retryExport",
      });
    } finally {
      setBusy(false);
    }
  };
  const size = uiTokens.icons.control;
  return (
    <Menu
      withinPortal
      position="bottom-end"
      withInitialFocusPlaceholder={false}
    >
      <Menu.Target>
        <Button
          variant="default"
          disabled={!onDownload}
          loading={busy}
          leftSection={<Download size={size} aria-hidden />}
        >
          {t("common.download")}
        </Button>
      </Menu.Target>
      <ReportOptions onSelect={download} multiple={multiple} />
    </Menu>
  );
}

export function ReportOptions({
  onSelect,
  multiple,
  receipt,
}: {
  onSelect: (format: "pdf" | "jpg", edition: ReportEdition) => Promise<void>;
  multiple?: boolean;
  receipt?: boolean;
}) {
  const { t } = useTranslation();
  return (
    <Menu.Dropdown>
      {(["print", "color"] as const).map((edition) => (
        <div key={edition}>
          <Menu.Label>
            {t(
              edition === "print"
                ? "common.printEdition"
                : "common.colorEdition",
            )}
          </Menu.Label>
          {(["pdf", "jpg"] as const).map((format) => {
            const Icon = format === "pdf" ? FileText : FileImage;
            const label = t(
              format === "pdf"
                ? "common.pdf"
                : multiple
                  ? "common.zip"
                  : "common.jpg",
            );
            const name =
              edition === "color"
                ? t("common.colorFormat", { format: label })
                : label;
            return (
              <Menu.Item
                key={format}
                data-autofocus={
                  (edition === "print" && format === "pdf") || undefined
                }
                leftSection={<Icon size={uiTokens.icons.control} aria-hidden />}
                onClick={() => void onSelect(format, edition)}
              >
                {receipt
                  ? t("payments.receipt.format", { format: name })
                  : name}
              </Menu.Item>
            );
          })}
        </div>
      ))}
    </Menu.Dropdown>
  );
}
