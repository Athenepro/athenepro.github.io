export const A4_PORTRAIT = { width: 595.28, height: 841.89 } as const;
export const A4_LANDSCAPE = { width: 841.89, height: 595.28 } as const;

export function buildPdfFromJpeg(
  jpegBytes: Uint8Array,
  imageWidth: number,
  imageHeight: number,
  pageWidth: number = A4_PORTRAIT.width,
  pageHeight: number = A4_PORTRAIT.height,
): Uint8Array<ArrayBuffer> {
  return buildPdfFromPages([
    { jpegBytes, imageWidth, imageHeight, pageWidth, pageHeight },
  ]);
}

export type PdfPage = {
  jpegBytes: Uint8Array;
  imageWidth: number;
  imageHeight: number;
  pageWidth: number;
  pageHeight: number;
};
export function buildPdfFromPages(pages: PdfPage[]): Uint8Array<ArrayBuffer> {
  if (!pages.length) throw new Error("Empty PDF");
  const encoder = new TextEncoder();
  const chunks: Uint8Array[] = [];
  let byteLength = 0;

  const pushText = (text: string) => {
    const bytes = encoder.encode(text);
    chunks.push(bytes);
    byteLength += bytes.length;
  };
  const pushBytes = (bytes: Uint8Array) => {
    chunks.push(bytes);
    byteLength += bytes.length;
  };

  const offsets: number[] = [];
  const addObject = (number: number, body: string) => {
    offsets[number] = byteLength;
    pushText(`${number} 0 obj\n${body}\nendobj\n`);
  };

  pushText("%PDF-1.4\n");
  addObject(1, "<< /Type /Catalog /Pages 2 0 R >>");
  const kids = pages.map((_, i) => String(3 + i * 3) + " 0 R").join(" ");
  addObject(2, `<< /Type /Pages /Kids [${kids}] /Count ${pages.length} >>`);
  pages.forEach(
    ({ jpegBytes, imageWidth, imageHeight, pageWidth, pageHeight }, index) => {
      const id = 3 + index * 3;
      addObject(
        id,
        `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageWidth} ${pageHeight}] /Resources << /XObject << /Im0 ${id + 1} 0 R >> >> /Contents ${id + 2} 0 R >>`,
      );

      offsets[id + 1] = byteLength;
      pushText(
        `${id + 1} 0 obj\n<< /Type /XObject /Subtype /Image /Width ${imageWidth} /Height ${imageHeight} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpegBytes.length} >>\nstream\n`,
      );
      pushBytes(jpegBytes);
      pushText("\nendstream\nendobj\n");

      const content = `q ${pageWidth} 0 0 ${pageHeight} 0 0 cm /Im0 Do Q`;
      addObject(
        id + 2,
        `<< /Length ${content.length} >>\nstream\n${content}\nendstream`,
      );
    },
  );
  const xrefOffset = byteLength;
  let xref = `xref\n0 ${offsets.length}\n0000000000 65535 f \n`;
  for (let index = 1; index < offsets.length; index++) {
    xref += `${String(offsets[index]).padStart(10, "0")} 00000 n \n`;
  }
  pushText(xref);
  pushText(
    `trailer\n<< /Size ${offsets.length} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`,
  );

  const result = new Uint8Array(byteLength);
  let offset = 0;
  for (const chunk of chunks) {
    result.set(chunk, offset);
    offset += chunk.length;
  }
  return result;
}
