"use client";
import { PageBanner, PageActions } from "@/components/shared/banner";
import { PageControls } from "@/components/shared/page-controls";
import { DialogTitle } from "@/components/shared/dialog";
import dialogClasses from "@/components/shared/dialog.styles.module.css";
import { APP_OVERLAY_PROPS } from "@/components/shared/overlay-props";
import { LoadingState } from "@/components/shared/loading-state";

import {
  Button,
  Loader,
  Modal,
  Skeleton,
  Stack,
  Text,
  ThemeIcon,
  Title,
} from "@mantine/core";
import { useMediaQuery } from "@mantine/hooks";
import {
  ArrowLeft,
  GitCompareArrows,
  HeartPulse,
  Plus,
  Users,
} from "lucide-react";
import Link from "next/link";
import {
  Fragment,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { useTranslation } from "react-i18next";
import { ErrorState } from "@/components/shared/error-state";
import { showToast } from "@/lib/notifications";
import type { Test, UserDocument } from "@/lib/firebase/schemas";
import {
  DirectoryControls,
  filterDirectory,
  type UserStatusFilter,
  DirectoryResults,
  useDirectoryPage,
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

const HISTORY_PAGE_SIZE = 3;

type WizardConfig = {
  key: number;
  owner: UserDocument;
} & ({ mode: "create"; rating: null } | { mode: "edit"; rating: Test });

function PageHeader({
  onCreate,
  onCompare,
  comparing,
}: {
  onCreate?: () => void;
  onCompare?: () => void;
  comparing?: boolean;
}) {
  const { t } = useTranslation();

  return (
    <PageBanner location="ratings">
      <div>
        <Title order={1} size="h2">
          {t("ratings.title")}
        </Title>
        <Text size="sm" className={classes.cMuted_mtXxs}>
          {t("ratings.selectEmptyDescription")}
        </Text>
      </div>
      <PageActions>
        <Button
          variant="default"
          disabled={!onCompare}
          onClick={onCompare}
          leftSection={
            <GitCompareArrows size={uiTokens.icons.control} aria-hidden />
          }
        >
          <span className={classes.compareLabels}>
            <span aria-hidden={Boolean(comparing)}>
              {t("ratings.compare.action")}
            </span>
            <span aria-hidden={!comparing}>{t("ratings.compare.exit")}</span>
          </span>
        </Button>
        {onCreate && (
          <Button
            leftSection={
              <Plus size={uiTokens.icons.control} aria-hidden="true" />
            }
            onClick={onCreate}
          >
            {t("ratings.new")}
          </Button>
        )}
      </PageActions>
    </PageBanner>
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
        color={uiTokens.colors.primary}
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
      <Loader
        size={uiTokens.icons.detail}
        color={uiTokens.colors.primary}
        aria-hidden="true"
      />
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
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<UserStatusFilter>("all");
  const visibleUsers = useMemo(
    () => filterDirectory(users, search, filter),
    [users, search, filter],
  );
  const mobile = useMediaQuery("(width < 48em)");
  const [choosingOwner, setChoosingOwner] = useState(false);
  const pagination = useDirectoryPage(visibleUsers);
  const selectedUser =
    pagination.rows.find((user) => user.uid === selectedUid) ?? null;
  const ratingsQuery = useRatings(selectedUser?.uid ?? null);
  const activeOwnerUid = wizard?.owner.uid ?? selectedUser?.uid ?? null;
  const createRating = useCreateRating(activeOwnerUid);
  const updateRating = useUpdateRating(activeOwnerUid);
  const deleteRating = useDeleteRating(activeOwnerUid);

  const ratings = useMemo(() => ratingsQuery.data ?? [], [ratingsQuery.data]);

  const [activeId, setActiveId] = useState<string | null>(null);
  const currentIndex = Math.max(
    0,
    ratings.findIndex((r) => r.testId === activeId),
  );
  const current = ratings[currentIndex];
  const historyPage = Math.floor(currentIndex / HISTORY_PAGE_SIZE) + 1;
  const historyPages = Math.ceil(ratings.length / HISTORY_PAGE_SIZE);
  const historyRows = ratings.slice(
    (historyPage - 1) * HISTORY_PAGE_SIZE,
    historyPage * HISTORY_PAGE_SIZE,
  );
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

  const searchRef = useRef<HTMLInputElement>(null);
  const backRef = useRef<HTMLButtonElement>(null);
  const switchingRef = useRef(false);
  useEffect(() => {
    if (!switchingRef.current) return;
    switchingRef.current = false;
    (selectedUser ? backRef : searchRef).current?.focus();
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

  const startWizard = (owner: UserDocument) => {
    wizardKeyRef.current += 1;
    setWizardReturnFocus(!choosingOwner);
    focusListAfterWizardRef.current = choosingOwner;
    setWizard({
      key: wizardKeyRef.current,
      mode: "create",
      owner,
      rating: null,
    });
    setWizardOpened(true);
  };

  const openCreate = () => {
    if (selectedUser) startWizard(selectedUser);
    else setChoosingOwner(true);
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

  const openDelete = (rating: Test) => {
    setReturnFocusToDeleteTrigger(true);
    setDeleteTarget(rating);
  };

  const closeDelete = () => {
    setDeleteTarget(null);
  };

  const enterCompareMode = () => {
    setCompareMode(true);
    setCompareSelectedIds([]);
    listRegionRef.current?.focus();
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

  const canCompare = selectedForCompare.length === 2;
  const openCompareFromSelection = canCompare
    ? () => {
        focusListAfterCompareRef.current = false;
        setComparePair({
          baseId: selectedForCompare[0].testId,
          followId: selectedForCompare[1].testId,
        });
        setCompareSwapped(false);
        setCompareReturnFocus(true);
        setCompareOpened(true);
      }
    : undefined;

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
    target: WizardConfig,
    data: RatingData,
    uploads: RatingImageUploads,
  ) => {
    const { mode, owner, rating } = target;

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
      } else {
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

  const confirmDelete = async (owner: UserDocument) => {
    if (!deleteTarget) return;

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
        values: { name: owner.fullName },
      });
    } catch {
      showToast({
        tone: "error",
        titleKey: "ratings.toast.errorTitle",
        messageKey: "ratings.toast.deleteError",
      });
    }
  };

  const handleUserChange = (value: string | null, moveFocus = true) => {
    setActiveId(null);
    switchingRef.current = Boolean(moveFocus && mobile && !choosingOwner);
    setSelectedUid(value);
    setDetailTarget(null);
    setCompareMode(false);
    setCompareSelectedIds([]);
    setComparePair(null);
    setCompareOpened(false);
    setCompareSwapped(false);
  };

  if (usersQuery.isPending) {
    return <LoadingState scope="module" label={t("ratings.loading.users")} />;
  }

  if (usersQuery.isError) {
    return (
      <Stack className={classes.gapLg}>
        <PageHeader />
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
        <PageHeader />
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

  const changePage = (page: number) => {
    pagination.setPage(page);
    handleUserChange(null, false);
  };
  const controls = (
    <DirectoryControls
      allUsers={users}
      search={search}
      onSearchChange={(value) => {
        changePage(1);
        setSearch(value);
      }}
      statusFilter={filter}
      onStatusFilterChange={(value) => {
        changePage(1);
        setFilter(value);
      }}
      searchInputRef={searchRef}
    />
  );
  const resetFilters = () => {
    changePage(1);
    setSearch("");
    setFilter("all");
    searchRef.current?.focus();
  };
  const people = (
    <>
      <DirectoryResults
        pagination={pagination}
        onPageChange={changePage}
        total={users.length}
        selectedId={selectedUser?.uid}
        opensDialog={choosingOwner}
        onSelect={(user) => {
          handleUserChange(user.uid);
          if (choosingOwner) {
            setChoosingOwner(false);
            startWizard(user);
          }
        }}
      />
      {!visibleUsers.length && (mobile || choosingOwner) && (
        <Button variant="light" onClick={resetFilters}>
          {t("ratings.reset")}
        </Button>
      )}
    </>
  );

  return (
    <Stack className={classes.gapLg}>
      <PageHeader
        onCreate={openCreate}
        comparing={compareMode}
        onCompare={
          compareMode
            ? exitCompareMode
            : selectedUser &&
                !ratingsQuery.isPending &&
                !ratingsQuery.isError &&
                ratings.length >= 2
              ? enterCompareMode
              : undefined
        }
      />
      {(!mobile || !selectedUser) && !choosingOwner && controls}
      <div className={classes.layout}>
        {(!mobile || !selectedUser) && !choosingOwner && people}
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
            !mobile &&
            !choosingOwner && (
              <EmptyState
                icon={<Users size={uiTokens.icons.empty} aria-hidden />}
                title={t("ratings.selectEmptyTitle")}
                description={t("ratings.selectEmptyDescription")}
                action={
                  !visibleUsers.length && (
                    <Button variant="light" onClick={resetFilters}>
                      {t("ratings.reset")}
                    </Button>
                  )
                }
              />
            )
          ) : (
            <>
              {mobile && (
                <Button
                  ref={backRef}
                  variant="subtle"
                  leftSection={
                    <ArrowLeft
                      size={uiTokens.icons.control}
                      aria-hidden="true"
                    />
                  }
                  onClick={() => handleUserChange(null)}
                >
                  {t("ratings.backToUsers")}
                </Button>
              )}
              <RatingSummary
                key={selectedUser.uid}
                user={selectedUser}
                current={current}
                ratings={ratings}
                showMeasures={!compareMode && !ratingsQuery.isError}
              />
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
                    <Text
                      size="xs"
                      className={
                        compareMode
                          ? classes.compareHint
                          : [classes.compareHint, classes.cMuted].join(" ")
                      }
                    >
                      {compareMode && (
                        <GitCompareArrows
                          size={uiTokens.icons.detail}
                          aria-hidden
                        />
                      )}
                      {t(
                        compareMode
                          ? "ratings.compare.modeHint"
                          : ratings.length < 2
                            ? "ratings.compare.needTwo"
                            : "ratings.compare.hint",
                      )}
                    </Text>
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
                                color={uiTokens.colors.primary}
                                aria-hidden="true"
                              />
                              <Text size="xs" className={classes.cMuted}>
                                {t("ratings.loading.refreshing")}
                              </Text>
                            </div>
                          ) : null}
                        </div>
                        {historyPages > 1 && (
                          <PageControls
                            label={t("ratings.summary.history")}
                            page={historyPage}
                            pages={historyPages}
                            onPageChange={(page) =>
                              setActiveId(
                                ratings[(page - 1) * HISTORY_PAGE_SIZE].testId,
                              )
                            }
                          />
                        )}
                      </div>
                      <RatingsList
                        activeId={current?.testId}
                        ratings={historyRows}
                        onSelect={(rating) => {
                          setActiveId(rating.testId);
                          openDetail(rating);
                        }}
                        selectable={compareMode}
                        selectedRoleById={selectedRoleById}
                        selectionFull={selectedForCompare.length >= 2}
                        onToggleSelect={toggleCompareRating}
                      />
                    </section>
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
                          disabled={!canCompare}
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
      </div>
      <Modal
        opened={choosingOwner}
        onClose={() => setChoosingOwner(false)}
        returnFocus={!wizardOpened}
        centered
        fullScreen={Boolean(mobile)}
        size="lg"
        classNames={dialogClasses}
        overlayProps={APP_OVERLAY_PROPS}
        title={
          <DialogTitle kind="evaluation">
            {t("ratings.selectEmptyTitle")}
          </DialogTitle>
        }
        closeButtonProps={{ "aria-label": t("common.close") }}
      >
        {choosingOwner && (
          <div className={classes.directory}>
            {controls}
            {people}
          </div>
        )}
      </Modal>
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
        <Fragment key={wizard.key}>
          <RatingWizardModal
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
            onDelete={
              wizard.mode === "edit"
                ? () => openDelete(wizard.rating)
                : undefined
            }
            onSubmit={(data, uploads) =>
              handleWizardSubmit(wizard, data, uploads)
            }
          />
          {wizard.mode === "edit" ? (
            <DeleteRatingModal
              rating={deleteTarget}
              owner={wizard.owner}
              opened={deleteTarget !== null}
              loading={deleteRating.isPending}
              returnFocus={returnFocusToDeleteTrigger}
              onClose={closeDelete}
              onConfirm={() => void confirmDelete(wizard.owner)}
            />
          ) : null}
        </Fragment>
      ) : null}
    </Stack>
  );
}
