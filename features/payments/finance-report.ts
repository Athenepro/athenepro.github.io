import type { TFunction } from "i18next";
import {
  downloadPages,
  encodePage,
  wrapText,
  type Page,
} from "@/lib/export/pages";
import { A4_PORTRAIT } from "@/lib/export/pdf";
import { nord, reportWhite } from "@/styles/nord";
import { dayKey, type timeline } from "./finance";
import { formatPaymentAmount, formatPaymentConcept } from "./format";

type Summary = {
  stats: (string | number)[][];
  segments: [string, number][];
  points: ReturnType<typeof timeline>;
  currency: string;
  total: number;
  scope: string;
};

export const conceptsPerSheet = 6;

export async function downloadFinance(
  { stats, segments, points, currency, total, scope }: Summary,
  format: "jpg" | "pdf",
  t: TFunction,
  language: string,
) {
  const canvas = document.createElement("canvas");
  canvas.width = 1240;
  canvas.height = 1754;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas unavailable");
  const money = (value: number) =>
    formatPaymentAmount(value, currency, language);
  const date = (day: string) =>
    new Date(day + "T12:00:00").toLocaleDateString(language, {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  const text = (
    value: string | number,
    x: number,
    y: number,
    size: number,
    color: string = nord.nord0,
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
  const colors = [
    nord.nord10,
    nord.nord14,
    nord.nord15,
    nord.nord12,
    nord.nord13,
  ];
  const pages: Page[] = [];
  const count = Math.ceil(segments.length / conceptsPerSheet);
  const peak = Math.max(1, ...points.map((p) => p.cents));
  for (let page = 0; page < count; page++) {
    box(0, 0, 1240, 1754, reportWhite);
    box(0, 0, 1240, 216, nord.nord0);
    text(t("app.brandName"), 72, 64, 28, nord.nord8, 500, "left", true);
    text(
      t("payments.finance.overview"),
      72,
      132,
      52,
      reportWhite,
      500,
      "left",
      true,
    );
    text(
      date(points[0].from) + " – " + date(points[points.length - 1].to),
      1168,
      126,
      26,
      nord.nord6,
      580,
      "right",
    );
    text(scope, 72, 184, 22, nord.nord5);
    stats.forEach(([label, value], i) => {
      const x = 72 + (i % 2) * 558,
        y = 256 + Math.floor(i / 2) * 140;
      box(x, y, 538, 122, i === 0 ? nord.nord8 : nord.nord6);
      text(label, x + 24, y + 39, 23, nord.nord2, 490);
      text(value, x + 24, y + 90, 36, nord.nord0, 490, "left", true);
    });
    text(
      t("payments.finance.trend") + " · " + currency,
      72,
      598,
      32,
      nord.nord0,
      1080,
      "left",
      true,
    );
    for (let i = 0; i < 4; i++) box(72, 690 + i * 78, 1096, 2, nord.nord4);
    const spacing = 1096 / points.length;
    const coords = points.map((point, i) => ({
      x: 72 + spacing * (i + 0.5),
      y: 924 - (234 * point.cents) / peak,
      ...point,
    }));
    ctx.beginPath();
    coords.forEach(({ x, y }) => ctx.lineTo(x, y));
    ctx.strokeStyle = nord.nord10;
    ctx.lineWidth = 5;
    ctx.stroke();
    for (const { x, y, cents, from, to } of coords) {
      ctx.fillStyle = nord.nord10;
      ctx.beginPath();
      ctx.arc(x, y, 9, 0, 2 * Math.PI);
      ctx.fill();
      text(money(cents), x, 964, 22, nord.nord0, spacing - 12, "center", true);
      text(date(from), x, 996, 20, nord.nord3, spacing - 10, "center");
      if (from !== to)
        text(date(to), x, 1024, 20, nord.nord3, spacing - 10, "center");
    }
    text(
      t("payments.finance.byConcept"),
      72,
      1080,
      32,
      nord.nord0,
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
            nord.nord0,
            680,
          ),
        );
        text(money(value), 1040, y, 23, nord.nord0, 266, "right", true);
        text(
          Math.round(share * 100) + "%",
          1168,
          y,
          22,
          nord.nord3,
          112,
          "right",
        );
        box(72, y + 35, 1096, 10, nord.nord6);
        box(72, y + 35, 1096 * share, 10, colors[(i + start) % colors.length]);
      });
    box(72, 1662, 1096, 3, nord.nord4);
    text(
      t("common.page", { page: page + 1, pages: count }),
      1168,
      1710,
      22,
      nord.nord3,
      500,
      "right",
    );
    pages.push(await encodePage(canvas, A4_PORTRAIT));
  }
  await downloadPages(
    pages,
    `AthenePro-${t("payments.finance.overview")}-${dayKey(new Date())}.${format}`,
  );
}
