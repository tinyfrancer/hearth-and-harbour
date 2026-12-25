/**
 * The house itself, cut open: thatch and rafters, limewashed hall, rubble
 * cellar, the earth it stands in, and a room not opened up yet lying dark.
 * Drawn with the town's own painters (town2/walls.ts), so inside matches the
 * house on the hill: limewash, thatch, blue door.
 */
import { at, box, cell, dim, hash, isMat, oval, put, stepOf, type TGrid } from '../town2/cells';
import { m } from '../town2/scale';
import { bayer, clamp, clumps, fbm } from '../town2/texture';
import { beamH, beamV, doorAt, overhangShadow, render, rubble, windowAt } from '../town2/walls';
import { HOUSE2_H, HOUSE2_W, LADDER, ROOMS2, WALL, type Box2 } from './plan';

const C = cell;

/** Where the thatch's underside is, a row for each column: the loft's sloping ceiling. */
export const eaves = (x: number): number => {
  const from = Math.min(x, HOUSE2_W - 1 - x);
  return Math.round(from >= 92 ? 30 : 30 + ((92 - from) / 80) * 84);
};

/** The roof cut through: a deep coat of straw over the rafters, combed and ragged at its edges. */
function roof(g: TGrid): void {
  const top = (x: number): number => {
    const from = Math.min(x, HOUSE2_W - 1 - x);
    return Math.max(2, Math.round(from >= 66 ? 6 : 6 + ((66 - from) / 66) * 92));
  };
  for (let x = 0; x < HOUSE2_W; x++) {
    const a = top(x) + (hash(Math.floor(x / 2), 1, 5) < 0.3 ? 1 : 0);
    const b = eaves(x);
    for (let y = a; y < b; y++) {
      const v = (y - a) / Math.max(1, b - a);
      const course = (y + Math.floor(hash(Math.floor(x / 3), 0, 9) * 3)) % 9 === 8;
      const s = hash(Math.floor(x / 2), Math.floor((y + hash(x, 0, 2) * 20) / 8), 3);
      let t = v < 0.2 ? 1 : v < 0.6 ? 2 : 3;
      if (s < 0.2) t -= 1;
      else if (s > 0.8) t += 1;
      if (course) t += 1;
      if (x > HOUSE2_W * 0.6) t += 1;
      put(g, x, y, C('thatch', y === a ? 0 : clamp(t, 1, 5)));
    }
    if (hash(x, 4, 6) < 0.35) put(g, x, b, C('thatch', 5));
  }
  // The ridge, with its crossed liggers.
  for (let x = 66; x < HOUSE2_W - 66; x++)
    for (let j = 0; j < 9; j++) {
      const p = (x + (j < 4 ? j : 8 - j) * 2) % 12;
      const t = j === 0 ? 0 : j === 8 ? 5 : p < 2 ? 4 : j < 4 ? 1 : 2;
      put(g, x, 3 + j, C('thatch', t));
    }
}

/** Upright boards behind the loft, and the rafters that hold the thatch up. */
function loftWalls(g: TGrid): void {
  const { wall } = ROOMS2.loft;
  for (let y = wall.y; y < wall.y + wall.h; y++)
    for (let x = wall.x; x < wall.x + wall.w; x++) {
      if (y < eaves(x)) continue;
      const i = x - wall.x;
      const p = i % 14;
      const board = Math.floor(i / 14);
      let t = 2 + (hash(board, 3, 1) < 0.35 ? 1 : 0);
      if (p === 13) t = 5;
      else if (p === 0) t = 1;
      else if (hash(x, Math.floor((y + hash(x, board) * 40) / 9), 7) < 0.16) t += 1;
      put(g, x, y, C('pinewood', clamp(t, 1, 5)));
    }
  // Knots, a few.
  for (let n = 0; n < 9; n++) {
    const x = wall.x + 5 + Math.floor(hash(n, 1, 11) * 23) * 14;
    const y = wall.y + 24 + Math.floor(hash(n, 2, 11) * 66);
    if (y > eaves(x) + 4) oval(g, x, y, 2, 2.6, C('pinewood', 4));
  }
  // The slope's own shade, deepest where the straw meets the boards.
  for (let x = wall.x; x < wall.x + wall.w; x++)
    for (let j = 0; j < 14; j++)
      dim(g, x, eaves(x) + j, Math.floor((1 - j / 14) * 2 + bayer(x, j) * 0.99));
  // Rafters under the straw on each slope, and the collar across.
  for (const side of [0, 1])
    for (let x = wall.x; x < 96; x++)
      for (let j = 0; j < 5; j++) {
        const px = side ? HOUSE2_W - 1 - x : x;
        put(g, px, eaves(px) + j, C('wood', j === 0 ? 2 : j === 4 ? 5 : 3));
      }
  beamH(g, 92, 30, HOUSE2_W - 184, 5, 12);
  overhangShadow(g, 92, HOUSE2_W - 92, 35, 6);
}

/** A round window high in the loft's gable: a bright sky by day, stars by night. */
function roundWindow(g: TGrid, cx: number, cy: number, r: number, night: boolean): void {
  for (let j = -r - 3; j <= r + 3; j++)
    for (let i = -r - 3; i <= r + 3; i++) {
      const d = Math.hypot(i + 0.5, j + 0.5);
      if (d > r + 3) continue;
      const lit = -(i + j) / (r * 2);
      if (d > r) put(g, cx + i, cy + j, C('wood', clamp(3 - lit * 2, 1, 5)));
      else if (Math.abs(i) < 1 || Math.abs(j) < 1) put(g, cx + i, cy + j, C('wood', 3));
      else if (night) put(g, cx + i, cy + j, C('midnight', j < -2 ? 5 : 4));
      else put(g, cx + i, cy + j, C('pane', j + i < -r * 0.6 ? 0 : i - j > r * 0.7 ? 3 : 2));
    }
  if (!night) return;
  // A moon in one pane and a few stars in the others.
  oval(g, cx + 5, cy - 4, 2.4, 2.4, C('lamp', 1));
  oval(g, cx + 6.2, cy - 4.8, 1.8, 1.8, C('midnight', 5));
  for (const [i, j] of [
    [-6, -5],
    [-4, 4],
    [4, 6],
    [-8, 2],
  ] as const)
    put(g, cx + i, cy + j, C('lamp', 2));
}

/** Floorboards seen a little from above: long planks, worn pale where feet go, a lit front edge. */
function boards(g: TGrid, y0: number, y1: number, k: number): void {
  for (let y = y0; y < y1; y++) {
    const row = Math.floor((y - y0) / 5);
    for (let x = WALL; x < HOUSE2_W - WALL; x++) {
      const seam = (x + Math.floor(hash(row, k) * 90)) % 74;
      let t = 2 + (hash(row, Math.floor((x + hash(row, k) * 90) / 74), k + 1) < 0.4 ? 1 : 0);
      if ((y - y0) % 5 === 4 || seam === 0) t = 4;
      else if (hash(Math.floor((x + row * 31) / 9), y, k + 2) < 0.2) t += 1;
      if (y === y0) t = 4;
      put(g, x, y, C('wood', clamp(t, 1, 5)));
    }
  }
}

/** The floor's cut edge and the joists under it, with the dark between them. */
function joists(g: TGrid, y: number, h: number, k: number): void {
  for (let x = WALL; x < HOUSE2_W - WALL; x++)
    for (let j = 0; j < h; j++) put(g, x, y + j, C('shade', j < 3 ? 2 : 1));
  for (let x = WALL + 6; x < HOUSE2_W - WALL - 8; x += 34)
    for (let j = 0; j < h; j++)
      for (let i = 0; i < 9; i++) {
        const t =
          i === 0 || j === 0 ? 2 : i === 8 || j === h - 1 ? 5 : hash(x + i, j, k) < 0.2 ? 4 : 3;
        put(g, x + i, y + j, C('wood', t));
      }
  beamH(g, WALL, y - 1, HOUSE2_W - 2 * WALL, 3, k);
}

/** The house's side walls, cut through: rubble faced with limewash. */
function sides(g: TGrid): void {
  const top = ROOMS2.loft.wall.y + 84;
  const bottom = ROOMS2.hall.floor[1] + 4;
  for (const x of [0, HOUSE2_W - WALL]) {
    rubble(g, { x, y: top, w: WALL, h: bottom - top }, 40 + x);
    for (let y = top; y < bottom; y++) {
      const outer = x === 0 ? 0 : HOUSE2_W - 1;
      const inner = x === 0 ? WALL - 1 : HOUSE2_W - WALL;
      put(g, outer, y, C('limewash', x === 0 ? 1 : 4));
      put(g, outer + (x === 0 ? 1 : -1), y, C('limewash', x === 0 ? 2 : 5));
      put(g, inner, y, C('limewash', 5));
    }
  }
}

/** The ground the cellar is dug in: turf at the top, earth with stones and roots below. */
function earth(g: TGrid): void {
  const y0 = ROOMS2.hall.floor[1] + 4;
  for (let y = y0; y < HOUSE2_H; y++)
    for (let x = 0; x < HOUSE2_W; x++) {
      const inside = x >= WALL && x < HOUSE2_W - WALL && y < ROOMS2.cellar.floor[1];
      if (inside) continue;
      const t = 3 + (fbm(x, y, 14, 8) > 0.6 ? 1 : 0) + (y > y0 + 60 ? 1 : 0);
      put(g, x, y, C('dirt', clamp(t, 2, 5)));
      if (y < y0 + 4 + Math.floor(clumps(x, 0, 4) * 4)) put(g, x, y, C('grass', y === y0 ? 1 : 3));
    }
  for (let n = 0; n < 26; n++) {
    const left = n % 2 === 0;
    const low = n > 15;
    const x = low
      ? 8 + Math.floor(hash(n, 1, 3) * (HOUSE2_W - 16))
      : (left ? 2 : HOUSE2_W - WALL + 3) + Math.floor(hash(n, 1, 3) * 7);
    const y = low
      ? ROOMS2.cellar.floor[1] + 5 + Math.floor(hash(n, 2, 3) * 6)
      : y0 + 12 + Math.floor(hash(n, 2, 3) * 86);
    const r = 1.5 + hash(n, 3, 3) * 2;
    oval(g, x, y, r + 0.6, r, C('rock', 4));
    oval(g, x - 0.5, y - 0.5, r - 0.4, r - 0.8, C('rock', 2));
  }
}

/** Flagstones in the cellar: big, worn and damp. */
function flags(g: TGrid, y0: number, y1: number): void {
  for (let y = y0; y < y1; y++) {
    const row = y < y0 + 6 ? 0 : 1;
    for (let x = WALL; x < HOUSE2_W - WALL; x++) {
      const wide = 34;
      const at0 = (x + row * 17) % wide;
      const stone = Math.floor((x + row * 17) / wide);
      let t = 2 + (hash(stone, row, 21) < 0.4 ? 1 : 0);
      if (at0 === 0 || y === y0 + 5 || y === y1 - 1) t = 5;
      else if (at0 === 1 || y === y0 + 6) t -= 1;
      if (y === y0) t = 5;
      if (fbm(x, y * 2, 12, 22) > 0.68) t += 1;
      put(g, x, y, C('rock', clamp(t, 1, 5)));
    }
  }
}

/** The ladder up through a floor: two rails and rungs, its foot on the floor below. */
export function ladder(g: TGrid, y0: number, y1: number): void {
  const { x, w } = LADDER;
  for (let y = y0 + 5; y < y1 - 2; y += 9) {
    for (let i = 3; i < w - 3; i++) {
      put(g, x + i, y, C('wood', 1));
      put(g, x + i, y + 1, C('wood', 3));
      put(g, x + i, y + 2, C('wood', 5));
      dim(g, x + i, y + 3, 1);
    }
  }
  for (const rx of [x, x + w - 4]) {
    for (let y = y0 + 2; y < y1; y++) dim(g, rx + 4, y + 1, 1);
    beamV(g, rx, y0, 4, y1 - y0, 60 + rx);
  }
}

/** A way through a floor for the ladder: dark, with a lit lip. */
function hatch(g: TGrid, y0: number, y1: number): void {
  const { x, w } = LADDER;
  box(g, x - 3, y0, w + 6, y1 - y0, C('shade', 1));
  for (let i = -4; i < w + 4; i++) put(g, x + i, y0, C('wood', 1));
  for (let y = y0; y < y1; y++) {
    put(g, x - 4, y, C('wood', 2));
    put(g, x + w + 3, y, C('wood', 5));
  }
}

/**
 * Lays the dark over a room nobody has opened up: the boards and stones are
 * still there, told only by their edges, and gone altogether in the deep of it.
 */
function shutUp(g: TGrid, r: Box2): void {
  const cx = r.x + r.w / 2;
  for (let y = r.y; y < r.y + r.h; y++)
    for (let x = r.x; x < r.x + r.w; x++) {
      const c = at(g, x, y);
      if (!c || isMat(c, 'thatch')) continue;
      const deep = 1 - Math.hypot((x - cx) / r.w, ((y - r.y) / r.h - 0.55) * 0.8) * 1.7;
      const edge = stepOf(c) >= 4;
      const t = edge ? 4 : stepOf(c) <= 1 ? 1 : 2;
      put(g, x, y, C('shade', clamp(t + (deep + bayer(x, y) * 0.3 > 0.72 ? 1 : 0), 1, 4)));
    }
}

/** A cobweb across a corner: a few strands from the wall to the beam. */
function cobweb(g: TGrid, x: number, y: number, dir: 1 | -1, size: number): void {
  for (let s = 0; s < 4; s++) {
    const a = ((s + 0.4) / 4) * (Math.PI / 2);
    for (let d = 0; d < size; d++)
      if (d % 3 !== 2 || s % 2)
        put(g, x + dir * Math.cos(a) * d, y + Math.sin(a) * d, C('smoke', 4));
  }
  for (const d of [size * 0.45, size * 0.8])
    for (let a = 0; a < 14; a++) {
      const th = (a / 13) * (Math.PI / 2);
      const sag = 1 - Math.sin(((a % 4) / 3) * Math.PI) * 0.12;
      put(g, x + dir * Math.cos(th) * d * sag, y + Math.sin(th) * d * sag, C('smoke', 5));
    }
}

/** The owl, who was here first: a shape in the dark, and two eyes. */
function owl(g: TGrid, x: number, y: number): void {
  oval(g, x, y, 7, 9, C('felt', 4));
  oval(g, x, y + 2, 4.5, 6, C('umber', 5));
  for (const s of [-1, 1]) {
    put(g, x + s * 5 - (s > 0 ? 1 : 0), y - 9, C('felt', 4));
    oval(g, x + s * 3, y - 3, 2.6, 2.6, C('gold', 1));
    put(g, x + s * 3 - (s > 0 ? 1 : 0), y - 3, C('shade', 5));
    put(g, x + s * 3 - (s > 0 ? 1 : 0), y - 4, C('shade', 5));
  }
  put(g, x, y - 1, C('gold', 4));
  put(g, x - 1, y - 1, C('gold', 3));
}

/** The empty house, with the rooms that have been opened up. */
export function shell(
  g: TGrid,
  open: { readonly loft: boolean; readonly cellar: boolean; readonly night: boolean },
): void {
  const { loft, hall, cellar } = ROOMS2;
  earth(g);
  loftWalls(g);
  roundWindow(g, 274, 58, 11, open.night);
  boards(g, loft.floor[0], loft.floor[1], 3);

  // The hall: limewash over a tarred skirting, posts at either end, beams overhead.
  render(g, hall.wall, hall.wall.y + 86, 31, 'limewash');
  for (let x = WALL; x < HOUSE2_W - WALL; x++)
    for (let j = 0; j < 7; j++)
      put(g, x, hall.floor[0] - 7 + j, C('wood', j === 0 ? 1 : j === 6 ? 5 : 3));
  joists(g, loft.floor[1], hall.wall.y - loft.floor[1], 14);
  overhangShadow(g, WALL, HOUSE2_W - WALL, hall.wall.y, 9);
  beamV(g, WALL, hall.wall.y, 6, hall.wall.h, 15);
  beamV(g, HOUSE2_W - WALL - 6, hall.wall.y, 6, hall.wall.h, 16);
  for (let y = hall.wall.y; y < hall.floor[0]; y++) {
    dim(g, WALL + 6, y, 2);
    dim(g, WALL + 7, y, 1);
  }
  boards(g, hall.floor[0], hall.floor[1], 5);

  // The blue door, from the inside, with its fanlight.
  const door = { x: 22, y: 206, w: m(0.92), h: 70 };
  doorAt(g, door.x, door.y, door.w, door.h, { paint: 'blue', k: 4 });
  windowAt(g, door.x + 3, door.y - 26, door.w - 7, 13, { nx: 3, ny: 1, lit: false, k: 2 });
  // A mat, and a coat peg with nothing on it.
  for (let i = 0; i < 34; i++)
    for (let j = 0; j < 5; j++)
      put(g, 24 + i, 279 + j, C('thatch', j === 4 ? 5 : (i + j) % 3 === 0 ? 4 : 3));

  // The cellar's old stones, damp low down.
  rubble(g, cellar.wall, 51, 'rock');
  for (let y = cellar.wall.y; y < cellar.floor[0]; y++)
    for (let x = WALL; x < HOUSE2_W - WALL; x++) {
      const low = (y - cellar.wall.y) / cellar.wall.h;
      dim(g, x, y, fbm(x, y, 20, 53) + low * 0.35 > 0.72 ? 1 : 0);
    }
  joists(g, hall.floor[1], cellar.wall.y - hall.floor[1], 17);
  overhangShadow(g, WALL, HOUSE2_W - WALL, cellar.wall.y, 16);
  flags(g, cellar.floor[0], cellar.floor[1]);

  if (!open.loft) {
    shutUp(g, { x: WALL, y: 30, w: HOUSE2_W - 2 * WALL, h: loft.floor[1] - 30 });
    cobweb(g, 96, 36, 1, 26);
    cobweb(g, 250, 36, -1, 20);
    owl(g, 214, 117);
  }
  if (!open.cellar) {
    shutUp(g, {
      x: WALL,
      y: cellar.wall.y,
      w: HOUSE2_W - 2 * WALL,
      h: cellar.floor[1] - cellar.wall.y,
    });
    cobweb(g, WALL + 1, cellar.wall.y + 1, 1, 24);
    cobweb(g, HOUSE2_W - WALL - 2, cellar.wall.y + 1, -1, 30);
  }

  roof(g);
  sides(g);
  // The ladder and its hatches come with the rooms they climb to.
  if (open.loft) {
    hatch(g, loft.floor[0] + 2, hall.wall.y - 2);
    ladder(g, 112, hall.floor[0] + 8);
  }
  if (open.cellar) {
    hatch(g, hall.floor[0] + 3, cellar.wall.y - 1);
    ladder(g, hall.floor[0] - (open.loft ? 0 : 16), cellar.floor[0] + 8);
  }
}
