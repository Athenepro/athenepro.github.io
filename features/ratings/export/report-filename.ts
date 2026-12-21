import type { TFunction } from "i18next";
import type { Test, UserDocument } from "@/lib/firebase/schemas";
export type ReportFormat = "pdf" | "jpg";

function fileSlug(fullName: string) {
  return (
    fullName
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || "usuario"
  );
}

function fileDateStamp(value: Date) {
  return `${value.getFullYear()}-${String(value.getMonth() + 1).padStart(
    2,
    "0",
  )}-${String(value.getDate()).padStart(2, "0")}`;
}

export function buildRatingDownloadFileName(
  rating: Test,
  owner: UserDocument,
  extension: ReportFormat,
  t: TFunction,
) {
  const slug = fileSlug(owner.fullName);
  const date = fileDateStamp(rating.createdAt.toDate());
  const shortId = rating.testId.slice(-6).toLowerCase() || "valoracion";
  return `${t("ratings.export.filePrefix")}-${slug}-${date}-${shortId}.${extension}`;
}

export function buildComparisonDownloadFileName(
  base: Test,
  follow: Test,
  owner: UserDocument,
  extension: ReportFormat,
  t: TFunction,
) {
  const baseDate = fileDateStamp(base.createdAt.toDate());
  const followDate = fileDateStamp(follow.createdAt.toDate());
  const baseId = base.testId.slice(-4).toLowerCase() || "base";
  const followId = follow.testId.slice(-4).toLowerCase() || "seguimiento";
  return `${t("ratings.compare.filePrefix")}-${fileSlug(owner.fullName)}-${baseDate}-vs-${followDate}-${baseId}-${followId} (vertical).${extension}`;
}
