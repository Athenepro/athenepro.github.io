"use client";

import {
  Badge,
  Button,
  Group,
  Loader,
  Select,
  Skeleton,
  Stack,
  Text,
  ThemeIcon,
  Title,
} from "@mantine/core";
import { Eye, Plus, Users, Wallet } from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { ErrorState } from "@/components/shared/error-state";
import { UserAvatar } from "@/features/users/public";
import { UserStatusBadge } from "@/features/users/public";
import { useUsers } from "@/features/users/public";
import { showToast } from "@/lib/notifications";
import type { Payment } from "@/lib/firebase/schemas";
import { uiTokens } from "@/styles/theme";
import { PAYMENT_CURRENCY, PAYMENT_METHOD } from "../constants";
import { formatPaymentAmount, formatPaymentDate } from "../format";
import {
  useCreatePayment,
  useDeletePayment,
  usePayments,
} from "../hooks/use-payments";
import type { PaymentFormOutput } from "../schemas/payment-form";
import { DeletePaymentModal } from "./delete-payment-modal";
import { PaymentDetailModal } from "./payment-detail-modal";
import { PaymentRegisterModal } from "./payment-register-modal";
import { PaymentsList } from "./payments-list";
import classes from "./payments-page.styles.module.css";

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
        <Text
          size="xs"
          className={[classes.breadcrumb, classes.mbXxs].join(" ")}
        >
          {t("nav.payments")}
        </Text>
        <Title order={1} size="h2">
          {t("payments.title")}
        </Title>
        <Text size="sm" className={classes.cMuted_mtXxs}>
          {t("payments.description")}
        </Text>
      </div>
      <Button
        leftSection={<Plus size={uiTokens.icons.control} aria-hidden="true" />}
        onClick={onCreate}
        disabled={disabled}
      >
        {t("payments.new")}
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
  const selectedUser = useMemo(
    () => users.find((user) => user.uid === selectedUid) ?? null,
    [selectedUid, users],
  );
  const paymentsQuery = usePayments(selectedUser?.uid ?? null);
  const createPayment = useCreatePayment(selectedUser?.uid ?? null);
  const deletePayment = useDeletePayment(selectedUser?.uid ?? null);

  const payments = useMemo(
    () => paymentsQuery.data ?? [],
    [paymentsQuery.data],
  );
  const totalCents = useMemo(
    () => payments.reduce((sum, payment) => sum + payment.amountCents, 0),
    [payments],
  );
  const latestPayment = payments[0] ?? null;

  const userOptions = useMemo(
    () => users.map((user) => ({ value: user.uid, label: user.fullName })),
    [users],
  );

  useEffect(() => {
    if (deleteTarget !== null || !focusListAfterDeleteRef.current) return;
    focusListAfterDeleteRef.current = false;
    listRegionRef.current?.focus();
  }, [deleteTarget]);

  const openRegister = () => {
    if (!selectedUser) return;
    setRegisterKey((key) => key + 1);
    setRegisterOpen(true);
  };

  const closeRegister = () => {
    if (createPayment.isPending) return;
    setRegisterOpen(false);
  };

  const openDetail = (payment: Payment) => {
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
    if (!selectedUser) return;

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
          name: selectedUser.fullName,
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
    return (
      <Stack className={classes.gapLg}>
        <PageHeader disabled onCreate={openRegister} />
        <PageSkeleton label={t("payments.loading.users")} />
      </Stack>
    );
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

  if (users.length === 0) {
    return (
      <Stack className={classes.gapLg}>
        <PageHeader disabled onCreate={openRegister} />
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
      </Stack>
    );
  }

  return (
    <Stack className={classes.gapLg}>
      <PageHeader disabled={!selectedUser} onCreate={openRegister} />

      <div
        ref={listRegionRef}
        tabIndex={-1}
        className={classes.workspace}
        role="region"
        aria-label={t("nav.payments")}
        aria-busy={Boolean(
          selectedUser && (paymentsQuery.isPending || paymentsQuery.isFetching),
        )}
      >
        <div className={classes.controlsRow}>
          <Select
            label={t("payments.userLabel")}
            placeholder={t("payments.selectUserPlaceholder")}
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
            <Text
              size="xs"
              className={[classes.selectorHint, classes.cMuted].join(" ")}
            >
              {t("payments.selectUserHint")}
            </Text>
            <EmptyState
              icon={<Users size={uiTokens.icons.empty} aria-hidden="true" />}
              title={t("payments.selectEmptyTitle")}
              description={t("payments.selectEmptyDescription")}
            />
          </>
        ) : (
          <>
            <div className={classes.selectedUser}>
              <UserAvatar fullName={selectedUser.fullName} size="md" />
              <Stack className={classes.gapXxs}>
                <Group className={classes.gapXs}>
                  <Text size="sm" className={classes.fwSemibold}>
                    {selectedUser.fullName}
                  </Text>
                  <UserStatusBadge status={selectedUser.status} />
                </Group>
                <Text size="xs" className={classes.cMuted}>
                  {selectedUser.email}
                </Text>
              </Stack>
            </div>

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
                <div className={classes.summaryGrid}>
                  <div className={classes.summaryCard}>
                    <Text size="xs" className={classes.cMuted_fwSemibold}>
                      {t("payments.summary.total")}
                    </Text>
                    <span className={classes.summaryValue}>
                      {formatPaymentAmount(
                        totalCents,
                        PAYMENT_CURRENCY,
                        i18n.language,
                      )}
                    </span>
                    <span className={classes.summaryNote}>
                      {t("payments.summary.totalNote")}
                    </span>
                  </div>
                  <div className={classes.summaryCard}>
                    <Text size="xs" className={classes.cMuted_fwSemibold}>
                      {t("payments.summary.count")}
                    </Text>
                    <span className={classes.summaryValue}>
                      {payments.length}
                    </span>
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
                        ? formatPaymentDate(
                            latestPayment.createdAt,
                            i18n.language,
                          )
                        : t("payments.summary.none")}
                    </span>
                  </div>
                </div>

                <div className={classes.resultsMeta}>
                  <Text
                    size="xs"
                    className={[classes.countLine, classes.cMuted].join(" ")}
                  >
                    {t("payments.count", { count: payments.length })}
                  </Text>
                  {paymentsQuery.isFetching ? (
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
                </div>

                {payments.length === 0 ? (
                  <EmptyState
                    icon={
                      <Wallet size={uiTokens.icons.empty} aria-hidden="true" />
                    }
                    title={t("payments.emptyTitle")}
                    description={t("payments.emptyDescription")}
                    action={
                      <Button
                        leftSection={
                          <Plus
                            size={uiTokens.icons.control}
                            aria-hidden="true"
                          />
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
                      <Badge
                        color="gray"
                        variant="light"
                        size="xs"
                        radius="sm"
                        leftSection={
                          <Eye
                            size={uiTokens.icons.detail}
                            aria-hidden="true"
                          />
                        }
                      >
                        {t("payments.list.readOnly")}
                      </Badge>
                    </div>
                    <PaymentsList payments={payments} onSelect={openDetail} />
                  </div>
                )}
              </>
            )}
          </>
        )}
      </div>

      {selectedUser ? (
        <>
          <PaymentRegisterModal
            key={registerKey}
            opened={registerOpen}
            owner={selectedUser}
            loading={createPayment.isPending}
            returnFocus
            onClose={closeRegister}
            onSubmit={handleRegister}
          />
          <PaymentDetailModal
            opened={detailTarget !== null}
            owner={selectedUser}
            payment={detailTarget}
            loading={deletePayment.isPending}
            returnFocus={detailReturnFocus}
            closeOnEscape={deleteTarget === null}
            closeOnClickOutside={deleteTarget === null}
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
