import { triggerBlobDownload } from "@/lib/export/download";
import type { TFunction } from "i18next";
import type { Test, UserDocument } from "@/lib/firebase/schemas";
import { buildRatingDownloadFileName } from "./report-filename";
import {
  createRatingReportJpeg,
  REPORT_HEIGHT,
  REPORT_WIDTH,
} from "./rating-canvas";
import { buildPdfFromJpeg } from "@/lib/export/pdf";

type Translate = TFunction;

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
