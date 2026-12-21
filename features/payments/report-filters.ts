import type { TFunction } from "i18next";
import { formatPaymentAmount, formatPaymentConcept } from "./format";

export type PaymentReportFilters = {
  from: string;
  to: string;
  concept: string;
  method?: string;
  owner?: string;
  currency?: string;
  min?: string;
  max?: string;
  term?: string;
  period?: string;
};

export function paymentReportFilters(
  filters: PaymentReportFilters | undefined,
  first: string,
  last: string,
  t: TFunction,
  language: string,
) {
  const day = (value: string) =>
    new Date(value + "T12:00:00").toLocaleDateString(language, {
      dateStyle: "medium",
    });
  const { from, to, concept, method, owner, currency, min, max, term, period } =
    filters ?? {};
  const range =
    from && to
      ? day(from) + " – " + day(to)
      : from
        ? t("payments.finance.from") + " " + day(from)
        : to
          ? t("payments.finance.to") + " " + day(to)
          : first === last
            ? day(first)
            : day(first) + " – " + day(last);
  const amount = (value: string, unit: string) =>
    formatPaymentAmount(Math.round(Number(value) * 100), unit, language);
  const details = [
    period &&
      period !== "all" &&
      period !== "custom" &&
      (period === "1"
        ? t("payments.finance.month")
        : t("payments.finance.months", { n: period })),
    owner,
    concept && formatPaymentConcept(concept, t),
    method && t(`payments.methods.${method}`),
    currency,
    currency && min && t("payments.finance.min") + " " + amount(min, currency),
    currency && max && t("payments.finance.max") + " " + amount(max, currency),
    term?.trim() && "“" + term.trim() + "”",
  ].filter((value): value is string => Boolean(value));
  return { range, details };
}
