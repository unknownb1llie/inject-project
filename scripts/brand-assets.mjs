// One-off: derives optimized web assets from the brand folder. Usage: node scripts/brand-assets.mjs "<Inject Imgs dir>"
import path from "node:path";
import sharp from "sharp";

const src = process.argv[2];
if (!src) throw new Error("pass the Inject Imgs directory");
const out = "public/brand";
const file = (name) => path.join(src, name);

// Butterfly mark alone: keep only the pink pixels so the neighbouring white letters drop out.
const region = await sharp(file("Logo-2@injectcheats.png")).extract({ left: 560, top: 320, width: 190, height: 150 }).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
const px = region.data;
for (let i = 0; i < px.length; i += 4) {
  const [r, g, b] = [px[i], px[i + 1], px[i + 2]];
  if (!(r > 120 && r - g > 70 && b > 40)) px[i + 3] = 0;
}
const fly = sharp(px, { raw: { width: region.info.width, height: region.info.height, channels: 4 } }).trim();
const flyPng = await fly.png().toBuffer();
await sharp(flyPng).resize({ width: 256 }).png().toFile(`${out}/mark.png`);
await sharp(flyPng).resize({ width: 64, height: 64, fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 0 } }).png().toFile("src/app/icon.png");
// Character art from the banner, without the banner copy.
await sharp(file("Banner-@injectcheats.png")).extract({ left: 0, top: 160, width: 820, height: 920 }).resize({ width: 900 }).webp({ quality: 78 }).toFile(`${out}/art.webp`);
console.log("brand assets written");
