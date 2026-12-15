import { Button, Group, Modal, Stack, Text } from "@mantine/core";
import { Trash2 } from "lucide-react";
import { useTranslation } from "react-i18next";
import type { UserDocument } from "@/lib/firebase/schemas";

export const USERS_MODAL_OVERLAY_PROPS = {
  backgroundOpacity: 0.7,
  blur: 4,
};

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
      overlayProps={USERS_MODAL_OVERLAY_PROPS}
      returnFocus={returnFocus}
      closeButtonProps={{ "aria-label": t("common.close") }}
    >
      <Stack gap="lg">
        <Text size="sm" c="dimmed">
          {t("users.form.deleteDescription", {
            name: user?.fullName ?? "",
          })}
        </Text>
        <Group justify="flex-end" gap="sm">
          <Button variant="default" onClick={onClose} disabled={loading}>
            {t("users.form.cancel")}
          </Button>
          <Button
            color="red"
            loading={loading}
            leftSection={<Trash2 size={16} aria-hidden="true" />}
            onClick={onConfirm}
          >
            {loading ? t("users.form.deleting") : t("users.form.deleteConfirm")}
          </Button>
        </Group>
      </Stack>
    </Modal>
  );
}
