import type { ReportEdition } from "@/styles/nord";
import type { TFunction } from "i18next";
import type { Test, UserDocument } from "@/lib/firebase/schemas";
import { buildComparisonDownloadFileName } from "./report-filename";
import { renderComparisonReportCanvas } from "./comparison-canvas";
import { A4_PORTRAIT } from "@/lib/export/pdf";
import { downloadPages, pdfDocument } from "@/lib/export/pages";
import { reportPages } from "./report-pages";
type Translate = TFunction;

async function createPages(
  base: Test,
  follow: Test,
  owner: UserDocument,
  t: Translate,
  language: string,
  edition: ReportEdition = "print",
) {
  const canvas = await renderComparisonReportCanvas(
    base,
    follow,
    owner,
    t,
    language,
    undefined,
    edition,
  );
  return reportPages(
    canvas,
    A4_PORTRAIT,
    t("ratings.compare.title"),
    t,
    edition,
  );
}
export async function createComparisonPdfBlob(
  base: Test,
  follow: Test,
  owner: UserDocument,
  t: Translate,
  language: string,
  edition: ReportEdition = "print",
) {
  return pdfDocument(
    await createPages(base, follow, owner, t, language, edition),
  );
}
export async function downloadComparisonPdf(
  base: Test,
  follow: Test,
  owner: UserDocument,
  t: Translate,
  language: string,
  edition: ReportEdition = "print",
) {
  await downloadPages(
    await createPages(base, follow, owner, t, language, edition),
    buildComparisonDownloadFileName(base, follow, owner, "pdf", t),
    edition,
  );
}
export async function downloadComparisonJpg(
  base: Test,
  follow: Test,
  owner: UserDocument,
  t: Translate,
  language: string,
  edition: ReportEdition = "print",
) {
  await downloadPages(
    await createPages(base, follow, owner, t, language, edition),
    buildComparisonDownloadFileName(base, follow, owner, "jpg", t),
    edition,
  );
}
