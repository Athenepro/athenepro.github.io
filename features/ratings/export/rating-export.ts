import type { ReportEdition } from "@/styles/nord";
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
  edition: ReportEdition = "print",
) {
  const canvas = await renderRatingReportCanvas(
    rating,
    owner,
    t,
    language,
    undefined,
    edition,
  );
  return reportPages(
    canvas,
    A4_PORTRAIT,
    t("ratings.export.reportTitle"),
    t,
    edition,
  );
}
export async function createRatingReportPdfBlob(
  rating: Test,
  owner: UserDocument,
  t: Translate,
  language: string,
  edition: ReportEdition = "print",
) {
  return pdfDocument(await createPages(rating, owner, t, language, edition));
}
export async function downloadRatingPdf(
  rating: Test,
  owner: UserDocument,
  t: Translate,
  language: string,
  edition: ReportEdition = "print",
) {
  await downloadPages(
    await createPages(rating, owner, t, language, edition),
    buildRatingDownloadFileName(rating, owner, "pdf", t),
    edition,
  );
}
export async function downloadRatingJpg(
  rating: Test,
  owner: UserDocument,
  t: Translate,
  language: string,
  edition: ReportEdition = "print",
) {
  await downloadPages(
    await createPages(rating, owner, t, language, edition),
    buildRatingDownloadFileName(rating, owner, "jpg", t),
    edition,
  );
}
