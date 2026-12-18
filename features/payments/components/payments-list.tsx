"use client";

import { Badge, ScrollArea, Stack, UnstyledButton } from "@mantine/core";
import { CalendarDays, CheckCircle2, Eye } from "lucide-react";
import { useTranslation } from "react-i18next";
import type { Payment } from "@/lib/firebase/schemas";
import { uiTokens } from "@/styles/theme";
import {
  formatPaymentAmount,
  formatPaymentConcept,
  formatPaymentDate,
} from "../format";
import classes from "./payments-list.styles.module.css";

export function PaymentsList({
  payments,
  onSelect,
}: {
  payments: Payment[];
  onSelect: (payment: Payment) => void;
}) {
  const { t, i18n } = useTranslation();
  const language = i18n.language;

  return (
    <ScrollArea className={classes.listScroll} type="auto">
      <Stack
        component="ul"
        className={[classes.list, classes.gapXxs].join(" ")}
      >
        {payments.map((payment) => (
          <li key={payment.paymentId}>
            <UnstyledButton
              className={classes.paymentRow}
              onClick={() => onSelect(payment)}
            >
              <span className={classes.rowDate}>
                <span className={classes.rowIcon} aria-hidden="true">
                  <CalendarDays
                    size={uiTokens.icons.detail}
                    aria-hidden="true"
                  />
                </span>
                <span className={classes.rowMain}>
                  <span className={classes.rowPrimary}>
                    {formatPaymentDate(payment.createdAt, language)}
                  </span>
                  <span className={classes.rowSecondary}>
                    {formatPaymentConcept(payment.concept, t)}
                    {" · "}
                    {t(`payments.methods.${payment.paymentMethod}`)}
                  </span>
                </span>
              </span>
              <span>
                <span className={classes.rowAmount}>
                  {formatPaymentAmount(
                    payment.amountCents,
                    payment.currency,
                    language,
                  )}
                </span>
                <span className={classes.rowAmountSub}>
                  #{payment.paymentNumber} · {payment.paymentId}
                </span>
              </span>
              <span className={classes.rowStatus}>
                <Badge
                  color="green"
                  variant="light"
                  size="xs"
                  radius="sm"
                  leftSection={
                    <CheckCircle2
                      size={uiTokens.icons.detail}
                      aria-hidden="true"
                    />
                  }
                >
                  {t("payments.list.received")}
                </Badge>
              </span>
              <span className={classes.rowChevron} aria-hidden="true">
                <Eye size={uiTokens.icons.action} aria-hidden="true" />
              </span>
            </UnstyledButton>
          </li>
        ))}
      </Stack>
    </ScrollArea>
  );
}
