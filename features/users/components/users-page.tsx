"use client";
import { ReportDownload } from "@/components/shared/report-download";
import { PageBanner, PageActions } from "@/components/shared/banner";
import { LoadingState } from "@/components/shared/loading-state";

import { DialogTitle } from "@/components/shared/dialog";
import dialogClasses from "@/components/shared/dialog.styles.module.css";
import { Button, Modal, Stack, Text, Title } from "@mantine/core";
import { useMediaQuery } from "@mantine/hooks";
import { UserPlus } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { ErrorState } from "@/components/shared/error-state";
import { APP_OVERLAY_PROPS } from "@/components/shared/overlay-props";
import { showToast } from "@/lib/notifications";
import type { UserDocument, UserProfile } from "@/lib/firebase/schemas";
import {
  useCreateUser,
  useDeleteUser,
  useUpdateUser,
  useUsers,
} from "../hooks/use-users";
import { filterDirectory } from "../filter-directory";
import type { UserFormOutput } from "../schemas/user-form";
import type { UserStatusFilter } from "../types";
import { DeleteUserModal } from "./delete-user-modal";
import { UserForm } from "./user-form";
import { UsersList } from "./users-list";
import classes from "./users-page.styles.module.css";
import { uiTokens } from "@/styles/theme";

import { downloadUsers, USERS_PER_PAGE } from "../directory-report";
type FormMode = "create" | "edit";

function PageHeader({
  onCreate,
  users = [],
  filters,
}: {
  onCreate: () => void;
  users?: UserDocument[];
  filters?: { search: string; status: UserStatusFilter };
}) {
  const { t, i18n } = useTranslation();

  return (
    <PageBanner location="users">
      <div>
        <Title order={1} size="h1">
          {t("users.title")}
        </Title>
        <Text className={classes.cMuted_mtXxs}>{t("users.description")}</Text>
      </div>
      <PageActions>
        <ReportDownload
          multiple={users.length > USERS_PER_PAGE}
          errorKey="users.exportError"
          onDownload={
            users.length
              ? (format, edition) =>
                  downloadUsers(
                    users,
                    format,
                    t,
                    i18n.language,
                    edition,
                    filters,
                  )
              : undefined
          }
        />
        <Button
          leftSection={
            <UserPlus size={uiTokens.icons.control} aria-hidden="true" />
          }
          onClick={onCreate}
        >
          {t("users.new")}
        </Button>
      </PageActions>
    </PageBanner>
  );
}

export function UsersPage() {
  const mobile = useMediaQuery("(width < 48em)");
  const { t } = useTranslation();
  const usersQuery = useUsers();
  const createUser = useCreateUser();
  const updateUser = useUpdateUser();
  const deleteUser = useDeleteUser();

  const [formMode, setFormMode] = useState<FormMode | null>(null);
  const [editTarget, setEditTarget] = useState<UserDocument | null>(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<UserStatusFilter>("all");
  const [deleteTarget, setDeleteTarget] = useState<UserDocument | null>(null);
  const [returnFocusToDeleteTrigger, setReturnFocusToDeleteTrigger] =
    useState(true);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const focusListAfterDeleteRef = useRef(false);

  const users = useMemo(() => usersQuery.data ?? [], [usersQuery.data]);

  const filteredUsers = useMemo(
    () => filterDirectory(users, search, statusFilter),
    [search, statusFilter, users],
  );

  useEffect(() => {
    if (deleteTarget === null && focusListAfterDeleteRef.current) {
      focusListAfterDeleteRef.current = false;
      searchInputRef.current?.focus();
    }
  }, [deleteTarget]);

  const openCreate = () => {
    setEditTarget(null);
    setFormMode("create");
  };

  const openEdit = (user: UserDocument) => {
    setEditTarget(user);
    setFormMode("edit");
  };

  const closeForm = () => {
    setFormMode(null);
    setEditTarget(null);
  };

  const openDelete = (user: UserDocument) => {
    setDeleteTarget(user);
    setReturnFocusToDeleteTrigger(true);
  };

  const closeDelete = () => {
    setDeleteTarget(null);
  };

  const handleSubmit = async (values: UserFormOutput) => {
    const profile: UserProfile = values;

    try {
      if (formMode === "create") {
        await createUser.mutateAsync(profile);
        showToast({
          tone: "success",
          titleKey: "users.toast.createdTitle",
          messageKey: "users.toast.createdMessage",
          values: { name: values.fullName },
        });
      } else if (editTarget) {
        await updateUser.mutateAsync({ uid: editTarget.uid, profile });
        showToast({
          tone: "success",
          titleKey: "users.toast.updatedTitle",
          messageKey: "users.toast.updatedMessage",
          values: { name: values.fullName },
        });
      }

      closeForm();
    } catch (error) {
      showToast({
        tone: "error",
        titleKey: "users.toast.errorTitle",
        messageKey:
          formMode === "create"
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
      focusListAfterDeleteRef.current = true;
      setReturnFocusToDeleteTrigger(false);
      if (formMode === "edit" && editTarget?.uid === deleteTarget.uid) {
        closeForm();
      }
      setDeleteTarget(null);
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
    return <LoadingState scope="module" label={t("common.loading")} />;
  }

  if (usersQuery.isError) {
    return (
      <Stack className={classes.gapLg}>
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
    <Stack className={classes.gapLg}>
      <PageHeader
        onCreate={openCreate}
        users={filteredUsers}
        filters={{ search, status: statusFilter }}
      />

      <UsersList
        users={filteredUsers}
        allUsers={users}
        search={search}
        onSearchChange={setSearch}
        statusFilter={statusFilter}
        onStatusFilterChange={setStatusFilter}
        onEdit={openEdit}
        onDelete={openDelete}
        onCreate={openCreate}
        searchInputRef={searchInputRef}
      />

      <Modal
        opened={formMode !== null}
        onClose={closeForm}
        classNames={dialogClasses}
        title={
          <DialogTitle kind={formMode === "edit" ? "edit" : "create"}>
            {formMode === "edit"
              ? t("users.form.editTitle")
              : t("users.form.createTitle")}
          </DialogTitle>
        }
        centered
        size="lg"
        fullScreen={mobile}
        closeOnEscape={deleteTarget === null}
        closeOnClickOutside={deleteTarget === null}
        overlayProps={APP_OVERLAY_PROPS}
        closeButtonProps={{ "aria-label": t("common.close") }}
      >
        {formMode === "create" ? (
          <UserForm
            key="create"
            isSubmitting={createUser.isPending}
            onSubmit={handleSubmit}
            onCancel={closeForm}
          />
        ) : editTarget ? (
          <UserForm
            key={editTarget.uid}
            user={editTarget}
            isSubmitting={updateUser.isPending}
            onSubmit={handleSubmit}
            onCancel={closeForm}
            onDelete={() => openDelete(editTarget)}
          />
        ) : null}
      </Modal>

      <DeleteUserModal
        user={deleteTarget}
        opened={Boolean(deleteTarget)}
        loading={deleteUser.isPending}
        returnFocus={returnFocusToDeleteTrigger}
        onClose={closeDelete}
        onConfirm={() => void confirmDelete()}
      />
    </Stack>
  );
}
