import ui from "./delete-user-modal.styles.module.css";
import { Button, Group, Modal, Stack, Text } from "@mantine/core";
import { Trash2 } from "lucide-react";
import { useTranslation } from "react-i18next";
import { uiTokens } from "@/styles/theme";
import { APP_OVERLAY_PROPS } from "@/components/shared/overlay-props";
import type { UserDocument } from "@/lib/firebase/schemas";

export function DeleteUserModal({
  user,
  opened,
  loading,
  returnFocus = true,
  onClose,
  onConfirm,
}: {
  user: UserDocument | null;
  opened: boolean;
  loading: boolean;
  returnFocus?: boolean;
  onClose: () => void;
  onConfirm: () => void;
}) {
  const { t } = useTranslation();

  return (
    <Modal
      opened={opened}
      onClose={onClose}
      title={t("users.form.deleteTitle")}
      centered
      overlayProps={APP_OVERLAY_PROPS}
      returnFocus={returnFocus}
      closeButtonProps={{ "aria-label": t("common.close") }}
    >
      <Stack className={ui.gapLg}>
        <Text size="sm" className={ui.cMuted}>
          {t("users.form.deleteDescription", {
            name: user?.fullName ?? "",
          })}
        </Text>
        <Group justify="flex-end" className={ui.gapSm}>
          <Button variant="default" onClick={onClose} disabled={loading}>
            {t("users.form.cancel")}
          </Button>
          <Button
            color="red"
            loading={loading}
            leftSection={
              <Trash2 size={uiTokens.icons.control} aria-hidden="true" />
            }
            onClick={onConfirm}
          >
            {loading ? t("users.form.deleting") : t("users.form.deleteConfirm")}
          </Button>
        </Group>
      </Stack>
    </Modal>
  );
}
