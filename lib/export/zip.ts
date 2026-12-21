// JPEG is already compressed. Use ZIP's stored method, with a central directory.
const crcTable = Uint32Array.from({ length: 256 }, (_, i) => {
  let n = i;
  for (let bit = 0; bit < 8; bit++) n = (n >>> 1) ^ (n & 1 ? 0xedb88320 : 0);
  return n;
});
function crc32(bytes: Uint8Array) {
  let crc = 0xffffffff;
  for (const byte of bytes) crc = (crc >>> 8) ^ crcTable[(crc ^ byte) & 255];
  return (crc ^ 0xffffffff) >>> 0;
}
export async function imageArchive(images: Blob[], suffix = "") {
  if (images.length > 65535) throw new RangeError("ZIP entry limit");
  const files: BlobPart[] = [],
    directory: BlobPart[] = [];
  let offset = 0,
    dirSize = 0;
  for (const [i, image] of images.entries()) {
    const name = new TextEncoder().encode(
      String(i + 1).padStart(4, "0") + suffix + ".jpg",
    );
    const header = new DataView(new ArrayBuffer(30));
    header.setUint32(0, 0x04034b50, true);
    header.setUint16(4, 20, true);
    header.setUint16(12, 33, true); // DOS date 1980-01-01
    header.setUint32(
      14,
      crc32(new Uint8Array(await image.arrayBuffer())),
      true,
    );
    header.setUint32(18, image.size, true);
    header.setUint32(22, image.size, true);
    header.setUint16(26, name.length, true);
    files.push(header.buffer, name, image);
    const entry = new DataView(new ArrayBuffer(46));
    entry.setUint32(0, 0x02014b50, true);
    entry.setUint16(4, 20, true);
    new Uint8Array(entry.buffer, 6, 26).set(new Uint8Array(header.buffer, 4));
    entry.setUint32(42, offset, true);
    directory.push(entry.buffer, name);
    offset += 30 + name.length + image.size;
    dirSize += 46 + name.length;
    if (offset + dirSize > 0xffffffff) throw new RangeError("ZIP size limit");
  }
  const end = new DataView(new ArrayBuffer(22));
  end.setUint32(0, 0x06054b50, true);
  end.setUint16(8, images.length, true);
  end.setUint16(10, images.length, true);
  end.setUint32(12, dirSize, true);
  end.setUint32(16, offset, true);
  return new Blob([...files, ...directory, end.buffer], {
    type: "application/zip",
  });
}
