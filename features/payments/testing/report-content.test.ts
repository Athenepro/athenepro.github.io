import { expect, it, vi } from "vitest";
import { clientProfile, reportBrowser } from "@/testing/report";
import { createTestI18n } from "@/testing/i18n";
import { downloadFinance } from "../finance-report";
import { downloadMovements } from "../movement-report";
import { downloadReceipt } from "../receipt";
import type { LedgerPayment } from "../api/payments";

const t = createTestI18n("es").getFixedT("es");
const payment: LedgerPayment = {
  ownerUid: clientProfile.uid,
  paymentId: "ref 02",
  paymentNumber: 2,
  amountCents: 4500000,
  currency: "COP",
  paymentMethod: "transfer",
  concept: "monthly",
  note: "Caja sur",
  createdAt: clientProfile.createdAt,
};
const names = new Map([[payment.ownerUid, clientProfile.fullName]]);
it("preserves receipt references, amount and note while sanitizing only the filename", async () => {
  const out = reportBrowser();
  await downloadReceipt(
    payment,
    clientProfile.fullName,
    "pdf",
    t,
    "es",
    "color",
  );
  expect(out.names).toEqual(["AthenePro-recibo-2-ref_02 (color).pdf"]);
  expect(out.text).toEqual(
    expect.arrayContaining([
      "ref 02",
      "#2",
      "Caja sur",
      "Mensualidad",
      clientProfile.fullName,
      expect.stringMatching(/COP\s*45\.000/),
    ]),
  );
  expect(await out.files[0].text()).toContain("/Count 1");
  expect(document.querySelector("a[download]")).toBeNull();
  vi.advanceTimersByTime(1000);
  expect(out.revoke).toHaveBeenCalledWith("blob:test-report");
});
it("retains fractional amounts on an English receipt without a note", async () => {
  const out = reportBrowser();
  const en = createTestI18n("en").getFixedT("en");
  await downloadReceipt(
    { ...payment, currency: "USD", amountCents: 1234, note: null },
    "Alex",
    "jpg",
    en,
    "en",
  );
  expect(out.names).toEqual(["AthenePro-receipt-2-ref_02.jpg"]);
  expect(out.files[0].type).toBe("image/jpeg");
  expect(out.text).toContainEqual(expect.stringMatching(/USD\s*12\.34/));
  expect(out.text).not.toContain(en("payments.detail.note"));
});
it("keeps the receipt total and identifier together on the final sheet of a long receipt", async () => {
  const out = reportBrowser(24);
  await downloadReceipt(
    { ...payment, note: "line ".repeat(99) + "end", concept: "C".repeat(120) },
    "Ana ".repeat(30),
    "pdf",
    t,
    "es",
  );
  expect(out.pages.length).toBeGreaterThan(1);
  expect(out.pages.flat().join(" ")).toContain("end");
  expect(out.pages.at(-1)).toEqual(
    expect.arrayContaining(["ref 02", t("payments.receipt.total")]),
  );
  expect(out.pages[0]).not.toContain(t("payments.receipt.total"));
});
it("exports every movement across pages with filters and a single-currency total", async () => {
  const out = reportBrowser();
  const rows = Array.from({ length: 9 }, (_, i) => ({
    ...payment,
    paymentNumber: i + 1,
    paymentId: "p" + i,
  }));
  await downloadMovements(rows, names, "jpg", t, "es", undefined, "color", {
    from: "2026-01-01",
    to: "2026-01-31",
    concept: "monthly",
    term: "caja",
  });
  expect(out.pages).toHaveLength(2);
  expect(out.pages[1].join(" ")).toContain("#9");
  for (const page of out.pages) {
    expect(page.join(" ")).toContain("“caja”");
    expect(page.join(" ")).toMatch(/405[.,]?000/);
  }
  expect(out.names[0]).toMatch(/\.zip$/);
  const zip = await out.files[0].text();
  expect(zip).toContain("0001 (color).jpg");
  expect(zip).toContain("0002 (color).jpg");
});
it("never adds different currencies and marks an unknown owner", async () => {
  const out = reportBrowser();
  await downloadMovements([], names, "jpg", t, "es");
  expect(out.files).toEqual([]);
  await downloadMovements(
    [payment, { ...payment, currency: "USD", ownerUid: "missing" }],
    names,
    "pdf",
    t,
    "es",
  );
  expect(out.text.join(" ")).toContain(t("payments.finance.missing"));
  expect(out.text).not.toContain(t("payments.summary.total"));
  expect(out.files[0].type).toBe("application/pdf");
});
it("calculates shares against the entire finance report across concept pages", async () => {
  const out = reportBrowser();
  const segments: [string, number][] = Array.from({ length: 6 }, (_, i) => [
    "Legacy " + i,
    10000,
  ]);
  segments.push(["monthly", 40000]);
  await downloadFinance(
    {
      segments,
      stats: [
        ["Total", 1000],
        ["Pagos", 7],
      ],
      currency: "COP",
      total: 100000,
      points: [
        { from: "2026-01-01", to: "2026-01-01", cents: 0 },
        { from: "2026-01-02", to: "2026-01-04", cents: 100000 },
      ],
    },
    "pdf",
    t,
    "es",
    "color",
  );
  expect(out.pages[0].filter((line) => line === "10%")).toHaveLength(6);
  expect(out.pages[1]).toContain("40%");
  expect(out.pages[1]).toContain("Mensualidad");
  expect(await out.files[0].text()).toContain("/Count 2");
});
it("exports a zero-value period without invalid percentages", async () => {
  const out = reportBrowser();
  await downloadFinance(
    {
      segments: [["extras", 0]],
      stats: [["Total", 0]],
      currency: "COP",
      total: 0,
      points: [{ from: "2026-01-01", to: "2026-01-01", cents: 0 }],
    },
    "jpg",
    t,
    "es",
  );
  expect(out.text).toContain("0%");
  expect(out.text.join(" ")).not.toMatch(/NaN|Infinity/);
  expect(out.files[0].type).toBe("image/jpeg");
});
it("prevents all financial downloads without canvas support", async () => {
  const out = reportBrowser();
  vi.mocked(HTMLCanvasElement.prototype.getContext).mockReturnValue(null);
  await expect(downloadReceipt(payment, "Ana", "jpg", t, "es")).rejects.toThrow(
    "Canvas unavailable",
  );
  await expect(
    downloadMovements([payment], names, "jpg", t, "es"),
  ).rejects.toThrow("Canvas unavailable");
  await expect(
    downloadFinance(
      { segments: [], points: [], stats: [], total: 0, currency: "COP" },
      "pdf",
      t,
      "es",
    ),
  ).rejects.toThrow("Canvas unavailable");
  expect(out.files).toEqual([]);
});
it("retains very long payment references over a page break", async () => {
  const out = reportBrowser(26);
  const ref = "R".repeat(1000);
  await downloadReceipt({ ...payment, paymentId: ref }, "Ana", "pdf", t, "es");
  expect(out.pages.length).toBeGreaterThan(1);
  expect(out.text.filter((s) => /^R+$/.test(s)).join("")).toEqual(ref);
  expect(out.pages.at(-1)).toContain(t("payments.receipt.total"));
});
it("renders explicit start bounds, empty periods and historical string dates", async () => {
  const { timeline, initialFilters } = await import("../finance");
  const { formatPaymentDate } = await import("../format");
  const { paymentReportFilters } = await import("../report-filters");
  const now = new Date(2026, 5, 10);
  expect(formatPaymentDate(now.toISOString(), "es")).toBe(
    formatPaymentDate(now, "es"),
  );
  expect(timeline([], initialFilters, now).at(-1)?.to).toBe("2026-06-10");
  expect(
    timeline(
      [],
      { ...initialFilters, period: "custom", to: "2020-02-01" },
      now,
    )[0].from,
  ).toBe("2020-02-01");
  expect(
    timeline(
      [],
      { ...initialFilters, period: "custom", from: "2030-01-01" },
      now,
    )[0].to,
  ).toBe("2030-01-01");
  const filters = paymentReportFilters(
    { from: "2025-03-01", to: "", period: "1", concept: "" },
    "",
    "",
    t,
    "es",
  );
  expect(filters.range).toContain(t("payments.finance.from"));
  expect(filters.details).toContain(t("payments.finance.month"));
});
