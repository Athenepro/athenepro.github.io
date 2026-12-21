import { expect, it } from "vitest";
import { createTestI18n } from "@/testing/i18n";
import { paymentReportFilters } from "../report-filters";

const t = createTestI18n("es").getFixedT("es");

it("shows selected bounds instead of first and last matching transactions", () => {
  const report = paymentReportFilters(
    {
      from: "2026-01-01",
      to: "2026-03-31",
      owner: "Ana",
      period: "3",
      concept: "monthly",
      currency: "COP",
      min: "10",
      max: "90",
      term: "  caja ",
    },
    "2026-01-21",
    "2026-02-15",
    t,
    "es",
  );
  expect(report.range).toBe("1 ene 2026 – 31 mar 2026");
  expect(report.details).toEqual([
    "Últimos 3 meses",
    "Ana",
    "Mensualidad",
    "COP",
    expect.stringContaining("Mínimo 10"),
    expect.stringContaining("Máximo 90"),
    "“caja”",
  ]);
});
it("keeps open-ended dates and skips empty criteria", () => {
  const report = paymentReportFilters(
    { from: "", to: "2026-03-31", concept: "", method: "cash", term: " " },
    "2026-01-21",
    "2026-02-15",
    t,
    "es",
  );
  expect(report.range).toBe("Hasta 31 mar 2026");
  expect(report.details).toEqual(["Efectivo"]);
  expect(
    paymentReportFilters(undefined, "2026-01-21", "2026-01-21", t, "es")
      .details,
  ).toEqual([]);
});
