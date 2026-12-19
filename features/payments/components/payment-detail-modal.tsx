"use client";

import { InfoChip } from "@/components/shared/info-chip";
import { DialogTitle } from "@/components/shared/dialog";
import dialogClasses from "@/components/shared/dialog.styles.module.css";
import { Button, Group, Menu, Modal, Text } from "@mantine/core";
import { useMediaQuery } from "@mantine/hooks";
import { useState } from "react";
import { showToast } from "@/lib/notifications";
import { downloadReceipt, type ReceiptFormat } from "../receipt";
import {
  CheckCircle2,
  Lock,
  Download,
  Trash2,
  FileText,
  FileImage,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import { APP_OVERLAY_PROPS } from "@/components/shared/overlay-props";
import type { Payment, UserDocument } from "@/lib/firebase/schemas";
import { uiTokens } from "@/styles/theme";
import {
  formatPaymentAmount,
  formatPaymentConcept,
  formatPaymentDate,
} from "../format";
import { PaymentQrPanel } from "./payment-qr-panel";
import classes from "./payment-detail-modal.styles.module.css";

export function PaymentDetailModal({
  opened,
  owner,
  payment,
  loading = false,
  returnFocus = true,
  closeOnEscape = true,
  closeOnClickOutside = true,
  onClose,
  onDelete,
  onHistory,
}: {
  opened: boolean;
  owner: UserDocument | null;
  payment: Payment | null;
  loading?: boolean;
  returnFocus?: boolean;
  closeOnEscape?: boolean;
  closeOnClickOutside?: boolean;
  onClose: () => void;
  onDelete: () => void;
  onHistory?: () => void;
}) {
  const { t, i18n } = useTranslation();

  const [downloading, setDownloading] = useState<ReceiptFormat | null>(null);
  const mobile = useMediaQuery("(width < 48em)");
  if (!owner || !payment) {
    return (
      <Modal
        opened={false}
        onClose={onClose}
        title={t("payments.detail.title")}
        centered
        returnFocus={returnFocus}
        overlayProps={APP_OVERLAY_PROPS}
      />
    );
  }

  const language = i18n.language;
  const download = async (format: ReceiptFormat) => {
    if (downloading || loading) return;
    setDownloading(format);
    try {
      await downloadReceipt(payment, owner.fullName, format, t, language);
    } catch {
      showToast({
        tone: "error",
        titleKey: "payments.receipt.errorTitle",
        messageKey: "payments.receipt.errorMessage",
      });
    } finally {
      setDownloading(null);
    }
  };

  return (
    <Modal
      opened={opened}
      onClose={onClose}
      classNames={dialogClasses}
      title={
        <DialogTitle kind="receipt">{t("payments.detail.title")}</DialogTitle>
      }
      centered
      size="lg"
      fullScreen={mobile}
      returnFocus={returnFocus}
      closeOnEscape={closeOnEscape}
      closeOnClickOutside={closeOnClickOutside}
      overlayProps={APP_OVERLAY_PROPS}
      closeButtonProps={{ "aria-label": t("common.close") }}
    >
      <div className={classes.stack}>
        <Text size="xs" className={classes.cMuted}>
          {t("payments.detail.subtitle", { id: payment.paymentId })}
        </Text>

        <div className={classes.hero}>
          <div className={classes.heroMain}>
            <Text component="p" className={classes.amount}>
              {formatPaymentAmount(
                payment.amountCents,
                payment.currency,
                language,
              )}
            </Text>
            <Text size="xs" className={classes.cMuted_mtXxs}>
              {t(`payments.methods.${payment.paymentMethod}`)}
              {" · "}
              {formatPaymentConcept(payment.concept, t)}
            </Text>
          </div>
          <InfoChip tone="success">
            <CheckCircle2 size={uiTokens.icons.detail} aria-hidden="true" />
            {t("payments.detail.received")}
          </InfoChip>
        </div>

        <div className={classes.layout}>
          <div className={classes.details}>
            <div className={classes.detailGrid}>
              <div className={classes.detailItem}>
                <span className={classes.detailLabel}>
                  {t("payments.detail.user")}
                </span>
                <span className={classes.detailValue}>{owner.fullName}</span>
              </div>
              <div className={classes.detailItem}>
                <span className={classes.detailLabel}>
                  {t("payments.detail.date")}
                </span>
                <span className={classes.detailValue}>
                  {formatPaymentDate(payment.createdAt, language)}
                </span>
              </div>
              <div className={classes.detailItem}>
                <span className={classes.detailLabel}>
                  {t("payments.detail.method")}
                </span>
                <span className={classes.detailValue}>
                  {t(`payments.methods.${payment.paymentMethod}`)}
                </span>
              </div>
              <div className={classes.detailItem}>
                <span className={classes.detailLabel}>
                  {t("payments.detail.paymentNumber")}
                </span>
                <span className={classes.detailValue}>
                  {payment.paymentNumber}
                </span>
              </div>
              <div className={classes.detailItem}>
                <span className={classes.detailLabel}>
                  {t("payments.detail.paymentId")}
                </span>
                <span className={classes.detailValue}>{payment.paymentId}</span>
              </div>
              <div className={classes.detailItem}>
                <span className={classes.detailLabel}>
                  {t("payments.detail.state")}
                </span>
                <span className={classes.detailValue}>
                  {t("payments.detail.stateValue")}
                </span>
              </div>
              {payment.note ? (
                <div
                  className={[classes.detailItem, classes.detailItemWide].join(
                    " ",
                  )}
                >
                  <span className={classes.detailLabel}>
                    {t("payments.detail.note")}
                  </span>
                  <span className={classes.detailValue}>{payment.note}</span>
                </div>
              ) : null}
            </div>
            <div className={classes.readonlyNote} role="note">
              <Lock size={uiTokens.icons.detail} aria-hidden="true" />
              <Text size="xs" className={classes.cMuted}>
                {t("payments.detail.readonlyNote")}
              </Text>
            </div>
          </div>
          <PaymentQrPanel compact />
        </div>

        <Group
          justify="space-between"
          data-dialog-actions=""
          className={[classes.footer, classes.gapSm].join(" ")}
        >
          <Button
            type="button"
            variant="subtle"
            color="red"
            data-delete
            leftSection={
              <Trash2 size={uiTokens.icons.control} aria-hidden="true" />
            }
            onClick={onDelete}
            disabled={loading}
          >
            {t("payments.detail.delete")}
          </Button>
          {onHistory && (
            <Button variant="light" disabled={loading} onClick={onHistory}>
              {t("payments.list.title")}
            </Button>
          )}
          <div className={classes.actions}>
            <Menu position="top-end" withinPortal>
              <Menu.Target>
                <Button
                  leftSection={
                    <Download size={uiTokens.icons.control} aria-hidden />
                  }
                  disabled={loading || downloading !== null}
                  loading={downloading !== null}
                >
                  {t("payments.receipt.download")}
                </Button>
              </Menu.Target>
              <Menu.Dropdown>
                {(["pdf", "jpg"] as const).map((format) => {
                  const Icon = format === "pdf" ? FileText : FileImage;
                  return (
                    <Menu.Item
                      key={format}
                      leftSection={
                        <Icon size={uiTokens.icons.control} aria-hidden />
                      }
                      onClick={() => void download(format)}
                    >
                      {t("payments.receipt.format", {
                        format: format.toUpperCase(),
                      })}
                    </Menu.Item>
                  );
                })}
              </Menu.Dropdown>
            </Menu>
            <Button
              type="button"
              variant="default"
              onClick={onClose}
              disabled={loading}
            >
              {t("payments.detail.close")}
            </Button>
          </div>
        </Group>
      </div>
    </Modal>
  );
}
