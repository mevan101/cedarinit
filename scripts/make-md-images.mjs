// Adds a 1200px "-md.webp" for every library image wider than 1300px, so high-density phones
// (1080 to 1170 device pixels wide) stop downloading the full 1600px file. Safe to re-run.
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

const manifestPath = path.resolve('lib/image-manifest.json');
const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
let made = 0, saved = 0;
for (const [key, e] of Object.entries(manifest)) {
  if (e.w <= 1300) continue;
  const src = path.resolve('public/images', `${key}.webp`);
  const dest = src.replace(/\.webp$/, '-md.webp');
  if (!fs.existsSync(dest)) {
    await sharp(src).resize({ width: 1200 }).webp({ quality: 74, effort: 6 }).toFile(dest);
    made++;
  }
  saved += fs.statSync(src).size - fs.statSync(dest).size;
  e.md = true;
}
fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + '\n');
console.log(`make-md-images: ${made} new, ${Object.values(manifest).filter((e) => e.md).length} total; ${Math.round(saved / 1024)} KB less than the full files`);
