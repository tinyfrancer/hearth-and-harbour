/**
 * The C-scale town laid out: where every piece stands, what ground is where,
 * and which tiles can be walked on. A small harbour town four screens wide and three tall:
 * the forest along the top with the road north running out of it; on the
 * upper street your house with its garden, the oak and a pine grove for
 * woodcutting; the tavern and the smithy facing south across the square, the
 * signpost at the road's mouth; the well, the stall and the notice board on
 * the square; the quay with its cargo, a beach to the west, the pier running
 * out to sea past the rowing boat, the ship at anchor and the rock with its
 * wreck.
 *
 * Everything here is data: positions, footprints, walk-up spots and tap boxes
 * are declared, never measured from a picture. The picture is printed from the
 * same layout (`src/ink/town.json`).
 */
import { PIER_DECK, PIER_LENGTH, town2Facts, type Town2Id, type Town2Layer } from './pieces';
import { m } from './scale';

/** The town's size in art pixels: four screens across, a little over three tall. */
export const TOWN2_W = 1440;
export const TOWN2_H = 2136;
/** The side of one walking tile, in art pixels: about a person's stride (a 64-pixel person is 2.7 tiles tall). */
export const TOWN2_TILE = 24;

/** Where the grounds lie, in art pixels. */
export const TOWN2_GROUND = {
  /** The forest along the top: solid, pines standing in it. */
  forest: { y: 0, h: 216 },
  /** The road north: its middle column at the square, its half width, and where it meets the square. */
  road: { x: 696, half: 44, until: 1124 },
  /** The lane from the road to your house. */
  lane: { x0: 740, x1: 1010, y: 666, half: 22 },
  /** The cobbled square, from below the tavern and smithy to the quay. */
  square: { x: 0, y: 1104, w: 1440, h: 320 },
  /** The pavement of flagstones along the tavern's and smithy's fronts. */
  pavement: { y: 1104, h: 40 },
  /** The round paved platform the well stands on. */
  well: { x: 760, y: 1262, r: 92 },
  /** The beach in the west: sand from the square's edge down to the water. */
  beach: { x: 0, w: 372, y: 1372, wall: 30, stairs: { x: 150, w: 72 } },
  /** The quay: its coping's top row, from the beach's end to the east edge, and its rings. */
  quay: { x: 372, y: 1420, rings: [540, 620, 1000, 1200, 1360] },
} as const;

/** The quay's face reaches the water this many pixels below its coping's top. */
const QUAY_FACE = m(0.28) + m(1.15);
/** Where the water starts at column `x`: under the quay, or the beach's curving shore. */
export function shoreAt(x: number): number {
  const q = TOWN2_GROUND.quay;
  if (x >= q.x) return q.y + QUAY_FACE;
  const f = x / q.x;
  return Math.round(1560 - f * (1560 - (q.y + QUAY_FACE) - 18) + Math.sin(x / 37) * 6);
}

/** Whether (x, y) is on the road north or the lane to the house. */
function onRoad(x: number, y: number): boolean {
  const r = TOWN2_GROUND.road;
  if (y > r.until) return false;
  const cx = r.x + Math.round(Math.sin(y / 140) * 14);
  if (Math.abs(x - cx) <= r.half + Math.round(Math.sin(y / 23) * 2)) return true;
  const l = TOWN2_GROUND.lane;
  return x >= l.x0 && x <= l.x1 && Math.abs(y - l.y - Math.sin(x / 50) * 3) <= l.half;
}

/** One piece placed in the town. */
export interface Placement2 {
  /** A name for this placement, unique in the town (the current scene's names where it has them). */
  readonly name: string;
  readonly id: Town2Id;
  /** Its picture's top-left, in art pixels. */
  readonly x: number;
  readonly y: number;
  /** Its base line in the town: `y` plus the piece's base. Standing pieces are drawn in this order. */
  readonly base: number;
  readonly layer: Town2Layer;
  /** The tiles it makes solid, as a box of whole tiles (col, row, cols, rows); none for things afloat or flat. */
  readonly footprint: {
    readonly col: number;
    readonly row: number;
    readonly cols: number;
    readonly rows: number;
  } | null;
  /** Where a person's feet stand to use it, in the town. */
  readonly spots: Readonly<Record<string, { readonly x: number; readonly y: number }>>;
  /** Where a tap picks it, in the town. */
  readonly tap: { readonly x: number; readonly y: number; readonly w: number; readonly h: number };
}

/** A placement as written below: the piece's foot at (fx, by), its base line. */
type Spec = readonly [name: string, id: Town2Id, fx: number, by: number];

const T = TOWN2_TILE;

/** How far each pine of the forest leans out of its row, row by row. */
const SWAY: readonly (readonly number[])[] = [
  [15, 7, 6, 1, -4, -4, 1, 0, -10, 2, -13, 8, -7, 0, 14, 5, 11, 6],
  [0, 8, 5, 2, 3, 3, 12, 5, 11, -7, -6, -7, -7, 3, -5, 0, -9],
  [15, 7, 6, 2, -4, -4, 1, 0, -10, 2, -12, 8, -7, 0, 14, 4, 10, 6],
  [-1, 8, 4, 2, 3, 3, 12, 6, 11, -6, -6, -7, -7, 2, -6, 0, -8],
];

/** The pines of the forest along the top: rows of them, the gap where the road runs out. */
function forest(): Spec[] {
  const out: Spec[] = [];
  const ids: Town2Id[] = ['pine', 'pine_2', 'pine_3'];
  let n = 0;
  for (let row = 0; row < 4; row++) {
    const by = 78 + row * 46;
    for (let i = 0, x = -30 + (row % 2) * 44; x < TOWN2_W + 60; i++, x += 88) {
      const fx = x + (SWAY[row]?.[i] ?? 0);
      if (Math.abs(fx - TOWN2_GROUND.road.x) < 96 + row * 4) continue;
      out.push([`pine-forest-${n++}`, ids[(n + row) % 3] as Town2Id, fx, by + ((n * 7) % 13)]);
    }
  }
  return out;
}

const Q = TOWN2_GROUND.quay.y;

const SPECS: readonly Spec[] = [
  ...forest(),
  // The upper street: your house and its garden, the oak, a grove for woodcutting.
  ['house', 'house', 990, 672],
  ['oak', 'oak', 1290, 860],
  ['pine-grove-1', 'pine', 150, 420],
  ['pine-grove-2', 'pine_3', 330, 480],
  ['pine-grove-3', 'pine_2', 520, 430],
  ['pine-grove-4', 'pine', 240, 640],
  ['pine-grove-5', 'pine_2', 470, 660],
  ['pine-east-1', 'pine_3', 1400, 470],
  ['pine-east-2', 'pine', 1412, 1060],
  ['fence-house-1', 'fence', 860, 770],
  ['fence-house-2', 'fence', 944, 770],
  ['fence-house-3', 'fence', 1068, 770],
  ['fence-house-4', 'fence', 1152, 770],
  ['lamp-house', 'lamp', 1012, 776],
  ['bush-house-1', 'bush', 804, 700],
  ['bush-house-2', 'bush', 1180, 700],
  ['bush-road-1', 'bush', 610, 880],
  ['bush-road-2', 'bush', 790, 520],
  ['bush-west', 'bush', 60, 760],
  ['bush-tavern', 'bush', 20, 1080],
  ['bush-smithy', 'bush', 1310, 1084],
  ['boulder-1', 'boulder', 560, 300],
  ['boulder-2', 'boulder', 1160, 380],
  ['boulder-3', 'boulder', 1380, 760],
  // The tavern and the smithy, facing south across the square.
  ['tavern', 'tavern', 330, 1104],
  ['smithy', 'smithy', 1040, 1104],
  ['crate-yours', 'crate', 452, 1150],
  ['planter-tavern', 'planter', 212, 1146],
  ['lamp-tavern', 'lamp', 110, 1152],
  ['signpost', 'signpost', 618, 1150],
  ['anvil', 'anvil', 912, 1172],
  // The square: the well on its round paving, benches, the stall, the notice board.
  ['well', 'well', 760, 1268],
  ['bench-well-1', 'bench', 636, 1300],
  ['bench-well-2', 'bench', 886, 1300],
  ['planter-well', 'planter', 760, 1366],
  ['stall', 'stall', 250, 1296],
  ['barrel-stall', 'barrel', 104, 1290],
  ['board', 'notice_board', 1180, 1214],
  ['lamp-west', 'lamp', 470, 1352],
  ['lamp-east', 'lamp', 1050, 1352],
  ['lamp-corner', 'lamp', 1340, 1250],
  ['planter-east', 'planter', 1300, 1160],
  ['crate-cargo-1', 'crate', 560, Q - 12],
  ['crate-cargo-2', 'crate', 590, Q + 2],
  ['crate-cargo-3', 'crate', 532, Q + 6],
  ['crate-cargo-4', 'crate', 860, Q - 6],
  ['crate-cargo-5', 'crate', 890, Q + 6],
  ['crate-cargo-6', 'crate', 872, Q - 30],
  ['barrel-quay-1', 'barrel', 822, Q + 6],
  ['barrel-quay-2', 'barrel', 1150, Q - 6],
  ['barrel-quay-3', 'barrel', 1176, Q + 6],
  ['barrel-quay-4', 'barrel', 470, Q + 2],
  ['net', 'net', 1010, Q - 40],
  ['bucket', 'bucket', 650, Q + 10],
  ['crab', 'crab', 1290, Q + 10],
  // The harbour.
  ['pier', 'pier', 696, Q - 4 + PIER_LENGTH],
  ['lamp-pier', 'lamp', 660, Q - 10 + PIER_LENGTH],
  ['rowboat', 'rowboat', 520, Q + 102],
  ['ship', 'ship', 1080, 2040],
  ['wreck', 'wreck_rock', 110, 1800],
  ['buoy', 'buoy', 560, 1740],
  // Far out past the pier's end, but where its end's view still reaches (lane C's need, B9).
  ['buoy-far', 'buoy', 840, 2084],
  ['gull-1', 'gull', 900, 1620],
  ['gull-2', 'gull', 330, 1680],
  ['gull-3', 'gull', 1200, 1880],
];

/** Tap boxes for the buildings: their doors and fronts, from the drawing's facts. */
function tapFor(id: Town2Id, x: number, y: number, w: number, h: number, base: number) {
  if (id === 'tavern' || id === 'smithy' || id === 'house') {
    // The ground floor's front: a person taps the building, not its roof.
    return { x: x + 8, y: y + base - m(3.2), w: w - 16, h: m(3.2) };
  }
  return { x, y, w, h };
}

function place([name, id, fx, by0]: Spec): Placement2 {
  const p = town2Facts(id);
  // Anything with a walk-up spot stands on a tile edge, so its spot is on the tile in front of its footprint.
  const by = Object.keys(p.spots).length ? Math.round(by0 / T) * T : by0;
  const x = fx - p.foot;
  const y = by - p.base;
  const flat = p.layer === 'ground' || p.layer === 'above' || p.shadow?.kind === 'water';
  let footprint: Placement2['footprint'] = null;
  if (!flat && p.ground.w > 0) {
    const col = Math.floor((fx - p.ground.w / 2) / T);
    const col1 = Math.max(col, Math.ceil((fx + p.ground.w / 2) / T) - 1);
    const rows = Math.max(1, Math.round(p.ground.d / T));
    const row1 = Math.floor((by - 1) / T);
    // Clipped to the town: a tree at the edge stands half outside it.
    const c0 = Math.max(0, col);
    const c1 = Math.min(TOWN2_W / T - 1, col1);
    const r0 = Math.max(0, row1 - rows + 1);
    footprint = c1 >= c0 ? { col: c0, row: r0, cols: c1 - c0 + 1, rows: row1 - r0 + 1 } : null;
  }
  const spots = Object.fromEntries(
    Object.entries(p.spots).map(([k, s]) => [k, { x: x + s.x, y: y + s.y }]),
  );
  return {
    name,
    id,
    x,
    y,
    base: by,
    layer: p.layer,
    footprint,
    spots,
    tap: tapFor(id, x, y, p.w, p.h, p.base),
  };
}

let layout: readonly Placement2[] | null = null;

/**
 * Every piece placed in the town, in drawing order: flat things first, then
 * everything standing by its base line, then what is above (smoke, gulls).
 * Smoke attached to chimneys is listed too, after its building's placement
 * in the order.
 */
export function town2Layout(): readonly Placement2[] {
  if (layout) return layout;
  const placed = SPECS.map(place);
  const smoke = placed.flatMap((p) =>
    town2Facts(p.id).attached.map((a) => {
      const s = town2Facts(a.id);
      return {
        name: `${p.name}-smoke`,
        id: a.id,
        x: p.x + a.x,
        y: p.y + a.y,
        base: p.y + a.y + s.base,
        layer: s.layer,
        footprint: null,
        spots: {},
        tap: { x: p.x + a.x, y: p.y + a.y, w: s.w, h: s.h },
      } satisfies Placement2;
    }),
  );
  const order: Record<Town2Layer, number> = { ground: 0, stand: 1, above: 2 };
  layout = [...placed, ...smoke].sort(
    (a, b) => order[a.layer] - order[b.layer] || (a.layer === 'stand' ? a.base - b.base : 0),
  );
  return layout;
}

/** What a tile is, for walking. */
export type Town2Tile = 'forest' | 'grass' | 'road' | 'cobble' | 'sand' | 'quay' | 'sea' | 'pier';

/** Which ground kinds can be walked on. */
export const TOWN2_SOLID: Readonly<Record<Town2Tile, boolean>> = {
  forest: true,
  grass: false,
  road: false,
  cobble: false,
  sand: false,
  quay: true,
  sea: true,
  pier: false,
};

/** The ground kind under a point. */
export function groundAt(x: number, y: number): Town2Tile {
  const G = TOWN2_GROUND;
  const pierX = 696 - PIER_DECK / 2;
  if (x >= pierX && x < pierX + PIER_DECK && y >= G.quay.y - 4 && y < G.quay.y + PIER_LENGTH)
    return 'pier';
  if (y >= shoreAt(x)) return 'sea';
  // The coping is walked on; the face below it is not.
  if (x >= G.quay.x && y >= G.quay.y + 12) return 'quay';
  if (y < G.forest.h) return 'forest';
  if (x < G.beach.w && y >= G.beach.y) {
    const st = G.beach.stairs;
    const onStairs = x >= st.x && x < st.x + st.w;
    return y < G.beach.y + G.beach.wall && !onStairs ? 'quay' : 'sand';
  }
  if (y >= G.square.y) return 'cobble';
  if (onRoad(x, y)) return 'road';
  return 'grass';
}

/**
 * The walking map: one entry per tile, row by row, true where it is solid
 * (its ground, or a footprint on it). A tile's ground is what is under its
 * middle.
 */
export function town2Walk(): { cols: number; rows: number; solid: Uint8Array; kinds: Town2Tile[] } {
  const cols = TOWN2_W / T;
  const rows = TOWN2_H / T;
  const solid = new Uint8Array(cols * rows);
  const kinds: Town2Tile[] = [];
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++) {
      const k = groundAt(c * T + T / 2, r * T + T / 2);
      kinds.push(k);
      solid[r * cols + c] = TOWN2_SOLID[k] ? 1 : 0;
    }
  for (const p of town2Layout()) {
    const f = p.footprint;
    if (!f) continue;
    for (let r = f.row; r < f.row + f.rows; r++)
      for (let c = f.col; c < f.col + f.cols; c++)
        if (c >= 0 && r >= 0 && c < cols && r < rows) solid[r * cols + c] = 1;
  }
  return { cols, rows, solid, kinds };
}

/** Where the hero first stands: on the square, left of the well. */
export const TOWN2_START = { x: 640, y: 1360 };

export type { Town2Id } from './pieces';
