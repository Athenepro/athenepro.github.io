"use client";

import {
  Button,
  Loader,
  UnstyledButton,
  Skeleton,
  Stack,
  Text,
  ThemeIcon,
  Title,
} from "@mantine/core";
import { useMediaQuery } from "@mantine/hooks";
import {
  ArrowLeftRight,
  ChevronRight,
  GitCompareArrows,
  HeartPulse,
  Plus,
  Users,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { ErrorState } from "@/components/shared/error-state";
import { showToast } from "@/lib/notifications";
import type { Test, UserDocument } from "@/lib/firebase/schemas";
import {
  DirectoryAvatar,
  DirectoryControls,
  filterDirectory,
  type UserStatusFilter,
  UserStatusBadge,
  useUsers,
} from "@/features/users/public";
import type { RatingImageUploads } from "../api/ratings";
import { compareRatingChronology } from "../comparison";
import { formatRatingDate } from "../format";
import { isRatingComplete } from "../metrics";
import { uiTokens } from "@/styles/theme";
import { DeleteRatingModal } from "./delete-rating-modal";
import { RatingComparisonModal } from "./rating-comparison-modal";
import { RatingDetailModal } from "./rating-detail-modal";
import { RatingWizardModal } from "./rating-wizard-modal";
import { RatingSummary } from "./rating-summary";
import { RatingsList } from "./ratings-list";
import {
  useCreateRating,
  useDeleteRating,
  useRatings,
  useUpdateRating,
} from "../hooks/use-ratings";
import type { RatingData } from "../schemas/rating-form";
import classes from "./ratings-page.styles.module.css";

type WizardConfig = {
  key: number;
  mode: "create" | "edit";
  owner: UserDocument;
  rating: Test | null;
};

function PageHeader({
  directory,
  onCreate,
}: {
  directory: boolean;
  onCreate: () => void;
}) {
  const { t } = useTranslation();

  return (
    <div className={classes.pageHeader} data-directory={directory}>
      <div className={classes.pageHeaderText}>
        <Title order={1} size="h2">
          {t("ratings.title")}
        </Title>
        <Text size="sm" className={classes.cMuted_mtXxs}>
          {t(
            directory
              ? "ratings.selectEmptyDescription"
              : "ratings.description",
          )}
        </Text>
      </div>
      {!directory && (
        <Button
          leftSection={
            <Plus size={uiTokens.icons.control} aria-hidden="true" />
          }
          onClick={onCreate}
        >
          {t("ratings.new")}
        </Button>
      )}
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

      className={[classes.emptyState, classes.gapSm].join(" ")}
    >
      <ThemeIcon
        size={uiTokens.iconTiles.empty}
        radius="xl"
        variant="light"
        color="accent"
      >
        {icon}
      </ThemeIcon>
      <Title order={2} size="h3" className={classes.taCenter}>
        {title}
      </Title>
      <Text
        size="sm"

        className={[classes.emptyDescription, classes.cMuted_taCenter].join(
          " ",
        )}
      >
        {description}
      </Text>
      {action}
    </Stack>
  );
}

function LoadingStatus({ label }: { label: string }) {
  return (
    <div className={classes.loadingStatus} role="status" aria-live="polite">
      <Loader size={uiTokens.icons.detail} color="accent" aria-hidden="true" />
      <Text size="xs" className={classes.cMuted}>
        {label}
      </Text>
    </div>
  );
}

function SkeletonListRows({ count }: { count: number }) {
  return (
    <div className={classes.listSkeleton} aria-hidden="true">
      {Array.from({ length: count }, (_, index) => (
        <div key={index} className={classes.skeletonRow}>
          <div className={classes.skeletonDate}>
            <Skeleton height={14} width="80%" radius="sm" />
            <Skeleton height={10} width="58%" radius="sm" />
          </div>
          <div className={classes.skeletonMain}>
            <Skeleton height={14} width="30%" radius="sm" />
            <div className={classes.skeletonChips}>
              <Skeleton height={20} width={64} radius="sm" />
              <Skeleton height={20} width={78} radius="sm" />
              <Skeleton height={20} width={58} radius="sm" />
            </div>
            <Skeleton height={20} width={84} radius="sm" />
          </div>
          <div className={classes.skeletonChevron}>
            <Skeleton height={16} width={16} radius="xl" />
          </div>
        </div>
      ))}
    </div>
  );
}

function ListSkeleton({ label }: { label: string }) {
  return (
    <div className={classes.loadingRegion}>
      <LoadingStatus label={label} />
      <SkeletonListRows count={4} />
    </div>
  );
}

function PageSkeleton({ label }: { label: string }) {
  return (
    <div className={classes.skeletonPane}>
      <LoadingStatus label={label} />
      <div className={classes.controlsRow}>
        <div className={classes.userSelect}>
          <Skeleton height={64} radius="md" />
        </div>
      </div>
      <SkeletonListRows count={4} />
    </div>
  );
}

export function RatingsPage() {
  const { t, i18n } = useTranslation();
  const usersQuery = useUsers();

  const [selectedUid, setSelectedUid] = useState<string | null>(null);
  const [detailTarget, setDetailTarget] = useState<Test | null>(null);
  const [detailReturnFocus, setDetailReturnFocus] = useState(true);
  const [compareMode, setCompareMode] = useState(false);
  const [compareSelectedIds, setCompareSelectedIds] = useState<string[]>([]);
  const [comparePair, setComparePair] = useState<{
    baseId: string;
    followId: string;
  } | null>(null);
  const [compareOpened, setCompareOpened] = useState(false);
  const [compareSwapped, setCompareSwapped] = useState(false);
  const [compareReturnFocus, setCompareReturnFocus] = useState(true);
  const [wizard, setWizard] = useState<WizardConfig | null>(null);
  const [wizardOpened, setWizardOpened] = useState(false);
  const [wizardReturnFocus, setWizardReturnFocus] = useState(true);
  const [deleteTarget, setDeleteTarget] = useState<Test | null>(null);
  const [returnFocusToDeleteTrigger, setReturnFocusToDeleteTrigger] =
    useState(true);
  const listRegionRef = useRef<HTMLDivElement>(null);
  const focusListAfterDeleteRef = useRef(false);
  const focusListAfterWizardRef = useRef(false);
  const focusListAfterCompareRef = useRef(false);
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
  const mobile = useMediaQuery("(width < 48em)");
  const [activeId, setActiveId] = useState<string | null>(null);
  const current = ratings.find((r) => r.testId === activeId) ?? ratings[0];
  const selectedForCompare = useMemo(() => {
    const selected = new Set(compareSelectedIds);
    return ratings
      .filter((rating) => selected.has(rating.testId))
      .sort(compareRatingChronology);
  }, [compareSelectedIds, ratings]);
  const selectedRoleById = useMemo(() => {
    const roles: Record<string, "A" | "B"> = {};
    selectedForCompare.forEach((rating, index) => {
      roles[rating.testId] = index === 0 ? "A" : "B";
    });
    return roles;
  }, [selectedForCompare]);
  const compareBase = comparePair
    ? (ratings.find((rating) => rating.testId === comparePair.baseId) ?? null)
    : null;
  const compareFollow = comparePair
    ? (ratings.find((rating) => rating.testId === comparePair.followId) ?? null)
    : null;
  const compareModalOpened = Boolean(
    compareOpened && compareBase && compareFollow,
  );

  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<UserStatusFilter>("all");
  const visibleUsers = useMemo(
    () => filterDirectory(users, search, filter),
    [users, search, filter],
  );
  const searchRef = useRef<HTMLInputElement>(null);
  const changeRef = useRef<HTMLButtonElement>(null);
  const switching = useRef(false);
  useEffect(() => {
    if (!switching.current) return;
    switching.current = false;
    (selectedUser ? changeRef : searchRef).current?.focus();
    listRegionRef.current?.scrollIntoView?.({ block: "nearest" });
  }, [selectedUser]);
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

  useEffect(() => {
    if (compareOpened || !focusListAfterCompareRef.current) return;
    focusListAfterCompareRef.current = false;
    listRegionRef.current?.focus();
  }, [compareOpened]);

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

  const enterCompareMode = () => {
    setCompareMode(true);
    setCompareSelectedIds([]);
  };

  const exitCompareMode = () => {
    setCompareMode(false);
    setCompareSelectedIds([]);
  };

  const toggleCompareRating = (rating: Test) => {
    setCompareSelectedIds((previous) => {
      const valid = previous.filter((id) =>
        ratings.some((item) => item.testId === id),
      );
      if (valid.includes(rating.testId)) {
        return valid.filter((id) => id !== rating.testId);
      }
      if (valid.length >= 2) return valid;
      return [...valid, rating.testId];
    });
  };

  const openCompareFromSelection = () => {
    if (selectedForCompare.length !== 2) return;
    focusListAfterCompareRef.current = false;
    setComparePair({
      baseId: selectedForCompare[0].testId,
      followId: selectedForCompare[1].testId,
    });
    setCompareSwapped(false);
    setCompareReturnFocus(true);
    setCompareOpened(true);
  };

  const closeCompare = () => {
    setCompareOpened(false);
  };

  const changeCompareSelection = () => {
    if (comparePair) {
      setCompareSelectedIds([comparePair.baseId, comparePair.followId]);
    }
    setCompareMode(true);
    focusListAfterCompareRef.current = true;
    setCompareOpened(false);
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
        setActiveId(null);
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
    setActiveId(null);
    switching.current = true;
    setSelectedUid(value);
    setDetailTarget(null);
    setCompareMode(false);
    setCompareSelectedIds([]);
    setComparePair(null);
    setCompareOpened(false);
    setCompareSwapped(false);
  };

  if (usersQuery.isPending) {
    return (
      <Stack className={classes.gapLg}>
        <PageHeader directory onCreate={openCreate} />
        <PageSkeleton label={t("ratings.loading.users")} />
      </Stack>
    );
  }

  if (usersQuery.isError) {
    return (
      <Stack className={classes.gapLg}>
        <PageHeader directory onCreate={openCreate} />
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
      <Stack className={classes.gapLg}>
        <PageHeader directory onCreate={openCreate} />
        <EmptyState
          icon={<Users size={uiTokens.icons.empty} aria-hidden="true" />}
          title={t("ratings.noUsersTitle")}
          description={t("ratings.noUsersDescription")}
          action={
            <Button
              component={Link}
              href="/users"
              leftSection={
                <Users size={uiTokens.icons.control} aria-hidden="true" />
              }
            >
              {t("ratings.goToUsers")}
            </Button>
          }
        />
      </Stack>
    );
  }

  return (
    <Stack className={classes.gapLg}>
      <PageHeader directory={!selectedUser} onCreate={openCreate} />

      <div
        ref={listRegionRef}
        tabIndex={-1}
        className={classes.workspace}
        role="region"
        aria-label={t("nav.ratings")}
        aria-busy={Boolean(
          selectedUser && (ratingsQuery.isPending || ratingsQuery.isFetching),
        )}
      >
        {!selectedUser ? (
          <div className={classes.directory}>
            <DirectoryControls
              allUsers={users}
              search={search}
              onSearchChange={setSearch}
              statusFilter={filter}
              onStatusFilterChange={setFilter}
              searchInputRef={searchRef}
            />
            <section className={classes.results}>
              <div className={classes.historyTitle}>
                <Title order={2} size="h4">
                  {t("ratings.selectEmptyTitle")}
                </Title>
                <Text role="status" size="sm" className={classes.cMuted}>
                  {t("users.visibleCount", {
                    shown: visibleUsers.length,
                    total: users.length,
                  })}
                </Text>
              </div>
              {visibleUsers.length ? (
                <ul className={classes.people}>
                  {visibleUsers.map((person) => (
                    <li key={person.uid}>
                      <UnstyledButton
                        className={classes.person}
                        onClick={() => handleUserChange(person.uid)}
                      >
                        <DirectoryAvatar user={person} />
                        <span className={classes.identity}>
                          <b>{person.fullName}</b>
                          <span>{person.email}</span>
                        </span>
                        <UserStatusBadge status={person.status} />
                        <ChevronRight
                          size={uiTokens.icons.action}
                          aria-hidden="true"
                        />
                      </UnstyledButton>
                    </li>
                  ))}
                </ul>
              ) : (
                <div className={classes.noMatches}>
                  <Text>{t("users.noMatches")}</Text>
                  <Button
                    variant="light"
                    onClick={() => {
                      setFilter("all");
                      setSearch("");
                      searchRef.current?.focus();
                    }}
                  >
                    {t("ratings.reset")}
                  </Button>
                </div>
              )}
            </section>
          </div>
        ) : (
          <>
            <div className={classes.selectedUser}>
              <DirectoryAvatar user={selectedUser} />
              <div className={classes.identity}>
                <b>{selectedUser.fullName}</b>
                <span>{selectedUser.email}</span>
              </div>
              <UserStatusBadge status={selectedUser.status} />
              <Button
                ref={changeRef}
                variant="light"
                leftSection={
                  <ArrowLeftRight
                    size={uiTokens.icons.control}
                    aria-hidden="true"
                  />
                }
                onClick={() => handleUserChange(null)}
              >
                {t("ratings.changeUser")}
              </Button>
            </div>
            {ratingsQuery.isPending ? (
              <ListSkeleton label={t("ratings.loading.ratings")} />
            ) : ratingsQuery.isError ? (
              <ErrorState
                title={t("ratings.errors.load")}
                description={t("ratings.errors.loadDescription")}
                retryLabel={t("common.retry")}
                onRetry={() => void ratingsQuery.refetch()}
              />
            ) : (
              <>
                {ratings.length > 0 ? (
                  <div className={classes.compareToolbar}>
                    {compareMode ? (
                      <>
                        <Text size="xs" className={classes.compareHint}>
                          <GitCompareArrows
                            size={uiTokens.icons.detail}
                            aria-hidden="true"
                          />
                          {t("ratings.compare.modeHint")}
                        </Text>
                        <Button
                          variant="subtle"
                          size="xs"
                          onClick={exitCompareMode}
                        >
                          {t("ratings.compare.exit")}
                        </Button>
                      </>
                    ) : (
                      <>
                        <Text
                          size="xs"
                          className={[classes.compareHint, classes.cMuted].join(
                            " ",
                          )}
                        >
                          {ratings.length < 2
                            ? t("ratings.compare.needTwo")
                            : t("ratings.compare.hint")}
                        </Text>
                        <Button
                          variant="default"
                          size="xs"
                          leftSection={
                            <GitCompareArrows
                              size={uiTokens.icons.detail}
                              aria-hidden="true"
                            />
                          }
                          onClick={enterCompareMode}
                          disabled={ratings.length < 2}
                        >
                          {t("ratings.compare.action")}
                        </Button>
                      </>
                    )}
                  </div>
                ) : null}
                {ratings.length === 0 ? (
                  <EmptyState
                    icon={
                      <HeartPulse
                        size={uiTokens.icons.empty}
                        aria-hidden="true"
                      />
                    }
                    title={t("ratings.emptyTitle")}
                    description={t("ratings.emptyDescription")}
                    action={
                      <Button
                        leftSection={
                          <Plus
                            size={uiTokens.icons.control}
                            aria-hidden="true"
                          />
                        }
                        onClick={openCreate}
                      >
                        {t("ratings.createFirst")}
                      </Button>
                    }
                  />
                ) : (
                  <div className={classes.columns}>
                    <section className={classes.history}>
                      <div className={classes.historyTitle}>
                        <Title order={2} size="h4">
                          {t("ratings.summary.history")}
                        </Title>
                        <div className={classes.resultsMeta}>
                          <Text
                            size="xs"
                            className={[classes.countLine, classes.cMuted].join(
                              " ",
                            )}
                          >
                            {t("ratings.count", { count: ratings.length })}
                          </Text>
                          {ratingsQuery.isFetching ? (
                            <div
                              className={classes.refreshingStatus}
                              role="status"
                              aria-live="polite"
                            >
                              <Loader
                                size={uiTokens.icons.detail}
                                color="accent"
                                aria-hidden="true"
                              />
                              <Text size="xs" className={classes.cMuted}>
                                {t("ratings.loading.refreshing")}
                              </Text>
                            </div>
                          ) : null}
                        </div>
                      </div>
                      <RatingsList
                        activeId={current?.testId}
                        ratings={ratings}
                        onSelect={(rating) => {
                          setActiveId(rating.testId);
                          if (mobile) openDetail(rating);
                        }}
                        selectable={compareMode}
                        selectedRoleById={selectedRoleById}
                        selectionFull={selectedForCompare.length >= 2}
                        onToggleSelect={toggleCompareRating}
                      />
                    </section>
                    {current && !compareMode ? (
                      <RatingSummary
                        key={selectedUser.uid}
                        current={current}
                        ratings={ratings}
                        name={selectedUser.fullName}
                        onOpen={openDetail}
                      />
                    ) : null}
                  </div>
                )}
                {compareMode && ratings.length > 0 ? (
                  <div
                    className={classes.selectionBar}
                    role="status"
                    aria-live="polite"
                  >
                    <div className={classes.selectionSummary}>
                      {selectedForCompare.length === 0 ? (
                        <Text size="xs">
                          {t("ratings.compare.selectionEmpty")}
                        </Text>
                      ) : (
                        <>
                          {selectedForCompare.map((rating, index) => (
                            <span
                              key={rating.testId}
                              className={classes.selectionPill}
                            >
                              <b>{index === 0 ? "A" : "B"}</b>
                              {formatRatingDate(
                                rating.createdAt,
                                i18n.language,
                              )}{" "}
                              ·{" "}
                              {t(
                                isRatingComplete(rating)
                                  ? "ratings.complete"
                                  : "ratings.incomplete",
                              )}
                            </span>
                          ))}
                          <Text size="xs" className={classes.cMuted}>
                            {t("ratings.compare.selectionLegend")}
                          </Text>
                        </>
                      )}
                    </div>
                    <div className={classes.selectionActions}>
                      {selectedForCompare.length > 0 ? (
                        <Button
                          variant="subtle"
                          size="xs"
                          onClick={() => setCompareSelectedIds([])}
                        >
                          {t("ratings.compare.clear")}
                        </Button>
                      ) : null}
                      <Button
                        size="xs"
                        leftSection={
                          <GitCompareArrows
                            size={uiTokens.icons.detail}
                            aria-hidden="true"
                          />
                        }
                        onClick={openCompareFromSelection}
                        disabled={selectedForCompare.length !== 2}
                      >
                        {t("ratings.compare.compareSelected", {
                          count: selectedForCompare.length,
                        })}
                      </Button>
                    </div>
                  </div>
                ) : null}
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

      <RatingComparisonModal
        opened={compareModalOpened}
        owner={selectedUser}
        base={compareBase}
        follow={compareFollow}
        swapped={compareSwapped}
        returnFocus={compareReturnFocus}
        onClose={closeCompare}
        onSwap={() => setCompareSwapped((previous) => !previous)}
        onChangeSelection={changeCompareSelection}
      />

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
