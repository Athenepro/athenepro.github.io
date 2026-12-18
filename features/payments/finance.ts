import type { LedgerPayment } from "./api/payments";
import { PAYMENT_CURRENCY } from "./constants";

export const initialFilters = {
  period: "all",
  from: "",
  to: "",
  owner: "",
  concept: "",
  term: "",
  min: "",
  max: "",
  currency: PAYMENT_CURRENCY,
};
export type Filters = typeof initialFilters;
export const dayKey = (date: Date) =>
  [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
export const paymentDay = (p: LedgerPayment) => dayKey(p.createdAt.toDate());
export function bounds(filters: Filters, now: Date) {
  if (filters.period === "all") return ["", ""];
  if (filters.period === "custom") return [filters.from, filters.to];
  return [
    dayKey(
      new Date(
        now.getFullYear(),
        now.getMonth() + 1 - Number(filters.period),
        1,
      ),
    ),
    dayKey(now),
  ];
}
const normalize = (value: string) =>
  value.trim().toLowerCase().normalize("NFD").replace(/\p{M}/gu, "");
export function filterPayments(
  records: LedgerPayment[],
  f: Filters,
  names: Map<string, string>,
  now: Date,
) {
  const [from, to] = bounds(f, now);
  const search = normalize(f.term);
  return records.filter((p) => {
    if (
      p.currency !== f.currency ||
      (f.owner && p.ownerUid !== f.owner) ||
      (f.concept && p.concept !== f.concept)
    )
      return false;
    if (
      (f.min && p.amountCents < Math.round(Number(f.min) * 100)) ||
      (f.max && p.amountCents > Math.round(Number(f.max) * 100))
    )
      return false;
    const day = paymentDay(p);
    return (
      (!from || day >= from) &&
      (!to || day <= to) &&
      (!search ||
        normalize(
          [names.get(p.ownerUid), p.paymentId, p.paymentNumber, p.note].join(
            " ",
          ),
        ).includes(search))
    );
  });
}
export function totals<T>(
  rows: T[],
  key: (r: T) => string,
  amount: (r: T) => number,
) {
  const result = new Map<string, number>();
  for (const row of rows) {
    const k = key(row);
    result.set(k, (result.get(k) ?? 0) + amount(row));
  }
  return result;
}
export function timeline(rows: LedgerPayment[], filters: Filters, now: Date) {
  const [from, to] = bounds(filters, now);
  const daily = totals(rows, paymentDay, (r) => r.amountCents);
  const dates = [...daily.keys()].sort();
  const [recentStart, today] = bounds({ ...filters, period: "6" }, now);
  const first = from || dates[0] || (to && to < recentStart ? to : recentStart);
  const last = to || dates[dates.length - 1] || (first > today ? first : today);
  const start = new Date(first + "T12:00:00Z"),
    end = new Date(last + "T12:00:00Z");
  const months =
    (end.getUTCFullYear() - start.getUTCFullYear()) * 12 +
    end.getUTCMonth() -
    start.getUTCMonth() +
    1;
  const byDay = months === 1;
  const step = Math.ceil(
    (byDay ? end.getUTCDate() - start.getUTCDate() + 1 : months) / 6,
  );
  const cursor = new Date(start);
  const buckets = [];
  while (cursor <= end) {
    const lower = cursor.toISOString().slice(0, 10);
    if (byDay) cursor.setUTCDate(cursor.getUTCDate() + step);
    else cursor.setUTCMonth(cursor.getUTCMonth() + step, 1);
    const upper = new Date(Math.min(end.getTime(), cursor.getTime() - 86400000))
      .toISOString()
      .slice(0, 10);
    let cents = 0;
    for (const [day, value] of daily)
      if (day >= lower && day <= upper) cents += value;
    buckets.push({ from: lower, to: upper, cents });
  }
  return buckets;
}
function csvCell(value: string) {
  const safe = /^\s*[=+@-]/.test(value) ? "'" + value : value;
  return '"' + safe.replaceAll('"', '""') + '"';
}
export function paymentCsv(
  headers: string[],
  rows: LedgerPayment[],
  name: (uid: string) => string,
  concept: (value: string) => string,
) {
  return [
    headers,
    ...rows.map((p) => [
      p.paymentId,
      String(p.paymentNumber),
      p.createdAt.toDate().toISOString(),
      name(p.ownerUid),
      concept(p.concept),
      p.currency,
      (p.amountCents / 100).toFixed(2),
      p.paymentMethod,
    ]),
  ]
    .map((row) => row.map(csvCell).join(";"))
    .join("\r\n");
}
