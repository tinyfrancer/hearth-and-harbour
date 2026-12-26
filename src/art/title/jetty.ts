/**
 * The jetty nearest us, twice the town's scale: planks run in from the left on
 * tarred posts, a lantern hung on the first of them, a crate and a bucket, and
 * at its end the place someone stands to fish.
 */
import { hash, put, tgrid, type TGrid } from '../town2/cells';
import { FIGURE2_ANCHOR_X, FIGURE2_SOLE_Y } from '../character2';
import { SIDE_SHOULDER } from '../figure2/side';
import type { Halo } from './light';
import { tc } from './ramps';

/** The deck's top row in the drawing: how much room there is above it for the lantern. */
const DECK = 84;
/** The top of the lantern's post. */
const POST = DECK - 54;
/** How far out the planks run, in the jetty's cells. */
const LENGTH = 104;

/** Where the fisher's soles go on the jetty's grid, and which of the figure's own cells they are. */
export const FISHER_AT = {
  x: LENGTH - 14,
  y: DECK + 4,
  anchorX: FIGURE2_ANCHOR_X,
  soleY: FIGURE2_SOLE_Y,
} as const;

/** Where the line meets the water, in the figure's own cells (figure2/activity.ts, the fishing beats). */
const FLOAT = { x: SIDE_SHOULDER[0] + 25, y: SIDE_SHOULDER[1] + 37 };

export interface Jetty {
  readonly g: TGrid;
  /** The lantern's light on the wood. */
  readonly halos: readonly Halo[];
  /** Its glow in the air. */
  readonly glow: readonly Halo[];
  /** The deck's top row in the grid. */
  readonly deck: number;
}

/** The jetty on a grid `w` wide, reaching `below` rows under its deck; `fished` puts a float out on the water. */
export function jetty(w: number, below: number, fished: boolean): Jetty {
  const g = tgrid(w, DECK + below);
  const C = tc;
  // Posts first, the far row paler and shorter, then the near.
  const post = (x: number, top: number, wide: number, far: boolean) => {
    for (let y = top; y < g.h; y++)
      for (let i = 0; i < wide; i++) {
        const t = (far ? 4 : i === 1 ? 2 : 3) + (i >= wide - 2 ? 1 : 0) + (y > DECK + 24 ? 1 : 0);
        put(g, x + i, y, i === 0 || i === wide - 1 ? C('tar', 6) : C('tar', Math.min(5, t)));
      }
  };
  for (const x of [16, 52, 88]) post(x, DECK + 8, 5, true);
  // The deck: a strip of its top, board ends side by side, and the beam that carries them.
  for (let x = 0; x < LENGTH; x++) {
    const board = Math.floor(x / 7);
    const seam = x % 7 === 0;
    const worn = hash(board, 3, 311) < 0.35 ? 1 : 0;
    for (let j = 0; j < 7; j++)
      put(g, x, DECK + j, C('wood', seam ? 5 : j === 0 ? 1 : 2 + worn + (j > 4 ? 1 : 0)));
    put(g, x, DECK + 7, C('wood', 6));
    for (let j = 8; j < 13; j++) put(g, x, DECK + j, C('wood', j === 8 ? 3 : j === 12 ? 5 : 4));
    put(g, x, DECK + 13, C('wood', 6));
    if (board % 3 === 1 && x % 7 === 3) put(g, x, DECK + 10, C('iron', 1));
  }
  for (let j = 0; j < 14; j++) put(g, LENGTH, DECK + j, C('wood', 6));
  for (let x = 0; x < LENGTH; x++) put(g, x, DECK - 1, C('wood', 6));
  for (const x of [2, 38, 74]) post(x, DECK + 14, 8, false);
  // The end post stands proud of the deck, a rope round it.
  for (let y = DECK - 9; y < DECK + 1; y++)
    for (let i = 0; i < 6; i++)
      put(
        g,
        LENGTH - 5 + i,
        y,
        i === 0 || i === 5 || y === DECK - 9 ? C('tar', 6) : C('tar', 1 + i),
      );
  for (let y = DECK - 5; y < DECK - 2; y++)
    for (let i = -1; i < 7; i++)
      put(g, LENGTH - 5 + i, y, C('linen', y === DECK - 5 ? 1 : 2 + ((i + y) & 1)));

  // The lantern post, its arm reaching out over the deck.
  const lx = 22;
  for (let y = POST; y < DECK; y++)
    for (let i = 0; i < 4; i++) put(g, lx + i, y, C('wood', i === 0 || i === 3 ? 6 : 1 + i));
  for (let x = lx; x < lx + 17; x++) {
    put(g, x, POST + 2, C('wood', 6));
    put(g, x, POST + 3, C('wood', 2));
    put(g, x, POST + 4, C('wood', 6));
  }
  for (let k = 0; k < 8; k++) {
    put(g, lx + 4 + k, POST + 12 - k, C('wood', 6));
    put(g, lx + 4 + k, POST + 11 - k, C('wood', 3));
  }
  const cx = lx + 13;
  put(g, cx + 1, POST + 5, C('iron', 6));
  put(g, cx + 1, POST + 6, C('iron', 6));
  const rows = [
    '...kkk....',
    '..kiiik...',
    '.kiiiiIk..',
    '.kkkkkkkk.',
    '.klLlLlk..',
    '.klWWWlk..',
    '.klWWWlk..',
    '.klWWWlk..',
    '.klLLLlk..',
    '.kkkkkkk..',
    '..kiiIk...',
    '...kkk....',
  ];
  const pin: Record<string, number> = {
    k: C('iron', 6),
    i: C('iron', 2),
    I: C('iron', 4),
    l: C('lamp', 2),
    L: C('lamp', 1),
    W: C('lamp', 0),
  };
  rows.forEach((r, j) =>
    [...r].forEach((ch, i) => {
      if (ch !== '.') put(g, cx - 3 + i, POST + 7 + j, pin[ch]!);
    }),
  );

  // A crate by the post, and a bucket for the catch.
  const box = (x: number, y: number, wd: number, hg: number) => {
    for (let j = 0; j < hg; j++)
      for (let i = 0; i < wd; i++) {
        const rim = i === 0 || j === 0 || i === wd - 1 || j === hg - 1;
        const frame = i < 3 || i >= wd - 3 || j < 3 || j >= hg - 3;
        put(
          g,
          x + i,
          y + j,
          rim
            ? C('pinewood', 6)
            : frame
              ? C('pinewood', 1 + (i >= wd - 3 || j >= hg - 3 ? 2 : 0))
              : C('pinewood', (i - 3) % 4 === 0 ? 5 : 3),
        );
      }
  };
  box(2, DECK - 16, 18, 17);
  for (let j = 0; j < 9; j++) {
    const inset = j > 5 ? 1 : 0;
    for (let i = inset; i < 10 - inset; i++) {
      const rim = i === inset || i === 9 - inset || j === 0 || j === 8;
      put(
        g,
        54 + i,
        DECK - 7 + j,
        rim ? C('iron', 6) : j === 1 ? C('sea', 2) : C('iron', i < 3 ? 1 : i < 7 ? 2 : 4),
      );
    }
  }
  // The float, where the line comes down, in its rings.
  if (fished) {
    const fx = FISHER_AT.x - FISHER_AT.anchorX + FLOAT.x;
    const fy = FISHER_AT.y - FISHER_AT.soleY + FLOAT.y;
    for (const [dx, dy, n] of [
      [-7, 2, 4],
      [4, 2, 5],
      [-4, 4, 8],
    ] as const)
      for (let i = 0; i < n; i++) put(g, fx + dx + i, fy + dy, C('skyLo', 3));
    put(g, fx, fy, C('crimson', 1));
    put(g, fx + 1, fy, C('crimson', 3));
    put(g, fx, fy + 1, C('linen', 0));
    put(g, fx + 1, fy + 1, C('linen', 2));
  }
  return {
    g,
    halos: [{ x: cx + 1, y: POST + 14, r: 44, strength: 0.34 }],
    glow: [{ x: cx + 1, y: POST + 14, r: 13, strength: 0.24 }],
    deck: DECK,
  };
}
