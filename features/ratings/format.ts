type DateLike = Date | string | { toDate: () => Date };

function toDate(value: DateLike): Date {
  if (typeof value === "string") return new Date(value);
  if (value instanceof Date) return value;
  return value.toDate();
}

export function formatRatingDate(value: DateLike, language: string) {
  return new Intl.DateTimeFormat(language, { dateStyle: "medium" }).format(
    toDate(value),
  );
}

export function hasDifferentRatingDate(
  created: DateLike,
  updated: DateLike,
  language: string,
) {
  return (
    formatRatingDate(created, language) !== formatRatingDate(updated, language)
  );
}

export function formatRatingNumber(
  value: number,
  language: string,
  fractionDigits = 2,
) {
  return new Intl.NumberFormat(language, {
    maximumFractionDigits: fractionDigits,
  }).format(value);
}

export function formatRuffierIndex(value: number | null, language: string) {
  if (value === null) return "—";
  return formatRatingNumber(value, language, 1);
}
