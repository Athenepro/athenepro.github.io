import { Timestamp } from "firebase/firestore";
import type { Test } from "@/lib/firebase/schemas";
import type { RatingData } from "../schemas/rating-form";

export const ratingCreatedAt = Timestamp.fromMillis(1_700_000_000_000);
export const ratingUpdatedAt = Timestamp.fromMillis(1_700_086_400_000);

export const emptyRatingData: RatingData = {
  photos: {
    front: null,
    rightSide: null,
    leftSide: null,
    back: null,
  },
  anthropometry: {
    weight: null,
    height: null,
    girthsCm: {
      chest: null,
      leftBicep: null,
      rightBicep: null,
      abdomen: null,
      hip: null,
      leftThigh: null,
      rightThigh: null,
    },
    skinfoldsMm: {
      triceps: null,
      biceps: null,
      subscapular: null,
      iliacCrest: null,
    },
  },
  cardiovascularRuffier: {
    p0RestingPulse: null,
    p1PostExercisePulse: null,
    p2Recovery1MinPulse: null,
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
    push: null,
    pull: null,
    knee: null,
    hinge: null,
    core: null,
    balance: null,
    referenceImageUrl: null,
  },
};

export const completeRatingData: RatingData = {
  photos: {
    front: "https://example.com/front.jpg",
    rightSide: "https://example.com/right.jpg",
    leftSide: "https://example.com/left.jpg",
    back: "https://example.com/back.jpg",
  },
  anthropometry: {
    weight: 72.5,
    height: 176,
    girthsCm: {
      chest: 98,
      leftBicep: 33,
      rightBicep: 33.5,
      abdomen: 82,
      hip: 96,
      leftThigh: 56,
      rightThigh: 56.5,
    },
    skinfoldsMm: {
      triceps: 9,
      biceps: 6,
      subscapular: 11,
      iliacCrest: 10,
    },
  },
  cardiovascularRuffier: {
    p0RestingPulse: 62,
    p1PostExercisePulse: 88,
    p2Recovery1MinPulse: 72,
    ruffierIndex: 2.2,
    referenceImageUrl: "https://example.com/ruffier.jpg",
  },
  movementQualityFms: {
    deepSquatOverheadBar: 3,
    hurdleStepBand: 2,
    inlineLungeBarBack: 3,
    shoulderMobilityFists: 0,
    activeStraightLegRaiseSupine: 3,
    trunkStabilityPushup: 2,
    quadrupedBirdDog: 3,
    referenceImageUrl: null,
  },
  patternCapacity: {
    push: 4,
    pull: 3,
    knee: 5,
    hinge: 4,
    core: 3,
    balance: 2,
    referenceImageUrl: null,
  },
};

export function makeRating(
  testId: string,
  data: RatingData = emptyRatingData,
  dates: Partial<Pick<Test, "createdAt" | "updatedAt">> = {},
): Test {
  return {
    testId,
    createdAt: dates.createdAt ?? ratingCreatedAt,
    updatedAt: dates.updatedAt ?? dates.createdAt ?? ratingCreatedAt,
    ...structuredClone(data),
  };
}
