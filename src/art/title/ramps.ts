/**
 * The title's colours: the town's own inks at dusk (../town2/ramps.ts) and the
 * few the town never needs. The harbour is printed at the blue hour, one deep
 * block over everything, so the only warm things in the picture are the lit
 * windows, the lanterns, the forge and the name.
 *
 * A cell is the town's own encoding (material id * 8 + step), so the town's
 * `outlined`, `darker` and `bevel` work on the title's ramps too.
 */
import { MATS, DUSK2, type Mat } from '../town2/ramps';
import { rgbOf } from '../palette';
import { NIGHT_KEY } from '../print/inks';
import { KEY_LABEL, MARK } from '../print/press';

/** The title's own ramps, lightest first; up to eight steps. */
export const TITLE_RAMPS = {
  // The sky at the blue hour, one block of Prussian blue wiped thinner toward the land.
  skyHi: ['#356489', '#2c587e', '#254c72', '#1f4165', '#1a3757', '#162e4a', '#12253e', '#0f1d33'],
  skyLo: ['#dcd6ac', '#bccbb2', '#9bbab4', '#7ea6b0', '#6793a8', '#5482a0', '#457498', '#3c6b90'],
  // Long clouds, the last pale light under them.
  cloud: ['#ece2bc', '#c0cebc', '#98b7b8', '#779fae', '#5a87a1', '#437293', '#1c3350'],
  // Far land, farthest (0) to nearest (6), each a thicker pull of the same blue.
  haze: ['#4a7890', '#3e6a86', '#335c79', '#294e6b', '#20405d', '#18324c', '#10223a'],
  // Starlight and the moon.
  star: ['#fffaf0', '#fbf0d6', '#d9dccb', '#a9bcc0', '#7f9db0', '#547a98', '#2f5274'],
  // The name: paper, its shaded side lit by the fire below it.
  gilt: ['#fbf0d6', '#fbf0d6', '#fbf0d6', '#fbf0d6', '#f3b06a', '#e2602e', '#0c1830', '#0c1830'],
  // The rim that holds the name off the sky.
  navy: ['#0c1830', '#0c1830', '#0c1830', '#0c1830', '#0c1830', '#0c1830', '#0c1830', '#0c1830'],
  // The ampersand, all ember.
  parch: ['#ffb46a', '#ff9a50', '#f27c3c', '#e2602e', '#e2602e', '#b94524', '#0c1830', '#0c1830'],
} as const satisfies Record<string, readonly string[]>;

export type TitleMat = Mat | keyof typeof TITLE_RAMPS;
const EXTRA = Object.keys(TITLE_RAMPS) as (keyof typeof TITLE_RAMPS)[];
// A plain object, not a Map: `tc('grass', t)` in a loop is then a property read the engine caches.
const ID = {} as Record<TitleMat, number>;
MATS.forEach((m, i) => (ID[m] = i + 1));
EXTRA.forEach((m, i) => (ID[m] = MATS.length + 1 + i));
const COUNT = MATS.length + EXTRA.length + 1;

/** A cell on any ramp, town or title; steps 0..7. */
export const tc = (m: TitleMat, t: number): number =>
  ID[m] * 8 + (t <= 0 ? 0 : t >= 7 ? 7 : Math.round(t));

/** Whether a cell is on ramp `m`. */
export const isOn = (c: number, m: TitleMat): boolean => c !== 0 && c >> 3 === ID[m];

const NAMES: TitleMat[] = [];
for (const m of Object.keys(ID) as TitleMat[]) NAMES[ID[m]] = m;

/** A cell as `ramp:step`, a name that survives ramps being added (data baked into source uses it). */
export const cellName = (c: number): string => `${NAMES[c >> 3]}:${c & 7}`;

/** The cell a `ramp:step` name stands for. */
export function cellNamed(name: string): number {
  const [m, s] = name.split(':') as [TitleMat, string];
  return tc(m, Number(s));
}

/** A cell's ramp id (cell >> 3), for comparing without a lookup. */
export const rampId = (m: TitleMat): number => ID[m];

/**
 * Each cell's colour as one 32-bit value in the byte order ImageData keeps
 * (red first in memory), opaque. Cell 0 is transparent.
 */
export const TITLE_RGBA: Uint32Array = (() => {
  const out = new Uint32Array(COUNT * 8);
  const set = (m: TitleMat, steps: readonly string[]) => {
    for (let t = 0; t < 8; t++) {
      const [r, g, b] = rgbOf(steps[Math.min(t, steps.length - 1)] as string);
      out[ID[m] * 8 + t] = packRgb(r, g, b);
    }
  };
  for (const m of MATS) set(m, DUSK2.colours[m]);
  for (const m of EXTRA) set(m, TITLE_RAMPS[m]);
  return out;
})();

/** The red, green and blue of a packed pixel. */
export function unpack(p: number): [number, number, number] {
  return [p & 255, (p >>> 8) & 255, (p >>> 16) & 255];
}

/**
 * The label each cell is printed by. A town stuff's step 6 is the key line, as
 * it is in town; the sky, the far land, clouds and stars have no line, only
 * another thickness of blue.
 */
export const TITLE_LABEL: Uint16Array = Uint16Array.from({ length: COUNT * 8 }, (_, c) =>
  c < 8
    ? 0
    : (c & 7) === 6 && !['skyHi', 'skyLo', 'haze', 'star', 'cloud'].includes(NAMES[c >> 3]!)
      ? KEY_LABEL
      : c,
);

/** The title's palette as the press takes it: three bytes a cell, and how each stuff's shade is cut. */
export const TITLE_PALETTE: { readonly rgb: Uint8Array; readonly mark: Uint8Array } = (() => {
  const rgb = new Uint8Array(COUNT * 8 * 3);
  for (let c = 8; c < COUNT * 8; c++) rgb.set(unpack(TITLE_RGBA[c] as number), c * 3);
  rgb.set(rgbOf(NIGHT_KEY), 3);
  const mark = new Uint8Array(COUNT);
  mark.set(DUSK2.mark.subarray(0, MATS.length + 1));
  mark[ID.haze] = MARK.hatch;
  return { rgb, mark };
})();

/** Red, green and blue packed as an opaque pixel in ImageData's byte order. */
export function packRgb(r: number, g: number, b: number): number {
  return ((255 << 24) | (b << 16) | (g << 8) | r) >>> 0;
}
