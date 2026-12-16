import type { TFunction } from "i18next";
import { Timestamp } from "firebase/firestore";
import { describe, expect, it } from "vitest";
import type { UserDocument } from "@/lib/firebase/schemas";
import { createTestI18n } from "@/testing/i18n";
import type { RatingData } from "../schemas/rating-form";
import {
  buildComparisonCsv,
  buildComparisonDownloadFileName,
} from "../export/comparison-csv";
import { A4_LANDSCAPE, buildPdfFromJpeg } from "../export/rating-pdf";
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

describe("comparison CSV export", () => {
  it("exports metadata and comparable rows with base, follow-up and delta", () => {
    const csv = buildComparisonCsv(base, follow, ana, translator(), "es");

    expect(csv.split("\r\n")[0]).toBe(
      "Sección,Campo,Base,Seguimiento,Diferencia,Unidad",
    );
    expect(csv).toContain("Comparación,Usuario,Ana Pérez,Ana Pérez,,");
    expect(csv).toContain("Comparación,Campos comparables,33/33,,,");
    expect(csv).toContain('Antropometría,Peso,"75,5",70,"-5,5",kg');
    expect(csv).toContain(
      'Cardiovascular · Ruffier,Índice Ruffier,7,"2,2","-4,8",',
    );
    expect(csv).toContain(
      "Calidad de movimiento · FMS,Movilidad de hombro con puños,0 · Dolor,0 · Dolor,Sin cambios,/ 3",
    );
    expect(csv).toContain(
      "Fotos,Frontal,https://example.com/front.jpg,https://example.com/front.jpg,Capturada en ambas,",
    );
  });

  it("marks missing comparison fields and photo removals", () => {
    const partial = structuredClone(followData) as RatingData;
    partial.anthropometry.weight = null;
    partial.photos.front = null;
    partial.movementQualityFms.shoulderMobilityFists = null;
    const partialFollow = makeRating("rating-partial9999", partial);

    const csv = buildComparisonCsv(
      base,
      partialFollow,
      ana,
      translator(),
      "es",
    );

    expect(csv).toContain("Comparación,Campos comparables,30/33,,,");
    expect(csv).toContain(
      'Antropometría,Peso,"75,5",Sin capturar,No comparable,kg',
    );
    expect(csv).toContain(
      "Fotos,Frontal,https://example.com/front.jpg,Sin capturar,Quitada en seguimiento,",
    );
    expect(csv).toContain(
      "Calidad de movimiento · FMS,Movilidad de hombro con puños,0 · Dolor,Sin capturar,No comparable,/ 3",
    );
  });

  it("builds comparison filenames with both dates and formats", () => {
    const filename = buildComparisonDownloadFileName(
      base,
      follow,
      ana,
      "csv",
      translator(),
    );
    expect(filename).toMatch(
      /^comparacion-ana-perez-\d{4}-\d{2}-\d{2}-vs-\d{4}-\d{2}-\d{2}-1234-5678\.csv$/,
    );
    expect(
      buildComparisonDownloadFileName(
        base,
        follow,
        ana,
        "pdf",
        translator("en"),
      ),
    ).toMatch(/^comparison-ana-perez-.*-1234-5678\.pdf$/);
  });

  it("builds an A4 landscape PDF wrapper for comparison reports", () => {
    const jpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3, 0xff, 0xd9]);
    const pdf = buildPdfFromJpeg(
      jpeg,
      1754,
      1240,
      A4_LANDSCAPE.width,
      A4_LANDSCAPE.height,
    );
    const text = Buffer.from(pdf).toString("latin1");

    expect(text).toContain("/MediaBox [0 0 841.89 595.28]");
    expect(text).toContain("/Width 1754");
    expect(text).toContain("/Height 1240");
    expect(text).toContain("/Filter /DCTDecode");
    expect(text.endsWith("%%EOF\n")).toBe(true);
  });
});
