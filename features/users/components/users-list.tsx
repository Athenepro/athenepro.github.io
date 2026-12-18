import {
  Button,
  Modal,
  Text,
  TextInput,
  Title,
  UnstyledButton,
  VisuallyHidden,
} from "@mantine/core";
import { useMediaQuery } from "@mantine/hooks";
import { ChevronRight, Plus, Search, Users } from "lucide-react";
import { useRef, useState, type Ref } from "react";
import { useTranslation } from "react-i18next";
import { APP_OVERLAY_PROPS } from "@/components/shared/overlay-props";
import type { UserDocument } from "@/lib/firebase/schemas";
import type { UserStatusFilter } from "../types";
import {
  DirectoryStatus,
  DirectoryAvatar,
  UserDirectoryProfile,
} from "./user-directory-profile";
import classes from "./users-list.styles.module.css";
import { uiTokens } from "@/styles/theme";

type UsersListProps = {
  users: UserDocument[];
  allUsers: UserDocument[];
  search: string;
  onSearchChange: (value: string) => void;
  statusFilter: UserStatusFilter;
  onStatusFilterChange: (value: UserStatusFilter) => void;
  onEdit: (user: UserDocument) => void;
  onDelete: (user: UserDocument) => void;
  onCreate: () => void;
  searchInputRef?: Ref<HTMLInputElement>;
};

export function DirectoryControls({
  allUsers,
  search,
  onSearchChange,
  statusFilter,
  onStatusFilterChange,
  searchInputRef,
}: Pick<
  UsersListProps,
  | "allUsers"
  | "search"
  | "onSearchChange"
  | "statusFilter"
  | "onStatusFilterChange"
  | "searchInputRef"
>) {
  const { t } = useTranslation();
  const total = allUsers.length;
  const active = allUsers.filter((user) => user.status === "active").length;
  const counts = { all: total, active, inactive: total - active };
  return (
    <div className={classes.controls}>
      <TextInput
        ref={searchInputRef}
        value={search}
        onChange={(event) => onSearchChange(event.currentTarget.value)}
        placeholder={t("users.searchHint")}
        aria-label={t("users.search")}
        leftSection={<Search size={uiTokens.icons.action} aria-hidden="true" />}
        size="md"
        radius="md"
        className={classes.search}
      />
      <div
        className={classes.filters}
        role="group"
        aria-label={t("users.filterLabel")}
      >
        {(["all", "active", "inactive"] as const).map((value) => (
          <UnstyledButton
            key={value}
            className={classes.filter}
            aria-pressed={statusFilter === value}
            onClick={() => onStatusFilterChange(value)}
          >
            {t(`users.filters.${value}`)} · {counts[value]}
          </UnstyledButton>
        ))}
      </div>
    </div>
  );
}

export function UsersList({
  users,
  allUsers,
  search,
  onSearchChange,
  statusFilter,
  onStatusFilterChange,
  onEdit,
  onDelete,
  onCreate,
  searchInputRef,
}: UsersListProps) {
  const { t } = useTranslation();
  const mobile = useMediaQuery("(width < 48em)");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selectedRow = useRef<HTMLButtonElement>(null);
  const [showProfile, setShowProfile] = useState(false);
  const selected = users.find((user) => user.uid === selectedId) ?? users[0];
  const total = allUsers.length;
  function leaveProfile() {
    // Keep the next modal's return target mounted after the mobile profile closes.
    if (mobile) selectedRow.current?.focus({ preventScroll: true });
    setShowProfile(false);
  }

  const profile = selected && (
    <UserDirectoryProfile
      user={selected}
      onEdit={() => {
        leaveProfile();
        onEdit(selected);
      }}
      onDelete={() => {
        leaveProfile();
        onDelete(selected);
      }}
    />
  );
  return (
    <div className={classes.directory}>
      <DirectoryControls
        allUsers={allUsers}
        search={search}
        onSearchChange={onSearchChange}
        statusFilter={statusFilter}
        onStatusFilterChange={onStatusFilterChange}
        searchInputRef={searchInputRef}
      />
      {!total ? (
        <div className={classes.empty}>
          <Users size={uiTokens.icons.empty} aria-hidden="true" />
          <Title order={2} size="h3">
            {t("users.empty.title")}
          </Title>
          <Text>{t("users.empty.description")}</Text>
          <Button
            leftSection={
              <Plus size={uiTokens.icons.control} aria-hidden="true" />
            }
            onClick={onCreate}
          >
            {t("users.empty.action")}
          </Button>
        </div>
      ) : (
        <div className={classes.columns}>
          <div className={classes.results}>
            <Text size="sm" className={classes.count} role="status">
              {users.length
                ? t("users.visibleCount", { shown: users.length, total })
                : t("users.noMatches")}
            </Text>
            <ul className={classes.list}>
              {users.map((user) => (
                <li key={user.uid}>
                  <UnstyledButton
                    ref={user.uid === selected?.uid ? selectedRow : undefined}
                    className={classes.row}
                    aria-pressed={
                      mobile ? undefined : selected?.uid === user.uid
                    }
                    aria-haspopup={mobile ? "dialog" : undefined}
                    onClick={() => {
                      setSelectedId(user.uid);
                      setShowProfile(Boolean(mobile));
                    }}
                  >
                    <DirectoryAvatar user={user} />
                    <span className={classes.person}>
                      <b>{user.fullName}</b>
                      <span className={classes.muted}>{user.phoneNumber}</span>
                      <VisuallyHidden>{user.email}</VisuallyHidden>
                    </span>
                    <DirectoryStatus user={user} />
                    <ChevronRight
                      className={classes.arrow}
                      size={uiTokens.icons.action}
                      aria-hidden="true"
                    />
                  </UnstyledButton>
                </li>
              ))}
            </ul>
          </div>
          {mobile ? (
            <Modal
              opened={showProfile && selected?.uid === selectedId}
              onClose={() => setShowProfile(false)}
              title={t("users.profile")}
              centered
              overlayProps={APP_OVERLAY_PROPS}
              closeButtonProps={{ "aria-label": t("common.close") }}
            >
              {profile}
            </Modal>
          ) : selected ? (
            <section className={classes.detail} aria-label={t("users.profile")}>
              {profile}
            </section>
          ) : null}
        </div>
      )}
    </div>
  );
}
