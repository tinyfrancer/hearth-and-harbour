/**
 * The press: turns a drawing's cells into a hand-pulled print.
 *
 * Every drawing in the game is a grid of cells, each a material at a step of
 * light. The press reads that grid as a printmaker reads a sketch. Steps are
 * gathered into four flat inks and one key line (`bandOf`), the stairs along
 * every edge are cut away into curves, and shadow is laid as graver's strokes
 * rather than as a darker flat. Nothing about the drawings changes: what a
 * thing is, how big it is and where it stands are exactly as they were.
 *
 * How an edge is cut: each printed dot asks the nine cells round it, weighing
 * each by how near it is, and takes the ink with the most weight. Alone, that
 * rounds corners and wears thin lines away, so the key line's vote counts for
 * more (`LINE_WEIGHT`), which is also what makes it swell at joins and thin at
 * ends like a cut line. Where two inks nearly tie, the dot is a mix of both,
 * so edges are smooth at any size.
 *
 * Pure arithmetic on arrays, so it runs in a worker as well as on the page.
 */

/** The key line's label: one ink, whatever it goes round. */
export const KEY_LABEL = 1;

/** How a run of shadow is cut. `none` is left flat. */
export type Mark = 0 | 1 | 2 | 3;
export const MARK = {
  /** Left flat: skin, hair, metal, anything small and close to the eye. */
  none: 0,
  /** Slanting graver's strokes, falling away from the light: ground, walls, rock, foliage. */
  hatch: 1,
  /** Long level strokes with a slow swell in them: water. */
  ripple: 2,
  /** Short flecks, scattered: earth and sand. */
  fleck: 3,
} as const satisfies Record<string, Mark>;

/** What the press lays for each label: its colour, and the strokes cut over it. */
export interface Inks {
  /** Three bytes a label. */
  readonly rgb: Uint8Array;
  /** Three bytes a label: the ink its strokes are in. */
  readonly stroke: Uint8Array;
  /** One `Mark` a label. */
  readonly mark: Uint8Array;
}

/** A sheet to print: a label a cell, 0 where the paper is bare. */
export interface Plate {
  readonly w: number;
  readonly h: number;
  readonly d: ArrayLike<number>;
}

export interface Pull {
  readonly width: number;
  readonly height: number;
  readonly data: Uint8ClampedArray;
}

/** How widely a dot looks round itself, in cells. Wider is rounder. */
const REACH = 0.62;
/** How many votes a key-line cell has. */
const LINE_WEIGHT = 1.42;
/** How near a tie two inks must be to mix: the softness of an edge. */
const SOFT = 0.32;

interface Kernel {
  readonly detail: number;
  /** Nine weights for each of the `detail` x `detail` dots in a cell. */
  readonly k: Float32Array;
}
const kernels = new Map<number, Kernel>();
function kernelFor(detail: number): Kernel {
  let kernel = kernels.get(detail);
  if (kernel) return kernel;
  const k = new Float32Array(detail * detail * 9);
  let at = 0;
  for (let v = 0; v < detail; v++)
    for (let u = 0; u < detail; u++)
      for (let j = -1; j <= 1; j++)
        for (let i = -1; i <= 1; i++) {
          const dx = i + 0.5 - (u + 0.5) / detail;
          const dy = j + 0.5 - (v + 0.5) / detail;
          k[at++] = Math.exp(-(dx * dx + dy * dy) / (2 * REACH * REACH));
        }
  kernel = { detail, k };
  kernels.set(detail, kernel);
  return kernel;
}

/** 0..1 from a place, the same wherever the sheet is cut. */
function grain(x: number, y: number): number {
  let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/** How far a hatching hand wanders, by how far along its strokes (x - y) it is. */
const hatchWander = (along: number): number =>
  0.7 * Math.sin(along * 0.11) + 0.3 * Math.sin(along * 0.37);
/** How far a ripple rises and falls, by how far across the sheet it is. */
const rippleWander = (x: number): number =>
  1.5 * Math.sin(x * 0.09) + 0.6 * Math.sin(x * 0.23 + 1.3);

/** `f` at every dot from `from`, `count` of them, `detail` to a cell. */
function wander(f: (at: number) => number, from: number, count: number, detail: number) {
  const out = new Float64Array(count);
  for (let i = 0; i < count; i++) out[i] = f(from + i / detail);
  return out;
}

/**
 * How much of a stroke covers a dot at (x, y), in cells: 0 none, 1 all. Laid
 * by place on the whole sheet, never by the thing it falls on, so strokes run
 * unbroken from one stone to the next and across a sheet printed in strips.
 * `wave` is the hand's slow wander there (`wander`), worked out once a sheet.
 */
function strokeAt(mark: number, x: number, y: number, px: number, wave: number): number {
  let d: number;
  let half: number;
  if (mark === MARK.hatch) {
    // A slow wander in the hand, and strokes that thin and swell along their length.
    const along = x - y;
    const p = 3.6;
    const s = x + y + wave;
    const m = s - Math.floor(s / p) * p;
    d = Math.abs(m - p / 2) * 0.7071;
    half = 0.42 + 0.16 * Math.sin(along * 0.19 + Math.floor(s / p) * 1.7);
  } else if (mark === MARK.ripple) {
    const p = 7;
    const s = y + wave;
    const row = Math.floor(s / p);
    const m = s - row * p;
    // Each row broken into long strokes of its own, tapering at both ends.
    const run = 34 + 22 * grain(row, 7);
    const t = (x + 97 * grain(row, 3)) / run;
    const part = t - Math.floor(t);
    const on = grain(row, Math.floor(t)) < 0.62;
    d = Math.abs(m - p / 2);
    half = on && part < 0.72 ? 0.62 * Math.sin((part / 0.72) * Math.PI) : 0;
  } else {
    const cx = Math.floor(x / 9);
    const cy = Math.floor(y / 5);
    const g = grain(cx, cy + 911);
    if (g > 0.34) return 0;
    const ox = cx * 9 + 2 + grain(cx + 31, cy) * 4;
    const oy = cy * 5 + 1.5 + grain(cx, cy + 57) * 2;
    const ex = Math.max(0, Math.abs(x - ox) - 1.3);
    d = Math.hypot(ex, y - oy);
    half = 0.5;
  }
  const c = (half - d) * px + 0.5;
  return half <= 0 || c <= 0 ? 0 : c >= 1 ? 1 : c;
}

/**
 * Prints a plate at `detail` dots a cell. (x0, y0) is where the plate's corner
 * lies on the whole sheet, in cells, so a sheet printed in strips joins up:
 * each strip is given its neighbours' edge rows by `row`, which answers for
 * cells past the plate's own top and bottom.
 */
export function press(
  plate: Plate,
  inks: Inks,
  detail: number,
  o: { x0?: number; y0?: number; above?: ArrayLike<number>; below?: ArrayLike<number> } = {},
): Pull {
  if (!Number.isInteger(detail) || detail < 1) {
    throw new Error(`A print is pulled at a whole number of dots a cell, not ${detail}.`);
  }
  const { w, h, d } = plate;
  const { rgb, stroke, mark } = inks;
  const x0 = o.x0 ?? 0;
  const y0 = o.y0 ?? 0;
  const { k } = kernelFor(detail);
  const W = w * detail;
  const out = new Uint8ClampedArray(W * h * detail * 4);
  const near = new Int32Array(9);
  const names = new Int32Array(9);
  const votes = new Float32Array(9);
  const one = 1 / detail;
  // A dot (X, Y) from the plate's corner is hatched by X - Y, and rippled by X.
  const H = h * detail;
  const hatched = wander(hatchWander, x0 - y0 - (H - 1) * one, W + H - 1, detail);
  const rippled = wander(rippleWander, x0 + one / 2, W, detail);

  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const own = d[y * w + x] as number;
      let same = true;
      let n = 0;
      for (let j = -1; j <= 1; j++) {
        const Y = y + j;
        const from = Y < 0 ? o.above : Y >= h ? o.below : d;
        const at = Y < 0 || Y >= h ? 0 : Y * w;
        for (let i = -1; i <= 1; i++) {
          const X = x + i;
          // Past the plate's edge the drawing is taken to go on as it was, so a strip never frays.
          const c = X < 0 || X >= w || !from ? own : (from[at + X] as number);
          near[n++] = c;
          if (c !== own) same = false;
        }
      }
      if (same && !own) continue;

      for (let v = 0; v < detail; v++)
        for (let u = 0; u < detail; u++) {
          let a = own;
          let b = own;
          let t = 1;
          if (!same) {
            let q = (v * detail + u) * 9;
            let m = 0;
            for (n = 0; n < 9; n++, q++) {
              const c = near[n] as number;
              const vote = (k[q] as number) * (c === KEY_LABEL ? LINE_WEIGHT : 1);
              let z = 0;
              while (z < m && names[z] !== c) z++;
              if (z === m) {
                names[m] = c;
                votes[m++] = vote;
              } else votes[z] = (votes[z] as number) + vote;
            }
            let first = 0;
            let second = -1;
            for (let z = 1; z < m; z++) {
              if ((votes[z] as number) > (votes[first] as number)) {
                second = first;
                first = z;
              } else if (second < 0 || (votes[z] as number) > (votes[second] as number)) second = z;
            }
            a = names[first] as number;
            b = names[second] as number;
            t = 0.5 + ((votes[first] as number) - (votes[second] as number)) / SOFT / 2;
            if (t > 1) t = 1;
          }
          const X = x * detail + u;
          const Y = y * detail + v;
          const to = (Y * W + X) * 4;
          // One ink and no mix, which is most of any sheet.
          if (t === 1) {
            if (!a) continue;
            const kind = mark[a] as number;
            const wave =
              kind === MARK.hatch
                ? (hatched[X - Y + H - 1] as number)
                : kind === MARK.ripple
                  ? (rippled[X] as number)
                  : 0;
            const s = kind
              ? strokeAt(kind, x0 + x + (u + 0.5) * one, y0 + y + (v + 0.5) * one, detail, wave)
              : 0;
            const i = a * 3;
            for (let c = 0; c < 3; c++) {
              const flat = rgb[i + c] as number;
              out[to + c] = s ? flat + ((stroke[i + c] as number) - flat) * s : flat;
            }
            out[to + 3] = 255;
            continue;
          }
          const cover = (a ? t : 0) + (b ? 1 - t : 0);
          if (cover <= 0) continue;
          const px = x0 + x + (u + 0.5) * one;
          const py = y0 + y + (v + 0.5) * one;
          let r = 0;
          let g = 0;
          let l = 0;
          for (let side = 0; side < 2; side++) {
            const c = side ? b : a;
            const share = side ? 1 - t : t;
            if (!c || share <= 0) continue;
            const kind = mark[c] as number;
            const wave = kind === MARK.hatch ? hatched[X - Y + H - 1]! : rippled[X]!;
            const s = kind ? strokeAt(kind, px, py, detail, wave) : 0;
            const i = c * 3;
            r += share * ((rgb[i] as number) * (1 - s) + (stroke[i] as number) * s);
            g += share * ((rgb[i + 1] as number) * (1 - s) + (stroke[i + 1] as number) * s);
            l += share * ((rgb[i + 2] as number) * (1 - s) + (stroke[i + 2] as number) * s);
          }
          out[to] = r / cover;
          out[to + 1] = g / cover;
          out[to + 2] = l / cover;
          out[to + 3] = cover * 255;
        }
    }
  return { width: W, height: h * detail, data: out };
}
