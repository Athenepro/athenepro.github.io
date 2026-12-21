import type { TFunction } from "i18next";
import {
  downloadPages,
  encodePage,
  wrapText,
  type Page,
} from "@/lib/export/pages";
import {
  paymentReportFilters,
  type PaymentReportFilters,
} from "./report-filters";
import {
  drawReportFilters,
  drawReportHeader,
} from "@/lib/export/report-header";
import { A4_PORTRAIT } from "@/lib/export/pdf";
import { reportTheme, type ReportEdition } from "@/styles/nord";
import {
  formatPaymentAmount,
  formatPaymentConcept,
  formatPaymentDate,
} from "./format";
import type { LedgerPayment } from "./api/payments";
import { dayKey } from "./finance";

export const MOVEMENTS_PER_PAGE = 8;

export async function downloadMovements(
  records: LedgerPayment[],
  names: Map<string, string>,
  format: "pdf" | "jpg",
  t: TFunction,
  language: string,
  title = t("payments.finance.movements"),
  edition: ReportEdition = "print",
  filters?: PaymentReportFilters,
) {
  if (!records.length) return;
  const reportInk = reportTheme(edition);
  const dates = records
    .map((record) => dayKey(record.createdAt.toDate()))
    .sort();
  const { range, details } = paymentReportFilters(
    filters,
    dates[0],
    dates[dates.length - 1],
    t,
    language,
  );

  const canvas = document.createElement("canvas");
  canvas.width = 1240;
  canvas.height = 1754;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas unavailable");
  const font = (size: number, bold = false) =>
    (bold ? "700 " : "400 ") + size + "px sans-serif";
  const currency = records[0].currency;
  const singleCurrency = records.every((p) => p.currency === currency);
  const total = records.reduce((sum, p) => sum + p.amountCents, 0);
  const rows = records.map((p) => {
    ctx.font = font(26, true);
    const user = wrapText(
      ctx,
      names.get(p.ownerUid) ?? t("payments.finance.missing"),
      760,
    );
    ctx.font = font(23);
    const info = wrapText(
      ctx,
      formatPaymentConcept(p.concept, t) +
        "  ·  " +
        t(`payments.methods.${p.paymentMethod}`),
      1090,
    );
    return {
      user,
      info,
      p,
      height: Math.max(160, 85 + 34 * (user.length + info.length)),
    };
  });
  const groups: (typeof rows)[] = [];
  let used = 0;
  for (const row of rows) {
    if (
      !groups.length ||
      groups[groups.length - 1].length === MOVEMENTS_PER_PAGE ||
      used + row.height > 1320
    ) {
      groups.push([]);
      used = 0;
    }
    groups[groups.length - 1].push(row);
    used += row.height;
  }
  const pages: Page[] = [];
  const text = (
    label: string,
    x: number,
    y: number,
    size: number,
    color: string,
    bold = false,
    right = false,
    max = 1090,
  ) => {
    ctx.fillStyle = color;
    ctx.textAlign = right ? "right" : "left";
    ctx.font = font(size, bold);
    ctx.fillText(label, x, y, max);
  };
  const now = new Date();
  for (const [i, group] of groups.entries()) {
    ctx.fillStyle = reportInk.paper;
    ctx.fillRect(0, 0, 1240, 1754);
    drawReportHeader(ctx, t, title, range, edition);
    const offset = drawReportFilters(ctx, t, edition, details);
    if (singleCurrency) {
      text(
        t("payments.summary.total"),
        1168,
        194 + offset,
        22,
        reportInk.muted,
        false,
        true,
      );
      text(
        formatPaymentAmount(total, currency, language),
        1168,
        238 + offset,
        36,
        reportInk.accent,
        true,
        true,
        530,
      );
    }
    text(
      t("payments.count", { count: records.length }),
      72,
      238 + offset,
      26,
      reportInk.muted,
      true,
    );
    let y = 276 + offset;
    for (const [index, { user, info, p, height }] of group.entries()) {
      if (reportInk.color && index % 2 === 0) {
        ctx.fillStyle = reportInk.panel;
        ctx.beginPath();
        ctx.roundRect(52, y, 1136, height - 8, 14);
        ctx.fill();
      } else if (!reportInk.color) {
        ctx.fillStyle = reportInk.rule;
        ctx.fillRect(72, y, 1096, 1);
      }
      text(
        formatPaymentAmount(p.amountCents, p.currency, language),
        1168,
        y + 49,
        28,
        reportInk.accent,
        true,
        true,
        315,
      );
      let baseline = y + 49;
      for (const line of user) {
        text(line, 72, baseline, 26, reportInk.text, true);
        baseline += 34;
      }
      for (const line of info) {
        text(line, 72, baseline, 23, reportInk.text);
        baseline += 34;
      }
      text(
        formatPaymentDate(p.createdAt, language) + "  ·  #" + p.paymentNumber,
        72,
        baseline,
        22,
        reportInk.muted,
      );
      y += height;
    }
    text(
      t("common.page", { page: i + 1, pages: groups.length }),
      1168,
      1700,
      22,
      reportInk.muted,
      false,
      true,
    );
    pages.push(await encodePage(canvas, A4_PORTRAIT));
  }
  await downloadPages(
    pages,
    `AthenePro-${title}-${dayKey(now)}.${format}`,
    edition,
  );
}
