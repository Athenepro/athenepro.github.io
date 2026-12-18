import type { TFunction } from "i18next";
import { triggerBlobDownload } from "@/lib/export/download";
import { buildPdfFromJpeg } from "@/lib/export/pdf";
import type { Payment } from "@/lib/firebase/schemas";
import { nord, reportWhite } from "@/styles/nord";
import { formatPaymentConcept, formatPaymentDate } from "./format";

export type ReceiptFormat = "pdf" | "jpg";
const width = 960;
const margin = 60;
const innerWidth = width - 2 * margin;
const paperPoints = (80 / 25.4) * 72;
const font = (size: number, weight = 400) => `${weight} ${size}px sans-serif`;

function wrap(ctx: CanvasRenderingContext2D, text: string) {
  const lines: string[] = [];
  let line = "";
  for (const word of text.trim().split(/\s+/u)) {
    const next = line ? line + " " + word : word;
    if (ctx.measureText(next).width <= innerWidth) {
      line = next;
      continue;
    }
    if (line) lines.push(line);
    line = "";
    for (const char of word) {
      if (ctx.measureText(line + char).width > innerWidth) {
        lines.push(line);
        line = "";
      }
      line += char;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function receiptCanvas(
  payment: Payment,
  name: string,
  t: TFunction,
  language: string,
) {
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
    lines: wrap(ctx, value),
  }));
  ctx.font = font(32);
  const reference = wrap(ctx, payment.paymentId);
  const totalY =
    286 + rows.reduce((h, row) => h + 72 + row.lines.length * 48, 0);
  canvas.width = width;
  canvas.height = totalY + 364 + reference.length * 42;
  ctx.fillStyle = reportWhite;
  ctx.fillRect(0, 0, width, canvas.height);
  const text = (
    value: string,
    y: number,
    size: number,
    weight = 400,
    color: string = nord.nord0,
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
  const rule = (y: number) => {
    ctx.strokeStyle = nord.nord4;
    ctx.lineWidth = 3;
    ctx.setLineDash([13, 10]);
    ctx.beginPath();
    ctx.moveTo(margin, y);
    ctx.lineTo(width - margin, y);
    ctx.stroke();
  };
  ctx.fillStyle = nord.nord8;
  ctx.fillRect(0, 0, width, 14);
  text(t("app.brandName"), 116, 62, 700, nord.nord0, "center");
  text(t("payments.receipt.title"), 214, 42, 700);
  text("#" + payment.paymentNumber, 214, 40, 600, nord.nord3, "right");
  rule(257);
  let y = 286;
  for (const row of rows) {
    text(row.label, y + 32, 32, 400, nord.nord3);
    for (const line of row.lines) {
      y += 48;
      text(line, y + 32, 38, 600);
    }
    y += 72;
  }
  rule(y);
  const amount = new Intl.NumberFormat(language === "es" ? "es-CO" : language, {
    style: "currency",
    currency: payment.currency,
    currencyDisplay: "code",
    minimumFractionDigits: payment.amountCents % 100 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(payment.amountCents / 100);
  text(t("payments.receipt.total"), y + 76, 34, 600, nord.nord3, "center");
  text(amount, y + 164, 68, 700, nord.nord0, "center");
  rule(y + 215);
  text(t("payments.detail.paymentId"), y + 284, 30, 400, nord.nord3, "center");
  reference.forEach((line, index) =>
    text(line, y + 330 + index * 42, 32, 400, nord.nord0, "center"),
  );
  return canvas;
}

export async function downloadReceipt(
  payment: Payment,
  name: string,
  format: ReceiptFormat,
  t: TFunction,
  language: string,
) {
  const canvas = receiptCanvas(payment, name, t, language);
  const jpg = await new Promise<Blob>((resolve, reject) =>
    canvas.toBlob(
      (blob) => {
        if (blob?.type === "image/jpeg") resolve(blob);
        else reject(new Error("JPEG unavailable"));
      },
      "image/jpeg",
      0.96,
    ),
  );
  const blob =
    format === "jpg"
      ? jpg
      : new Blob(
          [
            buildPdfFromJpeg(
              new Uint8Array(await jpg.arrayBuffer()),
              width,
              canvas.height,
              paperPoints,
              (paperPoints * canvas.height) / width,
            ),
          ],
          { type: "application/pdf" },
        );
  const id = payment.paymentId.replace(/[^a-zA-Z0-9_-]/g, "_").slice(0, 64);
  triggerBlobDownload(
    blob,
    `AthenePro-${language === "es" ? "recibo" : "receipt"}-${payment.paymentNumber}-${id}.${format}`,
  );
}
