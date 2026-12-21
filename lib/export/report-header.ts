import type { TFunction } from "i18next";
import { reportTheme, type ReportEdition } from "@/styles/nord";

export function paintHeader(
  ctx: CanvasRenderingContext2D,
  height: number,
  edition: ReportEdition,
) {
  const ink = reportTheme(edition);
  if (ink.color) {
    ctx.fillStyle = ink.header;
    ctx.fillRect(0, 0, ctx.canvas.width, height);
    ctx.fillStyle = ink.stripe;
    ctx.fillRect(0, height, ctx.canvas.width, 5);
  }
  return ink;
}

export function drawReportHeader(
  ctx: CanvasRenderingContext2D,
  t: TFunction,
  title: string,
  date: string,
  edition: ReportEdition,
) {
  const margin = 72;
  const right = ctx.canvas.width - margin;
  ctx.save();
  const ink = paintHeader(ctx, 158, edition);
  ctx.textAlign = "left";
  ctx.fillStyle = ink.heading;
  ctx.font = "700 32px sans-serif";
  ctx.fillText(t("app.brandName"), margin, 82, 400);
  ctx.textAlign = "right";
  ctx.fillText(title, right, 82, 660);
  ctx.font = "400 21px sans-serif";
  ctx.fillStyle = ink.caption;
  ctx.fillText(date, right, 118, 660);
  ctx.textAlign = "left";
  ctx.fillText(t("app.brandSubtitle"), margin, 118, 400);
  ctx.restore();
}

// Keep the filter summary within the header space on every page.
export function drawReportFilters(
  ctx: CanvasRenderingContext2D,
  t: TFunction,
  edition: ReportEdition,
  values: string[],
) {
  if (!values.length) return 0;
  ctx.save();
  ctx.textAlign = "left";
  ctx.fillStyle = reportTheme(edition).muted;
  ctx.font = "600 18px sans-serif";
  const label = t("common.reportFilters");
  ctx.fillText(label, 72, 198);
  const x = 72 + ctx.measureText(label).width + 18;
  const width = ctx.canvas.width - 72 - x;
  ctx.font = "400 19px sans-serif";
  const rows = [""];
  for (const value of values) {
    const index = rows.length - 1;
    const next = rows[index] ? rows[index] + "  ·  " + value : value;
    if (index === 0 && rows[index] && ctx.measureText(next).width > width) {
      rows.push(value);
    } else rows[index] = next;
  }
  rows.forEach((row, i) => ctx.fillText(row, x, 198 + i * 26, width));
  ctx.restore();
  return rows.length * 26 + 8;
}
