/**
 * What goes in the house (S18), each drawn to scale beside a 64-pixel person
 * on a grid of its own, outlined in its own darkest tones and stood in its
 * box from plan.ts with its shadow on the wall behind it. Lit from the upper
 * left like the town; the fire adds its own glow.
 */
import type { Glow } from '../raster';
import {
  at,
  box,
  cell,
  dim,
  hash,
  oval,
  outlined,
  put,
  segment,
  solid,
  stamp,
  tgrid,
  type TGrid,
} from '../town2/cells';
import { anvil, barrel, crate } from '../town2/props';
import type { Mat } from '../town2/ramps';
import { clamp, cyl, fbm } from '../town2/texture';
import { ashlar, beamH, beamV } from '../town2/walls';
import { FIRE2, FURNISHING2, STARS2, type Box2 } from './plan';

const C = cell;

/** Darkens what is behind a piece a little down and to the right of it. */
function cast(g: TGrid, s: TGrid, x: number, y: number, reach: number): void {
  for (let n = reach; n >= 1; n--)
    for (let j = 0; j < s.h; j++)
      for (let i = 0; i < s.w; i++) {
        if (!s.d[j * s.w + i]) continue;
        // Only the shadow's own new edge, so nothing is darkened twice.
        const px = x + i + n;
        const py = y + j + n;
        const li = i + 1;
        const lj = j + 1;
        const inside = li < s.w && lj < s.h && s.d[lj * s.w + li];
        if (!inside) dim(g, px, py, n === 1 ? 2 : 1);
      }
}

/** Stands a drawing, outlined, with its top-left at (x, y) and its shadow behind it. */
export function stand(g: TGrid, drawing: TGrid, x: number, y: number, reach = 2): void {
  const s = outlined(drawing);
  if (reach > 0) cast(g, s, x, y, reach);
  stamp(g, s, x, y);
}

/** Draws a piece in its own box (less the outline's pixel each side) and stands it there. */
function piece(g: TGrid, b: Box2, draw: (l: TGrid) => void, reach = 2): void {
  const l = tgrid(b.w - 2, b.h - 2);
  draw(l);
  stand(g, l, b.x, b.y, reach);
}

const where = (id: string): Box2 => FURNISHING2[id]!;

/** A flat board or panel: lit on its top and left edges, shadowed on the others. */
function board(l: TGrid, x: number, y: number, w: number, h: number, mat: Mat, base = 2, k = 0) {
  for (let j = 0; j < h; j++)
    for (let i = 0; i < w; i++) {
      let t = base;
      if (j === 0 || i === 0) t = base - 1;
      if (j === h - 1 || i === w - 1) t = base + 2;
      else if (hash(Math.floor((x + i + hash(y + j, k) * 30) / 8), y + j, k) < 0.2) t += 1;
      put(l, x + i, y + j, C(mat, clamp(t, 0, 5)));
    }
}

/** Something round and glazed or cast: a pot, a jar, a bowl, `w` by `h` at (x, y). */
function pot(l: TGrid, x: number, y: number, w: number, h: number, mat: Mat, base = 2): void {
  for (let j = 0; j < h; j++) {
    const v = h > 1 ? j / (h - 1) : 0;
    const half = (w / 2) * (0.78 + 0.22 * Math.sin(Math.PI * Math.min(1, v * 0.9 + 0.1)));
    for (let i = 0; i < w; i++) {
      const nx = (i + 0.5 - w / 2) / half;
      if (Math.abs(nx) > 1) continue;
      put(l, x + i, y + j, C(mat, clamp(cyl(nx, base, 1.4) + (j === h - 1 ? 1 : 0), 0, 5)));
    }
  }
  for (let i = 1; i < w - 1; i++) put(l, x + i, y, C(mat, Math.max(0, base - 1)));
}

/** A plate on its edge, facing out. */
function plate(l: TGrid, cx: number, cy: number, r: number, mat: Mat): void {
  oval(l, cx, cy, r, r, C(mat, 3));
  oval(l, cx - 0.4, cy - 0.4, r - 0.8, r - 0.8, C(mat, 1));
  oval(l, cx, cy, r - 2, r - 2, C(mat, 2));
}

// ------------------------------------------------------------------ the hall

/** The hearth: a stone breast with an oak mantel; swept and empty until its fire is stamped on. */
function hearth(g: TGrid, lit: boolean, fireback: boolean): Glow[] {
  const b = where('hearth');
  // The chimney breast behind, up to the ceiling.
  ashlar(g, { x: b.x + 6, y: 157, w: b.w - 12, h: b.y - 157 + 4 }, 81, 11, 'limewash');
  for (let y = 157; y < b.y; y++) {
    dim(g, b.x + b.w - 6, y, 2);
    dim(g, b.x + b.w - 5, y, 1);
  }
  for (let x = b.x + 6; x < b.x + b.w - 6; x++)
    for (let j = 0; j < 8; j++) dim(g, x, 157 + j, j < 4 ? 2 : 1);
  piece(g, b, (l) => {
    ashlar(l, { x: 3, y: 10, w: l.w - 6, h: l.h - 14 }, 83, 10);
    // The opening: an arch, sooty inside.
    const ox = FIRE2.x - b.x - 1 - 4;
    const ow = FIRE2.w + 8;
    const top = 26;
    for (let y = top; y < l.h - 4; y++)
      for (let x = ox; x < ox + ow; x++) {
        const nx = (x + 0.5 - ox - ow / 2) / (ow / 2);
        if (y < top + (1 - Math.sqrt(Math.max(0, 1 - nx * nx))) * 12) continue;
        const brick = (y % 5 === 4 || (x + (Math.floor(y / 5) % 2) * 5) % 10 === 0) && !lit;
        const deep = Math.abs(nx) > 0.82 || y < top + 8 ? 3 : 1;
        put(l, x, y, brick ? C('rock', 5) : C('shade', deep));
      }
    // Voussoirs: a ring of cut stones round the arch.
    for (let a = 0; a <= 60; a++) {
      const th = Math.PI - (a / 60) * Math.PI;
      for (let d = 0; d < 6; d++) {
        const x = ox + ow / 2 + Math.cos(th) * (ow / 2 + d);
        const y = top + 12 - Math.sin(th) * (12 + d);
        put(l, x, y, C('stone', a % 10 === 0 ? 5 : d === 0 ? 4 : d === 5 ? 1 : 2));
      }
    }
    if (fireback) {
      // Cast iron at the back of the fire: a ship in relief.
      const fx = ox + 8;
      const fy = top + 7;
      board(l, fx, fy, ow - 16, 25, 'saltiron', 4);
      const sx = fx + (ow - 16) / 2;
      segment(l, sx, fy + 3, sx, fy + 15, C('saltiron', 3));
      for (let j = 0; j < 9; j++)
        for (let i = 0; i <= j * 0.7; i++) {
          put(l, sx + 1 + i, fy + 4 + j, C('saltiron', 2));
          put(l, sx - 1 - i * 0.7, fy + 5 + j, C('saltiron', 3));
        }
      for (let i = -8; i <= 8; i++) put(l, sx + i, fy + 16, C('saltiron', 2));
      for (let i = -6; i <= 6; i++) put(l, sx + i, fy + 17, C('saltiron', 3));
    }
    // The mantel shelf, and the hearthstone.
    beamH(l, 0, 2, l.w, 8, 84);
    for (let i = 0; i < l.w; i++) dim(l, i, 10, 2);
    for (let i = 3; i < l.w - 3; i++) dim(l, i, 11, 1);
    for (let j = 0; j < 5; j++)
      for (let i = 0; i < l.w; i++)
        put(l, i, l.h - 5 + j, C('stone', j === 0 ? 1 : j === 4 ? 5 : i % 22 === 0 ? 4 : 2));
  });
  if (!lit) return [];
  // On the mantel: a candle at each end, a jug, a clock that is nearly right.
  const m0 = b.y + 1;
  const things = tgrid(b.w - 8, 16);
  for (const cx of [4, things.w - 7]) {
    for (let j = 0; j < 8; j++)
      for (let i = 0; i < 3; i++)
        put(things, cx + i, 6 + j, C('linen', i === 0 ? 0 : i === 2 ? 3 : 1));
    put(things, cx + 1, 4, C('fire', 2));
    put(things, cx + 1, 3, C('fire', 1));
    put(things, cx + 1, 5, C('fire', 3));
    box(things, cx - 1, 14, 5, 2, C('bronze', 2));
  }
  pot(things, 15, 5, 9, 11, 'blue');
  segment(things, 24, 8, 25, 12, C('blue', 3));
  pot(things, things.w - 24, 8, 7, 8, 'tile');
  stand(g, things, b.x + 3, m0 - 16, 1);
  const fx = FIRE2.x + FIRE2.w / 2;
  const fy = FIRE2.y + FIRE2.h * 0.7;
  return [
    { x: fx, y: fy, radius: fireback ? 128 : 104, strength: 0.42 },
    { x: fx, y: fy, radius: fireback ? 74 : 58, strength: 0.26, always: true },
    { x: b.x + 9, y: m0 - 11, radius: 20, strength: 0.3 },
    { x: b.x + b.w - 10, y: m0 - 11, radius: 20, strength: 0.3 },
  ];
}

/** The fire, a frame at a time: logs on two dogs, and flames that lick and part. */
export function fire(frame: number): TGrid {
  const g = tgrid(FIRE2.w, FIRE2.h);
  const base = FIRE2.h - 5;
  // Embers and ash under the logs.
  for (let x = 3; x < FIRE2.w - 3; x++)
    for (let j = 0; j < 3; j++)
      put(
        g,
        x,
        base + 1 + j,
        hash(x, j, frame) < 0.45 ? C('fire', 4 + (j > 1 ? 1 : 0)) : C('shade', 1),
      );
  // Tongues: each a leaf shape that leans and stretches with the frame.
  const tongues = [
    { x: 8, h: 14, w: 5 },
    { x: 13, h: 21, w: 6 },
    { x: 19, h: 24, w: 7 },
    { x: 24, h: 15, w: 5 },
  ];
  tongues.forEach((t, n) => {
    const sway = Math.sin((frame / 4) * Math.PI * 2 + n * 1.9);
    const high = t.h + Math.round(sway * 3);
    for (let j = 0; j < high; j++) {
      const v = j / high;
      const half = (t.w / 2) * Math.sqrt(Math.max(0, 1 - v)) * (0.75 + 0.5 * Math.sin(v * 3 + 0.6));
      const lean = sway * v * v * 3 + Math.sin(v * 5 + frame * 1.6 + n) * v;
      for (let i = -Math.ceil(half); i <= Math.ceil(half); i++) {
        const d = Math.abs(i) / (half + 0.4);
        if (d > 1) continue;
        const heat = (1 - d) * (1 - v * 0.75);
        const s = heat > 0.62 ? 1 : heat > 0.42 ? 2 : heat > 0.22 ? 3 : 4;
        const px = t.x + lean + i;
        const now = at(g, Math.round(px), base - j);
        const c = C('fire', s);
        if (!now || (now & 7) > s) put(g, px, base - j, c);
      }
    }
  });
  // A spark or two.
  for (let n = 0; n < 3; n++) {
    const y = 2 + ((n * 7 + (4 - frame) * 5) % 16);
    put(g, 8 + Math.floor(hash(n, frame, 4) * 16), y, C('fire', 2));
  }
  // The logs, over the flames' feet.
  for (let x = 3; x < FIRE2.w - 3; x++)
    for (let j = 0; j < 5; j++) {
      const glow = hash(Math.floor(x / 2), j, frame + 2) < 0.24;
      put(
        g,
        x,
        base - 3 + j,
        glow && j > 0 ? C('fire', 4) : C('bark', j === 0 ? 3 : j === 4 ? 6 : 5),
      );
    }
  for (const x of [3, FIRE2.w - 6]) {
    oval(g, x + 1.5, base - 0.5, 2.4, 2.4, C('bark', 4));
    put(g, x + 1, base - 1, C('fire', 4));
  }
  return g;
}

/** A dresser: plates above, pots and a work top below, a ham, a string of onions, a ladle or three. */
function kitchen(g: TGrid): void {
  const b = where('kitchen');
  piece(g, b, (l) => {
    const top = 38;
    // The back and its shelves.
    for (let y = 4; y < top; y++)
      for (let x = 2; x < l.w - 2; x++) put(l, x, y, C('willow', x % 9 === 0 ? 5 : 4));
    for (const x of [0, l.w - 4]) beamV(l, x, 2, 4, top - 2, 91 + x, undefined, 'willow');
    board(l, 0, 0, l.w, 5, 'willow', 2, 92);
    for (const y of [20, top - 1]) {
      board(l, 2, y, l.w - 4, 3, 'willow', 2, 93);
      for (let x = 3; x < l.w - 3; x++) dim(l, x, y + 3, 1);
    }
    for (let n = 0; n < 5; n++) plate(l, 10 + n * 12, 13.5, 5.6, n % 2 ? 'blue' : 'plaster');
    pot(l, 6, 27, 9, 10, 'tile');
    pot(l, 17, 29, 7, 8, 'ochre');
    pot(l, 27, 26, 10, 11, 'blue');
    pot(l, 40, 30, 8, 7, 'moss');
    pot(l, 51, 27, 9, 10, 'tile');
    // The work top, thick and scrubbed pale, with a loaf, a knife and a fish on it.
    board(l, 0, top + 6, l.w, 5, 'pinewood', 1, 94);
    for (let j = 0; j < 6; j++)
      for (let i = 0; i < 16; i++) {
        const nx = (i + 0.5 - 8) / 8;
        if (nx * nx + ((j - 5.5) / 6) ** 2 > 1) continue;
        put(l, 42 + i, top + j, C('ochre', i % 5 === 2 && j < 4 ? 1 : j < 2 ? 2 : 4));
      }
    segment(l, 10, top + 5, 22, top + 5, C('silver', 1));
    segment(l, 5, top + 5, 9, top + 5, C('wood', 4));
    for (let i = 0; i < 12; i++) {
      const half = Math.round(2.4 * Math.sin((i / 12) * Math.PI) + 0.4);
      for (let j = -half; j <= half; j++)
        put(l, 26 + i, top + 3 + j, C('silver', j < 0 ? 2 : j === 0 ? 1 : 4));
    }
    put(l, 28, top + 2, C('shade', 3));
    segment(l, 38, top + 1, 40, top, C('silver', 3));
    segment(l, 38, top + 4, 40, top + 5, C('silver', 4));
    // Cupboard doors below.
    for (let y = top + 11; y < l.h; y++)
      for (let x = 1; x < l.w - 1; x++) put(l, x, y, C('willow', 4));
    const dw = Math.floor((l.w - 6) / 3);
    for (let n = 0; n < 3; n++) {
      const x = 2 + n * (dw + 1);
      board(l, x, top + 13, dw, l.h - top - 16, 'willow', 2, 95 + n);
      board(l, x + 3, top + 16, dw - 6, l.h - top - 22, 'willow', 3, 97 + n);
      oval(l, x + (n === 0 ? dw - 2 : 2), top + 22, 1.4, 1.4, C('iron', 1));
    }
    box(l, 1, l.h - 3, l.w - 2, 3, C('willow', 5));
  });
  // Ladles on hooks under the lower shelf would hide the pots: they hang at the side instead.
  const hang = tgrid(9, 34);
  segment(hang, 4, 0, 4, 6, C('linen', 3));
  for (let n = 0; n < 6; n++) {
    const y = 8 + n * 4;
    const x = n % 2 ? 5.4 : 3.2;
    oval(hang, x, y, 2.7, 2.6, C(n % 3 ? 'ochre' : 'plum', 2));
    put(hang, Math.round(x) - 1, y - 1, C(n % 3 ? 'ochre' : 'plum', 0));
  }
  stand(g, hang, b.x + b.w - 1, b.y + 2, 1);
}

/** An oak table in front of its two stools, with a mug, a candle and a map half unrolled. */
function table(g: TGrid): void {
  const b = where('table');
  const stool = (x: number) => {
    const s = tgrid(20, 21);
    board(s, 0, 0, 20, 4, 'wood', 2, 101);
    for (const [lx, d] of [
      [2, -1],
      [15, 1],
    ] as const)
      for (let j = 4; j < 21; j++)
        for (let i = 0; i < 3; i++)
          put(
            s,
            lx + i + Math.round((d * (j - 4)) / 12),
            j,
            C('wood', i === 0 ? 2 : i === 2 ? 5 : 3),
          );
    for (let i = 4; i < 16; i++) put(s, i, 13, C('wood', 4));
    stand(g, s, x, b.y + 21, 1);
  };
  piece(g, b, (l) => {
    // The top, seen a little from above, then its edge and legs.
    for (let j = 0; j < 9; j++)
      for (let i = 0; i < l.w; i++) {
        const ins = Math.round((8 - j) * 0.7);
        if (i < ins || i >= l.w - ins) continue;
        const grain = hash(Math.floor((i + hash(j, 3) * 40) / 10), j, 102) < 0.24;
        put(l, i, 9 + j, C('wood', j === 0 ? 1 : grain ? 3 : j % 4 === 3 ? 3 : 2));
      }
    board(l, 0, 17, l.w, 5, 'wood', 3, 103);
    for (let i = 5; i < l.w - 5; i++) dim(l, i, 22, 0);
    for (const x of [4, l.w - 10])
      for (let j = 22; j < l.h; j++)
        for (let i = 0; i < 6; i++)
          put(l, x + i, j, C('wood', clamp(cyl((i - 2.5) / 3, 3, 1.3) + (j < 25 ? 1 : 0), 1, 5)));
    for (let i = 10; i < l.w - 10; i++) {
      put(l, i, 31, C('wood', 2));
      put(l, i, 32, C('wood', 4));
      put(l, i, 33, C('wood', 5));
    }
    // A map, curling at its ends; a mug; a candle in a dish.
    for (let j = 0; j < 6; j++)
      for (let i = 0; i < 26; i++)
        put(l, 22 + i - Math.floor(j / 2), 10 + j, C('parchment', i < 2 || i > 23 ? 1 : 2));
    segment(l, 26, 13, 31, 12, C('ink', 3));
    segment(l, 31, 12, 36, 14, C('ink', 3));
    put(l, 40, 12, C('crimson', 2));
    put(l, 41, 13, C('crimson', 2));
    put(l, 41, 12, C('crimson', 1));
    pot(l, 55, 5, 8, 10, 'umber');
    for (let j = 7; j < 13; j++) put(l, 64, j, C('umber', 3));
    put(l, 63, 7, C('umber', 3));
    put(l, 63, 12, C('umber', 3));
    for (let j = 3; j < 11; j++)
      for (let i = 0; i < 3; i++) put(l, 12 + i, j, C('linen', i === 0 ? 0 : i === 2 ? 3 : 1));
    put(l, 13, 1, C('fire', 1));
    put(l, 13, 2, C('fire', 3));
    box(l, 10, 11, 7, 2, C('bronze', 2));
  });
  stool(b.x + 12);
  stool(b.x + 48);
}

/** Three pegs' worth of boards, for blades and bows: an oak back with iron hooks. */
function weaponRack(g: TGrid): void {
  piece(g, where('weapon_rack'), (l) => {
    board(l, 0, 0, l.w, 6, 'wood', 2, 111);
    board(l, 0, l.h - 6, l.w, 6, 'wood', 2, 112);
    for (let y = 6; y < l.h - 6; y++)
      for (let x = 2; x < l.w - 2; x++)
        put(l, x, y, C('wood', x % 9 === 0 ? 6 : hash(Math.floor(x / 9), 1, 3) < 0.5 ? 5 : 4));
    for (let n = 0; n < 3; n++)
      for (const s of [-1, 1]) {
        const x = 13 + n * 27 + s * 7 + 1;
        for (let j = 0; j < 4; j++) put(l, x, 3 + j, C('iron', j === 0 ? 0 : 2));
        put(l, x + 1, 6, C('iron', 1));
      }
  });
}

/** Three plaques in a row on the wall, bare until something is hung on them. */
function trophyWall(g: TGrid): void {
  piece(g, where('trophy_wall'), (l) => {
    for (let n = 0; n < 3; n++) {
      const cx = 14 + n * 27;
      for (let y = 0; y < l.h; y++)
        for (let x = -12; x <= 12; x++) {
          const v = y / (l.h - 1);
          const half =
            v < 0.12
              ? 11
              : v < 0.62
                ? 12
                : 12 * Math.sqrt(Math.max(0, 1 - ((v - 0.62) / 0.42) ** 2));
          if (Math.abs(x) > half) continue;
          const rim = Math.abs(x) > half - 2.2 || y < 2 || (v > 0.62 && Math.abs(x) > half - 3);
          put(
            l,
            cx + x,
            y,
            C(
              'wood',
              rim ? (x < 0 || y < 2 ? 1 : 4) : hash(cx + x, Math.floor(y / 5), 9) < 0.2 ? 4 : 3,
            ),
          );
        }
      box(l, cx - 4, l.h - 7, 9, 3, C('gold', 2));
      put(l, cx - 4, l.h - 7, C('gold', 0));
    }
  });
}

/** A dark cloth in a gilt frame, with a pinhole for every star there is to earn. */
function starChart(g: TGrid, stars: number): void {
  const b = where('star_chart');
  piece(g, b, (l) => {
    for (let y = 0; y < l.h; y++)
      for (let x = 0; x < l.w; x++) {
        const e = Math.min(x, y, l.w - 1 - x, l.h - 1 - y);
        if (e < 3) put(l, x, y, C('gold', e === 0 ? (x < y ? 1 : 2) : e === 1 ? 3 : 5));
        else put(l, x, y, C('midnight', fbm(x, y, 13, 6) > 0.55 ? 4 : 5));
      }
  });
  for (let n = 0; n < STARS2.across * STARS2.down; n++) {
    // Placed a pixel off their rows, so a full chart reads as sky, not a grid.
    const row = Math.floor(n / STARS2.across);
    const col = n % STARS2.across;
    const x = STARS2.x + Math.round(col * STARS2.step) + Math.floor(hash(col, row, 5) * 3) - 1;
    const y = STARS2.y + row * STARS2.rowStep + Math.floor(hash(row, col, 6) * 3) - 1;
    if (n >= stars) {
      put(g, x, y, C('midnight', 3));
      continue;
    }
    const big = n % 7 === 3;
    put(g, x, y, C('gold', 0));
    for (const [i, j] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ] as const)
      put(g, x + i, y + j, C('gold', big ? 1 : 3));
  }
}

/** Gold arms, drops of sea glass, and amber where the candles stand. */
function chandelier(g: TGrid): Glow[] {
  const b = where('chandelier');
  piece(
    g,
    b,
    (l) => {
      const cx = Math.floor(l.w / 2);
      for (let y = 0; y < 14; y++) put(l, cx, y, C('gold', y % 3 === 0 ? 1 : 3));
      pot(l, cx - 3, 12, 7, 12, 'gold', 2);
      for (const s of [-1, 1]) {
        for (const [reach, low] of [
          [27, 0],
          [15, 3],
        ] as const) {
          for (let i = 0; i <= reach; i++) {
            const v = i / reach;
            const y = 21 + low + Math.sin(v * Math.PI) * 5 - v * 3;
            put(l, cx + s * i, y, C('gold', 1));
            put(l, cx + s * i, y + 1, C('gold', 3));
          }
          const x = cx + s * reach;
          const y = 17 + low;
          box(l, x - 2, y + 1, 5, 2, C('gold', 1));
          put(l, x + 2, y + 2, C('gold', 4));
          for (let j = 1; j < 6; j++) {
            put(l, x, y + 1 - j, C('linen', 1));
            put(l, x + 1, y + 1 - j, C('linen', 3));
          }
          put(l, x, y - 5, C('fire', 2));
          put(l, x, y - 6, C('fire', 1));
          put(l, x, y - 7, C('fire', 3));
          for (let j = 0; j < 7; j++)
            put(l, x, y + 4 + j, C(j % 3 === 2 ? 'gold' : 'teal', j < 5 ? 0 : 1));
          put(l, x - 1, y + 9, C('teal', 1));
          put(l, x + 1, y + 9, C('teal', 2));
        }
      }
      for (let i = -24; i <= 24; i += 4) {
        const y = 27 + Math.round((1 - (i / 24) ** 2) * 7);
        put(l, cx + i, y, C('sea', 0));
        put(l, cx + i, y + 1, C('teal', 1));
        put(l, cx + i, y + 2, C(i % 8 ? 'teal' : 'ochre', 2));
        if (i % 8 === 0) put(l, cx + i, y + 3, C('ochre', 1));
      }
      oval(l, cx + 0.5, 36.5, 2.4, 2.8, C('ochre', 2));
      put(l, cx - 1, 35, C('ochre', 0));
    },
    0,
  );
  const cx = b.x + b.w / 2;
  return [
    { x: cx, y: b.y + 16, radius: 86, strength: 0.3 },
    { x: cx, y: b.y + 14, radius: 26, strength: 0.1, always: true },
  ];
}

/** A rag rug lying on the boards, seen from low down: bands of old shirts, fringed. */
function rug(g: TGrid): void {
  const b = where('rug');
  const bands: readonly Mat[] = ['crimson', 'linen', 'blue', 'ochre', 'madder', 'cream', 'teal'];
  for (let j = 0; j < b.h; j++)
    for (let i = 0; i < b.w; i++) {
      const ins = Math.round((b.h - 1 - j) * 0.6);
      if (i < ins || i >= b.w - ins) continue;
      const fringe = i < ins + 3 || i >= b.w - ins - 3;
      if (fringe && (j % 2 === 0 || j === 0)) continue;
      const band = bands[Math.floor((i + (b.h - j) * 0.6) / 11) % bands.length]!;
      let t = 2 + ((i + j) % 3 === 0 ? 1 : 0);
      if (j === 0) t = 4;
      if (j === b.h - 1) t = 5;
      put(g, b.x + i, b.y + j, C(fringe ? 'linen' : band, t));
    }
  for (let i = 1; i < b.w; i++) dim(g, b.x + i, b.y + b.h, 1);
}

// ------------------------------------------------------------------ the loft

/** A sea chest under the eaves, with a blanket on it: what comes with the loft. */
function chest(g: TGrid): void {
  piece(g, where('loft'), (l) => {
    const lid = 12;
    for (let j = 0; j < lid; j++)
      for (let i = 0; i < l.w; i++) {
        const round = j < 3 ? 3 - j : 0;
        if (i < round || i >= l.w - round) continue;
        put(l, i, 6 + j, C('wood', j === 0 ? 1 : j === lid - 1 ? 5 : j < 5 ? 2 : 3));
      }
    board(l, 0, 6 + lid, l.w, l.h - lid - 6, 'wood', 3, 121);
    for (const x of [4, l.w - 8])
      for (let y = 7; y < l.h; y++)
        for (let i = 0; i < 4; i++) put(l, x + i, y, C('iron', i === 0 ? 1 : i === 3 ? 4 : 2));
    box(l, l.w / 2 - 3, 16, 7, 6, C('bronze', 2));
    put(l, l.w / 2, 19, C('shade', 3));
    for (let j = 0; j < 7; j++)
      for (let i = 6; i < 27; i++)
        put(l, i, 1 + j, C(i % 6 < 3 ? 'madder' : 'cream', j === 0 ? 1 : j === 6 ? 4 : 2));
  });
}

/** Eight shelves behind glass, drawers under them, and a carved top. */
function cabinet(g: TGrid): void {
  piece(g, where('cabinet'), (l) => {
    // The cornice, then the carcase.
    for (let j = 0; j < 7; j++)
      for (let i = j < 3 ? 0 : 2; i < l.w - (j < 3 ? 0 : 2); i++)
        put(l, i, j, C('chestnut', j === 0 ? 1 : j === 2 ? 4 : j === 6 ? 5 : i % 6 === 0 ? 4 : 2));
    board(l, 1, 7, l.w - 2, l.h - 9, 'chestnut', 3, 131);
    for (let row = 0; row < 2; row++)
      for (let col = 0; col < 4; col++) {
        const x = 3 + col * 25;
        const y = 8 + row * 28;
        for (let j = 0; j < 26; j++)
          for (let i = 0; i < 23; i++) {
            let t = 4;
            if (j < 3) t = 5;
            if (i < 2) t = 5;
            put(l, x + i, y + j, C('indigo', t));
          }
        // The shelf's lit lip.
        for (let i = 0; i < 23; i++) {
          put(l, x + i, y + 25, C('chestnut', 1));
          put(l, x + i, y + 26, C('chestnut', 4));
        }
      }
    // Drawers with brass pulls.
    const y = 64;
    const dw = Math.floor((l.w - 8) / 3);
    for (let n = 0; n < 3; n++) {
      const x = 3 + n * (dw + 1);
      board(l, x, y + 1, dw, 18, 'chestnut', 2, 133 + n);
      for (let i = -3; i <= 3; i++)
        put(l, x + dw / 2 + i, y + 10 + (Math.abs(i) < 3 ? 1 : 0), C('gold', 2));
    }
    // Feet.
    box(l, 0, l.h - 3, l.w, 3, C('chestnut', 4));
    box(l, 8, l.h - 2, l.w - 16, 2, 0);
  });
  // The glass: a slanting shine across each door, over whatever stands inside.
}

/** The glass doors' shine, laid over what is on the shelves. */
export function cabinetShine(g: TGrid): void {
  const b = where('cabinet');
  for (let row = 0; row < 2; row++)
    for (let col = 0; col < 4; col++) {
      const x = b.x + 4 + col * 25;
      const y = b.y + 9 + row * 28;
      for (let j = 1; j < 9; j++) {
        put(g, x + 21 - j, y + j, C('pane', 1));
        if (j < 6) put(g, x + 18 - j, y + j, C('pane', 2));
      }
    }
}

/** The wooden fellow's foot: a turned base with a post. He is drawn by figure.ts, dressed. */
function standBase(g: TGrid): void {
  const b = where('armour_stand');
  const l = tgrid(36, 7);
  for (let j = 0; j < 7; j++)
    for (let i = 0; i < 36; i++) {
      const nx = (i + 0.5 - 18) / 18;
      const ny = (j - 3) / 3.5;
      if (nx * nx + ny * ny > 1) continue;
      put(l, i, j, C('wood', clamp(cyl(nx, 2.4, 1.3) + (j > 3 ? 1.4 : 0), 1, 5)));
    }
  stand(g, l, b.x + b.w / 2 - 19, b.y + b.h - 10, 1);
}

/** A bed under the eaves: a bolster like a cloud, a patchwork quilt, turned posts. */
function bed(g: TGrid): void {
  piece(g, where('bed'), (l) => {
    const foot = 8;
    const y0 = 18;
    // Mattress and quilt, with the bolster at the high end on the right.
    for (let y = y0; y < l.h - 8; y++)
      for (let x = 5; x < l.w - 5; x++) {
        const sag = Math.round(Math.sin(((x - 5) / (l.w - 10)) * Math.PI) * 2);
        if (y < y0 + sag - 1) continue;
        const px = Math.floor((x - 5) / 9);
        const py = Math.floor((y - y0 - sag) / 8);
        const mats: readonly Mat[] = ['crimson', 'cream', 'blue', 'ochre', 'teal', 'madder'];
        const mat = mats[(px * 2 + py * 3 + Math.floor(hash(px, py, 4) * 2)) % mats.length]!;
        const seam = (x - 5) % 9 === 0 || (y - y0 - sag) % 8 === 0;
        let t = y - y0 - sag < 3 ? 1 : 2;
        if (seam) t += 1;
        if (y > l.h - 13) t += 1;
        put(l, x, y, C(mat, clamp(t, 0, 5)));
      }
    // The sheet turned down, and the bolster.
    for (let y = y0 - 1; y < l.h - 11; y++)
      for (let x = l.w - 31; x < l.w - 25; x++) put(l, x, y, C('plaster', x === l.w - 31 ? 3 : 1));
    solid(
      l,
      l.w - 27,
      y0 - 9,
      23,
      15,
      (x, y) => ((x - 11) / 11.5) ** 2 + ((y - 7) / 7) ** 2 <= 1,
      'plaster',
      { base: 1.6, contrast: 1.4, radius: 5, lo: 0, hi: 4 },
    );
    // Posts, boards and the rail.
    board(l, 1, l.h - 10, l.w - 2, 6, 'wood', 2, 141);
    const post = (x: number, top: number) => {
      for (let y = top + 3; y < l.h; y++)
        for (let i = 0; i < 5; i++)
          put(l, x + i, y, C('wood', clamp(cyl((i - 2) / 2.6, 2.6, 1.4), 1, 5)));
      oval(l, x + 2.5, top + 2, 3, 2.8, C('wood', 2));
      put(l, x + 1, top + 1, C('wood', 0));
    };
    board(l, l.w - 7, 4, 4, l.h - 10, 'wood', 3, 142);
    post(l.w - 5, 0);
    post(0, foot);
  });
}

/** A bearskin on the boards, seen from low down: shaggy, with a head that looks put out. */
function hideRug(g: TGrid): void {
  const b = where('hide_rug');
  const l = tgrid(b.w - 2, b.h - 1);
  for (let j = 0; j < l.h; j++)
    for (let i = 0; i < l.w; i++) {
      const nx = (i + 0.5 - l.w * 0.56) / (l.w * 0.42);
      const ny = (j + 0.5 - l.h * 0.52) / (l.h * 0.5);
      const paw =
        (Math.abs(nx) > 0.45 && Math.abs(nx) < 0.75 ? 0.35 : 0) + (hash(i, 1, 3) - 0.5) * 0.3;
      if (nx * nx + ny * ny > 1 + paw) continue;
      const hair = hash(i, Math.floor(j / 2), 8);
      put(
        l,
        i,
        j,
        C('umber', clamp(3 + (hair < 0.25 ? -1 : hair > 0.75 ? 1 : 0) + (j < 2 ? 1 : 0), 1, 5)),
      );
    }
  // The head, at the ladder's end.
  oval(l, 11, 5, 9, 5, C('umber', 3));
  oval(l, 11, 4, 7, 3.4, C('umber', 2));
  for (const x of [6, 16]) oval(l, x, 1.4, 2.2, 1.6, C('umber', 4));
  oval(l, 5, 6.6, 4.4, 2.8, C('umber', 1));
  box(l, 1, 5, 3, 2, C('shade', 2));
  put(l, 8, 4, C('shade', 3));
  put(l, 13, 4, C('shade', 3));
  for (const x of [3, 5, 7]) put(l, x, 9, C('linen', 0));
  stand(g, l, b.x, b.y, 1);
}

// ------------------------------------------------------------------ the cellar

/** Two casks on a cradle and one on end: what was behind the bricks. */
function casks(g: TGrid): void {
  const b = where('cellar');
  const cask = (x: number, y: number, r: number, k: number) => {
    const l = tgrid(r * 2, r * 2);
    for (let j = 0; j < r * 2; j++)
      for (let i = 0; i < r * 2; i++) {
        const d = Math.hypot(i + 0.5 - r, j + 0.5 - r);
        if (d > r) continue;
        const lit = -(i - r + (j - r)) / (r * 2);
        if (d > r - 2.4) put(l, i, j, C('iron', clamp(2.4 - lit * 2.4, 0, 5)));
        else
          put(
            l,
            i,
            j,
            C('wood', clamp((i + k) % 6 === 0 ? 5 : 3 - lit * 1.2 + (j < r * 0.6 ? 1 : 0), 1, 5)),
          );
      }
    // A tap, and the date somebody chalked on it.
    box(l, r - 1, r + r * 0.45, 3, 4, C('bronze', 1));
    put(l, r, r + r * 0.45 + 4, C('bronze', 4));
    segment(l, r - 5, r - 3, r - 2, r - 5, C('plaster', 1));
    segment(l, r + 1, r - 5, r + 4, r - 3, C('plaster', 1));
    stand(g, l, x, y, 2);
  };
  cask(b.x + 9, b.y, 12, 1);
  cask(b.x - 2, b.y + 23, 13, 3);
  cask(b.x + 23, b.y + 24, 12, 5);
  const cradle = tgrid(b.w + 4, 5);
  board(cradle, 0, 0, b.w + 4, 5, 'wood', 3, 151);
  stand(g, cradle, b.x - 4, b.y + b.h - 8, 1);
}

/** The bench: a vice, work half done, tools on the wall behind, a lamp over it, an anvil beside it. */
function workbench(g: TGrid): Glow[] {
  const b = where('workbench');
  // The tool board on the wall.
  const wall = tgrid(82, 32);
  board(wall, 0, 0, 82, 32, 'wood', 4, 161);
  const haft = (x: number, y: number, h: number) => {
    for (let j = 0; j < h; j++) {
      put(wall, x, y + j, C('pinewood', 2));
      put(wall, x + 1, y + j, C('pinewood', 4));
    }
  };
  haft(9, 8, 19);
  board(wall, 4, 5, 12, 6, 'iron', 1, 162);
  haft(25, 14, 13);
  board(wall, 24, 4, 4, 11, 'silver', 1, 163);
  for (let i = 0; i < 22; i++) {
    const deep = 3 + Math.round((i / 22) * 6);
    for (let j = 0; j < deep; j++)
      put(wall, 35 + i, 8 + j, C('silver', j === 0 ? 1 : j === deep - 1 ? (i % 2 ? 3 : 0) : 2));
  }
  board(wall, 57, 6, 6, 13, 'wood', 1, 164);
  for (const [x, h] of [
    [68, 16],
    [73, 12],
    [77, 18],
  ] as const) {
    for (let j = 0; j < h; j++) put(wall, x, 6 + j, C('iron', j < 5 ? 0 : 1));
    box(wall, x - 1, 6 + h - 6, 3, 6, C('crimson', 2));
  }
  for (let i = 38; i < 62; i++) put(wall, i, 25, C('leather', i % 4 === 0 ? 0 : 2));
  stand(g, wall, b.x + 8, b.y, 2);
  // The bench.
  const bench = tgrid(b.w - 2, 44);
  board(bench, 0, 8, bench.w, 7, 'wood', 1, 165);
  for (let i = 0; i < bench.w; i++) dim(bench, i, 15, 1);
  for (const x of [4, bench.w - 13]) {
    for (let y = 15; y < 44; y++)
      for (let i = 0; i < 9; i++)
        put(bench, x + i, y, C('wood', i === 0 ? 2 : i === 8 ? 5 : y < 18 ? 5 : 3));
  }
  board(bench, 13, 18, 50, 11, 'wood', 3, 166);
  board(bench, 15, 20, 22, 7, 'wood', 2, 167);
  board(bench, 39, 20, 22, 7, 'wood', 2, 168);
  for (const x of [25, 49]) box(bench, x, 23, 3, 2, C('iron', 1));
  board(bench, 10, 36, bench.w - 20, 4, 'wood', 4, 169);
  // On it: a vice gripping a blade, shavings, a helm with a dent.
  board(bench, 6, 1, 7, 8, 'iron', 2, 170);
  board(bench, 14, 1, 5, 8, 'iron', 2, 171);
  segment(bench, 3, 5, 5, 5, C('iron', 1));
  segment(bench, 13, 4, 13, 0, C('silver', 0));
  for (let n = 0; n < 9; n++) put(bench, 30 + n * 3, 7 - (n % 2), C('pinewood', n % 3));
  for (let j = 0; j < 8; j++)
    for (let i = 0; i < 13; i++) {
      if (((i - 6) / 6.5) ** 2 + ((j - 7.5) / 7.5) ** 2 > 1) continue;
      put(bench, 64 + i, j, C('iron', clamp(cyl((i - 6) / 6.5, 2, 1.5) + (j === 5 ? 2 : 0), 0, 5)));
    }
  stand(g, bench, b.x, b.y + b.h - 46, 2);
  const a = anvil();
  stand(g, a.grid, b.x + b.w - 34, b.y + b.h - a.grid.h - 1, 1);
  return [lamp(g, b.x + 52, b.y - 9)];
}

/** An oil lamp on a hook from the joists: lights the cellar whatever the hour. */
function lamp(g: TGrid, x: number, y: number): Glow {
  const l = tgrid(11, 17);
  segment(l, 5, 0, 5, 4, C('iron', 2));
  box(l, 2, 4, 7, 2, C('iron', 1));
  for (let j = 0; j < 8; j++)
    for (let i = 0; i < 9; i++)
      put(
        l,
        1 + i,
        6 + j,
        i === 0 || i === 8 ? C('iron', i ? 4 : 1) : C('fire', j < 2 ? 3 : i > 2 && i < 6 ? 1 : 2),
      );
  box(l, 1, 14, 9, 2, C('iron', 3));
  stand(g, l, x, y, 0);
  return { x: x + 6, y: y + 11, radius: 78, strength: 0.34, always: true };
}

/** The still: a copper pot on its brick stove, a swan neck, a coil in a tub, bottles, drying herbs. */
function still(g: TGrid): Glow[] {
  const b = where('still');
  // Herbs drying on a line under the joists.
  const line = tgrid(b.w - 4, 27);
  for (let i = 0; i < line.w; i++)
    put(line, i, Math.round(Math.sin((i / line.w) * Math.PI) * 2), C('linen', 3));
  const herbs: readonly Mat[] = ['leaf', 'flower', 'moss', 'plum', 'leaf', 'thatch', 'pine'];
  herbs.forEach((mat, n) => {
    const x = 9 + n * 16;
    const h = 15 + Math.floor(hash(n, 1, 7) * 8);
    for (let j = 2; j < h; j++) {
      const half = j < 6 ? 1 : 1 + ((j - 5) / (h - 5)) * 4.5;
      for (let i = -Math.floor(half); i <= half; i++) {
        if (hash(x + i, j, n) < 0.18 && j > 6) continue;
        const leafy: Mat = mat === 'flower' || mat === 'plum' ? (j > h * 0.55 ? mat : 'leaf') : mat;
        put(line, x + i, j, C(leafy, clamp(2 + i / 2 + (hash(x + i, j, 9) < 0.3 ? 1 : 0), 1, 5)));
      }
    }
    box(line, x - 1, 4, 3, 2, C('linen', 1));
  });
  stand(g, line, b.x, b.y - 6, 1);
  piece(g, { x: b.x, y: b.y + 24, w: b.w, h: b.h - 24 }, (l) => {
    const ground = l.h;
    // The stove.
    for (let y = ground - 21; y < ground; y++)
      for (let x = 2; x < 36; x++) {
        const row = Math.floor((y - ground + 21) / 5);
        const joint = (y - ground + 21) % 5 === 4 || (x + (row % 2) * 4) % 8 === 0;
        put(
          l,
          x,
          y,
          joint
            ? C('dirt', 5)
            : C('tile', hash(Math.floor((x + (row % 2) * 4) / 8), row, 5) < 0.4 ? 4 : 3),
        );
      }
    box(l, 0, ground - 23, 38, 3, C('stone', 2));
    for (let x = 0; x < 38; x++) put(l, x, ground - 23, C('stone', 1));
    for (let y = ground - 13; y < ground - 3; y++)
      for (let x = 12; x < 26; x++)
        if ((x - 18.5) ** 2 / 49 + (y - ground + 3) ** 2 / 90 <= 1)
          put(
            l,
            x,
            y,
            C(y > ground - 8 ? 'fire' : 'shade', y > ground - 8 ? 2 + ((x * 3 + y) % 3) : 2),
          );
    // The pot and its onion head, in copper (bronze's ramp reads too green: tile's is copper's red).
    solid(
      l,
      4,
      ground - 47,
      30,
      25,
      (x, y) => ((x - 14.5) / 15) ** 2 + ((y - 13) / 12) ** 2 <= 1,
      'madder',
      {
        base: 1.6,
        contrast: 2.4,
        radius: 11,
        lo: 0,
        hi: 5,
      },
    );
    for (let x = 6; x < 32; x++) put(l, x, ground - 34, C('gold', x < 14 ? 1 : x > 26 ? 4 : 2));
    for (let x = 12; x < 26; x++) put(l, x, ground - 47, C('gold', x < 17 ? 1 : 3));
    // The swan neck over to the worm tub.
    for (let a = 0; a <= 40; a++) {
      const v = a / 40;
      const x = 19 + v * 38;
      const y =
        ground - 48 - Math.sin(Math.min(1, v * 1.4) * Math.PI) * 11 + Math.max(0, v - 0.35) * 24;
      const r = 3.4 - v * 1.8;
      for (let j = -r; j <= r; j++) put(l, x, y + j, C('madder', clamp(2 + (j / r) * 1.8, 0, 5)));
    }
    // The tub, with its coil's tail dripping into a jar.
    const tub = barrel().grid;
    stamp(l, tub, 48, ground - tub.h + 2);
    for (let j = 0; j < 4; j++) put(l, 74 + j, ground - 14 + Math.floor(j / 2), C('madder', 1));
    pot(l, 75, ground - 9, 8, 9, 'pane', 1);
    // A shelf of bottles beyond, on two crates.
    const c = crate().grid;
    stamp(l, c, l.w - c.w - 1, ground - c.h);
    const shelf = ground - c.h - 1;
    const bottles: readonly Mat[] = ['teal', 'crimson', 'violet', 'gold'];
    bottles.forEach((mat, n) => {
      const x = l.w - c.w + n * 7;
      const h = 9 + ((n * 5) % 4);
      pot(l, x, shelf - h + 1, 6, h, mat, 1);
      box(l, x + 2, shelf - h - 2, 2, 3, C('pane', 1));
      put(l, x + 2, shelf - h - 3, C('wood', 2));
      put(l, x + 3, shelf - h - 3, C('wood', 4));
      put(l, x + 1, shelf - h + 4, C('plaster', 0));
    });
  });
  return [
    { x: b.x + 20, y: b.y + b.h - 6, radius: 26, strength: 0.3, always: true },
    { x: b.x + 70, y: b.y + 30, radius: 62, strength: 0.18, always: true },
  ];
}

/** Everything built, back to front, on the shell; the lights that come with it. */
export function furnish(g: TGrid, built: ReadonlySet<string>, stars: number): Glow[] {
  const glows: Glow[] = [];
  const has = (id: string): boolean => built.has(id);
  if (has('loft')) {
    chest(g);
    if (has('cabinet')) cabinet(g);
    if (has('bed')) bed(g);
    if (has('hide_rug')) hideRug(g);
    if (has('armour_stand')) standBase(g);
    // A candle in the round window's sill lights the loft of an evening.
    glows.push({ x: 214, y: 84, radius: 96, strength: 0.16 });
  }
  if (has('cellar')) {
    casks(g);
    glows.push({ x: 40, y: 340, radius: 60, strength: 0.14, always: true });
    if (has('workbench')) glows.push(...workbench(g));
    if (has('still')) glows.push(...still(g));
  }
  glows.push(...hearth(g, has('hearth'), has('fireback')));
  if (has('star_chart')) starChart(g, stars);
  if (has('trophy_wall')) trophyWall(g);
  if (has('weapon_rack')) weaponRack(g);
  if (has('kitchen')) kitchen(g);
  if (has('chandelier')) glows.push(...chandelier(g));
  if (has('rug')) rug(g);
  if (has('table')) table(g);
  return glows;
}

/* ----- Trophies ----- */

/** What hangs on a plaque, by the dungeon it came from: about 24 across, outlined. */
export function trophy(id: string): TGrid | null {
  const l = tgrid(22, 22);
  if (id === 'tidepool_cave') {
    // A crab's claw, opened, longer than your hand.
    solid(
      l,
      0,
      4,
      16,
      17,
      (x, y) => ((x - 7.5) / 7.5) ** 2 + ((y - 9) / 7.5) ** 2 <= 1,
      'crimson',
      {
        base: 2,
        contrast: 2,
        radius: 6,
        lo: 0,
      },
    );
    for (let a = 0; a < 26; a++) {
      const v = a / 25;
      const w = (1 - v) * 4.4;
      const up = [5 + v * 13, 9 - Math.sin(v * 2.2) * 7] as const;
      for (let j = 0; j < w; j++)
        put(l, up[0], up[1] + j, C('crimson', j < 1 ? 0 : j < 2.4 ? 1 : 3));
      const lo = [9 + v * 11, 14 - Math.sin(v * 1.6) * 4 + 1] as const;
      for (let j = 0; j < w * 0.8; j++) put(l, lo[0], lo[1] + j, C('crimson', j < 1 ? 1 : 3));
    }
    for (const [x, y] of [
      [12, 6],
      [15, 6],
      [14, 12],
      [17, 11],
    ] as const)
      put(l, x, y, C('shell', 0));
    for (const [x, y] of [
      [4, 9],
      [7, 12],
      [3, 13],
    ] as const)
      put(l, x, y, C('crimson', 0));
    return outlined(l);
  }
  if (id === 'brinebeards_grotto') {
    // A ship's wheel, one spoke short.
    for (let n = 0; n < 8; n++) {
      if (n === 6) continue;
      const th = (n / 8) * Math.PI * 2;
      for (let d = 2; d < 11; d++) {
        const x = 10.5 + Math.cos(th) * d;
        const y = 10.5 + Math.sin(th) * d;
        put(l, x, y, C('wood', d > 8 ? 1 : 2));
        if (n % 2 === 0) put(l, x + (n % 4 ? 1 : 0), y + (n % 4 ? 0 : 1), C('wood', 4));
      }
    }
    for (let a = 0; a < 72; a++) {
      const th = (a / 72) * Math.PI * 2;
      for (const [d, t] of [
        [6, 4],
        [7, 2],
        [8, 3],
      ] as const)
        put(
          l,
          10.5 + Math.cos(th) * d,
          10.5 + Math.sin(th) * d,
          C('wood', t - (th > 3.1 && th < 5.2 ? 1 : 0)),
        );
    }
    oval(l, 11, 11, 2.6, 2.6, C('bronze', 2));
    put(l, 10, 10, C('bronze', 0));
    return outlined(l);
  }
  if (id === 'thistlewood_burrow') {
    // A lantern of twisted roots with a light in it that never went out.
    for (let j = 6; j < 19; j++)
      for (let i = 5; i < 17; i++) {
        const nx = (i + 0.5 - 11) / 6;
        if (Math.abs(nx) > Math.sqrt(Math.max(0, 1 - ((j - 12.5) / 7.4) ** 2)) * 1.05) continue;
        const d = Math.hypot(i - 10.5, j - 13);
        put(l, i, j, C(d < 2 ? 'fire' : 'moss', d < 2 ? 1 : d < 3.6 ? 0 : d < 5 ? 1 : 2));
      }
    for (const [x0, bend] of [
      [5, -1.4],
      [11, 0],
      [16, 1.4],
    ] as const)
      for (let j = 4; j < 20; j++) {
        const x = x0 + bend * Math.sin(((j - 4) / 15) * Math.PI) * 0.9;
        put(l, x, j, C('bark', x0 === 5 ? 1 : 3));
        if (x0 !== 11) put(l, x + 1, j, C('bark', 4));
      }
    box(l, 5, 19, 13, 3, C('bark', 3));
    box(l, 5, 19, 13, 1, C('bark', 1));
    box(l, 6, 3, 11, 3, C('bark', 3));
    box(l, 6, 3, 11, 1, C('bark', 1));
    for (let a = 0; a <= 12; a++) {
      const th = Math.PI + (a / 12) * Math.PI;
      put(l, 11 + Math.cos(th) * 4, 3 + Math.sin(th) * 3, C('bark', 2));
    }
    for (const [x, y] of [
      [4, 5],
      [17, 6],
      [18, 17],
    ] as const) {
      put(l, x, y, C('leaf', 1));
      put(l, x, y + 1, C('leaf', 3));
    }
    return outlined(l);
  }
  return null;
}
