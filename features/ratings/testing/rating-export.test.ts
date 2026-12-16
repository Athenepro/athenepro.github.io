import type { TFunction } from "i18next";
import { Timestamp } from "firebase/firestore";
import { describe, expect, it } from "vitest";
import type { UserDocument } from "@/lib/firebase/schemas";
import { createTestI18n } from "@/testing/i18n";
import {
  buildRatingCsv,
  buildRatingDownloadFileName,
} from "../export/rating-csv";
import { layoutPhotoRow } from "../export/rating-photo-layout";
import { buildPdfFromJpeg } from "../export/rating-pdf";
import { completeRatingData, emptyRatingData, makeRating } from "./fixtures";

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

describe("rating CSV export", () => {
  it("exports metadata, sections, units, nulls and pain status", () => {
    const rating = makeRating("rating-abc123", completeRatingData);
    const csv = buildRatingCsv(rating, ana, translator(), "es");
    const lines = csv.split("\r\n");

    expect(lines[0]).toBe("Sección,Campo,Valor,Unidad");
    expect(csv).toContain("Valoración,Usuario,Ana Pérez,");
    expect(csv).toContain("Valoración,Estado,Completa,");
    expect(csv).toContain("Fotos,Frontal,https://example.com/front.jpg,");
    expect(csv).toContain('Antropometría,Peso,"72,5",kg');
    expect(csv).toContain('Cardiovascular · Ruffier,Índice Ruffier,"2,2",');
    expect(csv).toContain(
      "Calidad de movimiento · FMS,Movilidad de hombro con puños,0 (Dolor),/ 3",
    );
    expect(csv).toContain("Calidad de movimiento · FMS,Total FMS,16 / 21,");

    const emptyCsv = buildRatingCsv(
      makeRating("rating-empty", emptyRatingData),
      ana,
      translator(),
      "es",
    );
    expect(emptyCsv).toContain("Fotos,Frontal,Sin capturar,");
    expect(emptyCsv).toContain("Antropometría,Peso,Sin capturar,kg");
    expect(emptyCsv).toContain(
      "Cardiovascular · Ruffier,Índice Ruffier,Sin capturar,",
    );
  });

  it("escapes commas, quotes and newlines in CSV cells", () => {
    const csv = buildRatingCsv(
      makeRating("rating-1", emptyRatingData),
      { ...ana, fullName: 'Ana "La Jefa", Pérez' },
      translator(),
      "es",
    );
    expect(csv).toContain('Valoración,Usuario,"Ana ""La Jefa"", Pérez",');
  });

  it("builds ASCII-safe download filenames with format extension", () => {
    const rating = makeRating("rating-abc123", completeRatingData);
    const filename = buildRatingDownloadFileName(
      rating,
      ana,
      "csv",
      translator(),
    );
    expect(filename).toMatch(
      /^valoracion-ana-perez-\d{4}-\d{2}-\d{2}-abc123\.csv$/,
    );
    expect(
      buildRatingDownloadFileName(rating, ana, "jpg", translator("en")),
    ).toMatch(/^rating-ana-perez-\d{4}-\d{2}-\d{2}-abc123\.jpg$/);
  });
});

describe("rating photo row layout", () => {
  it("keeps portrait photos centered at their natural 3:4 ratio", () => {
    const layout = layoutPhotoRow([0.75, 0.75, 0.75, 0.75], 1068);
    expect(layout.height).toBe(280);
    expect(layout.widths).toEqual([210, 210, 210, 210]);
    expect(layout.totalWidth).toBe(882);
    expect(layout.startOffset).toBe(93);
  });

  it("scales landscape photos down to fit the available width", () => {
    const layout = layoutPhotoRow([4 / 3, 4 / 3, 4 / 3, 4 / 3], 1068);
    expect(layout.height).toBeCloseTo(192.375, 3);
    for (const width of layout.widths) {
      expect(width).toBeCloseTo(256.5, 3);
    }
    expect(layout.totalWidth).toBeCloseTo(1068, 3);
    expect(layout.startOffset).toBe(0);
  });

  it("supports mixed portrait and landscape photos in one row", () => {
    const layout = layoutPhotoRow([0.75, 0.75, 4 / 3, 4 / 3], 1068);
    expect(layout.height).toBeLessThan(280);
    expect(layout.height).toBeGreaterThan(192);
    expect(layout.widths[0]).toBeLessThan(layout.widths[2]);
    expect(layout.totalWidth).toBeCloseTo(1068, 3);
    expect(layout.startOffset).toBe(0);
  });

  it("centers a single photo with a fallback aspect for invalid input", () => {
    const layout = layoutPhotoRow([0], 1068);
    expect(layout.widths).toHaveLength(1);
    expect(layout.widths[0]).toBeCloseTo(210, 3);
    expect(layout.startOffset).toBeCloseTo((1068 - 210) / 2, 3);
  });
});

describe("rating PDF export", () => {
  it("wraps JPEG bytes in a valid single-page A4 PDF", () => {
    const jpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3, 0xff, 0xd9]);
    const pdf = buildPdfFromJpeg(jpeg, 1240, 1754);
    const text = Buffer.from(pdf).toString("latin1");

    expect(text.startsWith("%PDF-1.4\n")).toBe(true);
    expect(text).toContain("/MediaBox [0 0 595.28 841.89]");
    expect(text).toContain("/Width 1240");
    expect(text).toContain("/Height 1754");
    expect(text).toContain("/Filter /DCTDecode");
    expect(text).toContain(`/Length ${jpeg.length}`);
    expect(text.endsWith("%%EOF\n")).toBe(true);

    const startxref = Number(text.match(/startxref\n(\d+)\n%%EOF/)?.[1]);
    expect(Number.isFinite(startxref)).toBe(true);
    expect(
      Buffer.from(pdf)
        .subarray(startxref, startxref + 4)
        .toString(),
    ).toBe("xref");
    const jpegOffset = pdf.findIndex(
      (byte, index) => byte === 0xff && pdf[index + 1] === 0xd8,
    );
    expect(
      Array.from(pdf.subarray(jpegOffset, jpegOffset + jpeg.length)),
    ).toEqual(Array.from(jpeg));
  });
});
