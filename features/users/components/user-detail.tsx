import { Button, Group, Stack, Tabs, Text, Title } from "@mantine/core";
import { Pencil, Trash2 } from "lucide-react";
import { useTranslation } from "react-i18next";
import type { Timestamp } from "firebase/firestore";
import type { UserDocument } from "@/lib/firebase/schemas";
import { UserAvatar } from "./user-avatar";
import { UserStatusBadge } from "./user-status-badge";
import classes from "./users-page.module.css";

function formatDate(value: Timestamp, language: string) {
  return new Intl.DateTimeFormat(language, { dateStyle: "medium" }).format(
    value.toDate(),
  );
}

function DetailField({ label, value }: { label: string; value: string }) {
  return (
    <div className={classes.detailField}>
      <Text size="xs" c="dimmed" fw={600}>
        {label}
      </Text>
      <Text size="sm">{value}</Text>
    </div>
  );
}

export function UserDetail({
  user,
  onEdit,
  onDelete,
}: {
  user: UserDocument;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const { t, i18n } = useTranslation();

  return (
    <Stack gap="lg" className={classes.detail}>
      <div className={classes.detailHeader}>
        <Group
          gap="md"
          align="center"
          wrap="nowrap"
          className={classes.detailPerson}
        >
          <UserAvatar fullName={user.fullName} size={64} />
          <div className={classes.detailIdentity}>
            <Title order={2} size="h3">
              {user.fullName}
            </Title>
          </div>
        </Group>

        <div className={classes.detailActions}>
          <Button
            variant="light"
            leftSection={<Pencil size={16} aria-hidden="true" />}
            onClick={onEdit}
          >
            {t("users.detail.edit")}
          </Button>
          <Button
            variant="light"
            color="red"
            leftSection={<Trash2 size={16} aria-hidden="true" />}
            onClick={onDelete}
          >
            {t("users.detail.delete")}
          </Button>
        </div>
      </div>

      <Tabs defaultValue="profile">
        <Tabs.List>
          <Tabs.Tab value="profile">{t("users.detail.profile")}</Tabs.Tab>
          <Tabs.Tab value="contact">{t("users.detail.contact")}</Tabs.Tab>
          <Tabs.Tab value="status">{t("users.detail.status")}</Tabs.Tab>
        </Tabs.List>

        <Tabs.Panel value="profile" pt="md">
          <div className={classes.detailGrid}>
            <DetailField
              label={t("users.form.fullName")}
              value={user.fullName}
            />
            <DetailField label={t("users.form.email")} value={user.email} />
            <DetailField
              label={t("users.form.phoneNumber")}
              value={user.phoneNumber}
            />
            <DetailField label={t("users.form.age")} value={String(user.age)} />
            <DetailField
              label={t("users.form.gender")}
              value={t(
                user.gender === "female"
                  ? "users.form.genderFemale"
                  : "users.form.genderMale",
              )}
            />
          </div>
        </Tabs.Panel>

        <Tabs.Panel value="contact" pt="md">
          <div className={classes.detailGrid}>
            <DetailField
              label={t("users.form.emergencyContactName")}
              value={user.emergencyContactName}
            />
            <DetailField
              label={t("users.form.emergencyContactPhone")}
              value={user.emergencyContactPhone}
            />
          </div>
        </Tabs.Panel>

        <Tabs.Panel value="status" pt="md">
          <div className={classes.detailGrid}>
            <div className={classes.detailField}>
              <Text size="xs" c="dimmed" fw={600}>
                {t("users.detail.statusLabel")}
              </Text>
              <div>
                <UserStatusBadge status={user.status} />
              </div>
            </div>
            <DetailField
              label={t("users.detail.createdAt")}
              value={formatDate(user.createdAt, i18n.language)}
            />
            <DetailField
              label={t("users.detail.updatedAt")}
              value={formatDate(user.updatedAt, i18n.language)}
            />
          </div>
        </Tabs.Panel>
      </Tabs>
    </Stack>
  );
}
