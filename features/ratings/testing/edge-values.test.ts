import { it, expect } from "vitest";
import { createTestI18n } from "@/testing/i18n";
import { clientProfile } from "@/testing/report";
import { toneClass } from "../components/rating-comparison-modal.style";
import { makeRating, completeRatingData } from "./fixtures";
import * as comparison from "../comparison";
import {
  calcRuffierIndex,
  toRatingFormValues,
  ratingFormSchema,
} from "../schemas/rating-form";
import { formatRatingDate } from "../format";
import { numericValue } from "../metrics";
import { layoutPhotoRow } from "../export/rating-photo-layout";
import {
  buildComparisonDownloadFileName,
  buildRatingDownloadFileName,
} from "../export/report-filename";

const t = createTestI18n("es").getFixedT("es");
it("distinguishes incomplete assessments from blank ones without assuming scores", () => {
  const draft = makeRating("draft");
  expect(comparison.getRatingQuickChips(draft, t, "es")).toEqual([
    t("ratings.noData"),
  ]);
  draft.patternCapacity.pull = 2;
  expect(comparison.getRatingQuickChips(draft, t, "es")).toEqual([
    t("ratings.chips.fields", { count: 1 }),
  ]);
  const input = toRatingFormValues(draft);
  expect(input.anthropometry.weight).toBe("");
  input.cardiovascularRuffier.p0RestingPulse = "251";
  expect(ratingFormSchema.safeParse(input).success).toBe(false);
  expect(
    calcRuffierIndex({
      p0RestingPulse: "bad",
      p1PostExercisePulse: 80,
      p2Recovery1MinPulse: 60,
    }),
  ).toBeNull();
  expect(numericValue("Infinity")).toBeNull();
});
it("marks deterioration in either score direction and breaks date ties by ID", () => {
  const a = makeRating("A", completeRatingData),
    b = makeRating("B", completeRatingData);
  expect(comparison.compareRatingChronology(a, b)).toBeLessThan(0);
  const weight = comparison.COMPARISON_ANTHROPOMETRY_FIELDS[0];
  expect(comparison.getComparisonFieldDelta(weight, a, b).status).toBe(
    "unchanged",
  );
  expect(comparison.formatSignedDifference(0, weight, "es")).toBe("0");
  expect(
    comparison.getSummaryNoteKey(
      "ruffier",
      comparison.getDelta(2, 3, "lower-better"),
    ),
  ).toBe("ratings.compare.noteHigherIndex");
  expect(
    comparison.getSummaryNoteKey(
      "fms",
      comparison.getDelta(8, 7, "higher-better"),
    ),
  ).toBe("ratings.compare.noteLowerScore");
  for (const field of comparison.COMPARISON_FMS_FIELDS)
    expect(comparison.formatFieldValue(2, field, t, "es", false)).toBe("2");
  expect(
    comparison.formatFieldValue(
      2,
      { ...weight, decimals: undefined },
      t,
      "es",
      false,
    ),
  ).toBe("2");
  expect(
    comparison.formatSummaryValue(
      { ...comparison.getSummaryMetrics(a, b)[0], unitKey: undefined },
      3,
      t,
      "es",
    ),
  ).toBe("3");
  expect([
    toneClass("neutral"),
    toneClass("missing"),
    toneClass("unchanged"),
  ]).toEqual(["toneNeutral", "toneMissing", "toneUnchanged"]);
});
it("uses safe fallback names for incomplete imported reports", () => {
  const user = { ...clientProfile, fullName: "---" },
    r = makeRating("");
  expect(buildRatingDownloadFileName(r, user, "pdf", t)).toMatch(
    /usuario-.*-valoracion.pdf$/,
  );
  expect(buildComparisonDownloadFileName(r, r, user, "jpg", t)).toContain(
    "base-seguimiento",
  );
  expect(layoutPhotoRow([], 700).widths).toEqual([]);
  const iso = "2025-01-01T12:00:00Z";
  expect(formatRatingDate(iso, "es")).toBe(
    formatRatingDate(new Date(iso), "es"),
  );
});
