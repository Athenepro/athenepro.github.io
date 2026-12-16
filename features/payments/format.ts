type DateLike = Date | string | { toDate: () => Date };

function toDate(value: DateLike): Date {
  if (typeof value === "string") return new Date(value);
  if (value instanceof Date) return value;
  return value.toDate();
}

export function formatPaymentDate(value: DateLike, language: string) {
  return new Intl.DateTimeFormat(language, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(toDate(value));
}

export function formatPaymentAmount(
  amountCents: number,
  currency: string,
  language: string,
) {
  return new Intl.NumberFormat(language, {
    style: "currency",
    currency,
    maximumFractionDigits: currency === "COP" ? 0 : 2,
  }).format(amountCents / 100);
}
