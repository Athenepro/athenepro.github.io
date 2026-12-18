import { it, expect } from "vitest";
import { Timestamp } from "firebase/firestore";
import {
  filterPayments,
  initialFilters,
  paymentCsv,
  timeline,
} from "../finance";
import type { LedgerPayment } from "../api/payments";

const now = new Date(2026, 2, 31, 23, 59);
const payment: LedgerPayment = {
  ownerUid: "a",
  paymentId: "p",
  paymentNumber: 1,
  createdAt: Timestamp.fromDate(now),
  currency: "COP",
  concept: "monthly",
  paymentMethod: "transfer",
  amountCents: 9500000,
  note: "Caja",
};
it("combines inclusive local dates, amounts, owner, currency, concept and search", () => {
  const rows = [
    payment,
    { ...payment, currency: "USD" },
    { ...payment, ownerUid: "b" },
    { ...payment, concept: "extras" },
    { ...payment, amountCents: 9499999 },
    { ...payment, createdAt: Timestamp.fromDate(new Date(2026, 2, 30)) },
  ];
  const filters = {
    ...initialFilters,
    period: "custom",
    from: "2026-03-31",
    to: "2026-03-31",
    owner: "a",
    concept: "monthly",
    min: "95000",
    max: "95000",
    term: "perez",
  };
  expect(
    filterPayments(rows, filters, new Map([["a", "Ana Pérez"]]), now),
  ).toEqual([payment]);
});
it("retains zero months and reconciles every bucket with the filtered total", () => {
  const older = {
    ...payment,
    createdAt: Timestamp.fromDate(new Date(2026, 0, 31)),
  };
  const points = timeline(
    [older, payment, payment],
    { ...initialFilters, period: "3" },
    now,
  );
  expect(points.map((p) => p.cents)).toEqual([9500000, 0, 19000000]);
  expect(timeline([], initialFilters, now).map((p) => p.cents)).toEqual([
    0, 0, 0, 0, 0, 0,
  ]);
});
it("escapes quoted text and formula prefixes on CSV export", () => {
  const csv = paymentCsv(
    [],
    [payment],
    () => '=1+"2"',
    (c) => c,
  );
  expect(csv).toContain(`"'=1+""2"""`);
  expect(csv).toContain('"95000.00"');
});
