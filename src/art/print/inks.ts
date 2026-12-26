/**
 * What everything is printed with: the paper, the key block's ink, and the
 * blue block that turns a day's sheet into an evening's. Colours that belong
 * to one material are with the materials (../town2/ramps.ts,
 * ../dungeon2/cave.ts, ../palette.ts); these belong to the whole book.
 */
import { KEY_LABEL, MARK, type Inks, type Mark } from './press';

/** The paper: the lightest thing there is. */
export const PAPER = '#fbf1d8';
/** The key block: every line, and the darkest dark. A blue-black, never a true one. */
export const KEY = '#20223a';
/** The key block over a night sheet. */
export const NIGHT_KEY = '#12132a';
/** The one hot ink. It is spent on fire, lamplight, and whatever is burning now. */
export const EMBER = '#e2602e';

/** A colour block laid over a day's sheet: how much of each channel it lets through, and what it leaves behind. */
interface Block {
  readonly through: readonly [number, number, number];
  readonly wash: readonly [number, number, number];
  readonly share: number;
}
/** Evening on the land: a deep blue, so ground, walls and water sink back. */
const LAND: Block = { through: [0.45, 0.54, 0.8], wash: [0x1e, 0x22, 0x46], share: 0.14 };
/**
 * Evening on whoever is in it. The blue block is cut away round people and
 * creatures and a thin plum laid instead, so they keep their own colours and
 * stand out from the dark: in a fight the eye must find them first.
 */
const LIVING: Block = { through: [0.86, 0.77, 0.86], wash: [0x2a, 0x22, 0x46], share: 0.1 };

/** A day ink with an evening block printed over it. */
export function overprint(hex: string, living = false): string {
  const block = living ? LIVING : LAND;
  const out = [1, 3, 5].map((at, i) => {
    const v = parseInt(hex.slice(at, at + 2), 16) * block.through[i]!;
    return Math.round(v + (block.wash[i]! - v) * block.share);
  });
  return `#${out.map((v) => v.toString(16).padStart(2, '0')).join('')}`;
}

const between = (a: number, b: number, t: number): number => Math.round(a + (b - a) * t);

/**
 * What the press lays for each cell of a palette (`rgb`, three bytes a cell):
 * its flat ink, and for the big plain stuffs the strokes that make their
 * shade. Ground and walls are hatched: the shade is the light ink with strokes
 * of shade cut through it, and the deep is strokes of the key. Water is
 * rippled in its own next-lighter ink. `markOf` says which stuff is which, by
 * material id.
 */
export function layInks(rgb: Uint8Array, markOf: (id: number) => Mark): Inks {
  const cells = rgb.length / 3;
  const flat = Uint8Array.from(rgb);
  const stroke = Uint8Array.from(rgb);
  const mark = new Uint8Array(cells);
  const at = (c: number, i: number): number => rgb[c * 3 + i] as number;
  const set = (to: Uint8Array, c: number, a: number, b: number, t: number): void => {
    for (let i = 0; i < 3; i++) to[c * 3 + i] = between(at(a, i), at(b, i), t);
  };
  for (let id = 1; id * 8 + 7 < cells; id++) {
    const kind = markOf(id);
    if (kind === MARK.none) continue;
    const c = id * 8;
    if (kind === MARK.hatch) {
      mark[c + 3] = kind;
      set(flat, c + 3, c + 1, c + 3, 0.62);
      set(stroke, c + 3, c + 3, c + 4, 0.14);
      for (const deep of [c + 4, c + 5]) {
        mark[deep] = kind;
        set(flat, deep, c + 4, c + 3, 0.2);
        set(stroke, deep, c + 4, c + 6, 0.32);
      }
    } else {
      for (let s = 1; s < 6; s++) {
        mark[c + s] = kind;
        set(stroke, c + s, c + s, c + Math.max(0, s < 3 ? 0 : s - 2), s < 3 ? 0.5 : 0.42);
      }
    }
  }
  // The key line is one ink; any material's line step holds it.
  for (let i = 0; i < 3; i++) flat[KEY_LABEL * 3 + i] = at(8 + 6, i);
  return { rgb: flat, stroke, mark };
}

/**
 * Which label each cell is printed as: steps of one material in the same ink
 * are one label, so no edge is cut between them, and every material's line is
 * the key's.
 */
export function layLabels(rgb: Uint8Array): Uint16Array {
  const cells = rgb.length / 3;
  const label = new Uint16Array(cells);
  for (let c = 8; c < cells; c++) {
    if ((c & 7) === 6) {
      label[c] = KEY_LABEL;
      continue;
    }
    label[c] = c;
    for (let s = c & ~7; s < c; s++)
      if (
        (s & 7) !== 6 &&
        rgb[s * 3] === rgb[c * 3] &&
        rgb[s * 3 + 1] === rgb[c * 3 + 1] &&
        rgb[s * 3 + 2] === rgb[c * 3 + 2]
      ) {
        label[c] = s;
        break;
      }
  }
  return label;
}
