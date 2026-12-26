/**
 * The knife: the press for people, creatures and faces.
 *
 * `press` rounds every cell into its neighbours, which suits ground and walls
 * but not a figure: a sword that leans one cell in seven comes out with a kink
 * at every step, and an eye two cells wide melts into the cheek. This follows
 * the edge itself instead. The outline of each ink is walked cell by cell and
 * told apart into slopes and corners: a run of steps that keeps on one way is
 * a slope, and is cut straight through the middles of its steps, however long
 * they are; a run that turns back on itself is an end or a corner, and keeps
 * its flat with only its tips taken off. So a blade is one clean stroke, a
 * cheek is a curve, and a single lit cell stays where it was put.
 *
 * Three cuts make a print: the whole shape in the key line, everything inside
 * the line, then each ink over that. Nothing is hatched: strokes are for
 * scenery, and a figure is told from the scenery by having none.
 *
 * Pure arithmetic on arrays, so it runs in a worker as well as on the page.
 */
import { KEY_LABEL, type Inks, type Plate, type Pull } from './press';

const DX = [1, 0, -1, 0] as const;
const DY = [0, 1, 0, -1] as const;

/** How much of a corner's tip is taken off, in cells. */
const TIP = 0.5;

/** Part of a plate: the cells from (x0, y0) up to, not including, (x1, y1). */
interface Box {
  readonly x0: number;
  readonly y0: number;
  readonly x1: number;
  readonly y1: number;
}

/**
 * The outlines of the cells `inside` answers for, each a list of straight
 * runs, four numbers a run: where it starts (x, y), which way it goes (an
 * index into DX and DY) and how long it is. The shape is on a run's right.
 * Where two of its cells touch only at the corner (x, y), `joined` says
 * whether the shape goes on through it; left out, it never does.
 */
export function outlines(
  box: Box,
  inside: (x: number, y: number) => boolean,
  joined: (x: number, y: number) => boolean = () => false,
): number[][] {
  const { x0, y0, x1, y1 } = box;
  const V = x1 - x0 + 1;
  // One bit a direction for each corner of the grid: the edges still to be walked from it.
  const from = new Uint8Array(V * (y1 - y0 + 1));
  const is = (x: number, y: number) => x >= x0 && y >= y0 && x < x1 && y < y1 && inside(x, y);
  for (let y = y0; y < y1; y++)
    for (let x = x0; x < x1; x++) {
      if (!inside(x, y)) continue;
      const k = (y - y0) * V + (x - x0);
      if (!is(x, y - 1)) from[k]! |= 1;
      if (!is(x + 1, y)) from[k + 1]! |= 2;
      if (!is(x, y + 1)) from[k + V + 1]! |= 4;
      if (!is(x - 1, y)) from[k + V]! |= 8;
    }
  const out: number[][] = [];
  const step = [1, V, -1, -V];
  for (let start = 0; start < from.length; start++)
    while (from[start]) {
      const runs: number[] = [];
      let k = start;
      let d = 31 - Math.clz32(from[start]! & -from[start]!);
      do {
        from[k]! &= ~(1 << d);
        const last = runs.length - 4;
        if (last >= 0 && runs[last + 2] === d) runs[last + 3]!++;
        else runs.push(x0 + (k % V), y0 + Math.floor(k / V), d, 1);
        k += step[d]!;
        if (k === start) break;
        // Two ways on only where the shape touches itself at a corner: right keeps it apart, left goes through.
        const left = from[k]!;
        const right = (d + 1) & 3;
        const through = (d + 3) & 3;
        if (left & (1 << right) && left & (1 << through))
          d = joined(x0 + (k % V), y0 + Math.floor(k / V)) ? through : right;
        else d = [right, d, through].find((t) => left & (1 << t))!;
      } while (d !== undefined);
      // The walk may have begun in the middle of a run.
      if (runs.length > 4 && runs[2] === runs[runs.length - 2]) {
        runs[0] = runs[runs.length - 4]!;
        runs[1] = runs[runs.length - 3]!;
        runs[3]! += runs[runs.length - 1]!;
        runs.length -= 4;
      }
      out.push(runs);
    }
  return out;
}

/** An outline's runs cut to a clean edge: the points of a polygon, x then y. */
export function cutEdge(runs: readonly number[]): number[] {
  const n = runs.length / 4;
  const points: number[] = [];
  /** Whether each point is only the middle of a step, so may be left out of a straighter line. */
  const soft: boolean[] = [];
  for (let i = 0; i < n; i++) {
    const before = ((i + n - 1) % n) * 4;
    const after = ((i + 1) % n) * 4;
    const x = runs[i * 4]!;
    const y = runs[i * 4 + 1]!;
    const d = runs[i * 4 + 2]!;
    const long = runs[i * 4 + 3]!;
    const longBefore = runs[before + 3]!;
    const longAfter = runs[after + 3]!;
    const at = (t: number, middle = false) => {
      points.push(x + DX[d]! * t, y + DY[d]! * t);
      soft.push(middle);
    };
    const sloping = ((d - runs[before + 2]!) & 3) !== ((runs[after + 2]! - d) & 3);
    const tip = Math.min(TIP, long / 2);
    if (sloping) {
      // One of a run of steps. A long step beside a long step is a corner, not a slope.
      const hardBefore = long > 1 && longBefore > 1;
      const hardAfter = long > 1 && longAfter > 1;
      // A long step that ends in a corner stays straight until just short of its other end.
      const reach = long > 4 ? 2 : long / 2;
      if (!hardBefore && !hardAfter) at(long / 2, true);
      else {
        at(hardBefore ? tip : reach);
        at(hardAfter ? long - tip : long - reach);
      }
    } else {
      // An end: flat, its tips taken off, more where what comes next is a slope of single steps.
      const ease = Math.max(TIP, Math.min(long / 2 - 0.5, long / 4));
      const a = Math.min(long / 2, longBefore === 1 ? ease : TIP);
      const b = Math.min(long / 2, longAfter === 1 ? ease : TIP);
      at(a);
      if (long - b > a) at(long - b);
    }
  }
  return straightened(points, soft);
}

/** How far a slope's middles may lie off one straight stroke and still be cut as one, in cells. */
const TRUE = 0.34;

/**
 * A slope drawn in cells seldom steps evenly (one, two, one, one, two), so its
 * middles waver either side of the line that was meant. Each stretch of them
 * is cut as the fewest straight strokes that pass near enough to all.
 */
function straightened(points: readonly number[], soft: readonly boolean[]): number[] {
  const n = soft.length;
  const keep = soft.map((s) => !s);
  const first = keep.indexOf(true);
  // A small round with no corner anywhere is left as it is.
  if (first < 0) return [...points];
  const px = (i: number) => points[(i % n) * 2]!;
  const py = (i: number) => points[(i % n) * 2 + 1]!;
  const divide = (a: number, b: number): void => {
    if (b - a < 2) return;
    const dx = px(b) - px(a);
    const dy = py(b) - py(a);
    const long = Math.hypot(dx, dy);
    let worst = 0;
    let at = -1;
    for (let i = a + 1; i < b; i++) {
      const ex = px(i) - px(a);
      const ey = py(i) - py(a);
      const off = long ? Math.abs(ex * dy - ey * dx) / long : Math.hypot(ex, ey);
      if (off > worst) {
        worst = off;
        at = i;
      }
    }
    if (worst <= TRUE) return;
    keep[at % n] = true;
    divide(a, at);
    divide(at, b);
  };
  let from = first;
  for (let i = first + 1; i <= first + n; i++)
    if (!soft[i % n]) {
      divide(from, i);
      from = i;
    }
  return points.filter((_, i) => keep[i >> 1]);
}

/** How much of each dot some shapes cover: areas are added edge by edge, then read off along the rows. */
class Cover {
  readonly a: Float32Array;
  readonly w: number;
  readonly h: number;
  constructor(w: number, h: number) {
    this.w = w;
    this.h = h;
    this.a = new Float32Array((w + 1) * h);
  }

  /** Adds a polygon given in cells, at `detail` dots a cell, its corner at (x0, y0). */
  add(points: readonly number[], detail: number, x0: number, y0: number): void {
    const n = points.length;
    for (let i = 0; i < n; i += 2) {
      let ax = (points[i]! - x0) * detail;
      let ay = (points[i + 1]! - y0) * detail;
      let bx = (points[(i + 2) % n]! - x0) * detail;
      let by = (points[(i + 3) % n]! - y0) * detail;
      if (ay === by) continue;
      let sign = 1;
      if (ay > by) {
        [ax, ay, bx, by] = [bx, by, ax, ay];
        sign = -1;
      }
      const slope = (bx - ax) / (by - ay);
      let x = ax;
      for (let y = Math.floor(ay); y < by; y++) {
        const tall = Math.min(y + 1, by) - Math.max(y, ay);
        const next = x + slope * tall;
        this.row(y, x, next, tall * sign);
        x = next;
      }
    }
  }

  /** One edge's share of one row of dots, going from `p` to `q` over a height of `tall`. */
  private row(y: number, p: number, q: number, tall: number): void {
    const { a } = this;
    const at = y * (this.w + 1);
    const left = Math.min(p, q);
    const right = Math.max(p, q);
    const first = Math.floor(left);
    const last = Math.ceil(right);
    if (last <= first + 1) {
      const mid = (p + q) / 2 - first;
      a[at + first]! += tall * (1 - mid);
      a[at + first + 1]! += tall * mid;
      return;
    }
    // Crosses several dots: each takes what lies to the right of the edge within it.
    const per = 1 / (right - left);
    let done = 0;
    for (let c = first; c < last; c++) {
      const from = Math.max(left, c);
      const to = Math.min(right, c + 1);
      // The share of the edge gone by before this dot, and the part of this dot right of it.
      const share = (to - from) * per;
      const covered = done + share * (c + 1 - (from + to) / 2);
      a[at + c]! += tall * (covered - done);
      done += share;
      if (c + 1 <= this.w) a[at + c + 1]! += tall * (done - covered);
    }
  }

  /** 0 to 1 a dot. */
  read(): Float32Array {
    const { a, w, h } = this;
    const out = new Float32Array(w * h);
    for (let y = 0; y < h; y++) {
      let sum = 0;
      for (let x = 0; x < w; x++) {
        sum += a[y * (w + 1) + x]!;
        const c = sum < 0 ? -sum : sum;
        out[y * w + x] = c > 1 ? 1 : c < 1e-4 ? 0 : c;
      }
    }
    return out;
  }
}

function covered(
  box: Box,
  detail: number,
  inside: (x: number, y: number) => boolean,
  joined?: (x: number, y: number) => boolean,
) {
  const cover = new Cover((box.x1 - box.x0) * detail, (box.y1 - box.y0) * detail);
  for (const runs of outlines(box, inside, joined))
    cover.add(cutEdge(runs), detail, box.x0, box.y0);
  return cover.read();
}

/** Prints a figure at `detail` dots a cell. The plate has nothing past its edges. */
export function pressCut(plate: Plate, inks: Inks, detail: number): Pull {
  if (!Number.isInteger(detail) || detail < 1) {
    throw new Error(`A print is pulled at a whole number of dots a cell, not ${detail}.`);
  }
  const { w, h, d } = plate;
  const { rgb } = inks;
  const W = w * detail;
  const H = h * detail;
  const data = new Uint8ClampedArray(W * H * 4);
  const whole: Box = { x0: 0, y0: 0, x1: w, y1: h };
  const cell = (x: number, y: number): number => d[y * w + x] as number;

  /**
   * Whether one ink goes on through a corner it only touches itself at: yes if
   * it is the thinner of the two that cross there, as a line is on its ground,
   * so a slanting blade's lit edge is a stroke and not a row of beads.
   */
  const thinner =
    (inside: (x: number, y: number) => boolean) =>
    (x: number, y: number): boolean => {
      let mine = 0;
      let all = 0;
      for (let j = Math.max(0, y - 2); j < Math.min(h, y + 2); j++)
        for (let i = Math.max(0, x - 2); i < Math.min(w, x + 2); i++) {
          all++;
          if (inside(i, j)) mine++;
        }
      return mine * 2 < all;
    };

  // The whole shape, in the key line's ink.
  const shape = covered(whole, detail, (x, y) => cell(x, y) !== 0);
  const colour = new Float32Array(W * H * 3);
  for (let i = 0; i < W * H; i++) {
    if (!shape[i]) continue;
    data[i * 4 + 3] = shape[i]! * 255;
    for (let c = 0; c < 3; c++) colour[i * 3 + c] = rgb[KEY_LABEL * 3 + c]!;
  }
  const lay = (i: number, label: number, share: number) => {
    for (let c = 0; c < 3; c++) {
      colour[i * 3 + c]! += (rgb[label * 3 + c]! - colour[i * 3 + c]!) * share;
    }
  };

  // Everything inside the line, each dot in the nearest ink, so no line shows between two inks.
  const isInk = (x: number, y: number): boolean => cell(x, y) > KEY_LABEL;
  const within = covered(whole, detail, isInk, thinner(isInk));
  for (let Y = 0; Y < H; Y++)
    for (let X = 0; X < W; X++) {
      const share = within[Y * W + X]!;
      if (!share) continue;
      const fx = (X + 0.5) / detail;
      const fy = (Y + 0.5) / detail;
      const x = Math.floor(fx);
      const y = Math.floor(fy);
      let label = cell(x, y);
      if (label <= KEY_LABEL) {
        let near = 9;
        for (let j = Math.max(0, y - 1); j <= Math.min(h - 1, y + 1); j++)
          for (let i = Math.max(0, x - 1); i <= Math.min(w - 1, x + 1); i++) {
            const c = cell(i, j);
            const far = (i + 0.5 - fx) ** 2 + (j + 0.5 - fy) ** 2;
            if (c > KEY_LABEL && far < near) {
              near = far;
              label = c;
            }
          }
        if (label <= KEY_LABEL) continue;
      }
      lay(Y * W + X, label, share);
    }

  // Then each ink, cut to its own edge.
  const boxes = new Map<number, { x0: number; y0: number; x1: number; y1: number }>();
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const c = cell(x, y);
      if (c <= KEY_LABEL) continue;
      const b = boxes.get(c);
      if (!b) boxes.set(c, { x0: x, y0: y, x1: x + 1, y1: y + 1 });
      else {
        b.x0 = Math.min(b.x0, x);
        b.x1 = Math.max(b.x1, x + 1);
        b.y1 = y + 1;
      }
    }
  for (const [label, box] of boxes) {
    const isThis = (x: number, y: number): boolean => cell(x, y) === label;
    const cover = covered(box, detail, isThis, thinner(isThis));
    const bw = (box.x1 - box.x0) * detail;
    for (let i = 0; i < cover.length; i++) {
      if (!cover[i]) continue;
      const X = box.x0 * detail + (i % bw);
      const Y = box.y0 * detail + Math.floor(i / bw);
      lay(Y * W + X, label, cover[i]!);
    }
  }
  for (let i = 0; i < W * H; i++) for (let c = 0; c < 3; c++) data[i * 4 + c] = colour[i * 3 + c]!;
  return { width: W, height: H, data };
}
