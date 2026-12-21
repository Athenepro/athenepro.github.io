import { paintHeader } from "@/lib/export/report-header";
import type { TFunction } from "i18next";
import {
  downloadPages,
  encodePage,
  wrapText,
  type Page,
} from "@/lib/export/pages";
import type { Payment } from "@/lib/firebase/schemas";
import { reportTheme, type ReportEdition } from "@/styles/nord";
import { formatPaymentConcept, formatPaymentDate } from "./format";

export type ReceiptFormat = "pdf" | "jpg";
const width = 960;
const margin = 60;
const innerWidth = width - 2 * margin;
const paperPoints = (80 / 25.4) * 72;
const font = (size: number, weight = 400) => `${weight} ${size}px sans-serif`;

async function receiptPages(
  payment: Payment,
  name: string,
  t: TFunction,
  language: string,
  edition: ReportEdition = "print",
) {
  const reportInk = reportTheme(edition);
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas unavailable");
  const fields = [
    [t("payments.detail.user"), name],
    [t("payments.detail.date"), formatPaymentDate(payment.createdAt, language)],
    [t("payments.finance.concept"), formatPaymentConcept(payment.concept, t)],
    [
      t("payments.detail.method"),
      t(`payments.methods.${payment.paymentMethod}`),
    ],
  ];
  if (payment.note) fields.push([t("payments.detail.note"), payment.note]);
  ctx.font = font(38, 600);
  const rows = fields.map(([label, value]) => ({
    label,
    lines: wrapText(ctx, value, innerWidth),
  }));
  const reference = wrapText(ctx, payment.paymentId, innerWidth);
  if (reference.length > 24) {
    rows.push({
      label: t("payments.detail.paymentId"),
      lines: reference.splice(0, reference.length - 24),
    });
  }
  // Keep the amount and reference together. Split long notes on line boundaries.
  const sections = [{ rows: [] as typeof rows, height: 286 }];
  const limit = 1800;
  const nextPage = () => {
    const section = { rows: [] as typeof rows, height: 286 };
    sections.push(section);
    return section;
  };
  let section = sections[0];
  for (const row of rows) {
    const lines = [...row.lines];
    while (lines.length) {
      if (section.height + 120 > limit - 80) section = nextPage();
      const capacity = Math.floor((limit - 80 - section.height - 72) / 48);
      const part = lines.splice(0, capacity);
      section.rows.push({ label: row.label, lines: part });
      section.height += 72 + 48 * part.length;
    }
  }
  const footerHeight = 390 + reference.length * 42;
  if (section.height + footerHeight > limit) nextPage();
  const pages: Page[] = [];
  for (const [index, part] of sections.entries()) {
    const last = index === sections.length - 1;
    canvas.width = width;
    canvas.height = part.height + (last ? footerHeight : 80);
    ctx.fillStyle = reportInk.paper;
    ctx.fillRect(0, 0, width, canvas.height);
    const text = (
      value: string,
      y: number,
      size: number,
      weight = 400,
      color: string = reportInk.text,
      align: CanvasTextAlign = "left",
    ) => {
      ctx.fillStyle = color;
      ctx.font = font(size, weight);
      ctx.textAlign = align;
      ctx.fillText(
        value,
        align === "left"
          ? margin
          : align === "right"
            ? width - margin
            : width / 2,
        y,
        innerWidth,
      );
    };
    paintHeader(ctx, 248, edition);
    text(t("app.brandName"), 116, 62, 700, reportInk.heading, "center");
    text(t("payments.receipt.title"), 214, 42, 700, reportInk.heading);
    text("#" + payment.paymentNumber, 214, 40, 600, reportInk.caption, "right");
    if (sections.length > 1)
      text(
        t("common.page", { page: index + 1, pages: sections.length }),
        canvas.height - 25,
        26,
        400,
        reportInk.muted,
        "center",
      );
    let y = 286;
    for (const row of part.rows) {
      text(row.label, y + 32, 32, 400, reportInk.muted);
      for (const line of row.lines) {
        y += 48;
        text(line, y + 32, 38, 600);
      }
      y += 72;
    }
    if (last) {
      ctx.fillStyle = reportInk.color ? reportInk.panel : reportInk.border;
      ctx.fillRect(
        reportInk.color ? 0 : margin,
        y,
        reportInk.color ? width : innerWidth,
        reportInk.color ? 216 : 2,
      );
      const amount = new Intl.NumberFormat(
        language === "es" ? "es-CO" : language,
        {
          style: "currency",
          currency: payment.currency,
          currencyDisplay: "code",
          minimumFractionDigits: payment.amountCents % 100 === 0 ? 0 : 2,
          maximumFractionDigits: 2,
        },
      ).format(payment.amountCents / 100);
      text(
        t("payments.receipt.total"),
        y + 76,
        34,
        600,
        reportInk.muted,
        "center",
      );
      text(amount, y + 164, 68, 700, reportInk.accent, "center");
      text(
        t("payments.detail.paymentId"),
        y + 284,
        30,
        400,
        reportInk.muted,
        "center",
      );
      reference.forEach((line, index) =>
        text(line, y + 330 + index * 42, 32, 400, reportInk.text, "center"),
      );
    }
    pages.push(
      await encodePage(canvas, {
        width: paperPoints,
        height: (paperPoints * canvas.height) / width,
      }),
    );
  }
  return pages;
}

export async function downloadReceipt(
  payment: Payment,
  name: string,
  format: ReceiptFormat,
  t: TFunction,
  language: string,
  edition: ReportEdition = "print",
) {
  const pages = await receiptPages(payment, name, t, language, edition);
  const id = payment.paymentId.replace(/[^a-zA-Z0-9_-]/g, "_").slice(0, 64);
  await downloadPages(
    pages,
    `AthenePro-${language === "es" ? "recibo" : "receipt"}-${payment.paymentNumber}-${id}.${format}`,
    edition,
  );
}
