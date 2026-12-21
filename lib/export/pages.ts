import type { ReportEdition } from "@/styles/nord";
import { triggerBlobDownload } from "./download";
import { buildPdfFromPages, type PdfPage } from "./pdf";
import { imageArchive } from "./zip";

export type Page = Omit<PdfPage, "jpegBytes"> & { jpeg: Blob };
export async function encodePage(
  canvas: HTMLCanvasElement,
  paper: { width: number; height: number },
): Promise<Page> {
  const jpeg = await new Promise<Blob>((resolve, reject) =>
    canvas.toBlob(
      (blob) => {
        if (blob?.type === "image/jpeg") resolve(blob);
        else reject(new Error("JPEG unavailable"));
      },
      "image/jpeg",
      0.94,
    ),
  );
  return {
    jpeg,
    imageWidth: canvas.width,
    imageHeight: canvas.height,
    pageWidth: paper.width,
    pageHeight: paper.height,
  };
}
export async function pdfDocument(pages: Page[]) {
  const data = await Promise.all(
    pages.map(async ({ jpeg, ...dimensions }) => ({
      ...dimensions,
      jpegBytes: new Uint8Array(await jpeg.arrayBuffer()),
    })),
  );
  return new Blob([buildPdfFromPages(data)], { type: "application/pdf" });
}
export async function downloadPages(
  pages: Page[],
  filename: string,
  edition: ReportEdition = "print",
) {
  const suffix = edition === "color" ? " (color)" : "";
  filename = filename.replace(/\.(pdf|jpg)$/, suffix + ".$1");
  if (!pages.length) throw new Error("Empty report");
  if (filename.endsWith(".pdf"))
    return triggerBlobDownload(await pdfDocument(pages), filename);
  if (pages.length === 1) return triggerBlobDownload(pages[0].jpeg, filename);
  const zip = await imageArchive(
    pages.map((p) => p.jpeg),
    suffix,
  );
  triggerBlobDownload(zip, filename.replace(/\.jpg$/i, ".zip"));
}

export function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  width: number,
) {
  const lines: string[] = [];
  let line = "";
  for (const word of text.trim().split(/\s+/u)) {
    const next = line ? line + " " + word : word;
    if (ctx.measureText(next).width <= width) {
      line = next;
      continue;
    }
    if (line) lines.push(line);
    line = "";
    for (const char of word) {
      if (line && ctx.measureText(line + char).width > width) {
        lines.push(line);
        line = "";
      }
      line += char;
    }
  }
  if (line) lines.push(line);
  return lines;
}
