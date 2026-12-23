// Makes every Loom icon from one picture, scripts/loom-icon-source.png.
// Run: node scripts/make-icons.mjs
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const SOURCE = fileURLToPath(new URL("loom-icon-source.png", import.meta.url));

// The largest square centred on the rounded tile, leaving out the dark screenshot edge.
const CROP = { left: 29, top: 27, width: 185, height: 185 };

const tile = () => sharp(SOURCE).removeAlpha().extract(CROP);
const png = (size, image = tile()) => image.ensureAlpha().resize(size, size, { kernel: "lanczos3" }).png().toBuffer();

// Phones may cut a maskable icon into a circle, so the tile gets more navy around it.
const maskable = async (size) => {
  const wide = await tile().extend({ top: 20, bottom: 20, left: 20, right: 20, extendWith: "copy" }).png().toBuffer();
  return png(size, sharp(wide));
};

// The small status bar icon must be a white shape: the bright strands of the L.
const badge = async (size) => {
  const { data, info } = await tile().resize(size, size).raw().toBuffer({ resolveWithObject: true });
  const out = Buffer.alloc(size * size * 4, 255);
  for (let i = 0; i < size * size; i++) {
    const x = (i % size) / size;
    const y = Math.floor(i / size) / size;
    const bright = Math.max(...data.subarray(i * info.channels, i * info.channels + 3));
    // Only the middle of the tile, so its shiny rim is left out.
    const inside = x > 0.2 && x < 0.8 && y > 0.18 && y < 0.82;
    out[i * 4 + 3] = inside ? Math.min(255, Math.max(0, (bright - 150) * 4)) : 0;
  }
  return sharp(out, { raw: { width: size, height: size, channels: 4 } }).png().toBuffer();
};

/** A favicon file holding one PNG per size. */
async function ico(sizes) {
  const images = await Promise.all(sizes.map((size) => png(size)));
  const head = Buffer.alloc(6 + 16 * sizes.length);
  head.writeUInt16LE(1, 2);
  head.writeUInt16LE(sizes.length, 4);
  let offset = head.length;
  sizes.forEach((size, i) => {
    const at = 6 + 16 * i;
    head.set([size % 256, size % 256], at);
    head.writeUInt16LE(1, at + 4);
    head.writeUInt16LE(32, at + 6);
    head.writeUInt32LE(images[i].length, at + 8);
    head.writeUInt32LE(offset, at + 12);
    offset += images[i].length;
  });
  return Buffer.concat([head, ...images]);
}

const save = (path, data) => writeFileSync(new URL(`../${path}`, import.meta.url), data);
const icon = (name, data) => save(`public/icons/${name}.png`, data);

for (const size of [48, 72, 96, 128, 144, 152, 192, 256, 384, 512]) icon(`loom-v2-${size}`, await png(size));
for (const size of [192, 512]) icon(`loom-v2-maskable-${size}`, await maskable(size));
icon("loom-v2-apple-touch", await png(180));
icon("loom-v2-badge", await badge(96));
save("src/app/favicon.ico", await ico([16, 32, 48]));
console.log("Loom icons written");
