import type { TFunction } from "i18next";
import type { Test, UserDocument } from "@/lib/firebase/schemas";
import {
  FMS_FIELDS,
  GIRTH_FIELDS,
  PATTERN_FIELDS,
  PHOTO_SLOTS,
  PULSE_FIELDS,
  SKINFOLD_FIELDS,
} from "../constants";
import {
  formatRatingDate,
  formatRatingNumber,
  formatRuffierIndex,
} from "../format";
import { fmsTotal, isRatingComplete } from "../metrics";
import { calcRuffierIndex } from "../schemas/rating-form";

export type ExportTranslate = TFunction;

export function csvCell(value: string | number | null | undefined) {
  const text = value === null || value === undefined ? "" : String(value);
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

export function csvRow(cells: Array<string | number | null | undefined>) {
  return cells.map(csvCell).join(",");
}

export function fileSlug(fullName: string) {
  return (
    fullName
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || "usuario"
  );
}

export function fileDateStamp(value: Date) {
  return `${value.getFullYear()}-${String(value.getMonth() + 1).padStart(
    2,
    "0",
  )}-${String(value.getDate()).padStart(2, "0")}`;
}

export function buildRatingCsv(
  rating: Test,
  owner: UserDocument,
  t: ExportTranslate,
  language: string,
) {
  const notCaptured = t("ratings.detail.notCaptured");
  const rows: string[] = [
    csvRow([
      t("ratings.export.csvHeaders.section"),
      t("ratings.export.csvHeaders.field"),
      t("ratings.export.csvHeaders.value"),
      t("ratings.export.csvHeaders.unit"),
    ]),
  ];

  const add = (
    section: string,
    field: string,
    value: string | number | null,
    unit = "",
  ) => {
    rows.push(
      csvRow([section, field, value === null ? notCaptured : value, unit]),
    );
  };

  const summary = t("ratings.export.metadata.summary");
  const units = {
    kg: t("ratings.units.kg"),
    cm: t("ratings.units.cm"),
    mm: t("ratings.units.mm"),
    bpm: t("ratings.units.bpm"),
  };

  add(summary, t("ratings.export.metadata.user"), owner.fullName);
  add(summary, t("ratings.export.metadata.id"), rating.testId);
  add(
    summary,
    t("ratings.export.metadata.createdAt"),
    formatRatingDate(rating.createdAt, language),
  );
  add(
    summary,
    t("ratings.export.metadata.updatedAt"),
    formatRatingDate(rating.updatedAt, language),
  );
  add(
    summary,
    t("ratings.export.metadata.status"),
    t(isRatingComplete(rating) ? "ratings.complete" : "ratings.incomplete"),
  );

  const photosTitle = t("ratings.steps.photos.title");
  for (const slot of PHOTO_SLOTS) {
    add(photosTitle, t(slot.labelKey), rating.photos[slot.key]);
  }

  const anthropometryTitle = t("ratings.steps.anthropometry.title");
  const weight = rating.anthropometry.weight;
  add(
    anthropometryTitle,
    t("ratings.fields.weight"),
    weight === null ? null : formatRatingNumber(weight, language),
    units.kg,
  );
  const height = rating.anthropometry.height;
  add(
    anthropometryTitle,
    t("ratings.fields.height"),
    height === null ? null : formatRatingNumber(height, language),
    units.cm,
  );
  for (const field of GIRTH_FIELDS) {
    const value = rating.anthropometry.girthsCm[field.key];
    add(
      anthropometryTitle,
      t(field.labelKey),
      value === null ? null : formatRatingNumber(value, language),
      units.cm,
    );
  }
  for (const field of SKINFOLD_FIELDS) {
    const value = rating.anthropometry.skinfoldsMm[field.key];
    add(
      anthropometryTitle,
      t(field.labelKey),
      value === null ? null : formatRatingNumber(value, language),
      units.mm,
    );
  }

  const cardioTitle = t("ratings.steps.cardio.title");
  for (const field of PULSE_FIELDS) {
    const value = rating.cardiovascularRuffier[field.key];
    add(
      cardioTitle,
      t(field.labelKey),
      value === null ? null : value,
      units.bpm,
    );
  }
  const ruffier =
    rating.cardiovascularRuffier.ruffierIndex ??
    calcRuffierIndex(rating.cardiovascularRuffier);
  add(
    cardioTitle,
    t("ratings.detail.ruffierIndex"),
    ruffier === null ? null : formatRuffierIndex(ruffier, language),
  );
  add(
    cardioTitle,
    t("ratings.export.reference"),
    rating.cardiovascularRuffier.referenceImageUrl,
  );

  const fmsTitle = t("ratings.steps.fms.title");
  for (const field of FMS_FIELDS) {
    const score = rating.movementQualityFms[field.key];
    add(
      fmsTitle,
      t(field.labelKey),
      score === null
        ? null
        : score === 0
          ? `${score} (${t("ratings.steps.fms.painLabel")})`
          : score,
      "/ 3",
    );
  }
  const total = fmsTotal(rating);
  add(
    fmsTitle,
    t("ratings.export.fmsTotal"),
    total === null ? null : `${total} / 21`,
  );
  add(
    fmsTitle,
    t("ratings.export.reference"),
    rating.movementQualityFms.referenceImageUrl,
  );

  const patternTitle = t("ratings.steps.pattern.title");
  for (const field of PATTERN_FIELDS) {
    const value = rating.patternCapacity[field.key];
    add(
      patternTitle,
      t(field.labelKey),
      value === null ? null : formatRatingNumber(value, language),
    );
  }
  add(
    patternTitle,
    t("ratings.export.reference"),
    rating.patternCapacity.referenceImageUrl,
  );

  return rows.join("\r\n") + "\r\n";
}

export function buildRatingDownloadFileName(
  rating: Test,
  owner: UserDocument,
  extension: "pdf" | "csv" | "jpg",
  t: ExportTranslate,
) {
  const slug = fileSlug(owner.fullName);
  const date = fileDateStamp(rating.createdAt.toDate());
  const shortId = rating.testId.slice(-6).toLowerCase() || "valoracion";
  return `${t("ratings.export.filePrefix")}-${slug}-${date}-${shortId}.${extension}`;
}
