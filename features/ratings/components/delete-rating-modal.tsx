"use client";
import { DialogTitle } from "@/components/shared/dialog";
import dialogClasses from "@/components/shared/dialog.styles.module.css";
import ui from "@/components/shared/confirmation.styles.module.css";

import { Button, Group, Modal, Stack, Text } from "@mantine/core";
import { Trash2 } from "lucide-react";
import { useTranslation } from "react-i18next";
import { uiTokens } from "@/styles/theme";
import { APP_OVERLAY_PROPS } from "@/components/shared/overlay-props";
import type { Test, UserDocument } from "@/lib/firebase/schemas";
import { formatRatingDate } from "../format";

export function DeleteRatingModal({
  rating,
  owner,
  opened,
  loading,
  returnFocus = true,
  onClose,
  onConfirm,
}: {
  rating: Test | null;
  owner: UserDocument | null;
  opened: boolean;
  loading: boolean;
  returnFocus?: boolean;
  onClose: () => void;
  onConfirm: () => void;
}) {
  const { t, i18n } = useTranslation();

  return (
    <Modal
      opened={opened}
      onClose={onClose}
      classNames={dialogClasses}
      title={
        <DialogTitle kind="removeRating">
          {t("ratings.delete.title")}
        </DialogTitle>
      }
      centered
      overlayProps={APP_OVERLAY_PROPS}
      returnFocus={returnFocus}
      closeButtonProps={{ "aria-label": t("common.close") }}
    >
      <Stack className={ui.confirmation}>
        <div>
          {owner ? <strong>{owner.fullName}</strong> : null}
          <Text size="sm">
            {t("ratings.delete.description", {
              date: rating
                ? formatRatingDate(rating.createdAt, i18n.language)
                : "",
            })}
          </Text>
        </div>
        <Group justify="flex-end" className={ui.confirmActions}>
          <Button variant="default" onClick={onClose} disabled={loading}>
            {t("ratings.wizard.cancel")}
          </Button>
          <Button
            color={uiTokens.colors.destructive}
            data-delete
            loading={loading}
            leftSection={
              <Trash2 size={uiTokens.icons.control} aria-hidden="true" />
            }
            onClick={onConfirm}
          >
            {loading
              ? t("ratings.delete.deleting")
              : t("ratings.delete.confirm")}
          </Button>
        </Group>
      </Stack>
    </Modal>
  );
}
