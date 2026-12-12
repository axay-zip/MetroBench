const SENSITIVE_MARKERS = new Set<number>([
  0xe1, // APP1 EXIF / XMP
  0xed, // APP13 IPTC
  0xfe, // COM
]);

/** Remove EXIF, XMP, IPTC, and comment segments. Pixel data and other segments stay. */
export function stripJpegMetadata(bytes: Uint8Array): Uint8Array {
  if (bytes.length < 2 || bytes[0] !== 0xff || bytes[1] !== 0xd8) return bytes;

  const out: number[] = [0xff, 0xd8];
  let i = 2;

  while (i < bytes.length) {
    if (bytes[i] !== 0xff) {
      for (; i < bytes.length; i++) out.push(bytes[i]);
      break;
    }
    const markerAt = i;
    i += 1;
    while (i < bytes.length && bytes[i] === 0xff) i += 1;
    if (i >= bytes.length) break;
    const marker = bytes[i];
    i += 1;

    if (marker === 0x00 || marker === 0x01 || (marker >= 0xd0 && marker <= 0xd9 && marker !== 0xd8)) {
      out.push(0xff, marker);
      if (marker === 0xd9) break;
      continue;
    }

    if (marker === 0xda) {
      out.push(0xff, 0xda);
      for (; i < bytes.length; i++) out.push(bytes[i]);
      break;
    }

    if (i + 1 >= bytes.length) {
      for (let j = markerAt; j < bytes.length; j++) out.push(bytes[j]);
      break;
    }

    const len = (bytes[i] << 8) | bytes[i + 1];
    if (len < 2 || i + len > bytes.length) {
      for (let j = markerAt; j < bytes.length; j++) out.push(bytes[j]);
      break;
    }

    if (SENSITIVE_MARKERS.has(marker)) {
      i += len;
      continue;
    }

    out.push(0xff, marker);
    for (let j = 0; j < len; j++) out.push(bytes[i + j]);
    i += len;
  }

  return Uint8Array.from(out);
}
