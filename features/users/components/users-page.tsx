"use client";

import {
  ActionIcon,
  Button,
  Drawer,
  Group,
  Paper,
  ScrollArea,
  Skeleton,
  Stack,
  Text,
  ThemeIcon,
  Title,
} from "@mantine/core";
import { useMediaQuery } from "@mantine/hooks";
import { Plus, Trash2, UserRound } from "lucide-react";
import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { ErrorState } from "@/components/shared/error-state";
import { showToast } from "@/lib/notifications";
import type { UserDocument, UserProfile } from "@/lib/firebase/schemas";
import {
  useCreateUser,
  useDeleteUser,
  useUpdateUser,
  useUsers,
} from "../hooks/use-users";
import type { UserFormOutput } from "../schemas/user-form";
import type { UserPaneMode, UserStatusFilter } from "../types";
import { DeleteUserModal } from "./delete-user-modal";
import { UserDetail } from "./user-detail";
import { UserForm } from "./user-form";
import { UsersList } from "./users-list";
import classes from "./users-page.module.css";

function SelectUserEmpty() {
  const { t } = useTranslation();

  return (
    <Stack align="center" justify="center" h="100%" gap="sm" p="xl">
      <ThemeIcon size={48} radius="xl" variant="light" color="accent">
        <UserRound size={24} aria-hidden="true" />
      </ThemeIcon>
      <Title order={2} size="h4">
        {t("users.select.title")}
      </Title>
      <Text c="dimmed" size="sm" ta="center" maw={360}>
        {t("users.select.description")}
      </Text>
    </Stack>
  );
}

function PageHeader({ onCreate }: { onCreate: () => void }) {
  const { t } = useTranslation();

  return (
    <Group justify="space-between" align="flex-start" gap="md" wrap="wrap">
      <div>
        <Text size="xs" c="dimmed" mb={4}>
          {t("nav.dashboard")} / {t("nav.users")}
        </Text>
        <Title order={1} size="h2">
          {t("users.title")}
        </Title>
        <Text c="dimmed" size="sm" mt={4}>
          {t("users.description")}
        </Text>
      </div>
      <Button
        leftSection={<Plus size={16} aria-hidden="true" />}
        onClick={onCreate}
      >
        {t("users.new")}
      </Button>
    </Group>
  );
}

function UsersSkeleton({ mobile }: { mobile: boolean }) {
  return (
    <div className={classes.workspace}>
      <Paper withBorder radius="lg" className={classes.listPane}>
        <div className={classes.skeletonList}>
          <Skeleton height={38} radius="md" />
          <Skeleton height={32} radius="md" />
          {[1, 2, 3, 4, 5].map((item) => (
            <Skeleton key={item} height={64} radius="md" />
          ))}
        </div>
      </Paper>
      {mobile ? null : (
        <Paper radius="lg" className={classes.detailPane}>
          <div className={classes.skeletonDetail}>
            <Skeleton height={64} width={64} circle />
            <Skeleton height={28} width="40%" />
            <Skeleton height={18} width="60%" />
            <Skeleton height={220} radius="md" />
          </div>
        </Paper>
      )}
    </div>
  );
}

export function UsersPage() {
  const { t } = useTranslation();
  const isMobile = useMediaQuery("(max-width: 62em)");
  const usersQuery = useUsers();
  const createUser = useCreateUser();
  const updateUser = useUpdateUser();
  const deleteUser = useDeleteUser();

  const [selectedUid, setSelectedUid] = useState<string | null>(null);
  const [mode, setMode] = useState<UserPaneMode>("view");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<UserStatusFilter>("all");
  const [mobileOpened, setMobileOpened] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<UserDocument | null>(null);

  const users = useMemo(() => usersQuery.data ?? [], [usersQuery.data]);
  const effectiveSelectedUid =
    selectedUid ??
    (!isMobile && mode !== "create" ? (users[0]?.uid ?? null) : null);
  const selected =
    users.find((user) => user.uid === effectiveSelectedUid) ?? null;

  const filteredUsers = useMemo(() => {
    const term = search.trim().toLocaleLowerCase();

    return users.filter((user) => {
      if (statusFilter !== "all" && user.status !== statusFilter) return false;
      if (!term) return true;

      return [user.fullName, user.email, user.phoneNumber].some((value) =>
        value.toLocaleLowerCase().includes(term),
      );
    });
  }, [search, statusFilter, users]);

  const openCreate = () => {
    setMode("create");
    setSelectedUid(null);
    if (isMobile) setMobileOpened(true);
  };

  const openUser = (user: UserDocument) => {
    setSelectedUid(user.uid);
    setMode(isMobile ? "edit" : "view");
    if (isMobile) setMobileOpened(true);
  };

  const openEdit = () => {
    setMode("edit");
    if (isMobile) setMobileOpened(true);
  };

  const closeForm = () => {
    setMode("view");
    setMobileOpened(false);
  };

  const handleSubmit = async (values: UserFormOutput) => {
    const profile: UserProfile = values;

    try {
      if (mode === "create") {
        const uid = await createUser.mutateAsync(profile);
        setSelectedUid(uid);
        showToast({
          tone: "success",
          titleKey: "users.toast.createdTitle",
          messageKey: "users.toast.createdMessage",
          values: { name: values.fullName },
        });
      } else if (selected) {
        await updateUser.mutateAsync({ uid: selected.uid, profile });
        showToast({
          tone: "success",
          titleKey: "users.toast.updatedTitle",
          messageKey: "users.toast.updatedMessage",
          values: { name: values.fullName },
        });
      }

      setMode("view");
      setMobileOpened(false);
    } catch (error) {
      showToast({
        tone: "error",
        titleKey: "users.toast.errorTitle",
        messageKey:
          mode === "create"
            ? "users.toast.createError"
            : "users.toast.updateError",
      });
      throw error;
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;

    const name = deleteTarget.fullName;

    try {
      await deleteUser.mutateAsync(deleteTarget.uid);
      setDeleteTarget(null);
      setSelectedUid(null);
      setMode("view");
      setMobileOpened(false);
      showToast({
        tone: "success",
        titleKey: "users.toast.deletedTitle",
        messageKey: "users.toast.deletedMessage",
        values: { name },
      });
    } catch {
      showToast({
        tone: "error",
        titleKey: "users.toast.errorTitle",
        messageKey: "users.toast.deleteError",
      });
    }
  };

  if (usersQuery.isPending) {
    return (
      <Stack gap="lg">
        <PageHeader onCreate={openCreate} />
        <UsersSkeleton mobile={isMobile} />
      </Stack>
    );
  }

  if (usersQuery.isError) {
    return (
      <Stack gap="lg">
        <PageHeader onCreate={openCreate} />
        <ErrorState
          title={t("users.errors.load")}
          description={t("users.errors.loadDescription")}
          retryLabel={t("common.retry")}
          onRetry={() => void usersQuery.refetch()}
        />
      </Stack>
    );
  }

  return (
    <Stack gap="lg">
      <PageHeader onCreate={openCreate} />

      {isMobile ? (
        <UsersList
          users={filteredUsers}
          total={users.length}
          selectedUid={effectiveSelectedUid}
          search={search}
          onSearchChange={setSearch}
          statusFilter={statusFilter}
          onStatusFilterChange={setStatusFilter}
          onSelect={openUser}
          onCreate={openCreate}
        />
      ) : mode === "create" ? (
        <div className={classes.createPane}>
          <div className={classes.formPane}>
            <UserForm
              key="create"
              title={t("users.form.createTitle")}
              isSubmitting={createUser.isPending}
              onSubmit={handleSubmit}
              onCancel={closeForm}
            />
          </div>
        </div>
      ) : users.length === 0 ? (
        <div className={classes.emptyWorkspace}>
          <UsersList
            users={filteredUsers}
            total={users.length}
            selectedUid={effectiveSelectedUid}
            search={search}
            onSearchChange={setSearch}
            statusFilter={statusFilter}
            onStatusFilterChange={setStatusFilter}
            onSelect={openUser}
            onCreate={openCreate}
            className={classes.emptyListPane}
          />
        </div>
      ) : (
        <div className={classes.workspace}>
          <UsersList
            users={filteredUsers}
            total={users.length}
            selectedUid={effectiveSelectedUid}
            search={search}
            onSearchChange={setSearch}
            statusFilter={statusFilter}
            onStatusFilterChange={setStatusFilter}
            onSelect={openUser}
            onCreate={openCreate}
            showEmptyState={false}
          />
          <Paper radius="lg" className={classes.detailPane}>
            {selected ? (
              mode === "edit" ? (
                <div className={classes.formPane}>
                  <UserForm
                    key={selected.uid}
                    user={selected}
                    title={t("users.form.editTitle")}
                    isSubmitting={updateUser.isPending}
                    onSubmit={handleSubmit}
                    onCancel={closeForm}
                  />
                </div>
              ) : (
                <UserDetail
                  user={selected}
                  onEdit={openEdit}
                  onDelete={() => setDeleteTarget(selected)}
                />
              )
            ) : (
              <SelectUserEmpty />
            )}
          </Paper>
        </div>
      )}

      <Drawer
        opened={mobileOpened}
        onClose={closeForm}
        position="bottom"
        size="92%"
        padding="md"
        title={
          <Group gap="xs" wrap="nowrap">
            <Text fw={600} size="sm">
              {mode === "create"
                ? t("users.form.createTitle")
                : t("users.form.editTitle")}
            </Text>
            {mode === "edit" && selected ? (
              <ActionIcon
                color="red"
                variant="subtle"
                aria-label={t("users.detail.delete")}
                onClick={() => setDeleteTarget(selected)}
              >
                <Trash2 size={18} aria-hidden="true" />
              </ActionIcon>
            ) : null}
          </Group>
        }
        closeButtonProps={{ "aria-label": t("common.close") }}
        classNames={{ body: classes.drawerBody }}
      >
        <ScrollArea h="100%" type="auto" offsetScrollbars>
          {mode === "create" ? (
            <UserForm
              key="create"
              isSubmitting={createUser.isPending}
              onSubmit={handleSubmit}
              onCancel={closeForm}
            />
          ) : selected ? (
            <UserForm
              key={selected.uid}
              user={selected}
              isSubmitting={updateUser.isPending}
              onSubmit={handleSubmit}
              onCancel={closeForm}
            />
          ) : null}
        </ScrollArea>
      </Drawer>

      <DeleteUserModal
        user={deleteTarget}
        opened={Boolean(deleteTarget)}
        loading={deleteUser.isPending}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => void confirmDelete()}
      />
    </Stack>
  );
}
