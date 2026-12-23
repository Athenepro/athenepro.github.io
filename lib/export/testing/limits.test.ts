import { it, expect, vi } from "vitest";
import { buildPdfFromPages } from "../pdf";
import { imageArchive } from "../zip";
import { downloadPages, wrapText } from "../pages";

it("rejects empty documents and classic ZIP limits before producing invalid files", async () => {
  expect(() => buildPdfFromPages([])).toThrow("Empty PDF");
  await expect(downloadPages([], "empty.pdf")).rejects.toThrow("Empty report");
  await expect(imageArchive(new Array<Blob>(65536))).rejects.toThrow(
    "ZIP entry limit",
  );
  const large = new Blob();
  Object.defineProperty(large, "size", { value: 0xffffffff });
  Object.defineProperty(large, "arrayBuffer", {
    value: vi.fn().mockResolvedValue(new ArrayBuffer(1)),
  });
  await expect(imageArchive([large])).rejects.toThrow("ZIP size limit");
});
it("does not invent lines from whitespace", () => {
  expect(
    wrapText(
      {
        measureText: () => ({ width: 0 }),
      } as unknown as CanvasRenderingContext2D,
      "  ",
      100,
    ),
  ).toEqual([]);
});
