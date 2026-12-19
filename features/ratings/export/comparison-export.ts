import type { TFunction } from "i18next";
import type { Test, UserDocument } from "@/lib/firebase/schemas";
import { buildComparisonDownloadFileName } from "./report-filename";
import { renderComparisonReportCanvas } from "./comparison-canvas";
import { A4_LANDSCAPE } from "@/lib/export/pdf";
import { downloadPages, pdfDocument } from "@/lib/export/pages";
import { reportPages } from "./report-pages";
type Translate = TFunction;

async function createPages(
  base: Test,
  follow: Test,
  owner: UserDocument,
  t: Translate,
  language: string,
) {
  const canvas = await renderComparisonReportCanvas(
    base,
    follow,
    owner,
    t,
    language,
  );
  return reportPages(canvas, A4_LANDSCAPE, t("ratings.compare.title"), t);
}
export async function createComparisonPdfBlob(
  base: Test,
  follow: Test,
  owner: UserDocument,
  t: Translate,
  language: string,
) {
  return pdfDocument(await createPages(base, follow, owner, t, language));
}
export async function downloadComparisonPdf(
  base: Test,
  follow: Test,
  owner: UserDocument,
  t: Translate,
  language: string,
) {
  await downloadPages(
    await createPages(base, follow, owner, t, language),
    buildComparisonDownloadFileName(base, follow, owner, "pdf", t),
  );
}
export async function downloadComparisonJpg(
  base: Test,
  follow: Test,
  owner: UserDocument,
  t: Translate,
  language: string,
) {
  await downloadPages(
    await createPages(base, follow, owner, t, language),
    buildComparisonDownloadFileName(base, follow, owner, "jpg", t),
  );
}
