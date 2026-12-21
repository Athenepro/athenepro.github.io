import type { TFunction } from "i18next";
import { Timestamp } from "firebase/firestore";
import { describe, expect, it } from "vitest";
import type { UserDocument } from "@/lib/firebase/schemas";
import { createTestI18n } from "@/testing/i18n";
import { buildComparisonDownloadFileName } from "../export/report-filename";
import {
  COMPARISON_REPORT_HEIGHT,
  COMPARISON_REPORT_WIDTH,
} from "../export/comparison-canvas";
import { A4_PORTRAIT, buildPdfFromJpeg } from "@/lib/export/pdf";
import { completeRatingData, makeRating } from "./fixtures";

const timestamp = Timestamp.fromMillis(1_700_000_000_000);

const ana = {
  uid: "user-1",
  fullName: "Ana Pérez",
  age: 34,
  phoneNumber: "+5491123456789",
  email: "ana@example.com",
  gender: "female",
  emergencyContactName: "Luis Pérez",
  emergencyContactPhone: "+5491198765432",
  status: "active",
  createdAt: timestamp,
  updatedAt: timestamp,
} satisfies UserDocument;

function translator(language: "es" | "en" = "es") {
  const i18n = createTestI18n(language);
  return i18n.t.bind(i18n) as TFunction;
}

const baseData = (() => {
  const data = structuredClone(completeRatingData);
  data.anthropometry.weight = 75.5;
  data.cardiovascularRuffier.p0RestingPulse = 82;
  data.cardiovascularRuffier.p1PostExercisePulse = 111;
  data.cardiovascularRuffier.p2Recovery1MinPulse = 77;
  data.cardiovascularRuffier.ruffierIndex = 7;
  return data;
})();

const followData = (() => {
  const data = structuredClone(completeRatingData);
  data.anthropometry.weight = 70;
  return data;
})();

const base = makeRating("rating-base1234", baseData, {
  createdAt: Timestamp.fromMillis(1_700_000_000_000),
});
const follow = makeRating("rating-follow5678", followData, {
  createdAt: Timestamp.fromMillis(1_700_086_400_000),
});

describe("comparison filenames", () => {
  it("builds comparison filenames with both dates and formats", () => {
    const filename = buildComparisonDownloadFileName(
      base,
      follow,
      ana,
      "jpg",
      translator(),
    );
    expect(filename).toMatch(
      /^comparacion-ana-perez-\d{4}-\d{2}-\d{2}-vs-\d{4}-\d{2}-\d{2}-1234-5678 \(vertical\)\.jpg$/,
    );
    expect(
      buildComparisonDownloadFileName(
        base,
        follow,
        ana,
        "pdf",
        translator("en"),
      ),
    ).toMatch(/^comparison-ana-perez-.*-1234-5678 \(vertical\)\.pdf$/);
  });

  it("builds an A4 portrait PDF wrapper for comparison reports", () => {
    const jpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3, 0xff, 0xd9]);
    const pdf = buildPdfFromJpeg(
      jpeg,
      COMPARISON_REPORT_WIDTH,
      COMPARISON_REPORT_HEIGHT,
      A4_PORTRAIT.width,
      A4_PORTRAIT.height,
    );
    const text = Buffer.from(pdf).toString("latin1");

    expect(text).toContain("/MediaBox [0 0 595.28 841.89]");
    expect(text).toContain("/Width 1240");
    expect(text).toContain("/Height 1754");
    expect(text).toContain("/Filter /DCTDecode");
    expect(text.endsWith("%%EOF\n")).toBe(true);
  });
});
