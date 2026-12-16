"use client";

import {
  Button,
  Checkbox,
  Group,
  Modal,
  Text,
  TextInput,
  Textarea,
} from "@mantine/core";
import { useMediaQuery } from "@mantine/hooks";
import { CalendarDays, Check, Lock } from "lucide-react";
import { useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslation } from "react-i18next";
import { APP_OVERLAY_PROPS } from "@/components/shared/overlay-props";
import { UserAvatar } from "@/features/users/components/user-avatar";
import type { UserDocument } from "@/lib/firebase/schemas";
import { uiTokens } from "@/styles/theme";
import { formatPaymentDate } from "../format";
import {
  paymentFormDefaults,
  paymentFormSchema,
  type PaymentFormInput,
  type PaymentFormOutput,
} from "../schemas/payment-form";
import { PaymentQrPanel } from "./payment-qr-panel";
import { registerModalClassNames } from "./payment-register-modal.style";
import classes from "./payment-register-modal.styles.module.css";

export function PaymentRegisterModal({
  opened,
  owner,
  loading = false,
  returnFocus = true,
  onClose,
  onSubmit,
}: {
  opened: boolean;
  owner: UserDocument | null;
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

  if (!owner) return null;

  const amountNumber = Number(String(amount ?? "").replace(/[^\d]/g, ""));
  const canSubmit =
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
      title={t("payments.register.title")}
      centered
      size="xl"
      fullScreen={isMobile}
      returnFocus={returnFocus}
      overlayProps={APP_OVERLAY_PROPS}
      closeButtonProps={{ "aria-label": t("common.close") }}
      classNames={registerModalClassNames}
    >
      <form onSubmit={submit} noValidate className={classes.formFrame}>
        <div className={classes.formScroll}>
          <Text size="xs" c="dimmed">
            {t("payments.register.description")}
          </Text>

          <div className={classes.fixedPanel}>
            <div className={classes.fixedPanelHead}>
              <div className={classes.fixedPanelTitle}>
                <Lock size={uiTokens.icons.detail} aria-hidden="true" />
                <Text size="xs" fw={700}>
                  {t("payments.register.fixedTitle")}
                </Text>
              </div>
              <Text size="xs" c="dimmed">
                {t("payments.register.fixedBadge")}
              </Text>
            </div>
            <div className={classes.fixedGrid}>
              <div className={classes.fixedField}>
                <span className={classes.fixedLabel}>
                  {t("payments.register.userLabel")}
                </span>
                <div className={classes.fixedValue} aria-readonly="true">
                  <UserAvatar fullName={owner.fullName} size="sm" />
                  <Text size="sm" fw={600}>
                    {owner.fullName}
                  </Text>
                </div>
              </div>
              <div className={classes.fixedField}>
                <span className={classes.fixedLabel}>
                  {t("payments.register.dateLabel")}
                </span>
                <div
                  className={[classes.fixedValue, classes.fixedValueMuted]
                    .filter(Boolean)
                    .join(" ")}
                  aria-readonly="true"
                >
                  <CalendarDays
                    size={uiTokens.icons.detail}
                    aria-hidden="true"
                  />
                  <Text size="sm" fw={500}>
                    {formatPaymentDate(openedAt, i18n.language)}
                  </Text>
                </div>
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
                    {...field}
                    label={t("payments.register.amountLabel", {
                      currency: t("payments.currencyCode"),
                    })}
                    placeholder={t("payments.register.amountPlaceholder")}
                    inputMode="numeric"
                    leftSection={
                      <Text size="sm" c="dimmed">
                        $
                      </Text>
                    }
                    rightSection={
                      <Text size="xs" c="dimmed">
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
                  <TextInput
                    {...field}
                    label={t("payments.register.conceptLabel")}
                    placeholder={t("payments.register.conceptPlaceholder")}
                    description={t("payments.register.conceptHint")}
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
                name="note"
                render={({ field, fieldState }) => (
                  <Textarea
                    {...field}
                    label={t("payments.register.noteLabel")}
                    placeholder={t("payments.register.notePlaceholder")}
                    error={
                      fieldState.error?.message
                        ? t(fieldState.error.message)
                        : undefined
                    }
                    autosize
                    minRows={3}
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
            <PaymentQrPanel />
          </div>
        </div>

        <div className={classes.footer}>
          <Text size="xs" c="dimmed" className={classes.footerHint}>
            {t(
              canSubmit
                ? "payments.register.footerReady"
                : "payments.register.footerHint",
            )}
          </Text>
          <Group gap="sm" className={classes.footerActions}>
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
                loading ? undefined : (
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
