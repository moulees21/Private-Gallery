// Draws the app icons (a glowing door under stars) without any image library.
// Run: node scripts/make-icons.mjs
import { writeFileSync } from "node:fs";
import { crc32, deflateSync } from "node:zlib";

function chunk(type, data) {
  const body = Buffer.concat([Buffer.from(type), data]);
  const head = Buffer.alloc(4);
  head.writeUInt32BE(data.length);
  const tail = Buffer.alloc(4);
  tail.writeUInt32BE(crc32(body));
  return Buffer.concat([head, body, tail]);
}

function pixel(x, y) {
  // x and y run from 0 to 1. The door stays inside the maskable safe area.
  const inDoor = (cx, halfWidth, top, bottom) =>
    Math.abs(x - cx) <= halfWidth && y <= bottom && (y >= top + halfWidth || Math.hypot(x - cx, y - top - halfWidth) <= halfWidth);
  for (const [sx, sy] of [[0.2, 0.22], [0.78, 0.18], [0.84, 0.52], [0.17, 0.62], [0.65, 0.1]]) {
    if (Math.hypot(x - sx, y - sy) < 0.014) return [255, 255, 255];
  }
  if (inDoor(0.47, 0.135, 0.265, 0.76)) return Math.hypot(x - 0.56, y - 0.55) < 0.02 ? [255, 255, 255] : [109, 91, 208];
  if (inDoor(0.5, 0.165, 0.235, 0.76)) return [224, 231, 255];
  const glow = Math.max(0, 1 - Math.hypot(x - 0.5, y - 0.5) / 0.6);
  return [30 + 80 * y + 60 * glow, 27 + 20 * y + 50 * glow, 75 + 80 * y + 80 * glow];
}

function png(size) {
  const rows = Buffer.alloc(size * (size * 3 + 1));
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      rows.set(pixel((x + 0.5) / size, (y + 0.5) / size).map(Math.round), y * (size * 3 + 1) + 1 + x * 3);
    }
  }
  const header = Buffer.alloc(13);
  header.writeUInt32BE(size, 0);
  header.writeUInt32BE(size, 4);
  header.set([8, 2, 0, 0, 0], 8);
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk("IHDR", header),
    chunk("IDAT", deflateSync(rows)),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

for (const [name, size] of [["icon-192", 192], ["icon-512", 512], ["apple-touch-icon", 180]]) {
  writeFileSync(new URL(`../public/icons/${name}.png`, import.meta.url), png(size));
}
console.log("Icons written to public/icons");
