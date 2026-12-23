import { PageControls } from "@/components/shared/page-controls";
import { DialogTitle } from "@/components/shared/dialog";
import dialogClasses from "@/components/shared/dialog.styles.module.css";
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
import { Plus, Search, Users } from "lucide-react";
import { useRef, useState, type ReactNode, type Ref } from "react";
import { useTranslation } from "react-i18next";
import { APP_OVERLAY_PROPS } from "@/components/shared/overlay-props";
import { formatPhone } from "../phone";
import type { UserDocument } from "@/lib/firebase/schemas";
import type { UserStatusFilter } from "../types";
import {
  DirectoryStatus,
  DirectoryAvatar,
  UserDirectoryProfile,
} from "./user-directory-profile";
import classes from "./users-list.styles.module.css";
import { uiTokens } from "@/styles/theme";

const PAGE_SIZE = 6;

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

export function useDirectoryPage(users: UserDocument[]) {
  const [pageRequest, setPageRequest] = useState(1);
  const pages = Math.max(1, Math.ceil(users.length / PAGE_SIZE));
  const page = Math.min(pageRequest, pages);
  const start = (page - 1) * PAGE_SIZE;
  const rows = users.slice(start, start + PAGE_SIZE);
  return {
    rows,
    page,
    pages,
    start,
    count: users.length,
    setPage: setPageRequest,
    pageForIndex: (index: number) => Math.floor(index / PAGE_SIZE) + 1,
  };
}

export function DirectoryResults({
  pagination,
  onPageChange = pagination.setPage,
  total,
  selectedId,
  selectedRow,
  summary,
  opensDialog = false,
  onSelect,
}: {
  pagination: ReturnType<typeof useDirectoryPage>;
  onPageChange?: (page: number) => void;
  total: number;
  selectedId?: string;
  selectedRow?: Ref<HTMLButtonElement>;
  summary?: (user: UserDocument) => ReactNode;
  opensDialog?: boolean;
  onSelect: (user: UserDocument) => void;
}) {
  const { t } = useTranslation();
  const { rows, page, pages, start, count } = pagination;
  return (
    <div className={classes.results}>
      <div className={classes.resultHead}>
        <Text
          size="sm"
          className={classes.count}
          role="status"
          aria-label={t("users.title")}
        >
          {count
            ? t("users.visibleCount", {
                shown:
                  pages > 1 && rows.length > 1
                    ? `${start + 1}–${start + rows.length}`
                    : count,
                total: pages > 1 ? count : total,
              })
            : t("users.noMatches")}
        </Text>
        {count > 0 && (
          <PageControls
            label={t("users.title")}
            page={page}
            pages={pages}
            onPageChange={onPageChange}
          />
        )}
      </div>
      <ul className={classes.list} aria-label={t("users.title")}>
        {rows.map((user) => (
          <li key={user.uid}>
            <UnstyledButton
              ref={user.uid === selectedId ? selectedRow : undefined}
              className={classes.row}
              aria-pressed={opensDialog ? undefined : selectedId === user.uid}
              aria-haspopup={opensDialog ? "dialog" : undefined}
              onClick={() => onSelect(user)}
            >
              <DirectoryAvatar user={user} />
              <span className={classes.person}>
                <b>{user.fullName}</b>
                <span className={classes.muted}>
                  {formatPhone(user.phoneNumber)}
                </span>
                {summary?.(user)}
                <VisuallyHidden>{user.email}</VisuallyHidden>
              </span>
              <DirectoryStatus user={user} />
            </UnstyledButton>
          </li>
        ))}
      </ul>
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
  const selectedRowRef = useRef<HTMLButtonElement>(null);
  const [showProfile, setShowProfile] = useState(false);
  const pagination = useDirectoryPage(users);
  const { rows, setPage } = pagination;
  const selected = rows.find((user) => user.uid === selectedId) ?? rows[0];
  const total = allUsers.length;
  function leaveProfile() {
    // Keep the next modal's return target mounted after the mobile profile closes.
    if (mobile) selectedRowRef.current?.focus({ preventScroll: true });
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
        onSearchChange={(value) => {
          setPage(1);
          onSearchChange(value);
        }}
        statusFilter={statusFilter}
        onStatusFilterChange={(value) => {
          setPage(1);
          onStatusFilterChange(value);
        }}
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
          <DirectoryResults
            pagination={pagination}
            total={total}
            selectedId={selected?.uid}
            selectedRow={selectedRowRef}
            opensDialog={Boolean(mobile)}
            onSelect={(user) => {
              setSelectedId(user.uid);
              setShowProfile(Boolean(mobile));
            }}
          />
          {mobile ? (
            <Modal
              opened={showProfile && selected?.uid === selectedId}
              onClose={() => setShowProfile(false)}
              classNames={dialogClasses}
              title={
                <DialogTitle kind="profile">{t("users.profile")}</DialogTitle>
              }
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
