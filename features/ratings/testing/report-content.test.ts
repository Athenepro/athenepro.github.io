import { expect, it, vi } from "vitest";
import { clientProfile, reportBrowser } from "@/testing/report";
import { createTestI18n } from "@/testing/i18n";
import { completeRatingData, makeRating, ratingUpdatedAt } from "./fixtures";
import {
  createRatingReportPdfBlob,
  downloadRatingJpg,
  downloadRatingPdf,
} from "../export/rating-export";
import {
  createComparisonPdfBlob,
  downloadComparisonJpg,
  downloadComparisonPdf,
} from "../export/comparison-export";
import { recordOverflow, reportPages } from "../export/report-pages";
import { A4_PORTRAIT } from "@/lib/export/pdf";

const t = createTestI18n("es").getFixedT("es");
const owner = clientProfile;
it("prints the client's assessment with pain indicators, measurements and grayscale photos", async () => {
  const { text, pixels, drawImage, files } = reportBrowser();
  const rating = makeRating("test-full", completeRatingData, {
    updatedAt: ratingUpdatedAt,
  });
  const pdf = await createRatingReportPdfBlob(rating, owner, t, "es");
  expect(pdf.type).toBe("application/pdf");
  expect(await pdf.text()).toContain("/MediaBox [0 0 595.28 841.89]");
  expect(text.join(" ")).toContain(owner.fullName);
  expect(text.join(" ")).toMatch(/72[,.]5/);
  expect(text.join(" ")).toContain(t("ratings.steps.fms.painLabel"));
  expect(text.join(" ")).toContain("test-full");
  expect(drawImage).toHaveBeenCalled();
  expect([...pixels]).toEqual([76, 76, 76, 255]);
  expect(files).toHaveLength(0);
});
it("distinguishes failed images from missing measurements without printing private URLs", async () => {
  const { text, names, pixels } = reportBrowser();
  const rating = makeRating("incomplete");
  rating.photos.front = "https://example.com/broken.jpg";
  await downloadRatingPdf(rating, owner, t, "es", "color");
  expect(text.join(" ")).toContain(t("ratings.detail.notCaptured"));
  expect(text.join(" ")).toContain(t("ratings.export.imageUnavailable"));
  expect(text.join(" ")).not.toContain("https://");
  expect(names[0]).toMatch(/^valoracion-ana-perez-.* \(color\)\.pdf$/);
  expect(pixels[0]).toBe(255);
  await downloadRatingJpg(rating, owner, t, "es");
  expect(names[1]).toMatch(/\.(jpg|zip)$/);
});
it("keeps comparison order and flags missing data instead of inventing a delta", async () => {
  const { text, names } = reportBrowser();
  const base = makeRating("baseline", completeRatingData);
  const follow = makeRating("followup");
  follow.photos.back = "https://example.com/broken.jpg";
  const pdf = await createComparisonPdfBlob(base, follow, owner, t, "es");
  expect(await pdf.text()).toContain("%PDF-1.4");
  expect(text.join(" ")).toContain("baseline ↔ followup");
  expect(text.join(" ")).toContain(t("ratings.compare.notComparable"));
  text.length = 0;
  await downloadComparisonPdf(follow, base, owner, t, "es", "color");
  expect(text.join(" ")).toContain("followup ↔ baseline");
  expect(names[0]).toMatch(/\(color\)\.pdf$/);
});
it("shows stable and changed results when comparing two complete assessments", async () => {
  const { text, drawImage, names } = reportBrowser();
  const base = makeRating("A", completeRatingData);
  const follow = makeRating("B", completeRatingData);
  follow.anthropometry.weight = 70;
  follow.movementQualityFms.shoulderMobilityFists = 2;
  follow.cardiovascularRuffier.ruffierIndex = 1;
  await downloadComparisonJpg(base, follow, owner, t, "es");
  expect(text.join(" ")).toContain(t("ratings.compare.noChanges"));
  expect(text.join(" ")).toContain(t("ratings.compare.painNone"));
  expect(text.join(" ")).toMatch(/2[,.]5/);
  expect(drawImage.mock.calls.length).toBeGreaterThanOrEqual(8);
  expect(names[0]).toMatch(/\.(jpg|zip)$/);
});
it("continues long notes on numbered sheets without duplicating identical overflow", async () => {
  const { pages } = reportBrowser();
  const canvas = document.createElement("canvas");
  canvas.width = 1240;
  canvas.height = 1754;
  const note = "measurement ".repeat(320) + "END";
  recordOverflow(canvas, note);
  recordOverflow(canvas, note);
  const output = await reportPages(canvas, A4_PORTRAIT, "Report", t, "color");
  expect(output.length).toBeGreaterThan(2);
  expect(
    pages
      .flat()
      .join(" ")
      .match(/measurement/g),
  ).toHaveLength(320);
  expect(pages.at(-1)).toContain(
    t("common.page", { page: output.length, pages: output.length }),
  );
});
it("aborts a failed encoding without triggering a partial download", async () => {
  const { names } = reportBrowser();
  vi.mocked(HTMLCanvasElement.prototype.toBlob).mockImplementationOnce((done) =>
    done(null),
  );
  await expect(
    downloadRatingPdf(makeRating("A"), owner, t, "es"),
  ).rejects.toThrow("JPEG unavailable");
  expect(names).toEqual([]);
});
it("fails cleanly when canvas contexts are unavailable on initial or continuation sheets", async () => {
  const { files } = reportBrowser(),
    ctx = vi.mocked(HTMLCanvasElement.prototype.getContext);
  const sheet = document.createElement("canvas");
  recordOverflow(sheet, "Long");
  ctx.mockReturnValue(null);
  await expect(reportPages(sheet, A4_PORTRAIT, "Test", t)).rejects.toThrow(
    "Canvas unavailable",
  );
  await expect(
    reportPages(sheet, A4_PORTRAIT, "Test", t, "color"),
  ).rejects.toThrow("Canvas unavailable");
  await expect(
    createRatingReportPdfBlob(makeRating("a"), owner, t, "es"),
  ).rejects.toThrow("2D context");
  await expect(
    createComparisonPdfBlob(makeRating("a"), makeRating("b"), owner, t, "es"),
  ).rejects.toThrow("2D context");
  expect(files).toEqual([]);
});
it("allows a single untruncated page and discards late images after timeout", async () => {
  const { loadImage } = await import("../export/rating-canvas");
  reportBrowser();
  const sheet = document.createElement("canvas");
  expect(await reportPages(sheet, A4_PORTRAIT, "Test", t)).toHaveLength(1);
  const late = document.createElement("img");
  vi.stubGlobal(
    "Image",
    class {
      constructor() {
        return late;
      }
    },
  );
  const pending = loadImage("https://example.com/late", 50);
  await vi.advanceTimersByTimeAsync(51);
  late.onload?.(new Event("load"));
  expect(await pending).toBeNull();
});
it("keeps wide photos and missing views distinct if font loading fails", async () => {
  const { text } = reportBrowser(6);
  vi.stubGlobal(
    "Image",
    class {
      naturalWidth = 1600;
      naturalHeight = 700;
      onload?: () => void;
      set src(_value: string) {
        this.onload?.();
      }
    },
  );
  const original = Object.getOwnPropertyDescriptor(document, "fonts");
  Object.defineProperty(document, "fonts", {
    configurable: true,
    value: { ready: Promise.reject(Error("offline")) },
  });
  try {
    const wide = makeRating("wide", completeRatingData);
    wide.photos.back = null;
    await createRatingReportPdfBlob(wide, owner, t, "es");
    expect(text).toContain(t("ratings.detail.captured"));
    await createComparisonPdfBlob(wide, wide, owner, t, "es");
    expect(text).toContain(t("ratings.detail.notCaptured"));
  } finally {
    if (original) Object.defineProperty(document, "fonts", original);
    else Reflect.deleteProperty(document, "fonts");
  }
});
