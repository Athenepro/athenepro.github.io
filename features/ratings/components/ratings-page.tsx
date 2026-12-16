"use client";

import {
  Button,
  Select,
  Skeleton,
  Stack,
  Text,
  ThemeIcon,
  Title,
} from "@mantine/core";
import { Plus, Star, Users } from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { ErrorState } from "@/components/shared/error-state";
import { showToast } from "@/lib/notifications";
import type { Test, UserDocument } from "@/lib/firebase/schemas";
import { UserAvatar } from "@/features/users/components/user-avatar";
import { UserStatusBadge } from "@/features/users/components/user-status-badge";
import type { RatingImageUploads } from "../api/ratings";
import { DeleteRatingModal } from "./delete-rating-modal";
import { RatingDetailModal } from "./rating-detail-modal";
import { RatingWizardModal } from "./rating-wizard-modal";
import { RatingsList } from "./ratings-list";
import {
  useCreateRating,
  useDeleteRating,
  useRatings,
  useUpdateRating,
} from "../hooks/use-ratings";
import { useUsers } from "@/features/users/hooks/use-users";
import type { RatingData } from "../schemas/rating-form";
import classes from "./ratings-page.styles.module.css";

type WizardConfig = {
  key: number;
  mode: "create" | "edit";
  owner: UserDocument;
  rating: Test | null;
};

function PageHeader({
  disabled,
  onCreate,
}: {
  disabled: boolean;
  onCreate: () => void;
}) {
  const { t } = useTranslation();

  return (
    <div className={classes.pageHeader}>
      <div className={classes.pageHeaderText}>
        <Text size="xs" className={classes.breadcrumb} mb={4}>
          {t("nav.ratings")}
        </Text>
        <Title order={1} size="h2">
          {t("ratings.title")}
        </Title>
        <Text c="dimmed" size="sm" mt={4}>
          {t("ratings.description")}
        </Text>
      </div>
      <Button
        leftSection={<Plus size={16} aria-hidden="true" />}
        onClick={onCreate}
        disabled={disabled}
      >
        {t("ratings.new")}
      </Button>
    </div>
  );
}

function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon: ReactNode;
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <Stack
      align="center"
      justify="center"
      gap="sm"
      className={classes.emptyState}
    >
      <ThemeIcon size={56} radius="xl" variant="light" color="accent">
        {icon}
      </ThemeIcon>
      <Title order={2} size="h3" ta="center">
        {title}
      </Title>
      <Text
        c="dimmed"
        size="sm"
        ta="center"
        className={classes.emptyDescription}
      >
        {description}
      </Text>
      {action}
    </Stack>
  );
}

function ListSkeleton() {
  return (
    <div className={classes.listSkeleton} aria-hidden="true">
      {[1, 2, 3, 4].map((item) => (
        <Skeleton key={item} height={64} radius="md" />
      ))}
    </div>
  );
}

function PageSkeleton() {
  return (
    <div className={classes.skeletonPane} aria-hidden="true">
      <div className={classes.controlsRow}>
        <div className={classes.userSelect}>
          <Skeleton height={56} radius="md" />
        </div>
      </div>
      <div className={classes.listSkeleton}>
        {[1, 2, 3, 4, 5].map((item) => (
          <Skeleton key={item} height={64} radius="md" />
        ))}
      </div>
    </div>
  );
}

export function RatingsPage() {
  const { t } = useTranslation();
  const usersQuery = useUsers();

  const [selectedUid, setSelectedUid] = useState<string | null>(null);
  const [detailTarget, setDetailTarget] = useState<Test | null>(null);
  const [detailReturnFocus, setDetailReturnFocus] = useState(true);
  const [wizard, setWizard] = useState<WizardConfig | null>(null);
  const [wizardOpened, setWizardOpened] = useState(false);
  const [wizardReturnFocus, setWizardReturnFocus] = useState(true);
  const [deleteTarget, setDeleteTarget] = useState<Test | null>(null);
  const [returnFocusToDeleteTrigger, setReturnFocusToDeleteTrigger] =
    useState(true);
  const listRegionRef = useRef<HTMLDivElement>(null);
  const focusListAfterDeleteRef = useRef(false);
  const focusListAfterWizardRef = useRef(false);
  const wizardKeyRef = useRef(0);

  const users = useMemo(() => usersQuery.data ?? [], [usersQuery.data]);
  const selectedUser = useMemo(
    () => users.find((user) => user.uid === selectedUid) ?? null,
    [selectedUid, users],
  );
  const ratingsQuery = useRatings(selectedUser?.uid ?? null);
  const activeOwnerUid = wizard?.owner.uid ?? selectedUser?.uid ?? null;
  const createRating = useCreateRating(activeOwnerUid);
  const updateRating = useUpdateRating(activeOwnerUid);
  const deleteRating = useDeleteRating(activeOwnerUid);

  const ratings = useMemo(() => ratingsQuery.data ?? [], [ratingsQuery.data]);

  const userOptions = useMemo(
    () => users.map((user) => ({ value: user.uid, label: user.fullName })),
    [users],
  );

  useEffect(() => {
    if (deleteTarget !== null || !focusListAfterDeleteRef.current) return;
    focusListAfterDeleteRef.current = false;
    listRegionRef.current?.focus();
  }, [deleteTarget]);

  useEffect(() => {
    if (wizardOpened || !focusListAfterWizardRef.current) return;
    focusListAfterWizardRef.current = false;
    listRegionRef.current?.focus();
  }, [wizardOpened]);

  const openDetail = (rating: Test) => {
    setDetailReturnFocus(true);
    setDetailTarget(rating);
  };

  const closeDetail = () => {
    setDetailTarget(null);
  };

  const openCreate = () => {
    if (!selectedUser) return;
    wizardKeyRef.current += 1;
    setWizardReturnFocus(true);
    setWizard({
      key: wizardKeyRef.current,
      mode: "create",
      owner: selectedUser,
      rating: null,
    });
    setWizardOpened(true);
  };

  const editRatingFromDetail = () => {
    if (!selectedUser || !detailTarget) return;
    const rating = detailTarget;
    setDetailReturnFocus(false);
    setDetailTarget(null);
    wizardKeyRef.current += 1;
    setWizardReturnFocus(false);
    focusListAfterWizardRef.current = true;
    setWizard({
      key: wizardKeyRef.current,
      mode: "edit",
      owner: selectedUser,
      rating,
    });
    setWizardOpened(true);
  };

  const closeWizard = () => {
    if (deleteTarget) return;
    setWizardOpened(false);
  };

  const openDelete = () => {
    if (!wizard || wizard.mode !== "edit" || !wizard.rating) return;
    setReturnFocusToDeleteTrigger(true);
    setDeleteTarget(wizard.rating);
  };

  const closeDelete = () => {
    setDeleteTarget(null);
  };

  const handleWizardSubmit = async (
    data: RatingData,
    uploads: RatingImageUploads,
  ) => {
    if (!wizard) return;
    const { mode, owner, rating } = wizard;

    try {
      if (mode === "create") {
        await createRating.mutateAsync({ data, uploads });
        showToast({
          tone: "success",
          titleKey: "ratings.toast.createdTitle",
          messageKey: "ratings.toast.createdMessage",
          values: { name: owner.fullName },
        });
      } else if (rating) {
        await updateRating.mutateAsync({
          testId: rating.testId,
          data,
          uploads,
        });
        showToast({
          tone: "success",
          titleKey: "ratings.toast.updatedTitle",
          messageKey: "ratings.toast.updatedMessage",
          values: { name: owner.fullName },
        });
      }
      setWizardOpened(false);
    } catch (error) {
      showToast({
        tone: "error",
        titleKey: "ratings.toast.errorTitle",
        messageKey:
          mode === "create"
            ? "ratings.toast.createError"
            : "ratings.toast.updateError",
      });
      throw error;
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    const owner = wizard?.owner ?? selectedUser;

    try {
      await deleteRating.mutateAsync(deleteTarget.testId);
      focusListAfterDeleteRef.current = true;
      setReturnFocusToDeleteTrigger(false);
      setDeleteTarget(null);
      setWizardReturnFocus(false);
      setWizardOpened(false);
      showToast({
        tone: "success",
        titleKey: "ratings.toast.deletedTitle",
        messageKey: "ratings.toast.deletedMessage",
        values: { name: owner?.fullName ?? "" },
      });
    } catch {
      showToast({
        tone: "error",
        titleKey: "ratings.toast.errorTitle",
        messageKey: "ratings.toast.deleteError",
      });
    }
  };

  const handleUserChange = (value: string | null) => {
    setSelectedUid(value);
    setDetailTarget(null);
  };

  if (usersQuery.isPending) {
    return (
      <Stack gap="lg">
        <PageHeader disabled onCreate={openCreate} />
        <PageSkeleton />
      </Stack>
    );
  }

  if (usersQuery.isError) {
    return (
      <Stack gap="lg">
        <PageHeader disabled onCreate={openCreate} />
        <ErrorState
          title={t("users.errors.load")}
          description={t("users.errors.loadDescription")}
          retryLabel={t("common.retry")}
          onRetry={() => void usersQuery.refetch()}
        />
      </Stack>
    );
  }

  if (users.length === 0) {
    return (
      <Stack gap="lg">
        <PageHeader disabled onCreate={openCreate} />
        <EmptyState
          icon={<Users size={28} aria-hidden="true" />}
          title={t("ratings.noUsersTitle")}
          description={t("ratings.noUsersDescription")}
          action={
            <Button
              component={Link}
              href="/users"
              leftSection={<Users size={16} aria-hidden="true" />}
            >
              {t("ratings.goToUsers")}
            </Button>
          }
        />
      </Stack>
    );
  }

  return (
    <Stack gap="lg">
      <PageHeader disabled={!selectedUser} onCreate={openCreate} />

      <div
        ref={listRegionRef}
        tabIndex={-1}
        className={classes.workspace}
        role="region"
        aria-label={t("nav.ratings")}
        aria-busy={Boolean(selectedUser && ratingsQuery.isPending)}
      >
        <div className={classes.controlsRow}>
          <Select
            label={t("ratings.userLabel")}
            placeholder={t("ratings.selectUserPlaceholder")}
            data={userOptions}
            value={selectedUser?.uid ?? null}
            onChange={handleUserChange}
            searchable
            clearable
            clearButtonProps={{ "aria-label": t("common.clear") }}
            nothingFoundMessage={t("users.noMatches")}
            className={classes.userSelect}
          />
        </div>

        {!selectedUser ? (
          <>
            <Text size="xs" c="dimmed" className={classes.selectorHint}>
              {t("ratings.selectUserHint")}
            </Text>
            <EmptyState
              icon={<Users size={28} aria-hidden="true" />}
              title={t("ratings.selectEmptyTitle")}
              description={t("ratings.selectEmptyDescription")}
            />
          </>
        ) : (
          <>
            <div className={classes.selectedUser}>
              <UserAvatar fullName={selectedUser.fullName} size={38} />
              <Text fw={600} size="sm">
                {selectedUser.fullName}
              </Text>
              <UserStatusBadge status={selectedUser.status} />
              <Text size="xs" c="dimmed">
                {selectedUser.email}
              </Text>
            </div>

            {ratingsQuery.isPending ? (
              <ListSkeleton />
            ) : ratingsQuery.isError ? (
              <ErrorState
                title={t("ratings.errors.load")}
                description={t("ratings.errors.loadDescription")}
                retryLabel={t("common.retry")}
                onRetry={() => void ratingsQuery.refetch()}
              />
            ) : (
              <>
                <Text size="xs" c="dimmed" className={classes.countLine}>
                  {t("ratings.count", { count: ratings.length })}
                </Text>
                {ratings.length === 0 ? (
                  <EmptyState
                    icon={<Star size={28} aria-hidden="true" />}
                    title={t("ratings.emptyTitle")}
                    description={t("ratings.emptyDescription")}
                    action={
                      <Button
                        leftSection={<Plus size={16} aria-hidden="true" />}
                        onClick={openCreate}
                      >
                        {t("ratings.createFirst")}
                      </Button>
                    }
                  />
                ) : (
                  <RatingsList ratings={ratings} onSelect={openDetail} />
                )}
              </>
            )}
          </>
        )}
      </div>

      {selectedUser ? (
        <RatingDetailModal
          opened={detailTarget !== null}
          owner={selectedUser}
          rating={detailTarget}
          returnFocus={detailReturnFocus}
          onClose={closeDetail}
          onEdit={editRatingFromDetail}
        />
      ) : null}

      {wizard ? (
        <RatingWizardModal
          key={wizard.key}
          opened={wizardOpened}
          mode={wizard.mode}
          owner={wizard.owner}
          rating={wizard.rating}
          loading={
            wizard.mode === "create"
              ? createRating.isPending
              : updateRating.isPending
          }
          locked={deleteTarget !== null}
          returnFocus={wizardReturnFocus}
          onCancel={closeWizard}
          onDelete={wizard.mode === "edit" ? openDelete : undefined}
          onSubmit={handleWizardSubmit}
        />
      ) : null}

      <DeleteRatingModal
        rating={deleteTarget}
        owner={wizard?.owner ?? selectedUser}
        opened={deleteTarget !== null}
        loading={deleteRating.isPending}
        returnFocus={returnFocusToDeleteTrigger}
        onClose={closeDelete}
        onConfirm={() => void confirmDelete()}
      />
    </Stack>
  );
}
