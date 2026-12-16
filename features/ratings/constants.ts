export const PHOTO_SLOTS = [
  { key: "front", path: "photos.front", labelKey: "ratings.fields.front" },
  {
    key: "rightSide",
    path: "photos.rightSide",
    labelKey: "ratings.fields.rightSide",
  },
  {
    key: "leftSide",
    path: "photos.leftSide",
    labelKey: "ratings.fields.leftSide",
  },
  { key: "back", path: "photos.back", labelKey: "ratings.fields.back" },
] as const;

export const GIRTH_FIELDS = [
  {
    key: "chest",
    path: "anthropometry.girthsCm.chest",
    labelKey: "ratings.fields.chest",
  },
  {
    key: "leftBicep",
    path: "anthropometry.girthsCm.leftBicep",
    labelKey: "ratings.fields.leftBicep",
  },
  {
    key: "rightBicep",
    path: "anthropometry.girthsCm.rightBicep",
    labelKey: "ratings.fields.rightBicep",
  },
  {
    key: "abdomen",
    path: "anthropometry.girthsCm.abdomen",
    labelKey: "ratings.fields.abdomen",
  },
  {
    key: "hip",
    path: "anthropometry.girthsCm.hip",
    labelKey: "ratings.fields.hip",
  },
  {
    key: "leftThigh",
    path: "anthropometry.girthsCm.leftThigh",
    labelKey: "ratings.fields.leftThigh",
  },
  {
    key: "rightThigh",
    path: "anthropometry.girthsCm.rightThigh",
    labelKey: "ratings.fields.rightThigh",
  },
] as const;

export const SKINFOLD_FIELDS = [
  {
    key: "triceps",
    path: "anthropometry.skinfoldsMm.triceps",
    labelKey: "ratings.fields.skinfoldTriceps",
  },
  {
    key: "biceps",
    path: "anthropometry.skinfoldsMm.biceps",
    labelKey: "ratings.fields.skinfoldBiceps",
  },
  {
    key: "subscapular",
    path: "anthropometry.skinfoldsMm.subscapular",
    labelKey: "ratings.fields.subscapular",
  },
  {
    key: "iliacCrest",
    path: "anthropometry.skinfoldsMm.iliacCrest",
    labelKey: "ratings.fields.iliacCrest",
  },
] as const;

export const PULSE_FIELDS = [
  {
    key: "p0RestingPulse",
    path: "cardiovascularRuffier.p0RestingPulse",
    labelKey: "ratings.fields.p0RestingPulse",
  },
  {
    key: "p1PostExercisePulse",
    path: "cardiovascularRuffier.p1PostExercisePulse",
    labelKey: "ratings.fields.p1PostExercisePulse",
  },
  {
    key: "p2Recovery1MinPulse",
    path: "cardiovascularRuffier.p2Recovery1MinPulse",
    labelKey: "ratings.fields.p2Recovery1MinPulse",
  },
] as const;

export const FMS_FIELDS = [
  {
    key: "deepSquatOverheadBar",
    path: "movementQualityFms.deepSquatOverheadBar",
    labelKey: "ratings.fields.deepSquatOverheadBar",
  },
  {
    key: "hurdleStepBand",
    path: "movementQualityFms.hurdleStepBand",
    labelKey: "ratings.fields.hurdleStepBand",
  },
  {
    key: "inlineLungeBarBack",
    path: "movementQualityFms.inlineLungeBarBack",
    labelKey: "ratings.fields.inlineLungeBarBack",
  },
  {
    key: "shoulderMobilityFists",
    path: "movementQualityFms.shoulderMobilityFists",
    labelKey: "ratings.fields.shoulderMobilityFists",
  },
  {
    key: "activeStraightLegRaiseSupine",
    path: "movementQualityFms.activeStraightLegRaiseSupine",
    labelKey: "ratings.fields.activeStraightLegRaiseSupine",
  },
  {
    key: "trunkStabilityPushup",
    path: "movementQualityFms.trunkStabilityPushup",
    labelKey: "ratings.fields.trunkStabilityPushup",
  },
  {
    key: "quadrupedBirdDog",
    path: "movementQualityFms.quadrupedBirdDog",
    labelKey: "ratings.fields.quadrupedBirdDog",
  },
] as const;

export const PATTERN_FIELDS = [
  {
    key: "push",
    path: "patternCapacity.push",
    labelKey: "ratings.fields.push",
  },
  {
    key: "pull",
    path: "patternCapacity.pull",
    labelKey: "ratings.fields.pull",
  },
  {
    key: "knee",
    path: "patternCapacity.knee",
    labelKey: "ratings.fields.knee",
  },
  {
    key: "hinge",
    path: "patternCapacity.hinge",
    labelKey: "ratings.fields.hinge",
  },
  {
    key: "core",
    path: "patternCapacity.core",
    labelKey: "ratings.fields.core",
  },
  {
    key: "balance",
    path: "patternCapacity.balance",
    labelKey: "ratings.fields.balance",
  },
] as const;

export const REFERENCE_SLOTS = [
  {
    key: "cardio",
    path: "cardiovascularRuffier.referenceImageUrl",
    titleKey: "ratings.reference.ruffierTitle",
    fileBase: "ruffier",
  },
  {
    key: "fms",
    path: "movementQualityFms.referenceImageUrl",
    titleKey: "ratings.reference.fmsTitle",
    fileBase: "fms",
  },
  {
    key: "pattern",
    path: "patternCapacity.referenceImageUrl",
    titleKey: "ratings.reference.patternTitle",
    fileBase: "pattern",
  },
] as const;

export const RATING_STEPS = [
  {
    key: "photos",
    titleKey: "ratings.steps.photos.title",
    shortKey: "ratings.stepLabels.photos",
    fields: [],
  },
  {
    key: "anthropometry",
    titleKey: "ratings.steps.anthropometry.title",
    shortKey: "ratings.stepLabels.anthropometry",
    fields: [
      "anthropometry.weight",
      "anthropometry.height",
      ...GIRTH_FIELDS.map((field) => field.path),
      ...SKINFOLD_FIELDS.map((field) => field.path),
    ],
  },
  {
    key: "cardio",
    titleKey: "ratings.steps.cardio.title",
    shortKey: "ratings.stepLabels.cardio",
    fields: PULSE_FIELDS.map((field) => field.path),
  },
  {
    key: "fms",
    titleKey: "ratings.steps.fms.title",
    shortKey: "ratings.stepLabels.fms",
    fields: FMS_FIELDS.map((field) => field.path),
  },
  {
    key: "pattern",
    titleKey: "ratings.steps.pattern.title",
    shortKey: "ratings.stepLabels.pattern",
    fields: PATTERN_FIELDS.map((field) => field.path),
  },
  {
    key: "review",
    titleKey: "ratings.steps.review.title",
    shortKey: "ratings.stepLabels.review",
    fields: [],
  },
] as const;

export type RatingStepKey = (typeof RATING_STEPS)[number]["key"];
