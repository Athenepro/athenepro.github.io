import type { TFunction } from "i18next";
import { Timestamp } from "firebase/firestore";
import { describe, expect, it } from "vitest";
import { createTestI18n } from "@/testing/i18n";
import type { RatingData } from "../schemas/rating-form";
import {
  COMPARISON_ANTHROPOMETRY_FIELDS,
  COMPARISON_CARDIO_FIELDS,
  COMPARISON_FMS_MOVEMENT_FIELDS,
  compareRatingChronology,
  formatFieldValue,
  formatSignedDifference,
  formatSummaryValue,
  getComparableFieldCount,
  getDelta,
  getMissingComparisonLabels,
  getPhotoDeltaStatus,
  getRatingQuickChips,
  getSummaryMetrics,
  getSummaryNoteKey,
} from "../comparison";
import { completeRatingData, makeRating } from "./fixtures";

function translator(language: "es" | "en" = "es") {
  const i18n = createTestI18n(language);
  return i18n.t.bind(i18n) as TFunction;
}

function dataWith(overrides: {
  weight?: number | null;
  photosFront?: string | null;
  fmsSquat?: number | null;
}): RatingData {
  const data = structuredClone(completeRatingData);
  if (overrides.weight !== undefined) {
    data.anthropometry.weight = overrides.weight;
  }
  if (overrides.photosFront !== undefined) {
    data.photos.front = overrides.photosFront;
  }
  if (overrides.fmsSquat !== undefined) {
    data.movementQualityFms.deepSquatOverheadBar = overrides.fmsSquat;
  }
  return data;
}

describe("comparison helpers", () => {
  it("computes directional deltas and handles missing or unchanged values", () => {
    expect(getDelta(75.5, 70, "neutral")).toEqual({
      status: "changed",
      diff: -5.5,
      tone: "unfavorable",
      direction: "down",
    });
    expect(getDelta(70, 75.5, "neutral")).toEqual({
      status: "changed",
      diff: 5.5,
      tone: "favorable",
      direction: "up",
    });
    expect(getDelta(7, 4.7, "lower-better")).toEqual({
      status: "changed",
      diff: -2.3,
      tone: "favorable",
      direction: "down",
    });
    expect(getDelta(4.7, 7, "lower-better")).toEqual({
      status: "changed",
      diff: 2.3,
      tone: "unfavorable",
      direction: "up",
    });
    expect(getDelta(11, 13, "higher-better")).toEqual({
      status: "changed",
      diff: 2,
      tone: "favorable",
      direction: "up",
    });
    expect(getDelta(5, 5, "higher-better")).toEqual({
      status: "unchanged",
      diff: 0,
      tone: "unchanged",
      direction: null,
    });
    expect(getDelta(null, 12, "higher-better")).toEqual({
      status: "missing",
      diff: null,
      tone: "missing",
      direction: null,
    });
  });

  it("counts comparable fields, reports missing labels and photo changes", () => {
    const base = makeRating("base", dataWith({ weight: 75.5 }));
    const follow = makeRating("follow", dataWith({ weight: 70 }));
    expect(getComparableFieldCount(base, follow)).toBe(33);

    const partial = makeRating(
      "partial",
      dataWith({ weight: null, photosFront: null, fmsSquat: null }),
    );
    expect(getComparableFieldCount(base, partial)).toBe(30);
    const missing = getMissingComparisonLabels(partial, translator());
    expect(missing).toEqual(
      expect.arrayContaining([
        "Frontal",
        "Peso",
        "Sentadilla profunda con barra sobre cabeza",
      ]),
    );
    expect(missing).toHaveLength(3);

    expect(getPhotoDeltaStatus(null, null)).toBe("unchanged");
    expect(getPhotoDeltaStatus(null, "url")).toBe("added");
    expect(getPhotoDeltaStatus("url", null)).toBe("removed");
    expect(getPhotoDeltaStatus("url-a", "url-b")).toBe("both");
  });

  it("formats values, signed differences and summary metrics", () => {
    const base = makeRating("base", dataWith({ weight: 75.5, fmsSquat: 0 }), {
      createdAt: Timestamp.fromMillis(1_000),
    });
    const follow = makeRating("follow", dataWith({ weight: 70 }), {
      createdAt: Timestamp.fromMillis(2_000),
    });
    const t = translator();
    const weightField = COMPARISON_ANTHROPOMETRY_FIELDS.find(
      (field) => field.key === "weight",
    )!;
    const ruffierField = COMPARISON_CARDIO_FIELDS.find(
      (field) => field.key === "ruffierIndex",
    )!;
    const squatField = COMPARISON_FMS_MOVEMENT_FIELDS.find(
      (field) => field.key === "deepSquatOverheadBar",
    )!;

    expect(formatFieldValue(75.5, weightField, t, "es")).toBe("75,5 kg");
    expect(formatFieldValue(2.2, ruffierField, t, "es")).toBe("2,2");
    expect(formatFieldValue(0, squatField, t, "es")).toBe("0 / 3 · Dolor");
    expect(formatFieldValue(0, squatField, t, "es", false)).toBe("0 · Dolor");
    expect(formatFieldValue(75.5, weightField, t, "es", false)).toBe("75,5");
    expect(formatFieldValue(null, weightField, t, "es")).toBeNull();
    expect(formatSignedDifference(-3, weightField, "es")).toBe("−3");
    expect(formatSignedDifference(2, ruffierField, "es", "-", "+")).toBe("+2");

    const metrics = getSummaryMetrics(base, follow);
    expect(metrics.map((metric) => metric.key)).toEqual([
      "weight",
      "ruffier",
      "fms",
      "photos",
    ]);
    const weightMetric = metrics[0];
    expect(
      formatSummaryValue(weightMetric, weightMetric.baseValue, t, "es"),
    ).toBe("75,5 kg");
    expect(formatSummaryValue(metrics[1], 2.2, t, "es")).toBe("2,2");
    expect(formatSummaryValue(metrics[2], 16, t, "es")).toBe("16 / 21");
    expect(formatSummaryValue(metrics[3], 4, t, "es")).toBe("4");
    expect(getSummaryNoteKey("ruffier", getDelta(7, 4.7, "lower-better"))).toBe(
      "ratings.compare.noteLowerIndex",
    );
    expect(getSummaryNoteKey("weight", getDelta(1, null, "neutral"))).toBe(
      "ratings.compare.noteMissing",
    );
    expect(getRatingQuickChips(follow, t, "es")).toEqual(
      expect.arrayContaining(["70 kg", "4 fotos"]),
    );
    expect(compareRatingChronology(base, follow)).toBeLessThan(0);
  });
});
