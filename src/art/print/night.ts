/**
 * Printing in the dark: a sheet pulled once in each level's inks, and the
 * pulls joined along the levels' edges, cut as smoothly as any other edge on
 * the sheet. A level is a whole number, 0 in the light and more beyond it.
 */
import type { Glow, RgbaImage } from '../raster';
import { shedOn } from '../raster';
import type { Picture2 } from '../town2/cells';
import type { Palette2 } from '../town2/ramps';
import { rasterize2, type CutFrom } from '../town2/raster';
import { press } from './press';

/** Levels a sheet can hold, and how far apart their greys stand on the plate that parts them. */
const MOST = 6;
const APART = 40;
const GREYS = {
  rgb: Uint8Array.from(
    { length: (MOST + 2) * 3 },
    (_, i) => Math.max(0, Math.floor(i / 3) - 2) * APART,
  ),
  stroke: new Uint8Array((MOST + 2) * 3),
  mark: new Uint8Array(MOST + 2),
};

/**
 * The level at every dot of a sheet from its level at every cell: whole
 * numbers inside a level, and between two along the edge where they meet.
 */
export function veilOf(
  levels: ArrayLike<number>,
  w: number,
  h: number,
  detail: number,
): Float32Array {
  const d = Uint8Array.from(levels, (l) => Math.min(MOST - 1, l) + 2);
  const { data } = press({ w, h, d }, GREYS, detail);
  const out = new Float32Array(data.length / 4);
  for (let i = 0; i < out.length; i++) out[i] = (data[i * 4] as number) / APART;
  return out;
}

/**
 * A picture printed with each cell in its own level's inks (`paletteOf`), and
 * the lights in it shed over it all.
 */
export function printByLevel(
  pic: Picture2,
  levelAt: (x: number, y: number) => number,
  paletteOf: (level: number) => Palette2,
  detail: number,
  o: { from?: CutFrom; glows?: readonly Glow[] } = {},
): RgbaImage {
  const { w, h } = pic.grid;
  const levels = new Uint8Array(w * h);
  let low = Infinity;
  let high = 0;
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const l = levelAt(x, y);
      levels[y * w + x] = l;
      if (l < low) low = l;
      if (l > high) high = l;
    }
  const bare: Picture2 = { grid: pic.grid, glows: [] };
  const from = o.from ? { from: o.from } : {};
  const pull = (level: number): RgbaImage => rasterize2(bare, paletteOf(level), detail, from);
  const out = pull(low === Infinity ? 0 : low);
  if (high > low) {
    const veil = veilOf(levels, w, h, detail);
    for (let level = low + 1; level <= high; level++) {
      const next = pull(level).data;
      for (let i = 0; i < veil.length; i++) {
        const t = Math.min(1, (veil[i] as number) - (level - 1));
        if (t <= 0) continue;
        const at = i * 4;
        for (let c = 0; c < 3; c++)
          out.data[at + c] = (out.data[at + c] as number) * (1 - t) + (next[at + c] as number) * t;
      }
    }
  }
  shedOn(out, detail, o.glows ?? pic.glows, paletteOf(0), false);
  return out;
}
