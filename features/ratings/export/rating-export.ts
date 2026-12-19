import type { TFunction } from "i18next";
import type { Test, UserDocument } from "@/lib/firebase/schemas";
import { buildRatingDownloadFileName } from "./report-filename";
import { renderRatingReportCanvas } from "./rating-canvas";
import { A4_PORTRAIT } from "@/lib/export/pdf";
import { downloadPages, pdfDocument } from "@/lib/export/pages";
import { reportPages } from "./report-pages";
type Translate = TFunction;

async function createPages(
  rating: Test,
  owner: UserDocument,
  t: Translate,
  language: string,
) {
  const canvas = await renderRatingReportCanvas(rating, owner, t, language);
  return reportPages(canvas, A4_PORTRAIT, t("ratings.export.reportTitle"), t);
}
export async function createRatingReportPdfBlob(
  rating: Test,
  owner: UserDocument,
  t: Translate,
  language: string,
) {
  return pdfDocument(await createPages(rating, owner, t, language));
}
export async function downloadRatingPdf(
  rating: Test,
  owner: UserDocument,
  t: Translate,
  language: string,
) {
  await downloadPages(
    await createPages(rating, owner, t, language),
    buildRatingDownloadFileName(rating, owner, "pdf", t),
  );
}
export async function downloadRatingJpg(
  rating: Test,
  owner: UserDocument,
  t: Translate,
  language: string,
) {
  await downloadPages(
    await createPages(rating, owner, t, language),
    buildRatingDownloadFileName(rating, owner, "jpg", t),
  );
}
