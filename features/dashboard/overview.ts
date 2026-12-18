import type { UserDocument } from "@/lib/firebase/schemas";

export const categories = ["soon", "expired", "unknown", "assessment"] as const;
export type Category = (typeof categories)[number];
export type Preferences = { days: number; interval: number };
export const defaults: Preferences = { days: 7, interval: 60 };
export const dayMs = 86400000;
// Use local calendar dates for events. A membership end date is a civil day, independent of the time zone.
export function eventDay(date: Date) {
  return Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / dayMs;
}
export function dayString(day: number) {
  return new Date(day * dayMs).toISOString().slice(0, 10);
}
export function latestPayments(
  rows: readonly { ownerUid: string; createdAt: { toDate(): Date } }[],
) {
  const days = new Map<string, number>();
  for (const { ownerUid, createdAt } of rows) {
    const day = eventDay(createdAt.toDate());
    days.set(ownerUid, Math.max(days.get(ownerUid) ?? -Infinity, day));
  }
  return days;
}
export function expirationDay(paymentDay: number) {
  const date = new Date(paymentDay * dayMs);
  const year = date.getUTCFullYear();
  const month = date.getUTCMonth() + 1;
  const lastDay = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  return Date.UTC(year, month, Math.min(date.getUTCDate(), lastDay)) / dayMs;
}
export type OverviewData = {
  users: UserDocument[];
  lastPayment: Map<string, number>;
  latest: Map<string, number>;
  reviewed: string[];
  prefs: Preferences;
  today: number;
};
export type Member = ReturnType<typeof members>[number];
function members(data: OverviewData) {
  const { today, prefs } = data;
  const reviewed = new Set(data.reviewed);
  return data.users
    .filter((u) => u.status === "active")
    .map((user) => {
      const lastPayment = data.lastPayment.get(user.uid) ?? null;
      const expiry = lastPayment === null ? null : expirationDay(lastPayment);
      const test = data.latest.get(user.uid) ?? null;
      const left = expiry === null ? null : expiry - today;
      const tenure = today - eventDay(user.createdAt.toDate());
      const alerts: Category[] = [];
      if (left === null) alerts.push("unknown");
      else if (left < 0) alerts.push("expired");
      else if (left < prefs.days) alerts.push("soon");
      if (test === null || today - test >= prefs.interval)
        alerts.push("assessment");
      const key = (category: Category) =>
        JSON.stringify([
          user.uid,
          category,
          category === "assessment" ? test : expiry,
        ]);
      const pending = alerts.filter((c) => !reviewed.has(key(c)));
      const intake =
        lastPayment === null ? "unpaid" : test === null ? "paidOnly" : "both";
      return {
        user,
        lastPayment,
        expiry,
        test,
        left,
        tenure,
        alerts,
        pending,
        key,
        intake,
      };
    });
}
export const groups = ["both", "paidOnly", "unpaid"] as const;
export function overview(data: OverviewData) {
  const active = members(data);
  const dated = active
    .filter((p) => p.left !== null)
    .sort((a, b) => Number(a.left) - Number(b.left));
  const category = (c: Category) =>
    active
      .filter((p) => p.alerts.includes(c))
      .sort((a, b) =>
        c === "assessment"
          ? (a.test ?? -Infinity) - (b.test ?? -Infinity)
          : Number(a.left) - Number(b.left),
      );
  const pending = (c: Category) =>
    category(c).filter((p) => p.pending.includes(c));
  const range = (start: number, end: number) =>
    dated.filter((p) => Number(p.left) >= start && Number(p.left) < end);
  const week = range(0, 7).filter((p) => p.pending.includes("soon"));
  const month = range(0, 30);
  const newUsers = active
    .filter((p) => p.tenure >= 0 && p.tenure < 30)
    .sort((a, b) => a.tenure - b.tenure);
  const reviewed = active.flatMap((person) =>
    person.alerts
      .filter((c) => !person.pending.includes(c))
      .map((c) => ({ person, category: c })),
  );
  return {
    active,
    dated,
    category,
    pending,
    range,
    week,
    month,
    newUsers,
    reviewed,
    overlap: active.filter((p) => p.pending.length > 1),
    total: active.reduce((sum, p) => sum + p.alerts.length, 0),
    recent: active.length - category("assessment").length,
  };
}
export type Summary = ReturnType<typeof overview>;
