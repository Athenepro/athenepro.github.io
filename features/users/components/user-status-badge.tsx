import { uiTokens } from "@/styles/theme";
import { Badge } from "@mantine/core";
import { useTranslation } from "react-i18next";
import type { UserStatus } from "@/lib/firebase/schemas";
import classes from "./user-status-badge.module.css";

export function UserStatusBadge({ status }: { status: UserStatus }) {
  const { t } = useTranslation();

  return (
    <Badge
      className={classes.root}
      color={
        status === "active" ? uiTokens.colors.success : uiTokens.colors.danger
      }
      variant="light"
      size="sm"
      radius="sm"
    >
      {t(
        status === "active"
          ? "users.form.statusActive"
          : "users.form.statusInactive",
      )}
    </Badge>
  );
}
