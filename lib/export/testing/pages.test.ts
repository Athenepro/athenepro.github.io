import { Blob as NodeBlob } from "node:buffer";
import { expect, it, vi, afterEach } from "vitest";
import { buildPdfFromPages } from "../pdf";
import { imageArchive } from "../zip";
it("indexes each page, image and content stream at its byte offset", () => {
  const bytes = buildPdfFromPages(
    [100, 200, 300].map((pageHeight) => ({
      pageHeight,
      pageWidth: 100,
      imageWidth: 100,
      imageHeight: pageHeight,
      jpegBytes: new Uint8Array([255, 216, 255, 217]),
    })),
  );
  const text = Buffer.from(bytes).toString("latin1");
  expect(text).toContain("/Kids [3 0 R 6 0 R 9 0 R] /Count 3");
  const entries = text.split("\nxref\n")[1].split("\n").slice(2, 13);
  expect(entries).toHaveLength(11);
  entries.forEach((entry, i) =>
    expect(text.slice(Number(entry.slice(0, 10)))).toMatch(
      new RegExp("^" + (i + 1) + " 0 obj"),
    ),
  );
});
afterEach(() => {
  vi.unstubAllGlobals();
});
it("stores independent numbered JPEG files with standard ZIP checksums", async () => {
  vi.stubGlobal("Blob", NodeBlob);
  const zip = await imageArchive([new Blob(["123456789"]), new Blob(["abc"])]);
  const data = Buffer.from(await zip.arrayBuffer());
  expect(data.readUInt32LE(14)).toBe(0xcbf43926);
  expect(data.readUInt16LE(data.length - 12)).toBe(2);
  const directory = data.readUInt32LE(data.length - 6);
  expect(data.toString("ascii", directory + 46, directory + 54)).toBe(
    "0001.jpg",
  );
  expect(data.toString("ascii", directory + 100, directory + 108)).toBe(
    "0002.jpg",
  );
});

it("marks every numbered JPG in a color archive", async () => {
  vi.stubGlobal("Blob", NodeBlob);
  const zip = await imageArchive(
    [new Blob(["one"]), new Blob(["two"])],
    " (color)",
  );
  const data = Buffer.from(await zip.arrayBuffer()).toString("ascii");
  expect(data).toContain("0001 (color).jpg");
  expect(data).toContain("0002 (color).jpg");
});
