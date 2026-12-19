import type { TFunction } from "i18next";
import {
  downloadPages,
  encodePage,
  wrapText,
  type Page,
} from "@/lib/export/pages";
import { A4_PORTRAIT } from "@/lib/export/pdf";
import { nord, reportWhite } from "@/styles/nord";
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
) {
  if (!records.length) return;
  const canvas = document.createElement("canvas");
  canvas.width = 1240;
  canvas.height = 1754;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas unavailable");
  const font = (size: number, bold = false) =>
    (bold ? "700 " : "400 ") + size + "px sans-serif";
  const money = (value: number) =>
    formatPaymentAmount(value, records[0].currency, language);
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
    ctx.fillStyle = reportWhite;
    ctx.fillRect(0, 0, 1240, 1754);
    ctx.fillStyle = nord.nord0;
    ctx.fillRect(0, 0, 1240, 220);
    text(t("app.brandName"), 72, 69, 28, nord.nord8, true);
    text(t("payments.finance.movements"), 72, 155, 54, reportWhite, true);
    text(
      formatPaymentDate(now, language),
      1168,
      69,
      23,
      nord.nord5,
      false,
      true,
    );
    text(t("payments.summary.total"), 1168, 123, 22, nord.nord5, false, true);
    text(money(total), 1168, 169, 36, reportWhite, true, true, 530);
    text(
      t("payments.count", { count: records.length }),
      72,
      289,
      26,
      nord.nord3,
      true,
    );
    text(
      t("common.page", { page: i + 1, pages: groups.length }),
      1168,
      289,
      24,
      nord.nord3,
      false,
      true,
    );
    let y = 328;
    for (const { user, info, p, height } of group) {
      ctx.fillStyle = nord.nord4;
      ctx.fillRect(72, y, 1096, 2);
      text(
        money(p.amountCents),
        1168,
        y + 49,
        28,
        nord.nord10,
        true,
        true,
        315,
      );
      let baseline = y + 49;
      for (const line of user) {
        text(line, 72, baseline, 26, nord.nord0, true);
        baseline += 34;
      }
      for (const line of info) {
        text(line, 72, baseline, 23, nord.nord2);
        baseline += 34;
      }
      text(
        formatPaymentDate(p.createdAt, language) + "  ·  #" + p.paymentNumber,
        72,
        baseline,
        22,
        nord.nord3,
      );
      y += height;
    }
    ctx.fillStyle = nord.nord8;
    ctx.fillRect(72, 1674, 1096, 5);
    pages.push(await encodePage(canvas, A4_PORTRAIT));
  }
  await downloadPages(
    pages,
    `AthenePro-${t("payments.finance.movements")}-${dayKey(now)}.${format}`,
  );
}
