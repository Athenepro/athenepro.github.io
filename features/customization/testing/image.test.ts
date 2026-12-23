import { File as LocalFile } from "node:buffer";
import { afterEach, it, expect, vi } from "vitest";
import { prepareImage } from "../banners";

const jpg = [255, 216, 255],
  png = [137, 80, 78, 71, 13, 10, 26, 10],
  webp = [82, 73, 70, 70, 0, 0, 0, 0, 87, 69, 66, 80];
function file(bytes: number[], type = "image/jpeg") {
  return new LocalFile([Uint8Array.from(bytes)], "sample", {
    type,
  }) as unknown as File;
}
function browser(w = 2400, h = 1200) {
  const drawImage = vi.fn(),
    revoke = vi.fn();
  vi.stubGlobal(
    "Image",
    class {
      naturalWidth = w;
      naturalHeight = h;
      async decode() {}
    },
  );
  vi.stubGlobal(
    "URL",
    class extends URL {
      static createObjectURL = () => "blob:preview";
      static revokeObjectURL = revoke;
    },
  );
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue({
    drawImage,
  } as unknown as CanvasRenderingContext2D);
  const encode = vi.spyOn(HTMLCanvasElement.prototype, "toDataURL");
  return { drawImage, revoke, encode };
}
afterEach(() => vi.unstubAllGlobals());
it.each([
  [jpg, "image/jpeg"],
  [png, "image/png"],
  [webp, "image/webp"],
] as const)(
  "resizes a validated %s cover without stretching",
  async (bytes, type) => {
    const { drawImage, revoke, encode } = browser();
    const image = "data:image/jpeg;base64,/9j/AAAA";
    encode.mockReturnValueOnce("invalid").mockReturnValueOnce(image);
    expect(await prepareImage(file([...bytes], type))).toEqual({
      image,
      position: "center",
    });
    expect(drawImage).toHaveBeenLastCalledWith(
      expect.anything(),
      0,
      0,
      1440,
      720,
    );
    expect(revoke).toHaveBeenCalledWith("blob:preview");
  },
);
it("encodes transparent logos as PNG", async () => {
  const { encode } = browser();
  const image = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUg==";
  encode.mockReturnValue(image);
  expect(await prepareImage(file(png, "image/png"), true)).toMatchObject({
    image,
  });
  expect(encode).toHaveBeenCalledWith("image/png");
});
it("rejects oversized files and disguised formats before decoding", async () => {
  const large = file(jpg);
  Object.defineProperty(large, "size", { value: 8388609 });
  await expect(prepareImage(large)).rejects.toThrow("fileSize");
  for (const f of [
    file(png),
    file(jpg, "image/gif"),
    file(jpg, "image/webp"),
    file(webp.slice(0, 8), "image/webp"),
  ])
    await expect(prepareImage(f)).rejects.toThrow("fileType");
});
it.each([
  [0, 1, "Invalid dimensions"],
  [1, 0, "Invalid dimensions"],
  [10000, 5000, "pixels"],
] as const)(
  "releases the image when dimensions are %i by %i",
  async (w, h, reason) => {
    const { revoke } = browser(w, h);
    await expect(prepareImage(file(jpg))).rejects.toThrow(reason);
    expect(revoke).toHaveBeenCalledOnce();
  },
);
it("reports canvas and compression failures without leaking URLs", async () => {
  const { encode, revoke } = browser();
  vi.mocked(HTMLCanvasElement.prototype.getContext).mockReturnValueOnce(null);
  await expect(prepareImage(file(jpg))).rejects.toThrow("Canvas unavailable");
  encode.mockReturnValue("invalid");
  await expect(prepareImage(file(jpg))).rejects.toThrow("Image too large");
  expect(revoke).toHaveBeenCalledTimes(2);
});
