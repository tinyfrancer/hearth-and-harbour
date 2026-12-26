/**
 * The dungeon's own colours at the C scale, named once (B10a): the cave's
 * rock, sand and water and the hides, shells and feathers of what lives in
 * it. They are kept here, beside the town's ramps (../town2/ramps.ts) rather
 * than in them, so the dungeon's palette can change without touching a cell
 * of the town, and the town's ramps can grow without moving a cell of the
 * dungeon: cave materials are numbered from `CAVE_FIRST`, far past any id
 * the town will reach, in the same cells (material id * 8 + step) that every
 * C-scale helper already works on (`darker`, `outlined`, `stamp`, ...).
 *
 * The cave palettes (`CAVE_DUSK`, `CAVE_DAY`) are the town's (`DUSK2`,
 * `DAY2`) with the cave's ramps added: every town material keeps its colour,
 * so the hero, drawn in town materials, is the same in a cave as at dusk in
 * town. Anything holding a dungeon picture rasterizes it with one of these.
 */
import { rgbOf } from '../palette';
import { KEY, NIGHT_KEY, overprint } from '../print/inks';
import { MARK, type Mark } from '../print/press';
import {
  cell as townCell,
  darker,
  isMat as townIsMat,
  matOf as townMatOf,
  type Cell,
} from '../town2/cells';
import { DAY2, DUSK2, stepsOf, type Mat, type Palette2 } from '../town2/ramps';

/** The cave's inks, four a material as the town's are (../town2/ramps.ts). */
const CAVE_INKS = {
  caverock: ['#d9d3dc', '#9a97ac', '#6f6f8c', '#444660'],
  cavesand: ['#f2e6c8', '#d2c19c', '#aa9777', '#6c6158'],
  shoal: ['#eaf5e2', '#8fd0bf', '#4fa79f', '#256d74'],
  deep: ['#a9cfd6', '#3c7ea0', '#255b82', '#173c61'],
  weed: ['#d4de88', '#95af53', '#5e7a37', '#3b4e28'],
  fur: ['#d8c6b4', '#a08e82', '#6e5f5c', '#473c40'],
  crab: ['#fbc58a', '#e8703e', '#bd4430', '#74262f'],
  feather: ['#f4f8a2', '#95cc4a', '#3e9637', '#236131'],
  troll: ['#c8ce93', '#919d68', '#62714b', '#3f4938'],
  goblin: ['#e0e58e', '#a8bd57', '#748e3b', '#495f2b'],
  ember: ['#fff8dc', '#ffd057', '#f58a2c', '#cf4327'],
  tiderock: ['#faf0da', '#dccbb0', '#ac9a84', '#6c6060'],
  tidesand: ['#fcf1cf', '#f3dfae', '#d9ba80', '#a07f5a'],
  pool: ['#f2f8e8', '#97ddd0', '#4fb5b2', '#24808c'],
  tidedeep: ['#cfeae6', '#5fb0c4', '#3585a6', '#1d5a7e'],
  kelp: ['#f0e293', '#bea852', '#826f34', '#4f4528'],
  turtle: ['#eee09b', '#b8a768', '#7e7142', '#504730'],
  turtleskin: ['#e4e4bd', '#adb38a', '#7d8664', '#4a5444'],
  anemone: ['#ffe9e2', '#faaabd', '#d86591', '#923f69'],
  bear: ['#948a93', '#5b545f', '#3a343f', '#231f28'],
  direfur: ['#bab1b1', '#80787f', '#544e5a', '#34303a'],
  ogre: ['#dcdcb4', '#a7ab88', '#787e62', '#4e5542'],
  hobgob: ['#f8bb81', '#d48953', '#a85f35', '#6f3a24'],
  soil: ['#e6bf8c', '#b0804f', '#7f583f', '#4b3533'],
  clay: ['#eed6a2', '#c1a776', '#8a7756', '#584f3f'],
  root: ['#f6e0b4', '#ccac7e', '#927753', '#5c4938'],
  glowcap: ['#f4fff4', '#9af2dc', '#46cfc0', '#22808a'],
  litter: ['#f0de9e', '#c0aa6b', '#887542', '#564a2e'],
  flag: ['#e4dec3', '#b5b298', '#82846e', '#56594e'],
  puff: ['#fbf1df', '#e1d3c0', '#b4a599', '#7a6d6d'],
  stalk: ['#fbf3e0', '#e2d7bf', '#b8ab93', '#7d726b'],
  briar: ['#ccce8a', '#899353', '#566137', '#343d27'],
  mothwing: ['#fff3dd', '#e0cfb3', '#b29d84', '#77655c'],
  badger: ['#aaa1a4', '#716973', '#4a444f', '#2f2a34'],
  spore: ['#fbf8c7', '#e2e77f', '#b4c24b', '#7a8d35'],
  wetsand: ['#dbe3cb', '#a9bfae', '#7f9d98', '#4f7178'],
} as const satisfies Record<string, readonly string[]>;

export type CaveMat = keyof typeof CAVE_INKS;
export const CAVE_MATS = Object.keys(CAVE_INKS) as CaveMat[];
/** Any material a dungeon picture may hold: the town's or the cave's. */
export type Mat2 = Mat | CaveMat;

/** The first cave material's id: far past the town's (about 70 today), so neither moves the other. */
export const CAVE_FIRST = 400;
const CAVE_ID = Object.fromEntries(CAVE_MATS.map((m, i) => [m, CAVE_FIRST + i])) as Record<
  CaveMat,
  number
>;

const isCave = (m: Mat2): m is CaveMat => Object.hasOwn(CAVE_ID, m);

/** A material and a step, for town and cave materials alike. */
export const cell = (m: Mat2, t: number): Cell =>
  isCave(m) ? CAVE_ID[m] * 8 + Math.max(0, Math.min(6, Math.round(t))) : townCell(m, t);

/** A cell's material, town or cave; null for an empty cell. */
export function matOf(c: Cell): Mat2 | null {
  if (!c) return null;
  const id = c >> 3;
  if (id >= CAVE_FIRST) return CAVE_MATS[id - CAVE_FIRST] ?? null;
  return townMatOf(c);
}

export const isMat = (c: Cell, m: Mat2): boolean =>
  isCave(m) ? c !== 0 && c >> 3 === CAVE_ID[m] : townIsMat(c, m);

/**
 * A ground cell under a stroke of the sea's warning: well darker, or, where it
 * is shallows and has no darker ink of its own, the deep's.
 */
export const underSea = (c: Cell): Cell => (isMat(c, 'shoal') ? cell('deep', 3) : darker(c, 2));

/** Swaps whole materials, keeping each cell's step (a skin for a goblin's). */
export function swap2(swap: Partial<Record<Mat2, Mat2>>): (c: Cell) => Cell {
  return (c) => {
    const m = matOf(c);
    const to = m && swap[m];
    return to ? cell(to, c & 7) : c;
  };
}

/** What the caves themselves are made of (as the town's `LAND`): the dark sinks these, never a foe. */
const LAND: ReadonlySet<CaveMat> = new Set<CaveMat>([
  ...(['caverock', 'cavesand', 'shoal', 'deep', 'weed', 'tiderock', 'tidesand', 'pool'] as const),
  ...(['tidedeep', 'kelp', 'soil', 'clay', 'root', 'litter', 'flag', 'stalk', 'wetsand'] as const),
]);

/** Lights, printed in their own inks at any hour. */
const LIT: readonly CaveMat[] = ['ember', 'glowcap', 'spore'];

/** Evening inks set by hand: the shallows keep their green where the deep goes to night, and sand stays warm so rock and shore part. */
const NIGHT_INKS: Partial<Record<CaveMat, readonly string[]>> = {
  shoal: ['#c3dccd', '#5f9e98', '#357680', '#1c4a62'],
  cavesand: ['#c4b093', '#8d7a6c', '#695b62', '#3d374e'],
  wetsand: ['#7fb0a8', '#53747c', '#3f5c6c', '#2b4058'],
  deep: ['#7ba6b4', '#28557a', '#1a3a5e', '#112746'],
};

/** The cave's big plain stuffs, whose shade is cut in strokes (as the town's `CUT`). */
const CUT: Partial<Record<CaveMat, Mark>> = {
  caverock: MARK.hatch,
  cavesand: MARK.hatch,
  tiderock: MARK.hatch,
  tidesand: MARK.hatch,
  soil: MARK.hatch,
  clay: MARK.hatch,
  flag: MARK.hatch,
  shoal: MARK.ripple,
  deep: MARK.ripple,
  pool: MARK.ripple,
  tidedeep: MARK.ripple,
};

/** A cave palette: the town's palette of that time with the cave's ramps added. */
export interface CavePalette extends Palette2 {
  /** The cave's own ramps as colours, for keys and the gallery. */
  readonly cave: Readonly<Record<CaveMat, readonly string[]>>;
  /**
   * B20: what tells it apart from the other palettes of its time of day in a
   * sprite's cache key (`spriteCanvas`), for a palette whose colours differ
   * from `CAVE_DUSK`'s (the Burrow's night levels). Absent: the time's name.
   */
  readonly key?: string;
}

function cavePalette(town: Palette2): CavePalette {
  const day = town.name === 'day';
  const rgb = new Uint8Array((CAVE_FIRST + CAVE_MATS.length) * 8 * 3);
  rgb.set(town.rgb.subarray(0, Math.min(town.rgb.length, rgb.length)));
  const mark = new Uint8Array(CAVE_FIRST + CAVE_MATS.length);
  mark.set(town.mark);
  const cave = {} as Record<CaveMat, readonly string[]>;
  for (const m of CAVE_MATS) {
    const inks = CAVE_INKS[m] as readonly string[];
    const set =
      day || LIT.includes(m)
        ? inks
        : (NIGHT_INKS[m] ?? inks.map((ink) => overprint(ink, !LAND.has(m))));
    const steps = stepsOf(set, day ? KEY : NIGHT_KEY);
    cave[m] = steps;
    mark[CAVE_ID[m]] = CUT[m] ?? MARK.none;
    steps.forEach((hex, t) => rgb.set(rgbOf(hex), (CAVE_ID[m] * 8 + t) * 3));
  }
  return { name: town.name, lightsOn: town.lightsOn, colours: town.colours, rgb, mark, cave };
}

/** The dungeon as it is played: always dusk, lit by its lanterns. */
export const CAVE_DUSK: CavePalette = cavePalette(DUSK2);
/** The same by day: for portraits and the menus, which have no dusk. */
export const CAVE_DAY: CavePalette = cavePalette(DAY2);

/**
 * The tide-pool cave (B15): a shallow sea cave open to daylight, so it is
 * painted by day, not at dusk. Every town colour is the town's by day
 * (`DAY2`), so the hero from `characterSprite2(look, worn, 'day')` and every
 * foe read as they do in the sun; the cave's own ramps take the day shift.
 */
export const CAVE_TIDEPOOL: CavePalette = cavePalette(DAY2);

/* ------------------------------------------------------- the Burrow's night (B20) */

/**
 * Thistlewood Burrow is played dark: lit only in lanterns' pools. Its palette
 * in the light (`CAVE_BURROW`) is the dungeon's dusk (`CAVE_DUSK`, so the
 * hero and every figure are as at dusk in town); its **night ramp**
 * (`CAVE_BURROW_DARK`) is the same cells taken down to the dark: each colour
 * desaturated by `NIGHT.grey`, scaled by `NIGHT.keep` and lifted by a cold
 * blue-green floor (`NIGHT.floor`), so a dark room keeps every material's
 * steps in order (its forms) and its hue a little, never flat black, while
 * its detail sinks together. Lights themselves (`NIGHT_EXEMPT`: flame, lamp,
 * ember, glowing fungus) keep their colour in the dark.
 *
 * **The rule, in whole palette steps** (`burrowNight(level)`), by how far into
 * a lantern's pool a pixel is (`u`: 0 its middle, 1 its edge, as the
 * pools' rings, edges ragged; `BURROW_DARK_BANDS`):
 *
 * | level | where (`u`)              | colour of a cell at step `t`               |
 * | ----- | ------------------------ | ------------------------------------------ |
 * | 0     | in a pool (`u < 1`)      | `CAVE_BURROW` at `t` (the light's own)      |
 * | 1     | its edge (`1 ≤ u < 1.5`) | `CAVE_BURROW_DARK` at `t − 2` (twilight)    |
 * | 2     | the dark (`u ≥ 1.5`)     | `CAVE_BURROW_DARK` at `t`                   |
 * | 3     | far dark (`u ≥ 2.2`)     | `CAVE_BURROW_DARK` at `t + 1`               |
 *
 * A step stays within 0 to 5 (the line, 6, stays the line, at each level's
 * own palette). The edge is the night ramp lifted, not the light darkened:
 * the warm light's own lower steps read as a red stain round each pool, the
 * cold twilight reads as light failing. Each level is a whole palette, so a scene paints a pixel by
 * looking its cell up in that level's palette: no blending, no grey wash, and
 * a figure in the dark is its sprite in `burrowNight(2)`.
 */
export const NIGHT = {
  /** How much of a colour's own saturation the dark keeps. */
  grey: 0.5,
  /** How much of its brightness. */
  keep: 0.34,
  /** The cold floor added to every colour in the dark: no pixel is ever black. */
  floor: [9, 15, 22] as const,
} as const;

/** Where each level of the dark begins, in pools' half-widths from their middle (`u`). */
export const BURROW_DARK_BANDS = [1, 1.5, 2.2] as const;

/** Lights in the dark: these keep their colour at every level (flame, lamp, ember, the glowing fungus and spores). */
export const NIGHT_EXEMPT: readonly Mat2[] = ['fire', 'lamp', 'ember', 'glowcap', 'spore'];

/** A colour in the dark, by `NIGHT`. */
export function nightRgb(r: number, g: number, b: number): [number, number, number] {
  const L = 0.299 * r + 0.587 * g + 0.114 * b;
  const f = (c: number, i: number) =>
    Math.round(Math.min(255, (L + (c - L) * NIGHT.grey) * NIGHT.keep + NIGHT.floor[i]!));
  return [f(r, 0), f(g, 1), f(b, 2)];
}

const exemptIds = (): Set<number> => new Set(NIGHT_EXEMPT.map((m) => cell(m, 0) >> 3));

/**
 * A palette whose every cell (material, step) takes the colour of the same
 * material at `step + shift` in `from`, the line kept, lights kept as lit.
 */
function stepped(
  from: CavePalette,
  shift: number,
  key: string,
  lit: CavePalette = from,
): CavePalette {
  const rgb = new Uint8Array(from.rgb.length);
  const keepLit = exemptIds();
  const ids = from.rgb.length / 24;
  for (let id = 0; id < ids; id++)
    for (let t = 0; t < 8; t++) {
      const to = t >= 6 ? t : Math.max(0, Math.min(5, t + shift));
      const src = keepLit.has(id) ? lit : from;
      const s = keepLit.has(id) ? t : to;
      rgb.set(src.rgb.subarray((id * 8 + s) * 3, (id * 8 + s) * 3 + 3), (id * 8 + t) * 3);
    }
  return { ...from, rgb, key };
}

/** Thistlewood Burrow in the light (B20): the dungeon's dusk, as the hero and every figure are drawn. */
// The same colours as `CAVE_DUSK` (so its sprites are shared with the dusk's in the cache).
export const CAVE_BURROW: CavePalette = cavePalette(DUSK2);

/** Thistlewood Burrow's night ramp (B20): every cell of `CAVE_BURROW` in the dark (`NIGHT`). */
export const CAVE_BURROW_DARK: CavePalette = (() => {
  const rgb = new Uint8Array(CAVE_BURROW.rgb.length);
  const keepLit = exemptIds();
  for (let i = 0; i < rgb.length; i += 3) {
    const id = Math.floor(i / 24);
    const [r, g, b] = keepLit.has(id)
      ? [CAVE_BURROW.rgb[i]!, CAVE_BURROW.rgb[i + 1]!, CAVE_BURROW.rgb[i + 2]!]
      : nightRgb(CAVE_BURROW.rgb[i]!, CAVE_BURROW.rgb[i + 1]!, CAVE_BURROW.rgb[i + 2]!);
    rgb[i] = r;
    rgb[i + 1] = g;
    rgb[i + 2] = b;
  }
  const cave = Object.fromEntries(
    CAVE_MATS.map((m) => [
      m,
      CAVE_BURROW.cave[m].map((_hex, t) => {
        const o = (CAVE_ID[m] * 8 + t) * 3;
        return `#${[rgb[o]!, rgb[o + 1]!, rgb[o + 2]!].map((v) => v.toString(16).padStart(2, '0')).join('')}`;
      }),
    ]),
  ) as unknown as Record<CaveMat, readonly string[]>;
  return { ...CAVE_BURROW, rgb, cave, key: 'burrow-dark' };
})();

/** How many levels of the dark `burrowNight` has (0 the light, 3 the far dark). */
export const BURROW_NIGHT_LEVELS = 4;

const NIGHT_LEVELS: readonly CavePalette[] = [
  CAVE_BURROW,
  stepped(CAVE_BURROW_DARK, -2, 'burrow-edge', CAVE_BURROW_DARK),
  CAVE_BURROW_DARK,
  stepped(CAVE_BURROW_DARK, 1, 'burrow-far', CAVE_BURROW_DARK),
];

/**
 * The Burrow's palette at a level of the dark (0 to 3; the rule above
 * `NIGHT`): paint a pixel at that level by looking its cell up in it. Out of
 * range is clamped.
 */
export function burrowNight(level: number): CavePalette {
  const l = Math.max(0, Math.min(3, Math.floor(Number.isFinite(level) ? level : 0)));
  return NIGHT_LEVELS[l]!;
}

/** The cave palette for a time of day. */
export const cavePaletteFor = (time: 'day' | 'dusk'): CavePalette =>
  time === 'day' ? CAVE_DAY : CAVE_DUSK;
