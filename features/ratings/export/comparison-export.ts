import type { TFunction } from "i18next";
import type { Test, UserDocument } from "@/lib/firebase/schemas";
import { buildComparisonDownloadFileName } from "./report-filename";
import {
  COMPARISON_REPORT_HEIGHT,
  COMPARISON_REPORT_WIDTH,
  createComparisonReportJpeg,
} from "./comparison-canvas";
import { A4_LANDSCAPE, buildPdfFromJpeg } from "@/lib/export/pdf";
import { triggerBlobDownload } from "@/lib/export/download";

type Translate = TFunction;

export async function createComparisonPdfBlob(
  base: Test,
  follow: Test,
  owner: UserDocument,
  t: Translate,
  language: string,
) {
  const jpeg = await createComparisonReportJpeg(
    base,
    follow,
    owner,
    t,
    language,
  );
  const jpegBytes = new Uint8Array(await jpeg.arrayBuffer());
  const pdfBytes = buildPdfFromJpeg(
    jpegBytes,
    COMPARISON_REPORT_WIDTH,
    COMPARISON_REPORT_HEIGHT,
    A4_LANDSCAPE.width,
    A4_LANDSCAPE.height,
  );
  return new Blob([pdfBytes], { type: "application/pdf" });
}

export async function downloadComparisonPdf(
  base: Test,
  follow: Test,
  owner: UserDocument,
  t: Translate,
  language: string,
) {
  const blob = await createComparisonPdfBlob(base, follow, owner, t, language);
  triggerBlobDownload(
    blob,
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
  const blob = await createComparisonReportJpeg(
    base,
    follow,
    owner,
    t,
    language,
  );
  triggerBlobDownload(
    blob,
    buildComparisonDownloadFileName(base, follow, owner, "jpg", t),
  );
}
