"use client";
import { ReportDownload } from "@/components/shared/report-download";
import { createPortal } from "react-dom";
import { downloadMovements, MOVEMENTS_PER_PAGE } from "../movement-report";
import { InfoChip } from "@/components/shared/info-chip";
import { PageBanner, PageActions } from "@/components/shared/banner";
import { LoadingState } from "@/components/shared/loading-state";

import {
  NativeSelect,
  TextInput,
  Button,
  Group,
  Loader,
  UnstyledButton,
  Skeleton,
  Stack,
  Text,
  ThemeIcon,
  Title,
} from "@mantine/core";
import {
  SlidersHorizontal,
  ChartLine,
  ReceiptText,
  Eye,
  Plus,
  Users,
  Wallet,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { ErrorState } from "@/components/shared/error-state";
import {
  DirectoryControls,
  DirectoryResults,
  useDirectoryPage,
  filterDirectory,
  type UserStatusFilter,
} from "@/features/users/public";
import { useMediaQuery } from "@mantine/hooks";
import { useUsers } from "@/features/users/public";
import { showToast } from "@/lib/notifications";
import type { Payment } from "@/lib/firebase/schemas";
import { uiTokens } from "@/styles/theme";
import { PAYMENT_CURRENCY, PAYMENT_METHOD } from "../constants";
import { PageControls } from "@/components/shared/page-controls";
import { dayKey } from "../finance";
import {
  formatPaymentConcept,
  formatPaymentAmount,
  formatPaymentDate,
} from "../format";
import {
  useCreatePayment,
  useDeletePayment,
  usePayments,
  useLedger,
} from "../hooks/use-payments";
import type { PaymentFormOutput } from "../schemas/payment-form";
import { DeletePaymentModal } from "./delete-payment-modal";
import { PaymentDetailModal } from "./payment-detail-modal";
import { PaymentRegisterModal } from "./payment-register-modal";
import { FinancePanel } from "./finance-panel";
import { PaymentsList } from "./payments-list";
import classes from "./payments-page.styles.module.css";

function PageHeader({
  downloadRef,
  disabled,
  onCreate,
}: {
  downloadRef?: (element: HTMLSpanElement | null) => void;
  disabled: boolean;
  onCreate: () => void;
}) {
  const { t } = useTranslation();

  return (
    <PageBanner location="payments">
      <div>
        <Title order={1} size="h2">
          {t("payments.title")}
        </Title>
        <Text size="sm" className={classes.cMuted_mtXxs}>
          {t("payments.description")}
        </Text>
      </div>
      <PageActions>
        {downloadRef ? <span ref={downloadRef} /> : <ReportDownload />}
        <Button
          leftSection={
            <Plus size={uiTokens.icons.control} aria-hidden="true" />
          }
          onClick={onCreate}
          disabled={disabled}
        >
          {t("payments.new")}
        </Button>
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
            <Skeleton height={14} width="35%" radius="sm" />
            <Skeleton height={10} width="55%" radius="sm" />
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

export function PaymentsPage() {
  const { t, i18n } = useTranslation();
  const usersQuery = useUsers();
  const [selectedUid, setSelectedUid] = useState<string | null>(null);
  const [registerOpen, setRegisterOpen] = useState(false);
  const [registerKey, setRegisterKey] = useState(0);
  const [detailTarget, setDetailTarget] = useState<Payment | null>(null);
  const [detailReturnFocus, setDetailReturnFocus] = useState(true);
  const [deleteTarget, setDeleteTarget] = useState<Payment | null>(null);
  const [returnFocusToDeleteTrigger, setReturnFocusToDeleteTrigger] =
    useState(true);
  const listRegionRef = useRef<HTMLDivElement>(null);
  const focusListAfterDeleteRef = useRef(false);

  const users = useMemo(() => usersQuery.data ?? [], [usersQuery.data]);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<UserStatusFilter>("all");
  const searchRef = useRef<HTMLInputElement>(null);
  const visibleUsers = useMemo(
    () => filterDirectory(users, search, filter),
    [users, search, filter],
  );
  const pagination = useDirectoryPage(visibleUsers);
  const mobile = useMediaQuery("(width < 48em)");
  const [view, setView] = useState("users");
  const [registerUid, setRegisterUid] = useState<string | null>(null);
  const selectedUser =
    view === "users"
      ? (pagination.rows.find((u) => u.uid === selectedUid) ??
        (mobile === false ? pagination.rows[0] : null))
      : users.find((u) => u.uid === selectedUid);
  const showDirectory = !mobile || !selectedUser;
  const fixedOwner = view === "users" ? selectedUser : null;
  const registerOwner =
    users.find((person) => person.uid === registerUid) ?? null;
  const [downloadTarget, setDownloadTarget] = useState<HTMLSpanElement | null>(
    null,
  );
  const ledger = useLedger();
  const paymentsQuery = usePayments(fixedOwner?.uid ?? null);
  const createPayment = useCreatePayment(registerOwner?.uid ?? null);
  const deletePayment = useDeletePayment(selectedUser?.uid ?? null);

  const payments = useMemo(
    () => paymentsQuery.data ?? [],
    [paymentsQuery.data],
  );
  const balances = useMemo(() => {
    const map = new Map<string, { count: number; cents: number }>();
    for (const p of ledger.data ?? []) {
      const entry = map.get(p.ownerUid) ?? { count: 0, cents: 0 };
      entry.count++;
      if (p.currency === PAYMENT_CURRENCY) entry.cents += p.amountCents;
      map.set(p.ownerUid, entry);
    }
    return map;
  }, [ledger.data]);

  useEffect(() => {
    if (deleteTarget !== null || !focusListAfterDeleteRef.current) return;
    focusListAfterDeleteRef.current = false;
    listRegionRef.current?.focus();
  }, [deleteTarget]);

  const openRegister = () => {
    setRegisterUid(fixedOwner?.uid ?? null);
    setRegisterKey((key) => key + 1);
    setRegisterOpen(true);
  };

  const closeRegister = () => {
    if (createPayment.isPending) return;
    setRegisterOpen(false);
  };

  const openDetail = (payment: Payment) => {
    if (fixedOwner) setSelectedUid(fixedOwner.uid);
    setDetailReturnFocus(true);
    setDetailTarget(payment);
  };

  const closeDetail = () => {
    setDetailTarget(null);
  };

  const openDelete = (payment: Payment) => {
    setReturnFocusToDeleteTrigger(true);
    setDeleteTarget(payment);
  };

  const closeDelete = () => {
    setDeleteTarget(null);
  };

  const handleUserChange = (value: string | null) => {
    setSelectedUid(value);
    setRegisterOpen(false);
    setDetailTarget(null);
    setDeleteTarget(null);
  };

  const handleRegister = async (values: PaymentFormOutput) => {
    if (!registerOwner) return;

    try {
      await createPayment.mutateAsync({
        amountCents: values.amountCents,
        currency: PAYMENT_CURRENCY,
        paymentMethod: PAYMENT_METHOD,
        concept: values.concept,
        note: values.note,
      });
      setRegisterOpen(false);
      showToast({
        tone: "success",
        titleKey: "payments.toast.createdTitle",
        messageKey: "payments.toast.createdMessage",
        values: {
          name: registerOwner.fullName,
          amount: formatPaymentAmount(
            values.amountCents,
            PAYMENT_CURRENCY,
            i18n.language,
          ),
        },
      });
    } catch (error) {
      showToast({
        tone: "error",
        titleKey: "payments.toast.errorTitle",
        messageKey: "payments.toast.createError",
      });
      throw error;
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget || !selectedUser) return;

    const payment = deleteTarget;
    const owner = selectedUser;

    try {
      await deletePayment.mutateAsync(payment.paymentId);
      focusListAfterDeleteRef.current = true;
      setReturnFocusToDeleteTrigger(false);
      setDetailReturnFocus(false);
      setDeleteTarget(null);
      setDetailTarget(null);
      showToast({
        tone: "success",
        titleKey: "payments.toast.deletedTitle",
        messageKey: "payments.toast.deletedMessage",
        values: {
          name: owner.fullName,
          amount: formatPaymentAmount(
            payment.amountCents,
            payment.currency,
            i18n.language,
          ),
        },
      });
    } catch {
      showToast({
        tone: "error",
        titleKey: "payments.toast.errorTitle",
        messageKey: "payments.toast.deleteError",
      });
    }
  };

  if (usersQuery.isPending) {
    return <LoadingState scope="module" label={t("payments.loading.users")} />;
  }

  if (usersQuery.isError) {
    return (
      <Stack className={classes.gapLg}>
        <PageHeader disabled onCreate={openRegister} />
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
        downloadRef={
          (
            view === "users"
              ? fixedOwner && !paymentsQuery.isPending && !paymentsQuery.isError
              : !ledger.isPending && !ledger.isError
          )
            ? setDownloadTarget
            : undefined
        }
        disabled={!users.length}
        onCreate={openRegister}
      />
      <div
        className={classes.tabs}
        role="group"
        aria-label={t("payments.title")}
      >
        {(
          [
            { key: "users", Icon: Users },
            { key: "overview", Icon: ChartLine },
            { key: "movements", Icon: ReceiptText },
          ] as const
        ).map(({ key, Icon }) => (
          <UnstyledButton
            key={key}
            aria-pressed={view === key}
            onClick={() => {
              if (view !== key) {
                handleUserChange(null);
                setView(key);
              }
            }}
          >
            <Icon aria-hidden="true" size={uiTokens.icons.control} />
            {t(`payments.finance.${key}`)}
          </UnstyledButton>
        ))}
      </div>

      <div
        ref={listRegionRef}
        tabIndex={-1}
        className={classes.workspace}
        role="region"
        aria-label={t("nav.payments")}
        aria-busy={Boolean(
          view !== "users"
            ? ledger.isFetching
            : selectedUser &&
                (paymentsQuery.isPending || paymentsQuery.isFetching),
        )}
      >
        {view !== "users" ? (
          ledger.isPending ? (
            <ListSkeleton label={t("payments.loading.payments")} />
          ) : ledger.isError ? (
            <ErrorState
              title={t("payments.errors.load")}
              description={t("payments.errors.loadDescription")}
              retryLabel={t("common.retry")}
              onRetry={() => void ledger.refetch()}
            />
          ) : (
            <FinancePanel
              downloadTarget={downloadTarget}
              records={ledger.data}
              users={users}
              overview={view === "overview"}
              onMovements={() => {
                setView("movements");
                listRegionRef.current?.focus();
                listRegionRef.current?.scrollIntoView({ block: "start" });
              }}
              onSelect={(payment) => {
                setSelectedUid(payment.ownerUid);
                openDetail(payment);
              }}
            />
          )
        ) : !users.length ? (
          <EmptyState
            icon={<Users size={uiTokens.icons.empty} aria-hidden="true" />}
            title={t("payments.noUsersTitle")}
            description={t("payments.noUsersDescription")}
            action={
              <Button
                component={Link}
                href="/users"
                leftSection={
                  <Users size={uiTokens.icons.control} aria-hidden="true" />
                }
              >
                {t("payments.goToUsers")}
              </Button>
            }
          />
        ) : (
          <div className={classes.directory}>
            {showDirectory && (
              <DirectoryControls
                allUsers={users}
                search={search}
                onSearchChange={(value) => {
                  setSearch(value);
                  pagination.setPage(1);
                  handleUserChange(null);
                }}
                statusFilter={filter}
                onStatusFilterChange={(value) => {
                  setFilter(value);
                  pagination.setPage(1);
                  handleUserChange(null);
                }}
                searchInputRef={searchRef}
              />
            )}
            {ledger.isError && showDirectory && (
              <Button variant="subtle" onClick={() => void ledger.refetch()}>
                {t("payments.errors.load")} {t("common.retry")}
              </Button>
            )}
            <div className={classes.columns}>
              {showDirectory && (
                <DirectoryResults
                  pagination={pagination}
                  total={users.length}
                  selectedId={selectedUser?.uid}
                  onPageChange={(page) => {
                    pagination.setPage(page);
                    handleUserChange(null);
                  }}
                  summary={(person) => {
                    if (!ledger.data || ledger.isError) return null;
                    const balance = balances.get(person.uid);
                    return (
                      <span className={classes.balance}>
                        {formatPaymentAmount(
                          balance?.cents ?? 0,
                          PAYMENT_CURRENCY,
                          i18n.language,
                        )}{" "}
                        · {t("payments.count", { count: balance?.count ?? 0 })}
                      </span>
                    );
                  }}
                  onSelect={(person) => {
                    handleUserChange(person.uid);
                    if (mobile)
                      requestAnimationFrame(() =>
                        listRegionRef.current?.focus(),
                      );
                  }}
                />
              )}
              {selectedUser && (
                <div className={classes.history}>
                  {mobile && (
                    <Group
                      justify="space-between"
                      className={classes.mobileUser}
                    >
                      <strong>{selectedUser.fullName}</strong>
                      <Button
                        variant="subtle"
                        onClick={() => {
                          handleUserChange(null);
                          requestAnimationFrame(() =>
                            searchRef.current?.focus(),
                          );
                        }}
                      >
                        {t("payments.finance.change")}
                      </Button>
                    </Group>
                  )}
                  {paymentsQuery.isPending ? (
                    <ListSkeleton label={t("payments.loading.payments")} />
                  ) : paymentsQuery.isError ? (
                    <ErrorState
                      title={t("payments.errors.load")}
                      description={t("payments.errors.loadDescription")}
                      retryLabel={t("common.retry")}
                      onRetry={() => void paymentsQuery.refetch()}
                    />
                  ) : (
                    <>
                      <PaymentHistory
                        downloadTarget={downloadTarget}
                        owner={selectedUser}
                        key={selectedUser.uid}
                        records={payments}
                        refreshing={paymentsQuery.isFetching}
                        openRegister={openRegister}
                        openDetail={openDetail}
                      />
                    </>
                  )}
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      <PaymentRegisterModal
        key={registerKey}
        opened={registerOpen}
        owner={registerOwner}
        users={users}
        onOwnerChange={fixedOwner && selectedUid ? undefined : setRegisterUid}
        loading={createPayment.isPending}
        returnFocus
        onClose={closeRegister}
        onSubmit={handleRegister}
      />
      {selectedUser ? (
        <>
          {" "}
          <PaymentDetailModal
            opened={detailTarget !== null}
            owner={selectedUser}
            payment={detailTarget}
            loading={deletePayment.isPending}
            returnFocus={detailReturnFocus}
            closeOnEscape={deleteTarget === null}
            closeOnClickOutside={deleteTarget === null}
            onHistory={
              view === "users"
                ? undefined
                : () => {
                    setDetailReturnFocus(false);
                    closeDetail();
                    setSearch("");
                    setFilter("all");
                    pagination.setPage(
                      pagination.pageForIndex(
                        users.findIndex((u) => u.uid === selectedUser.uid),
                      ),
                    );
                    setView("users");
                    requestAnimationFrame(() => listRegionRef.current?.focus());
                  }
            }
            onClose={closeDetail}
            onDelete={() => {
              if (detailTarget) openDelete(detailTarget);
            }}
          />
          <DeletePaymentModal
            payment={deleteTarget}
            owner={selectedUser}
            opened={deleteTarget !== null}
            loading={deletePayment.isPending}
            returnFocus={returnFocusToDeleteTrigger}
            onClose={closeDelete}
            onConfirm={() => void confirmDelete()}
          />
        </>
      ) : null}
    </Stack>
  );
}

const emptyFilters = { from: "", to: "", concept: "", method: "" };
function PaymentHistory({
  downloadTarget,
  owner,
  records,
  refreshing,
  openRegister,
  openDetail,
}: {
  downloadTarget: HTMLSpanElement | null;
  owner: { uid: string; fullName: string };
  records: Payment[];
  refreshing: boolean;
  openRegister: () => void;
  openDetail: (payment: Payment) => void;
}) {
  const { t, i18n } = useTranslation();
  const [datesOpen, setDatesOpen] = useState(false);
  const [filters, setFilters] = useState(emptyFilters);
  const datesActive = Boolean(filters.from || filters.to);
  const [requested, setPage] = useState(1);
  const update = (patch: Partial<typeof emptyFilters>) => {
    setFilters({ ...filters, ...patch });
    setPage(1);
  };
  const invalid = Boolean(
    filters.from && filters.to && filters.from > filters.to,
  );
  const payments = useMemo(
    () =>
      records.filter((record) => {
        const day = dayKey(record.createdAt.toDate());
        return (
          (!filters.from || day >= filters.from) &&
          (!filters.to || day <= filters.to) &&
          (!filters.method || filters.method === record.paymentMethod) &&
          (!filters.concept || filters.concept === record.concept)
        );
      }),
    [filters, records],
  );
  const size = 4;
  const pages = Math.ceil(payments.length / size);
  const page = Math.min(requested, pages);
  const totalCents = useMemo(
    () =>
      payments
        .filter((p) => p.currency === PAYMENT_CURRENCY)
        .reduce((sum, payment) => sum + payment.amountCents, 0),
    [payments],
  );
  const latestPayment = payments[0] ?? null;

  return (
    <>
      {downloadTarget &&
        createPortal(
          <ReportDownload
            errorKey="payments.finance.exportError"
            multiple={payments.length > MOVEMENTS_PER_PAGE}
            onDownload={
              !invalid && payments.length
                ? (format, edition) =>
                    downloadMovements(
                      payments.map((p) => ({ ...p, ownerUid: owner.uid })),
                      new Map([[owner.uid, owner.fullName]]),
                      format,
                      t,
                      i18n.language,
                      t("payments.historyReport"),
                      edition,
                      { ...filters, owner: owner.fullName },
                    )
                : undefined
            }
          />,
          downloadTarget,
        )}
      <div className={classes.summaryGrid}>
        <div className={classes.summaryCard}>
          <Text size="xs" className={classes.cMuted_fwSemibold}>
            {t("payments.summary.total")}
          </Text>
          <span className={classes.summaryValue}>
            {formatPaymentAmount(totalCents, PAYMENT_CURRENCY, i18n.language)}
          </span>
          <span className={classes.summaryNote}>
            {t("payments.summary.totalNote")} · {PAYMENT_CURRENCY}
          </span>
        </div>
        <div className={classes.summaryCard}>
          <Text size="xs" className={classes.cMuted_fwSemibold}>
            {t("payments.summary.count")}
          </Text>
          <span className={classes.summaryValue}>{payments.length}</span>
          <span className={classes.summaryNote}>
            {t("payments.summary.countNote")}
          </span>
        </div>
        <div className={classes.summaryCard}>
          <Text size="xs" className={classes.cMuted_fwSemibold}>
            {t("payments.summary.latest")}
          </Text>
          <span className={classes.summaryValue}>
            {latestPayment
              ? formatPaymentAmount(
                  latestPayment.amountCents,
                  latestPayment.currency,
                  i18n.language,
                )
              : t("payments.summary.none")}
          </span>
          <span className={classes.summaryNote}>
            {latestPayment
              ? formatPaymentDate(latestPayment.createdAt, i18n.language)
              : t("payments.summary.none")}
          </span>
        </div>
      </div>

      {records.length > 0 && (
        <div className={classes.filters}>
          <div className={classes.primaryFilters}>
            <NativeSelect
              label={t("payments.finance.concept")}
              value={filters.concept}
              onChange={(e) => update({ concept: e.currentTarget.value })}
              data={[
                { value: "", label: t("payments.finance.allOptions") },
                ...Array.from(
                  new Set(records.map((p) => p.concept)),
                  (value) => ({ value, label: formatPaymentConcept(value, t) }),
                ),
              ]}
            />
            <NativeSelect
              label={t("payments.detail.method")}
              value={filters.method}
              onChange={(e) => update({ method: e.currentTarget.value })}
              data={[
                { value: "", label: t("payments.finance.allOptions") },
                ...Array.from(
                  new Set(records.map((p) => p.paymentMethod)),
                  (value) => ({ value, label: t(`payments.methods.${value}`) }),
                ),
              ]}
            />
            <Button
              className={classes.more}
              variant={datesActive ? "light" : "default"}
              aria-expanded={datesOpen}
              aria-label={t("payments.finance.more")}
              data-active={datesActive}
              onClick={() => setDatesOpen(!datesOpen)}
            >
              <SlidersHorizontal size={uiTokens.icons.control} aria-hidden />
              <span className={classes.moreLabel}>
                {t("payments.finance.more")}
              </span>
            </Button>
          </div>
          {datesOpen && (
            <div className={classes.pair}>
              <TextInput
                type="date"
                label={t("payments.finance.from")}
                max={filters.to || undefined}
                value={filters.from}
                onChange={(e) => update({ from: e.currentTarget.value })}
              />
              <TextInput
                type="date"
                label={t("payments.finance.to")}
                min={filters.from || undefined}
                value={filters.to}
                onChange={(e) => update({ to: e.currentTarget.value })}
              />
            </div>
          )}

          <Button
            variant="subtle"
            size="xs"
            onClick={() => {
              update(emptyFilters);
              setDatesOpen(false);
            }}
          >
            {t("payments.finance.reset")}
          </Button>
        </div>
      )}
      {refreshing ? (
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
            {t("payments.loading.refreshing")}
          </Text>
        </div>
      ) : null}

      {records.length === 0 ? (
        <EmptyState
          icon={<Wallet size={uiTokens.icons.empty} aria-hidden="true" />}
          title={t("payments.emptyTitle")}
          description={t("payments.emptyDescription")}
          action={
            <Button
              leftSection={
                <Plus size={uiTokens.icons.control} aria-hidden="true" />
              }
              onClick={openRegister}
            >
              {t("payments.createFirst")}
            </Button>
          }
        />
      ) : (
        <div className={classes.listCard}>
          <div className={classes.listHeader}>
            <div className={classes.listHeaderText}>
              <span className={classes.listTitle}>
                {t("payments.list.title")}
              </span>
              <span className={classes.listDescription}>
                {t("payments.list.description")}
              </span>
            </div>
            <InfoChip>
              <Eye size={uiTokens.icons.detail} aria-hidden="true" />
              {t("payments.list.readOnly")}
            </InfoChip>
          </div>
          {!payments.length ? (
            <Text role="status" className={classes.taCenter}>
              {invalid
                ? t("payments.finance.invalid")
                : t("payments.finance.empty")}
            </Text>
          ) : (
            <PaymentsList
              payments={payments.slice((page - 1) * size, page * size)}
              onSelect={openDetail}
            />
          )}
          {pages > 0 && (
            <div className={classes.pagination}>
              <PageControls
                page={page}
                pages={pages}
                onPageChange={setPage}
                label={t("payments.list.title")}
              />
            </div>
          )}
        </div>
      )}
    </>
  );
}
