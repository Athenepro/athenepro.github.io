"use client";
import ui from "./delete-rating-modal.styles.module.css";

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
      title={t("ratings.delete.title")}
      centered
      overlayProps={APP_OVERLAY_PROPS}
      returnFocus={returnFocus}
      closeButtonProps={{ "aria-label": t("common.close") }}
    >
      <Stack className={ui.gapLg}>
        <div>
          {owner ? (
            <Text size="sm" className={ui.fwSemibold}>
              {owner.fullName}
            </Text>
          ) : null}
          <Text size="sm" className={ui.cMuted_mtXxs}>
            {t("ratings.delete.description", {
              date: rating
                ? formatRatingDate(rating.createdAt, i18n.language)
                : "",
            })}
          </Text>
        </div>
        <Group justify="flex-end" className={ui.gapSm}>
          <Button variant="default" onClick={onClose} disabled={loading}>
            {t("ratings.wizard.cancel")}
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
              ? t("ratings.delete.deleting")
              : t("ratings.delete.confirm")}
          </Button>
        </Group>
      </Stack>
    </Modal>
  );
}
