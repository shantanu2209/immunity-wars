/**
 * The seven clay cells of the oval board, from Blender's renders to the files the page shows.
 *
 *     pnpm exec tsx tools/art-pipeline/clay/oval-cells.ts
 *
 * after `oval_cells.py` beside this file has rendered them. They are for the board on UAT and in a
 * folder of their own, which the service worker leaves out; when that board becomes the play screen
 * they go through `clay.ts` with every other piece, its contrast gate and its manifest.
 */
import { mkdirSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import sharp from 'sharp';

const HERE = dirname(fileURLToPath(import.meta.url));
const OUT = join(HERE, '../../../packages/app/public/art/clay/oval');
const CELLS = ['macrophage', 'neutrophil', 'bcell', 'tcell', 'helper', 'nk', 'eosinophil'];
/** The largest a cell is drawn is 70 px on a monitor, and a phone has three px to one: 256 is enough. */
const PX = 256;

mkdirSync(OUT, { recursive: true });
let bytes = 0;
for (const key of CELLS) {
  const file = join(OUT, `cell-${key}.webp`);
  await sharp(join(HERE, '_png', 'oval', `cell-${key}.png`))
    .resize(PX, PX, { kernel: 'lanczos3' })
    .webp({ quality: 88, alphaQuality: 90, effort: 6 })
    .toFile(file);
  bytes += statSync(file).size;
}
console.log(`${String(CELLS.length)} cells, ${(bytes / 1024).toFixed(0)} KB`);
