/**
 * Shrinks a photo in the browser before upload. Re-drawing it also drops hidden
 * details such as location, and keeps it the right way up.
 */
const MAX_SIDE = 2048;
const TARGET_BYTES = 500 * 1024;
/** Tried from sharpest down. The last one is as soft as we go to reach the target. */
const QUALITIES = [0.9, 0.86, 0.82, 0.78, 0.74, 0.7, 0.65];

export async function compressImage(file: File): Promise<Blob> {
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch {
    throw new Error(`"${file.name}" is not an image this browser can read. Try a JPG or PNG.`);
  }

  try {
    const longest = Math.max(bitmap.width, bitmap.height);
    let scale = Math.min(1, MAX_SIDE / longest);
    let best = await encodeNearTarget(bitmap, scale, file.name);
    if (best.size <= file.size) return best;

    // The original is already smaller than our copy. Use it, without its hidden details.
    if (longest <= MAX_SIDE) {
      const clean = await withoutHiddenDetails(file);
      if (clean) return clean;
    }
    // Otherwise keep shrinking: an upload is never bigger than the original.
    while (best.size > file.size && longest * scale > 320) {
      scale *= 0.85;
      best = await encodeNearTarget(bitmap, scale, file.name);
    }
    if (best.size > file.size) throw new Error(`Could not make "${file.name}" any smaller.`);
    return best;
  } finally {
    bitmap.close();
  }
}

async function encodeNearTarget(bitmap: ImageBitmap, scale: number, name: string): Promise<Blob> {
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  const context = canvas.getContext("2d")!;
  context.imageSmoothingQuality = "high";
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);

  const encode = (type: string, quality: number) =>
    new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, quality));
  // Some browsers silently return PNG when they cannot write WebP.
  const type = (await encode("image/webp", 0.8))?.type === "image/webp" ? "image/webp" : "image/jpeg";

  let blob: Blob | null = null;
  for (const quality of QUALITIES) {
    blob = await encode(type, quality);
    if (blob && blob.size <= TARGET_BYTES) break;
  }
  if (!blob) throw new Error(`Could not process "${name}".`);
  return blob;
}

/**
 * A copy of an allowed file with location and camera details removed, without
 * re-compressing it. Returns null when that cannot be done safely.
 */
async function withoutHiddenDetails(file: File): Promise<Blob | null> {
  const bytes = new Uint8Array(await file.arrayBuffer());
  const text = (from: number, length: number) => String.fromCharCode(...bytes.subarray(from, from + length));

  if (file.type === "image/jpeg") return cleanJpeg(bytes);

  if (file.type === "image/png") {
    const view = new DataView(bytes.buffer);
    const parts: Uint8Array<ArrayBuffer>[] = [bytes.subarray(0, 8)];
    for (let at = 8; at + 12 <= bytes.length; ) {
      const end = at + 12 + view.getUint32(at);
      const kind = text(at + 4, 4);
      // A PNG carrying EXIF may rely on it to turn the picture, so re-draw it instead.
      if (kind === "eXIf") return null;
      if (!["tEXt", "zTXt", "iTXt", "tIME"].includes(kind)) parts.push(bytes.subarray(at, end));
      if (kind === "IEND") return new Blob(parts, { type: file.type });
      at = end;
    }
    return null;
  }

  if (file.type === "image/webp") {
    const view = new DataView(bytes.buffer);
    for (let at = 12; at + 8 <= bytes.length; ) {
      if (["EXIF", "XMP "].includes(text(at, 4))) return null;
      const size = view.getUint32(at + 4, true);
      at += 8 + size + (size % 2);
    }
    return file;
  }
  return null;
}

function cleanJpeg(bytes: Uint8Array<ArrayBuffer>): Blob | null {
  if (bytes[0] !== 0xff || bytes[1] !== 0xd8) return null;
  const parts: Uint8Array<ArrayBuffer>[] = [];
  let orientation = 1;
  let at = 2;
  while (at + 1 < bytes.length) {
    if (bytes[at] !== 0xff) return null;
    const marker = bytes[at + 1];
    // End of the picture. Anything after it (extra embedded images) is left out.
    if (marker === 0xd9) {
      const turn = orientation > 1 ? [orientationOnly(orientation)] : [];
      return new Blob([bytes.subarray(0, 2), ...turn, ...parts, bytes.subarray(at, at + 2)], { type: "image/jpeg" });
    }
    const length = (bytes[at + 2] << 8) | bytes[at + 3];
    let end = at + 2 + length;
    const header = String.fromCharCode(...bytes.subarray(at + 4, at + 10));
    if (marker === 0xe1 && header.startsWith("Exif")) orientation = readOrientation(bytes.subarray(at + 10, end));
    // Picture data follows a "start of scan" until the next real marker.
    if (marker === 0xda) {
      while (end + 1 < bytes.length && !(bytes[end] === 0xff && bytes[end + 1] !== 0 && bytes[end + 1] !== 0xff && (bytes[end + 1] & 0xf8) !== 0xd0)) end++;
    }
    // Leave out EXIF and XMP, Photoshop data, comments and the extra-image index.
    const hidden = marker === 0xe1 || marker === 0xed || marker === 0xfe || (marker === 0xe2 && header.startsWith("MPF"));
    if (!hidden) parts.push(bytes.subarray(at, end));
    at = end;
  }
  return null;
}

/** Reads which way up the camera was held, from the data after "Exif\0\0". */
function readOrientation(tiff: Uint8Array<ArrayBuffer>): number {
  try {
    const view = new DataView(tiff.buffer, tiff.byteOffset, tiff.byteLength);
    const little = view.getUint16(0) === 0x4949;
    const first = view.getUint32(4, little);
    for (let i = 0; i < view.getUint16(first, little); i++) {
      const entry = first + 2 + i * 12;
      if (view.getUint16(entry, little) === 0x0112) return view.getUint16(entry + 8, little);
    }
  } catch {
    // Damaged EXIF: treat the picture as upright, as the browser would.
  }
  return 1;
}

/** A tiny EXIF block holding the orientation and nothing else. */
function orientationOnly(value: number) {
  return new Uint8Array([
    0xff, 0xe1, 0x00, 0x22, 0x45, 0x78, 0x69, 0x66, 0x00, 0x00,
    0x4d, 0x4d, 0x00, 0x2a, 0x00, 0x00, 0x00, 0x08,
    0x00, 0x01, 0x01, 0x12, 0x00, 0x03, 0x00, 0x00, 0x00, 0x01, 0x00, value, 0x00, 0x00,
    0x00, 0x00, 0x00, 0x00,
  ]);
}
