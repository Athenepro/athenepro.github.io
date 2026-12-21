import { uploadSchema, logoUploadSchema, type Visual } from "@/lib/banners";
export const uploadTypes = ["image/png", "image/jpeg", "image/webp"];
export class UploadError extends Error {
  constructor(readonly reason: "fileSize" | "fileType" | "pixels") {
    super(reason);
  }
}
export async function prepareImage(file: File, logo = false): Promise<Visual> {
  if (file.size > 8 * 1024 * 1024) throw new UploadError("fileSize");
  if (!uploadTypes.includes(file.type)) throw new UploadError("fileType");
  const header = new Uint8Array(await file.slice(0, 12).arrayBuffer());
  const matches = (...bytes: number[]) =>
    bytes.every((value, i) => header[i] === value);
  const valid =
    file.type === "image/jpeg"
      ? matches(255, 216, 255)
      : file.type === "image/png"
        ? matches(137, 80, 78, 71, 13, 10, 26, 10)
        : matches(82, 73, 70, 70) &&
          String.fromCharCode(...header.slice(8)) === "WEBP";
  if (!valid) throw new UploadError("fileType");
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    if (!image.naturalWidth || !image.naturalHeight)
      throw Error("Invalid dimensions");
    if (image.naturalWidth * image.naturalHeight > 40000000)
      throw new UploadError("pixels");
    const canvas = document.createElement("canvas");
    const context = canvas.getContext("2d");
    if (!context) throw Error("Canvas unavailable");
    const schema = logo ? logoUploadSchema : uploadSchema;
    for (const limit of logo ? [384, 256, 192] : [1920, 1440, 1080, 800]) {
      const scale = Math.min(
        1,
        limit / Math.max(image.naturalWidth, image.naturalHeight),
      );
      canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
      canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
      const parsed = schema.safeParse({
        image: logo
          ? canvas.toDataURL("image/png")
          : canvas.toDataURL("image/jpeg", 0.82),
        position: "center",
      });
      if (parsed.success) return parsed.data;
    }
    throw Error("Image too large");
  } finally {
    URL.revokeObjectURL(url);
  }
}
