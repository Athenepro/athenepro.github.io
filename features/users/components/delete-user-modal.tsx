import { DialogTitle } from "@/components/shared/dialog";
import dialogClasses from "@/components/shared/dialog.styles.module.css";
import ui from "@/components/shared/confirmation.styles.module.css";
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
      classNames={dialogClasses}
      title={
        <DialogTitle kind="removeUser">
          {t("users.form.deleteTitle")}
        </DialogTitle>
      }
      centered
      overlayProps={APP_OVERLAY_PROPS}
      returnFocus={returnFocus}
      closeButtonProps={{ "aria-label": t("common.close") }}
    >
      <Stack className={ui.confirmation}>
        <Text size="sm">
          {t("users.form.deleteDescription", {
            name: user?.fullName ?? "",
          })}
        </Text>
        <Group justify="flex-end" className={ui.confirmActions}>
          <Button variant="default" onClick={onClose} disabled={loading}>
            {t("users.form.cancel")}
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
            {loading ? t("users.form.deleting") : t("users.form.deleteConfirm")}
          </Button>
        </Group>
      </Stack>
    </Modal>
  );
}
