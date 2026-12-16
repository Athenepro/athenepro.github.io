import type { TFunction } from "i18next";
import type { Test, UserDocument } from "@/lib/firebase/schemas";
import { buildRatingCsv, buildRatingDownloadFileName } from "./rating-csv";
import {
  createRatingReportJpeg,
  REPORT_HEIGHT,
  REPORT_WIDTH,
} from "./rating-canvas";
import { buildPdfFromJpeg } from "./rating-pdf";

type Translate = TFunction;

export function createRatingCsvBlob(
  rating: Test,
  owner: UserDocument,
  t: Translate,
  language: string,
) {
  return new Blob(["\uFEFF", buildRatingCsv(rating, owner, t, language)], {
    type: "text/csv;charset=utf-8",
  });
}

export async function createRatingReportPdfBlob(
  rating: Test,
  owner: UserDocument,
  t: Translate,
  language: string,
) {
  const jpeg = await createRatingReportJpeg(rating, owner, t, language);
  const jpegBytes = new Uint8Array(await jpeg.arrayBuffer());
  const pdfBytes = buildPdfFromJpeg(jpegBytes, REPORT_WIDTH, REPORT_HEIGHT);
  return new Blob([pdfBytes], { type: "application/pdf" });
}

export function triggerBlobDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.rel = "noopener";
  anchor.style.display = "none";
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function downloadRatingPdf(
  rating: Test,
  owner: UserDocument,
  t: Translate,
  language: string,
) {
  const blob = await createRatingReportPdfBlob(rating, owner, t, language);
  triggerBlobDownload(
    blob,
    buildRatingDownloadFileName(rating, owner, "pdf", t),
  );
}

export async function downloadRatingCsv(
  rating: Test,
  owner: UserDocument,
  t: Translate,
  language: string,
) {
  const blob = createRatingCsvBlob(rating, owner, t, language);
  triggerBlobDownload(
    blob,
    buildRatingDownloadFileName(rating, owner, "csv", t),
  );
}

export async function downloadRatingJpg(
  rating: Test,
  owner: UserDocument,
  t: Translate,
  language: string,
) {
  const blob = await createRatingReportJpeg(rating, owner, t, language);
  triggerBlobDownload(
    blob,
    buildRatingDownloadFileName(rating, owner, "jpg", t),
  );
}
