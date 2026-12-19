import { InfoChip } from "@/components/shared/info-chip";
import { Button, Title } from "@mantine/core";
import {
  CircleCheck,
  CirclePause,
  ContactRound,
  HeartPulse,
  Mail,
  Pencil,
  Phone,
  Trash2,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import { formatPhone } from "../phone";
import type { UserDocument } from "@/lib/firebase/schemas";
import { uiTokens } from "@/styles/theme";
import { UserAvatar } from "./user-avatar";
import classes from "./users-list.styles.module.css";

import actionClasses from "./profile-actions.styles.module.css";

const avatarColors = ["accent", "violet", "green", "orange"];

export function DirectoryAvatar({
  user,
  large = false,
}: {
  user: UserDocument;
  large?: boolean;
}) {
  const color = avatarColors[user.fullName.charCodeAt(0) % avatarColors.length];
  return (
    <UserAvatar
      fullName={user.fullName}
      size={large ? "xl" : "md"}
      color={color}
    />
  );
}

export function DirectoryStatus({ user }: { user: UserDocument }) {
  const { t } = useTranslation();
  const active = user.status === "active";
  const Icon = active ? CircleCheck : CirclePause;
  return (
    <InfoChip tone={active ? "success" : "inactive"}>
      <Icon size={uiTokens.icons.detail} aria-hidden="true" />
      {t(active ? "users.form.statusActive" : "users.form.statusInactive")}
    </InfoChip>
  );
}

export function UserDirectoryProfile({
  user,
  onEdit,
  onDelete,
}: {
  user: UserDocument;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const { t } = useTranslation();
  const size = uiTokens.icons.action;
  return (
    <div className={classes.profile}>
      <div className={classes.identity}>
        <DirectoryAvatar user={user} large />
        <Title order={2} size="h3">
          {user.fullName}
        </Title>
        <span className={classes.muted}>
          {t("users.age", { count: user.age, age: user.age })} ·{" "}
          {t(
            user.gender === "female"
              ? "users.form.genderFemale"
              : "users.form.genderMale",
          )}
        </span>
        <DirectoryStatus user={user} />
      </div>
      <div className={classes.section}>
        <Title order={3} size="h5">
          <ContactRound size={size} aria-hidden="true" />
          {t("users.contact")}
        </Title>
        <div>
          <Mail size={size} aria-hidden="true" />
          <span>{user.email}</span>
        </div>
        <div>
          <Phone size={size} aria-hidden="true" />
          <span>{formatPhone(user.phoneNumber)}</span>
        </div>
      </div>
      <div className={classes.section} data-emergency="">
        <Title order={3} size="h5">
          <HeartPulse size={size} aria-hidden="true" />
          {t("users.form.emergencySection")}
        </Title>
        <div className={classes.contact}>
          {user.emergencyContactName}
          <span className={classes.muted}>
            {formatPhone(user.emergencyContactPhone)}
          </span>
        </div>
      </div>
      <div className={classes.actions}>
        <Button
          classNames={actionClasses}
          leftSection={<Pencil size={size} aria-hidden="true" />}
          onClick={onEdit}
        >
          {t("users.form.editTitle")}
        </Button>
        <Button
          classNames={actionClasses}
          color="red"
          data-delete
          variant="subtle"
          leftSection={<Trash2 size={size} aria-hidden="true" />}
          onClick={onDelete}
        >
          {t("users.form.delete")}
        </Button>
      </div>
    </div>
  );
}
