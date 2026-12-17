// One-off: derives optimized web assets from the brand folder. Usage: node scripts/brand-assets.mjs "<Inject Imgs dir>"
import path from "node:path";
import sharp from "sharp";

const src = process.argv[2];
if (!src) throw new Error("pass the Inject Imgs directory");
const out = "public/brand";
const file = (name) => path.join(src, name);

// Butterfly mark alone.
const fly = sharp(file("Logo-2@injectcheats.png")).extract({ left: 574, top: 334, width: 150, height: 124 });
await fly.clone().resize({ width: 256 }).png().toFile(`${out}/butterfly.png`);
await fly.clone().resize({ width: 64, height: 64, fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 0 } }).png().toFile("src/app/icon.png");
// Character art from the banner, without the banner copy.
await sharp(file("Banner-@injectcheats.png")).extract({ left: 0, top: 150, width: 800, height: 930 }).resize({ width: 800 }).webp({ quality: 78 }).toFile(`${out}/agent.webp`);
console.log("brand assets written");
