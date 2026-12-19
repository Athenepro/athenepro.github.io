"use client";
import { DialogTitle } from "@/components/shared/dialog";
import dialogClasses from "@/components/shared/dialog.styles.module.css";
import ui from "./payment-register-modal.styles.module.css";

import {
  Button,
  Checkbox,
  Group,
  Modal,
  Select,
  Text,
  TextInput,
  Textarea,
} from "@mantine/core";
import { useMediaQuery } from "@mantine/hooks";
import { CalendarDays, Check } from "lucide-react";
import { useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslation } from "react-i18next";
import { APP_OVERLAY_PROPS } from "@/components/shared/overlay-props";
import { UserAvatar } from "@/features/users/public";
import type { UserDocument } from "@/lib/firebase/schemas";
import { uiTokens } from "@/styles/theme";
import { PAYMENT_CONCEPTS } from "../constants";
import { formatPaymentDate } from "../format";
import {
  paymentFormDefaults,
  paymentFormSchema,
  type PaymentFormInput,
  type PaymentFormOutput,
} from "../schemas/payment-form";
import { PaymentQrPanel } from "./payment-qr-panel";

import classes from "./payment-register-modal.styles.module.css";

export function PaymentRegisterModal({
  opened,
  owner,
  users,
  onOwnerChange,
  loading = false,
  returnFocus = true,
  onClose,
  onSubmit,
}: {
  opened: boolean;
  owner: UserDocument | null;
  users?: UserDocument[];
  onOwnerChange?: (uid: string | null) => void;
  loading?: boolean;
  returnFocus?: boolean;
  onClose: () => void;
  onSubmit: (values: PaymentFormOutput) => Promise<void> | void;
}) {
  const { t, i18n } = useTranslation();
  const isMobile = useMediaQuery("(max-width: 47.99em)");
  const [openedAt] = useState(() => new Date());
  const form = useForm<PaymentFormInput, unknown, PaymentFormOutput>({
    resolver: zodResolver(paymentFormSchema),
    defaultValues: paymentFormDefaults,
  });
  const [amount, concept, confirmed] = useWatch({
    control: form.control,
    name: ["amount", "concept", "confirmed"],
  });

  if (!owner && !users) return null;

  const amountNumber = Number(String(amount ?? "").replace(/[^\d]/g, ""));
  const canSubmit =
    Boolean(owner) &&
    amountNumber > 0 &&
    String(concept ?? "").trim().length > 0 &&
    Boolean(confirmed);

  const submit = form.handleSubmit(async (values) => {
    try {
      await onSubmit(values);
    } catch {
      // The page owns the failure toast and keeps the form values for retry.
    }
  });

  return (
    <Modal
      opened={opened}
      onClose={onClose}
      classNames={dialogClasses}
      data-dialog-frame=""
      title={
        <DialogTitle kind="payment">{t("payments.register.title")}</DialogTitle>
      }
      centered
      size="xl"
      fullScreen={isMobile}
      returnFocus={returnFocus}
      overlayProps={APP_OVERLAY_PROPS}
      closeButtonProps={{ "aria-label": t("common.close") }}
    >
      <form onSubmit={submit} noValidate className={classes.formFrame}>
        <div className={classes.formScroll} data-autofocus tabIndex={-1}>
          {isMobile && <PaymentQrPanel />}
          <Text size="xs" className={ui.cMuted}>
            {t("payments.register.description")}
          </Text>

          <div className={classes.fixedGrid}>
            <div className={classes.fixedIsland}>
              {onOwnerChange ? (
                <Select
                  searchable
                  required
                  disabled={loading}
                  label={t("payments.register.userLabel")}
                  placeholder={t("payments.selectUserPlaceholder")}
                  value={owner?.uid ?? null}
                  data={users?.map((u) => ({
                    value: u.uid,
                    label: u.fullName,
                  }))}
                  onChange={onOwnerChange}
                  nothingFoundMessage={t("users.noMatches")}
                />
              ) : (
                owner && (
                  <>
                    <span className={classes.fixedLabel}>
                      {t("payments.register.userLabel")}
                    </span>
                    <div className={classes.fixedValue}>
                      <UserAvatar fullName={owner.fullName} size="sm" />
                      <Text size="sm" className={ui.fwSemibold}>
                        {owner.fullName}
                      </Text>
                    </div>
                  </>
                )
              )}{" "}
            </div>
            <div className={classes.fixedIsland}>
              <span className={classes.fixedLabel}>
                {t("payments.register.dateLabel")}
              </span>
              <div className={classes.fixedValue}>
                <CalendarDays size={uiTokens.icons.detail} aria-hidden="true" />
                <Text size="sm" className={ui.fwSemibold}>
                  {formatPaymentDate(openedAt, i18n.language)}
                </Text>
              </div>
            </div>
          </div>

          <div className={classes.formGrid}>
            <div className={classes.formFields}>
              <Controller
                control={form.control}
                name="amount"
                render={({ field, fieldState }) => (
                  <TextInput
                    name={field.name}
                    value={field.value}
                    onChange={field.onChange}
                    onBlur={field.onBlur}
                    ref={field.ref}
                    label={t("payments.register.amountLabel", {
                      currency: t("payments.currencyCode"),
                    })}
                    placeholder={t("payments.register.amountPlaceholder")}
                    inputMode="numeric"
                    leftSection={
                      <Text size="sm" className={ui.cMuted}>
                        $
                      </Text>
                    }
                    rightSection={
                      <Text size="xs" className={ui.cMuted}>
                        {t("payments.currencyCode")}
                      </Text>
                    }
                    error={
                      fieldState.error?.message
                        ? t(fieldState.error.message)
                        : undefined
                    }
                    disabled={loading}
                    required
                  />
                )}
              />
              <Controller
                control={form.control}
                name="concept"
                render={({ field, fieldState }) => (
                  <Select
                    label={t("payments.register.conceptLabel")}
                    placeholder={t("payments.register.conceptPlaceholder")}
                    description={t("payments.register.conceptHint")}
                    data={PAYMENT_CONCEPTS.map((value) => ({
                      value,
                      label: t(`payments.concepts.${value}`),
                    }))}
                    value={field.value}
                    onChange={(value) => field.onChange(value ?? "")}
                    onBlur={field.onBlur}
                    name={field.name}
                    ref={field.ref}
                    error={
                      fieldState.error?.message
                        ? t(fieldState.error.message)
                        : undefined
                    }
                    allowDeselect={false}
                    disabled={loading}
                    required
                  />
                )}
              />
              <Controller
                control={form.control}
                name="note"
                render={({ field, fieldState }) => (
                  <Textarea
                    name={field.name}
                    value={field.value}
                    onChange={field.onChange}
                    onBlur={field.onBlur}
                    ref={field.ref}
                    label={t("payments.register.noteLabel")}
                    placeholder={t("payments.register.notePlaceholder")}
                    error={
                      fieldState.error?.message
                        ? t(fieldState.error.message)
                        : undefined
                    }
                    autosize
                    minRows={1}
                    disabled={loading}
                  />
                )}
              />
              <Controller
                control={form.control}
                name="confirmed"
                render={({ field, fieldState }) => (
                  <div
                    className={[
                      classes.confirmBox,
                      field.value ? classes.confirmBoxChecked : "",
                    ]
                      .filter(Boolean)
                      .join(" ")}
                  >
                    <Checkbox
                      checked={field.value}
                      onChange={(event) =>
                        field.onChange(event.currentTarget.checked)
                      }
                      label={t("payments.register.confirmLabel")}
                      description={t("payments.register.confirmHelp")}
                      error={
                        fieldState.error?.message
                          ? t(fieldState.error.message)
                          : undefined
                      }
                      disabled={loading}
                    />
                  </div>
                )}
              />
            </div>
            {!isMobile && <PaymentQrPanel />}
          </div>
        </div>

        <div data-dialog-actions="" className={classes.footer}>
          <Text size="xs" className={[classes.footerHint, ui.cMuted].join(" ")}>
            {t(
              canSubmit
                ? "payments.register.footerReady"
                : "payments.register.footerHint",
            )}
          </Text>
          <Group className={[classes.footerActions, ui.gapSm].join(" ")}>
            <Button
              type="button"
              variant="default"
              onClick={onClose}
              disabled={loading}
            >
              {t("payments.register.cancel")}
            </Button>
            <Button
              type="submit"
              loading={loading}
              disabled={!canSubmit || loading}
              leftSection={
                loading || isMobile ? undefined : (
                  <Check size={uiTokens.icons.control} aria-hidden="true" />
                )
              }
            >
              {loading
                ? t("payments.register.submitting")
                : t("payments.register.submit")}
            </Button>
          </Group>
        </div>
      </form>
    </Modal>
  );
}
