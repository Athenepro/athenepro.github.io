import type { TFunction } from "i18next";
import type { Test } from "@/lib/firebase/schemas";
import {
  FMS_FIELDS,
  GIRTH_FIELDS,
  PATTERN_FIELDS,
  PHOTO_SLOTS,
  PULSE_FIELDS,
  SKINFOLD_FIELDS,
} from "./constants";
import { formatRatingNumber, formatRuffierIndex } from "./format";
import { fmsTotal, sectionStats } from "./metrics";
import { calcRuffierIndex } from "./schemas/rating-form";

export const COMPARISON_TOTAL_FIELDS = 33;

export type ComparisonDirection = "lower-better" | "higher-better" | "neutral";

export type ComparisonFieldKind =
  "measure" | "pulse" | "ruffier" | "fmsScore" | "fmsTotal" | "pattern";

export type ComparisonField = {
  key: string;
  groupKey?: string;
  labelKey: string;
  unitKey?: string;
  decimals?: number;
  kind: ComparisonFieldKind;
  direction?: ComparisonDirection;
  get: (rating: Test) => number | null;
};

export function getRatingRuffier(rating: Test): number | null {
  return (
    rating.cardiovascularRuffier.ruffierIndex ??
    calcRuffierIndex(rating.cardiovascularRuffier)
  );
}

export function getRatingFmsTotal(rating: Test): number | null {
  return fmsTotal(rating);
}

export function getRatingPhotoCount(rating: Test): number {
  return PHOTO_SLOTS.filter((slot) => rating.photos[slot.key] !== null).length;
}

export function getRatingCompleteness(rating: Test) {
  const sections = sectionStats(rating);
  return {
    filled: sections.reduce((sum, section) => sum + section.filled, 0),
    total: sections.reduce((sum, section) => sum + section.total, 0),
  };
}

export function getRatingQuickChips(
  rating: Test,
  t: TFunction,
  language: string,
) {
  const chips: string[] = [];
  const weight = rating.anthropometry.weight;
  const height = rating.anthropometry.height;
  const ruffier = getRatingRuffier(rating);
  const fms = getRatingFmsTotal(rating);
  const photos = getRatingPhotoCount(rating);

  if (weight !== null) {
    chips.push(
      t("ratings.chips.weight", {
        value: formatRatingNumber(weight, language),
      }),
    );
  }
  if (height !== null) {
    chips.push(
      t("ratings.chips.height", {
        value: formatRatingNumber(height, language),
      }),
    );
  }
  if (ruffier !== null) {
    chips.push(
      t("ratings.chips.ruffier", {
        value: formatRatingNumber(ruffier, language, 1),
      }),
    );
  }
  if (fms !== null) {
    chips.push(t("ratings.chips.fms", { value: fms }));
  }
  if (photos > 0) {
    chips.push(t("ratings.chips.photos", { count: photos }));
  }
  if (chips.length === 0) {
    const completeness = getRatingCompleteness(rating);
    chips.push(
      completeness.filled > 0
        ? t("ratings.chips.fields", { count: completeness.filled })
        : t("ratings.noData"),
    );
  }
  return chips;
}

export const COMPARISON_ANTHROPOMETRY_FIELDS: ComparisonField[] = [
  {
    key: "weight",
    groupKey: "ratings.steps.anthropometry.basics",
    labelKey: "ratings.fields.weight",
    unitKey: "ratings.units.kg",
    decimals: 1,
    kind: "measure",
    get: (rating) => rating.anthropometry.weight,
  },
  {
    key: "height",
    groupKey: "ratings.steps.anthropometry.basics",
    labelKey: "ratings.fields.height",
    unitKey: "ratings.units.cm",
    decimals: 0,
    kind: "measure",
    get: (rating) => rating.anthropometry.height,
  },
  ...GIRTH_FIELDS.map((field): ComparisonField => ({
    key: field.key,
    groupKey: "ratings.steps.anthropometry.girths",
    labelKey: field.labelKey,
    unitKey: "ratings.units.cm",
    decimals: 1,
    kind: "measure",
    get: (rating) => rating.anthropometry.girthsCm[field.key],
  })),
  ...SKINFOLD_FIELDS.map((field): ComparisonField => ({
    key: field.key,
    groupKey: "ratings.steps.anthropometry.skinfolds",
    labelKey: field.labelKey,
    unitKey: "ratings.units.mm",
    decimals: 0,
    kind: "measure",
    get: (rating) => rating.anthropometry.skinfoldsMm[field.key],
  })),
];

export const COMPARISON_PULSE_FIELDS: ComparisonField[] = PULSE_FIELDS.map(
  (field): ComparisonField => ({
    key: field.key,
    labelKey: field.labelKey,
    unitKey: "ratings.units.bpm",
    decimals: 0,
    kind: "pulse",
    get: (rating) => rating.cardiovascularRuffier[field.key],
  }),
);

export const COMPARISON_CARDIO_FIELDS: ComparisonField[] = [
  ...COMPARISON_PULSE_FIELDS,
  {
    key: "ruffierIndex",
    labelKey: "ratings.detail.ruffierIndex",
    decimals: 1,
    kind: "ruffier",
    direction: "lower-better",
    get: getRatingRuffier,
  },
];

export const COMPARISON_FMS_MOVEMENT_FIELDS: ComparisonField[] = FMS_FIELDS.map(
  (field): ComparisonField => ({
    key: field.key,
    labelKey: field.labelKey,
    kind: "fmsScore",
    direction: "higher-better",
    get: (rating) => rating.movementQualityFms[field.key],
  }),
);

export const COMPARISON_FMS_FIELDS: ComparisonField[] = [
  ...COMPARISON_FMS_MOVEMENT_FIELDS,
  {
    key: "fmsTotal",
    labelKey: "ratings.export.fmsTotal",
    kind: "fmsTotal",
    direction: "higher-better",
    get: getRatingFmsTotal,
  },
];

export const COMPARISON_PATTERN_FIELDS: ComparisonField[] = PATTERN_FIELDS.map(
  (field): ComparisonField => ({
    key: field.key,
    labelKey: field.labelKey,
    decimals: 2,
    kind: "pattern",
    direction: "neutral",
    get: (rating) => rating.patternCapacity[field.key],
  }),
);

export function getComparisonFieldDelta(
  field: ComparisonField,
  base: Test,
  follow: Test,
) {
  return getDelta(field.get(base), field.get(follow), field.direction);
}

export type DeltaStatus = "missing" | "unchanged" | "changed";
export type DeltaTone =
  "favorable" | "unfavorable" | "neutral" | "unchanged" | "missing";

export type DeltaResult =
  | { status: "missing"; diff: null; tone: "missing"; direction: null }
  | { status: "unchanged"; diff: 0; tone: "unchanged"; direction: null }
  | {
      status: "changed";
      diff: number;
      tone: "favorable" | "unfavorable";
      direction: "up" | "down";
    };

export function getDelta(
  baseValue: number | null,
  followValue: number | null,
  direction: ComparisonDirection = "neutral",
): DeltaResult {
  if (baseValue === null || followValue === null) {
    return {
      status: "missing",
      diff: null,
      tone: "missing",
      direction: null,
    };
  }
  const diff = followValue - baseValue;
  if (Math.abs(diff) < 1e-9) {
    return {
      status: "unchanged",
      diff: 0,
      tone: "unchanged",
      direction: null,
    };
  }
  const favorable = direction === "lower-better" ? diff < 0 : diff > 0;
  return {
    status: "changed",
    diff,
    tone: favorable ? "favorable" : "unfavorable",
    direction: diff > 0 ? "up" : "down",
  };
}

export function formatFieldValue(
  value: number | null,
  field: ComparisonField,
  t: TFunction,
  language: string,
  includeUnit = true,
): string | null {
  if (value === null) return null;
  switch (field.kind) {
    case "fmsScore":
      if (value === 0) {
        return includeUnit
          ? `0 / 3 · ${t("ratings.steps.fms.painLabel")}`
          : `0 · ${t("ratings.steps.fms.painLabel")}`;
      }
      return includeUnit ? `${value} / 3` : `${value}`;
    case "fmsTotal":
      return includeUnit ? `${value} / 21` : `${value}`;
    case "ruffier":
      return formatRuffierIndex(value, language);
    default: {
      const formatted = formatRatingNumber(
        value,
        language,
        field.decimals ?? 0,
      );
      return includeUnit && field.unitKey
        ? `${formatted} ${t(field.unitKey)}`
        : formatted;
    }
  }
}

export function formatSignedDifference(
  diff: number,
  field: Pick<ComparisonField, "decimals">,
  language: string,
  minusSign = "−",
  plusSign = "+",
) {
  if (Math.abs(diff) < 1e-9) return "0";
  return `${diff > 0 ? plusSign : minusSign}${formatRatingNumber(
    Math.abs(diff),
    language,
    field.decimals ?? 0,
  )}`;
}

export function getMissingComparisonLabels(rating: Test, t: TFunction) {
  const labels: string[] = [];
  PHOTO_SLOTS.forEach((slot) => {
    if (rating.photos[slot.key] === null) labels.push(t(slot.labelKey));
  });
  [
    ...COMPARISON_ANTHROPOMETRY_FIELDS,
    ...COMPARISON_PULSE_FIELDS,
    ...COMPARISON_FMS_MOVEMENT_FIELDS,
    ...COMPARISON_PATTERN_FIELDS,
  ].forEach((field) => {
    if (field.get(rating) === null) labels.push(t(field.labelKey));
  });
  return labels;
}

export function getComparableFieldCount(base: Test, follow: Test) {
  let count = 0;
  const both = (a: number | string | null, b: number | string | null) =>
    a !== null && b !== null;
  PHOTO_SLOTS.forEach((slot) => {
    if (both(base.photos[slot.key], follow.photos[slot.key])) count += 1;
  });
  [
    ...COMPARISON_ANTHROPOMETRY_FIELDS,
    ...COMPARISON_PULSE_FIELDS,
    ...COMPARISON_FMS_MOVEMENT_FIELDS,
    ...COMPARISON_PATTERN_FIELDS,
  ].forEach((field) => {
    if (both(field.get(base), field.get(follow))) count += 1;
  });
  return count;
}

export type SummaryMetricKey = "weight" | "ruffier" | "fms" | "photos";

export type SummaryMetric = {
  key: SummaryMetricKey;
  labelKey: string;
  baseValue: number | null;
  followValue: number | null;
  decimals: number;
  unitKey?: string;
  direction: ComparisonDirection;
};

export function getSummaryMetrics(base: Test, follow: Test): SummaryMetric[] {
  return [
    {
      key: "weight",
      labelKey: "ratings.fields.weight",
      baseValue: base.anthropometry.weight,
      followValue: follow.anthropometry.weight,
      decimals: 1,
      unitKey: "ratings.units.kg",
      direction: "neutral",
    },
    {
      key: "ruffier",
      labelKey: "ratings.detail.ruffierIndex",
      baseValue: getRatingRuffier(base),
      followValue: getRatingRuffier(follow),
      decimals: 1,
      direction: "lower-better",
    },
    {
      key: "fms",
      labelKey: "ratings.export.fmsTotal",
      baseValue: getRatingFmsTotal(base),
      followValue: getRatingFmsTotal(follow),
      decimals: 0,
      direction: "higher-better",
    },
    {
      key: "photos",
      labelKey: "ratings.steps.photos.title",
      baseValue: getRatingPhotoCount(base),
      followValue: getRatingPhotoCount(follow),
      decimals: 0,
      direction: "neutral",
    },
  ];
}

export function formatSummaryValue(
  metric: SummaryMetric,
  value: number | null,
  t: TFunction,
  language: string,
): string | null {
  if (value === null) return null;
  if (metric.key === "ruffier") return formatRuffierIndex(value, language);
  if (metric.key === "fms") return `${value} / 21`;
  if (metric.key === "photos") return `${value}`;
  const formatted = formatRatingNumber(value, language, metric.decimals);
  return metric.unitKey ? `${formatted} ${t(metric.unitKey)}` : formatted;
}

export function getSummaryNoteKey(key: SummaryMetricKey, delta: DeltaResult) {
  if (delta.status === "missing") return "ratings.compare.noteMissing";
  if (delta.status === "unchanged") return "ratings.compare.noteUnchanged";
  if (key === "ruffier") {
    return delta.tone === "favorable"
      ? "ratings.compare.noteLowerIndex"
      : "ratings.compare.noteHigherIndex";
  }
  if (key === "fms") {
    return delta.tone === "favorable"
      ? "ratings.compare.noteHigherScore"
      : "ratings.compare.noteLowerScore";
  }
  return "ratings.compare.noteNeutral";
}

export type PhotoDeltaStatus = "unchanged" | "added" | "removed" | "both";

export function getPhotoDeltaStatus(
  basePhoto: string | null,
  followPhoto: string | null,
): PhotoDeltaStatus {
  if (basePhoto === null && followPhoto === null) return "unchanged";
  if (basePhoto === null) return "added";
  if (followPhoto === null) return "removed";
  return "both";
}

export function compareRatingChronology(a: Test, b: Test) {
  const difference = a.createdAt.toMillis() - b.createdAt.toMillis();
  if (difference !== 0) return difference;
  return a.testId.localeCompare(b.testId);
}
