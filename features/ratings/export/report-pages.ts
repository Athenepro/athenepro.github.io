import type { TFunction } from "i18next";
import { encodePage, wrapText } from "@/lib/export/pages";
import { reportInk as paperInk, type ReportEdition } from "@/styles/nord";
import { paintHeader } from "@/lib/export/report-header";

// Keep the original card layout. Text that cannot fit legibly is printed in full on continuation pages.
const overflow = new WeakMap<HTMLCanvasElement, Set<string>>();
export function recordOverflow(canvas: HTMLCanvasElement, text: string) {
  const entries = overflow.get(canvas) ?? new Set<string>();
  entries.add(text);
  overflow.set(canvas, entries);
}
export async function reportPages(
  canvas: HTMLCanvasElement,
  paper: { width: number; height: number },
  title: string,
  t: TFunction,
  edition: ReportEdition = "print",
) {
  // Photos and comparison indicators must also print without color.
  if (edition === "print") {
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Canvas unavailable");
    const image = context.getImageData(0, 0, canvas.width, canvas.height);
    const pixels = image.data;
    for (let i = 0; i < pixels.length; i += 4) {
      const gray =
        0.299 * pixels[i] + 0.587 * pixels[i + 1] + 0.114 * pixels[i + 2];
      pixels[i] = pixels[i + 1] = pixels[i + 2] = gray;
    }
    context.putImageData(image, 0, 0);
  }
  const pages = [await encodePage(canvas, paper)];
  const entries = overflow.get(canvas);
  if (!entries?.size) return pages;
  const sheet = document.createElement("canvas");
  sheet.width = canvas.width;
  sheet.height = canvas.height;
  const ctx = sheet.getContext("2d");
  if (!ctx) throw new Error("Canvas unavailable");
  ctx.font = "24px sans-serif";
  const lines = Array.from(entries).flatMap((entry, index) => {
    const wrapped = wrapText(ctx, entry, sheet.width - 202);
    return wrapped.map((line, i) => ({
      line,
      number: i === 0 ? index + 1 : null,
    }));
  });
  const capacity = Math.floor((sheet.height - 260) / 38);
  const count = 1 + Math.ceil(lines.length / capacity);
  for (let start = 0; start < lines.length; start += capacity) {
    ctx.fillStyle = paperInk.paper;
    ctx.fillRect(0, 0, sheet.width, sheet.height);
    const reportInk = paintHeader(ctx, 144, edition);
    ctx.fillStyle = reportInk.caption;
    ctx.font = "bold 24px sans-serif";
    ctx.fillText(t("app.brandName"), 72, 54);
    ctx.fillStyle = reportInk.heading;
    ctx.font = "bold 34px sans-serif";
    ctx.fillText(title, 72, 108, sheet.width - 144);
    ctx.fillStyle = reportInk.text;
    ctx.font = "24px sans-serif";
    lines.slice(start, start + capacity).forEach(({ line, number }, i) => {
      const y = 218 + i * 38;
      if (number !== null) {
        ctx.fillStyle = reportInk.text;
        ctx.fillText(number + ".", 72, y);
      }
      ctx.fillStyle = reportInk.text;
      ctx.fillText(line, 130, y);
    });
    ctx.fillText(
      t("common.page", { page: pages.length + 1, pages: count }),
      72,
      sheet.height - 62,
    );
    pages.push(await encodePage(sheet, paper));
  }
  return pages;
}
