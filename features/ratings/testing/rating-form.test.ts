import { describe, expect, it } from "vitest";
import {
  fmsPainKeys,
  fmsTotal,
  isRatingComplete,
  sectionStats,
} from "../metrics";
import {
  calcRuffierIndex,
  ratingFormSchema,
  toRatingData,
  toRatingFormValues,
} from "../schemas/rating-form";
import { completeRatingData, emptyRatingData, makeRating } from "./fixtures";

describe("rating schema and derivation", () => {
  it("turns empty fields into nulls and derives the Ruffier index", () => {
    const values = toRatingFormValues(null);
    values.anthropometry.weight = "72.5";
    values.cardiovascularRuffier.p0RestingPulse = "60";
    values.cardiovascularRuffier.p1PostExercisePulse = "80";
    values.cardiovascularRuffier.p2Recovery1MinPulse = "70";

    const parsed = ratingFormSchema.parse(values);
    const data = toRatingData(parsed);

    expect(data.anthropometry.weight).toBe(72.5);
    expect(data.anthropometry.height).toBeNull();
    expect(data.anthropometry.girthsCm.chest).toBeNull();
    expect(data.anthropometry.skinfoldsMm.triceps).toBeNull();
    expect(data.photos).toEqual({
      front: null,
      rightSide: null,
      leftSide: null,
      back: null,
    });
    expect(data.cardiovascularRuffier).toEqual({
      p0RestingPulse: 60,
      p1PostExercisePulse: 80,
      p2Recovery1MinPulse: 70,
      ruffierIndex: 1,
      referenceImageUrl: null,
    });
    expect(data.movementQualityFms.deepSquatOverheadBar).toBeNull();
    expect(data.patternCapacity.push).toBeNull();
  });

  it("computes the Ruffier index only when all three pulses exist", () => {
    expect(
      calcRuffierIndex({
        p0RestingPulse: "60",
        p1PostExercisePulse: "80",
        p2Recovery1MinPulse: "70",
      }),
    ).toBe(1);
    expect(
      calcRuffierIndex({
        p0RestingPulse: "60",
        p1PostExercisePulse: "70",
        p2Recovery1MinPulse: "75",
      }),
    ).toBe(0.5);
    expect(
      calcRuffierIndex({
        p0RestingPulse: "60",
        p1PostExercisePulse: "",
        p2Recovery1MinPulse: "70",
      }),
    ).toBeNull();
    expect(
      calcRuffierIndex({
        p0RestingPulse: null,
        p1PostExercisePulse: null,
        p2Recovery1MinPulse: null,
      }),
    ).toBeNull();
  });

  it("rejects out-of-range pulses, non-positive measurements and invalid scores", () => {
    const values = toRatingFormValues(null);
    values.cardiovascularRuffier.p0RestingPulse = "29";
    values.cardiovascularRuffier.p1PostExercisePulse = "90.5";
    values.anthropometry.weight = "0";
    values.anthropometry.skinfoldsMm.triceps = "-1";
    values.movementQualityFms.deepSquatOverheadBar = 4;
    values.patternCapacity.push = "not-a-number";

    const result = ratingFormSchema.safeParse(values);
    expect(result.success).toBe(false);
    if (result.success) return;

    const messages = result.error.issues.map((issue) => issue.message);
    expect(messages).toContain("ratings.validation.pulse");
    expect(messages).toContain("ratings.validation.positive");
    expect(messages).toContain("ratings.validation.nonNegative");
    expect(messages).toContain("ratings.validation.pattern");
    expect(
      result.error.issues.some(
        (issue) =>
          issue.path.join(".") === "movementQualityFms.deepSquatOverheadBar",
      ),
    ).toBe(true);
  });

  it("round-trips stored values into form strings", () => {
    const values = toRatingFormValues(makeRating("r1", completeRatingData));

    expect(values.anthropometry.weight).toBe("72.5");
    expect(values.anthropometry.girthsCm.rightBicep).toBe("33.5");
    expect(values.cardiovascularRuffier.p0RestingPulse).toBe("62");
    expect(values.movementQualityFms.shoulderMobilityFists).toBe(0);
    expect(values.patternCapacity.push).toBe("4");
    expect(values.photos.front).toBe("https://example.com/front.jpg");
  });
});

describe("rating metrics", () => {
  it("reports completeness only when every section is filled", () => {
    expect(isRatingComplete(makeRating("empty", emptyRatingData))).toBe(false);
    expect(
      sectionStats(makeRating("empty", emptyRatingData)).map(
        (section) => section.filled,
      ),
    ).toEqual([0, 0, 0, 0, 0]);

    const complete = makeRating("complete", completeRatingData);
    expect(isRatingComplete(complete)).toBe(true);
    expect(sectionStats(complete).map((section) => section.filled)).toEqual([
      4, 13, 3, 7, 6,
    ]);
  });

  it("sums FMS scores, identifies pain scores and computes totals", () => {
    const complete = makeRating("complete", completeRatingData);
    expect(fmsTotal(complete)).toBe(16);
    expect(fmsPainKeys(complete)).toEqual(["shoulderMobilityFists"]);

    const empty = makeRating("empty", emptyRatingData);
    expect(fmsTotal(empty)).toBeNull();
    expect(fmsPainKeys(empty)).toEqual([]);
  });
});
