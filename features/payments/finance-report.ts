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
import { dayKey, type timeline } from "./finance";
import { formatPaymentAmount, formatPaymentConcept } from "./format";

type Summary = {
  stats: (string | number)[][];
  segments: [string, number][];
  points: ReturnType<typeof timeline>;
  currency: string;
  total: number;
  filters?: PaymentReportFilters;
};

export const conceptsPerSheet = 6;

export async function downloadFinance(
  { stats, segments, points, currency, total, filters }: Summary,
  format: "jpg" | "pdf",
  t: TFunction,
  language: string,
  edition: ReportEdition = "print",
) {
  const reportInk = reportTheme(edition);
  const canvas = document.createElement("canvas");
  canvas.width = 1240;
  canvas.height = 1754;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas unavailable");
  const money = (value: number) =>
    formatPaymentAmount(value, currency, language);
  const { range, details } = paymentReportFilters(
    filters,
    points[0].from,
    points[points.length - 1].to,
    t,
    language,
  );
  const date = (day: string) =>
    new Date(day + "T12:00:00").toLocaleDateString(language, {
      dateStyle: "medium",
    });
  const text = (
    value: string | number,
    x: number,
    y: number,
    size: number,
    color: string = reportInk.text,
    width = 1080,
    align: CanvasTextAlign = "left",
    bold = false,
  ) => {
    ctx.fillStyle = color;
    ctx.font = (bold ? "700 " : "400 ") + size + "px sans-serif";
    ctx.textAlign = align;
    ctx.fillText(String(value), x, y, width);
  };
  const box = (x: number, y: number, w: number, h: number, color: string) => {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);
  };
  const pages: Page[] = [];
  const count = Math.ceil(segments.length / conceptsPerSheet);
  const peak = Math.max(1, ...points.map((p) => p.cents));
  for (let page = 0; page < count; page++) {
    box(0, 0, 1240, 1754, reportInk.paper);
    drawReportHeader(ctx, t, t("payments.finance.overview"), range, edition);
    drawReportFilters(ctx, t, edition, details);
    stats.forEach(([label, value], i) => {
      const x = 72 + (i % 2) * 558,
        y = 256 + Math.floor(i / 2) * 140;
      if (reportInk.color) {
        ctx.fillStyle = i === 0 ? reportInk.panel : reportInk.alternate;
        ctx.beginPath();
        ctx.roundRect(x - 18, y, 546, 120, 16);
        ctx.fill();
      }
      text(label, x, y + 39, 23, reportInk.muted, 530);
      text(value, x, y + 90, 36, reportInk.accent, 530, "left", true);
    });
    text(
      t("payments.finance.trend") + " · " + currency,
      72,
      598,
      32,
      reportInk.text,
      1080,
      "left",
      true,
    );
    for (let i = 0; i < 4; i++) box(72, 690 + i * 78, 1096, 1, reportInk.rule);
    const spacing = 1096 / points.length;
    const coords = points.map((point, i) => ({
      x: 72 + spacing * (i + 0.5),
      y: 924 - (234 * point.cents) / peak,
      ...point,
    }));
    ctx.beginPath();
    coords.forEach(({ x, y }) => ctx.lineTo(x, y));
    if (reportInk.color) {
      ctx.save();
      ctx.lineTo(coords[coords.length - 1].x, 924);
      ctx.lineTo(coords[0].x, 924);
      ctx.fillStyle = reportInk.panel;
      ctx.fill();
      ctx.restore();
      ctx.beginPath();
      coords.forEach(({ x, y }) => ctx.lineTo(x, y));
    }
    ctx.strokeStyle = reportInk.accent;
    ctx.lineWidth = 3;
    ctx.stroke();
    for (const { x, y, cents, from, to } of coords) {
      ctx.fillStyle = reportInk.accent;
      ctx.beginPath();
      ctx.arc(x, y, 6, 0, 2 * Math.PI);
      ctx.fill();
      text(
        money(cents),
        x,
        964,
        22,
        reportInk.text,
        spacing - 12,
        "center",
        true,
      );
      text(date(from), x, 996, 20, reportInk.muted, spacing - 10, "center");
      if (from !== to)
        text(date(to), x, 1024, 20, reportInk.muted, spacing - 10, "center");
    }
    text(
      t("payments.finance.byConcept"),
      72,
      1080,
      32,
      reportInk.text,
      1080,
      "left",
      true,
    );
    const start = page * conceptsPerSheet;
    segments
      .slice(start, start + conceptsPerSheet)
      .forEach(([key, value], i) => {
        const y = 1148 + i * 88,
          share = total ? value / total : 0;
        ctx.font = "400 21px sans-serif";
        const lines = wrapText(ctx, formatPaymentConcept(key, t), 680);
        lines.forEach((line, j) =>
          text(
            line,
            72,
            y + (j - (lines.length - 1) / 2) * 19,
            19,
            reportInk.text,
            680,
          ),
        );
        text(money(value), 1040, y, 23, reportInk.text, 266, "right", true);
        text(
          Math.round(share * 100) + "%",
          1168,
          y,
          22,
          reportInk.muted,
          112,
          "right",
        );
        box(72, y + 35, 1096, 1, reportInk.rule);
        box(
          72,
          y + 34,
          1096 * share,
          reportInk.color ? 7 : 3,
          reportInk.color ? reportInk.accent : reportInk.muted,
        );
      });
    text(
      t("common.page", { page: page + 1, pages: count }),
      1168,
      1710,
      22,
      reportInk.muted,
      500,
      "right",
    );
    pages.push(await encodePage(canvas, A4_PORTRAIT));
  }
  await downloadPages(
    pages,
    `AthenePro-${t("payments.finance.overview")}-${dayKey(new Date())}.${format}`,
    edition,
  );
}
