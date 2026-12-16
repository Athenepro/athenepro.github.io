import type { TFunction } from "i18next";
import type { Test, UserDocument } from "@/lib/firebase/schemas";
import {
  COMPARISON_ANTHROPOMETRY_FIELDS,
  COMPARISON_CARDIO_FIELDS,
  COMPARISON_FMS_FIELDS,
  COMPARISON_PATTERN_FIELDS,
  COMPARISON_TOTAL_FIELDS,
  formatFieldValue,
  formatSignedDifference,
  getComparableFieldCount,
  getDelta,
  getPhotoDeltaStatus,
  type ComparisonField,
} from "../comparison";
import { PHOTO_SLOTS } from "../constants";
import { formatRatingDate } from "../format";
import { isRatingComplete } from "../metrics";
import { csvRow, fileDateStamp, fileSlug } from "./rating-csv";

type Translate = TFunction;

function unitLabel(field: ComparisonField, t: Translate) {
  if (field.unitKey) return t(field.unitKey);
  if (field.kind === "fmsScore") return "/ 3";
  if (field.kind === "fmsTotal") return "/ 21";
  return "";
}

export function buildComparisonCsv(
  base: Test,
  follow: Test,
  owner: UserDocument,
  t: Translate,
  language: string,
) {
  const missing = t("ratings.detail.notCaptured");
  const rows: string[] = [
    csvRow([
      t("ratings.export.csvHeaders.section"),
      t("ratings.export.csvHeaders.field"),
      t("ratings.compare.columnBase"),
      t("ratings.compare.columnFollow"),
      t("ratings.compare.columnDelta"),
      t("ratings.export.csvHeaders.unit"),
    ]),
  ];

  const comparison = t("ratings.compare.comparisonLabel");
  const statusOf = (rating: Test) =>
    t(isRatingComplete(rating) ? "ratings.complete" : "ratings.incomplete");

  rows.push(
    csvRow([
      comparison,
      t("ratings.export.metadata.user"),
      owner.fullName,
      owner.fullName,
      "",
      "",
    ]),
    csvRow([
      comparison,
      t("ratings.compare.dateLabel"),
      formatRatingDate(base.createdAt, language),
      formatRatingDate(follow.createdAt, language),
      "",
      "",
    ]),
    csvRow([
      comparison,
      t("ratings.export.metadata.status"),
      statusOf(base),
      statusOf(follow),
      "",
      "",
    ]),
    csvRow([
      comparison,
      t("ratings.export.metadata.id"),
      base.testId,
      follow.testId,
      "",
      "",
    ]),
    csvRow([
      comparison,
      t("ratings.compare.comparableLabel"),
      `${getComparableFieldCount(base, follow)}/${COMPARISON_TOTAL_FIELDS}`,
      "",
      "",
      "",
    ]),
  );

  const addFields = (section: string, fields: ComparisonField[]) => {
    fields.forEach((field) => {
      const baseValue = field.get(base);
      const followValue = field.get(follow);
      const baseText =
        formatFieldValue(baseValue, field, t, language, false) ?? missing;
      const followText =
        formatFieldValue(followValue, field, t, language, false) ?? missing;
      const delta = getDelta(baseValue, followValue, field.direction);
      const deltaText =
        delta.status === "missing"
          ? t("ratings.compare.notComparable")
          : delta.status === "unchanged"
            ? t("ratings.compare.noChanges")
            : formatSignedDifference(
                delta.diff ?? 0,
                field,
                language,
                "-",
                "+",
              );
      rows.push(
        csvRow([
          section,
          t(field.labelKey),
          baseText,
          followText,
          deltaText,
          unitLabel(field, t),
        ]),
      );
    });
  };

  addFields(
    t("ratings.steps.anthropometry.title"),
    COMPARISON_ANTHROPOMETRY_FIELDS,
  );
  addFields(t("ratings.steps.cardio.title"), COMPARISON_CARDIO_FIELDS);
  addFields(t("ratings.steps.fms.title"), COMPARISON_FMS_FIELDS);
  addFields(t("ratings.steps.pattern.title"), COMPARISON_PATTERN_FIELDS);

  const photosTitle = t("ratings.steps.photos.title");
  PHOTO_SLOTS.forEach((slot) => {
    const basePhoto = base.photos[slot.key];
    const followPhoto = follow.photos[slot.key];
    const status = getPhotoDeltaStatus(basePhoto, followPhoto);
    rows.push(
      csvRow([
        photosTitle,
        t(slot.labelKey),
        basePhoto ?? missing,
        followPhoto ?? missing,
        t(`ratings.compare.photoDelta.${status}`),
        "",
      ]),
    );
  });

  return rows.join("\r\n") + "\r\n";
}

export function buildComparisonDownloadFileName(
  base: Test,
  follow: Test,
  owner: UserDocument,
  extension: "pdf" | "csv" | "jpg",
  t: Translate,
) {
  const baseDate = fileDateStamp(base.createdAt.toDate());
  const followDate = fileDateStamp(follow.createdAt.toDate());
  const baseId = base.testId.slice(-4).toLowerCase() || "base";
  const followId = follow.testId.slice(-4).toLowerCase() || "seguimiento";
  return `${t("ratings.compare.filePrefix")}-${fileSlug(owner.fullName)}-${baseDate}-vs-${followDate}-${baseId}-${followId}.${extension}`;
}
