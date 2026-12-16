import { z } from "zod";
import type { Test } from "@/lib/firebase/schemas";

type NumberRule = {
  message: string;
  positive?: boolean;
  nonNegative?: boolean;
  integer?: boolean;
  min?: number;
  max?: number;
};

function numericString(rule: NumberRule) {
  return z
    .string()
    .trim()
    .refine((raw) => {
      if (raw === "") return true;
      const value = Number(raw);
      if (!Number.isFinite(value)) return false;
      if (rule.integer && !Number.isInteger(value)) return false;
      if (rule.positive && value <= 0) return false;
      if (rule.nonNegative && value < 0) return false;
      if (rule.min !== undefined && value < rule.min) return false;
      if (rule.max !== undefined && value > rule.max) return false;
      return true;
    }, rule.message)
    .transform((raw) => (raw === "" ? null : Number(raw)));
}

const positive = numericString({
  positive: true,
  message: "ratings.validation.positive",
});

const nonNegative = numericString({
  nonNegative: true,
  message: "ratings.validation.nonNegative",
});

const pulse = numericString({
  integer: true,
  min: 30,
  max: 250,
  message: "ratings.validation.pulse",
});

const patternScore = numericString({
  message: "ratings.validation.pattern",
});

const imageReference = z
  .string()
  .trim()
  .nullable()
  .transform((value) => (value && value.length > 0 ? value : null));

const fmsScore = z.number().int().min(0).max(3).nullable();

export const ratingFormSchema = z.strictObject({
  photos: z.strictObject({
    front: imageReference,
    rightSide: imageReference,
    leftSide: imageReference,
    back: imageReference,
  }),
  anthropometry: z.strictObject({
    weight: positive,
    height: positive,
    girthsCm: z.strictObject({
      chest: positive,
      leftBicep: positive,
      rightBicep: positive,
      abdomen: positive,
      hip: positive,
      leftThigh: positive,
      rightThigh: positive,
    }),
    skinfoldsMm: z.strictObject({
      triceps: nonNegative,
      biceps: nonNegative,
      subscapular: nonNegative,
      iliacCrest: nonNegative,
    }),
  }),
  cardiovascularRuffier: z.strictObject({
    p0RestingPulse: pulse,
    p1PostExercisePulse: pulse,
    p2Recovery1MinPulse: pulse,
    ruffierIndex: z.number().nullable(),
    referenceImageUrl: imageReference,
  }),
  movementQualityFms: z.strictObject({
    deepSquatOverheadBar: fmsScore,
    hurdleStepBand: fmsScore,
    inlineLungeBarBack: fmsScore,
    shoulderMobilityFists: fmsScore,
    activeStraightLegRaiseSupine: fmsScore,
    trunkStabilityPushup: fmsScore,
    quadrupedBirdDog: fmsScore,
    referenceImageUrl: imageReference,
  }),
  patternCapacity: z.strictObject({
    push: patternScore,
    pull: patternScore,
    knee: patternScore,
    hinge: patternScore,
    core: patternScore,
    balance: patternScore,
    referenceImageUrl: imageReference,
  }),
});

export type RatingFormInput = z.input<typeof ratingFormSchema>;
export type RatingFormOutput = z.output<typeof ratingFormSchema>;
export type RatingData = Pick<
  Test,
  | "photos"
  | "anthropometry"
  | "cardiovascularRuffier"
  | "movementQualityFms"
  | "patternCapacity"
>;

function toPulseNumber(value: string | number | null): number | null {
  if (value === null || value === "") return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

export function calcRuffierIndex(pulses: {
  p0RestingPulse: string | number | null;
  p1PostExercisePulse: string | number | null;
  p2Recovery1MinPulse: string | number | null;
}): number | null {
  const p0 = toPulseNumber(pulses.p0RestingPulse);
  const p1 = toPulseNumber(pulses.p1PostExercisePulse);
  const p2 = toPulseNumber(pulses.p2Recovery1MinPulse);
  if (p0 === null || p1 === null || p2 === null) return null;
  return Math.round(((p0 + p1 + p2 - 200) / 10) * 10) / 10;
}

export function toRatingData(values: RatingFormOutput): RatingData {
  return {
    photos: values.photos,
    anthropometry: values.anthropometry,
    cardiovascularRuffier: {
      ...values.cardiovascularRuffier,
      ruffierIndex: calcRuffierIndex(values.cardiovascularRuffier),
    },
    movementQualityFms: values.movementQualityFms,
    patternCapacity: values.patternCapacity,
  };
}

function numericFormValue(value: number | null): string {
  return value === null ? "" : String(value);
}

export function toRatingFormValues(rating?: Test | null): RatingFormInput {
  if (!rating) {
    return {
      photos: {
        front: null,
        rightSide: null,
        leftSide: null,
        back: null,
      },
      anthropometry: {
        weight: "",
        height: "",
        girthsCm: {
          chest: "",
          leftBicep: "",
          rightBicep: "",
          abdomen: "",
          hip: "",
          leftThigh: "",
          rightThigh: "",
        },
        skinfoldsMm: {
          triceps: "",
          biceps: "",
          subscapular: "",
          iliacCrest: "",
        },
      },
      cardiovascularRuffier: {
        p0RestingPulse: "",
        p1PostExercisePulse: "",
        p2Recovery1MinPulse: "",
        ruffierIndex: null,
        referenceImageUrl: null,
      },
      movementQualityFms: {
        deepSquatOverheadBar: null,
        hurdleStepBand: null,
        inlineLungeBarBack: null,
        shoulderMobilityFists: null,
        activeStraightLegRaiseSupine: null,
        trunkStabilityPushup: null,
        quadrupedBirdDog: null,
        referenceImageUrl: null,
      },
      patternCapacity: {
        push: "",
        pull: "",
        knee: "",
        hinge: "",
        core: "",
        balance: "",
        referenceImageUrl: null,
      },
    };
  }

  return {
    photos: { ...rating.photos },
    anthropometry: {
      weight: numericFormValue(rating.anthropometry.weight),
      height: numericFormValue(rating.anthropometry.height),
      girthsCm: {
        chest: numericFormValue(rating.anthropometry.girthsCm.chest),
        leftBicep: numericFormValue(rating.anthropometry.girthsCm.leftBicep),
        rightBicep: numericFormValue(rating.anthropometry.girthsCm.rightBicep),
        abdomen: numericFormValue(rating.anthropometry.girthsCm.abdomen),
        hip: numericFormValue(rating.anthropometry.girthsCm.hip),
        leftThigh: numericFormValue(rating.anthropometry.girthsCm.leftThigh),
        rightThigh: numericFormValue(rating.anthropometry.girthsCm.rightThigh),
      },
      skinfoldsMm: {
        triceps: numericFormValue(rating.anthropometry.skinfoldsMm.triceps),
        biceps: numericFormValue(rating.anthropometry.skinfoldsMm.biceps),
        subscapular: numericFormValue(
          rating.anthropometry.skinfoldsMm.subscapular,
        ),
        iliacCrest: numericFormValue(
          rating.anthropometry.skinfoldsMm.iliacCrest,
        ),
      },
    },
    cardiovascularRuffier: {
      p0RestingPulse: numericFormValue(
        rating.cardiovascularRuffier.p0RestingPulse,
      ),
      p1PostExercisePulse: numericFormValue(
        rating.cardiovascularRuffier.p1PostExercisePulse,
      ),
      p2Recovery1MinPulse: numericFormValue(
        rating.cardiovascularRuffier.p2Recovery1MinPulse,
      ),
      ruffierIndex: rating.cardiovascularRuffier.ruffierIndex,
      referenceImageUrl: rating.cardiovascularRuffier.referenceImageUrl,
    },
    movementQualityFms: { ...rating.movementQualityFms },
    patternCapacity: {
      push: numericFormValue(rating.patternCapacity.push),
      pull: numericFormValue(rating.patternCapacity.pull),
      knee: numericFormValue(rating.patternCapacity.knee),
      hinge: numericFormValue(rating.patternCapacity.hinge),
      core: numericFormValue(rating.patternCapacity.core),
      balance: numericFormValue(rating.patternCapacity.balance),
      referenceImageUrl: rating.patternCapacity.referenceImageUrl,
    },
  };
}
