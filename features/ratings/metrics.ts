import {
  FMS_FIELDS,
  PATTERN_FIELDS,
  PULSE_FIELDS,
  RATING_STEPS,
} from "./constants";
import {
  calcRuffierIndex,
  type RatingData,
  type RatingFormInput,
} from "./schemas/rating-form";

export type RatingSnapshot = RatingFormInput | RatingData;

export function isCaptured(value: unknown) {
  return value !== null && value !== undefined && value !== "";
}

export function numericValue(value: string | number | null | undefined) {
  if (!isCaptured(value)) return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

export function countFilledInGroup(group: Record<string, unknown>) {
  return Object.values(group).filter(isCaptured).length;
}

type FmsHolder = { movementQualityFms: RatingData["movementQualityFms"] };

export function fmsTotal(data: FmsHolder): number | null {
  let total = 0;
  for (const field of FMS_FIELDS) {
    const score = data.movementQualityFms[field.key];
    if (score === null || score === undefined) return null;
    total += score;
  }
  return total;
}

export function fmsPainKeys(data: FmsHolder): string[] {
  return FMS_FIELDS.filter(
    (field) => data.movementQualityFms[field.key] === 0,
  ).map((field) => field.key);
}

export function sectionStats(data: RatingSnapshot) {
  return [
    {
      stepKey: RATING_STEPS[0].key,
      step: 0,
      filled: countFilledInGroup(data.photos),
      total: 4,
    },
    {
      stepKey: RATING_STEPS[1].key,
      step: 1,
      filled:
        [data.anthropometry.weight, data.anthropometry.height].filter(
          isCaptured,
        ).length +
        countFilledInGroup(data.anthropometry.girthsCm) +
        countFilledInGroup(data.anthropometry.skinfoldsMm),
      total: 13,
    },
    {
      stepKey: RATING_STEPS[2].key,
      step: 2,
      filled: PULSE_FIELDS.filter((field) =>
        isCaptured(data.cardiovascularRuffier[field.key]),
      ).length,
      total: 3,
    },
    {
      stepKey: RATING_STEPS[3].key,
      step: 3,
      filled: FMS_FIELDS.filter((field) =>
        isCaptured(data.movementQualityFms[field.key]),
      ).length,
      total: 7,
    },
    {
      stepKey: RATING_STEPS[4].key,
      step: 4,
      filled: PATTERN_FIELDS.filter((field) =>
        isCaptured(data.patternCapacity[field.key]),
      ).length,
      total: 6,
    },
  ];
}

export function isRatingComplete(data: RatingSnapshot) {
  return sectionStats(data).every(
    (section) => section.filled === section.total,
  );
}

export function chipValues(data: RatingSnapshot) {
  const weight = numericValue(data.anthropometry.weight);
  const height = numericValue(data.anthropometry.height);
  const ruffier = calcRuffierIndex(data.cardiovascularRuffier);
  const fms = fmsTotal(data);
  const photos = countFilledInGroup(data.photos);

  return {
    weight,
    height,
    ruffier,
    fms,
    photos,
  };
}
