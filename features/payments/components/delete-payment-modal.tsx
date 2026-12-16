"use client";

import { Alert, Button, Group, Modal, Stack, Text } from "@mantine/core";
import { AlertTriangle, Trash2 } from "lucide-react";
import { useTranslation } from "react-i18next";
import { APP_OVERLAY_PROPS } from "@/components/shared/overlay-props";
import type { Payment, UserDocument } from "@/lib/firebase/schemas";
import { uiTokens } from "@/styles/theme";
import { formatPaymentAmount } from "../format";

export function DeletePaymentModal({
  payment,
  owner,
  opened,
  loading,
  returnFocus = true,
  onClose,
  onConfirm,
}: {
  payment: Payment | null;
  owner: UserDocument | null;
  opened: boolean;
  loading: boolean;
  returnFocus?: boolean;
  onClose: () => void;
  onConfirm: () => void;
}) {
  const { t, i18n } = useTranslation();
  const amount = payment
    ? formatPaymentAmount(payment.amountCents, payment.currency, i18n.language)
    : "";

  return (
    <Modal
      opened={opened}
      onClose={onClose}
      title={t("payments.delete.title")}
      centered
      overlayProps={APP_OVERLAY_PROPS}
      returnFocus={returnFocus}
      closeButtonProps={{ "aria-label": t("common.close") }}
    >
      <Stack gap="lg">
        <div>
          {owner ? (
            <Text size="sm" fw={600}>
              {owner.fullName}
            </Text>
          ) : null}
          <Text size="sm" c="dimmed" mt="xxs">
            {t("payments.delete.description", {
              amount,
              concept: payment?.concept ?? "",
              name: owner?.fullName ?? "",
            })}
          </Text>
        </div>
        <Alert
          color="yellow"
          variant="light"
          icon={
            <AlertTriangle size={uiTokens.icons.control} aria-hidden="true" />
          }
          title={t("payments.delete.warningTitle")}
        >
          {t("payments.delete.bankWarning")}
        </Alert>
        <Group justify="flex-end" gap="sm">
          <Button variant="default" onClick={onClose} disabled={loading}>
            {t("payments.delete.cancel")}
          </Button>
          <Button
            color="red"
            loading={loading}
            leftSection={
              <Trash2 size={uiTokens.icons.control} aria-hidden="true" />
            }
            onClick={onConfirm}
          >
            {loading
              ? t("payments.delete.deleting")
              : t("payments.delete.confirm")}
          </Button>
        </Group>
      </Stack>
    </Modal>
  );
}
