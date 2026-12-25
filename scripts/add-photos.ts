// Prepares photos for the website: scales them down and writes them without metadata (GPS position, camera, date).
// Film scans are only scaled, never sharpened, denoised or color-corrected.
//   node scripts/add-photos.ts ../new-images
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import sharp from 'sharp';

const [source] = process.argv.slice(2);
if (!source) throw new Error('Aufruf: node scripts/add-photos.ts <Ordner mit den Originalen>');
const target = 'src/assets/fotos';
const PHOTOS = {
  '7618_28.JPG': 'mentor-mit-kindern.jpg',
  '7743_008.JPG': 'am-loettisch.jpg',
  '7743_011.JPG': 'zu-zweit-am-laptop.jpg',
  'PXL_20250904_094605076.jpg': 'ars-electronica-festival.jpg',
  'PXL_20250904_094746759.jpg': 'gemeinsam-am-laptop.jpg',
  '7743_012.JPG': 'geloetetes-polizeiauto.jpg',
};

mkdirSync(target, { recursive: true });
for (const [from, to] of Object.entries(PHOTOS)) {
  // rotate() applies the orientation that is stored in the metadata before the metadata is dropped.
  const { width, height, size } = await sharp(join(source, from))
    .rotate()
    .resize({ width: 1920, withoutEnlargement: true })
    .jpeg({ quality: 82, mozjpeg: true })
    .toFile(join(target, to));
  console.log(`${to}: ${width} x ${height}, ${Math.round(size / 1024)} KB`);
}
