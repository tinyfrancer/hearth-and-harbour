/*
 * What this scene takes from lane B, in one place: the harbour chart and its
 * pieces (B15), the town's markers, ring and edge-of-screen pointer (B15b,
 * B16), the ferryman, the boat's sign and its bow lantern, painted for the
 * page. Lane B's B16 markers (a `'large'` size, `townPointer2`) are read
 * through a local signature (`laneB` below), so this scene ran on `main`
 * before they landed: a small marker and a pointer of its own until then.
 */
import { CHART2_H, CHART2_HOME, CHART2_LANDINGS, CHART2_W, chartRoute2 } from '../art/chart';
import { DETAIL } from '../art/town2/raster';
import type { TimeOfDay } from './daylight';
import type { Townsfolk2 } from './figures2';
import { drawn, EMBER, INK, marker, pointer, ring, type MarkKind } from '../ink/marks';
import { Seen, sheet, whenIn } from '../ink/ink';
import {
  chartBoatToken,
  chartFlag,
  chartPennantSign,
  emblem,
  seal,
  type ChartState,
} from '../ink/signs';
import job from '../ink/job.json';
import type { Point } from './tileMap';

const canPaint = (): boolean => typeof ImageData !== 'undefined' && typeof document !== 'undefined';

/* ----- The harbour chart ----- */

/** A piece of the chart painted: its canvas and the point of it that goes on its spot (art pixels). */
export interface ChartPiece {
  readonly canvas: HTMLCanvasElement;
  readonly anchor: Point;
}

/** The map, its landings and home. */
export interface HarbourChart {
  /** The map, `DETAIL` dots an art pixel; null where nothing paints (tests). */
  readonly canvas: HTMLCanvasElement | null;
  readonly width: number;
  readonly height: number;
  /** Each landing's place on the map, by dungeon id (and `unknown_1`... for landings to come). */
  readonly landings: Readonly<Record<string, Point>>;
  /** The harbour, where the route starts. */
  readonly home: Point;
}

let chart: HarbourChart | null = null;

/** The harbour chart, kept. Its paper is painted on when its print is in. */
export function harbourChart(): HarbourChart {
  if (chart && (chart.canvas || !canPaint())) return chart;
  let canvas: HTMLCanvasElement | null = null;
  if (canPaint()) {
    canvas = document.createElement('canvas');
    canvas.width = CHART2_W * DETAIL;
    canvas.height = CHART2_H * DETAIL;
    const c = canvas.getContext('2d');
    if (c) {
      c.fillStyle = '#d9c493';
      c.fillRect(0, 0, canvas.width, canvas.height);
      const print = sheet('chart.webp');
      whenIn([print], () => c.drawImage(print.now!, 0, 0, c.canvas.width, c.canvas.height));
    }
  }
  chart = {
    canvas,
    width: CHART2_W,
    height: CHART2_H,
    landings: CHART2_LANDINGS,
    home: CHART2_HOME,
  };
  return chart;
}

/** A sign drawn once, `w` by `h` art pixels, its origin at the anchor. */
const chartSign = (
  key: string,
  w: number,
  h: number,
  anchor: Point,
  draw: (c: CanvasRenderingContext2D) => void,
): ChartPiece | null =>
  drawn(`chart ${key}`, w, h, anchor, (c) => {
    c.translate(anchor.x, anchor.y);
    draw(c);
  });

/** What the chart's marker is for each state a landing can be in, by lane A's states. */
const MARKER_STATE: Readonly<Record<string, ChartState>> = {
  open: 'open',
  cleared: 'cleared',
  locked: 'locked',
  soon: 'unknown',
  selected: 'selected',
};

/** A landing's marker for its state, or the ring round the one picked (`'selected'`). */
export function chartMarker(state: string): ChartPiece | null {
  const s = MARKER_STATE[state];
  if (!s) return null;
  return s === 'selected'
    ? chartSign(s, 34, 34, { x: 17, y: 17 }, (c) => chartFlag(c, s))
    : s === 'unknown'
      ? chartSign(s, 16, 16, { x: 8, y: 8 }, (c) => chartFlag(c, s))
      : chartSign(s, 20, 24, { x: 5, y: 20 }, (c) => chartFlag(c, s));
}

/** A dungeon's emblem beside its landing, flat while it is locked; null for one with none. */
export function chartEmblem(id: string, silhouette = false): ChartPiece | null {
  return Object.hasOwn(CHART2_LANDINGS, id) && !id.startsWith('unknown')
    ? chartSign(`emblem ${id} ${silhouette}`, 24, 24, { x: 12, y: 12 }, (c) => {
        emblem(c, id, 20, silhouette ? '#8a7350' : undefined);
      })
    : null;
}

/** The rowboat that sails along the route, facing the way it goes. */
export function chartBoat(facing: 'left' | 'right' = 'right'): ChartPiece | null {
  return chartSign(`boat ${facing}`, 24, 24, { x: 12, y: 16 }, (c) => {
    if (facing === 'left') c.scale(-1, 1);
    chartBoatToken(c);
  });
}

/** One dot of a route. */
export function chartDot(): ChartPiece | null {
  return chartSign('dot', 6, 6, { x: 3, y: 3 }, (c) => {
    for (const [r, f] of [
      [2.1, INK],
      [1.2, EMBER],
    ] as const) {
      c.fillStyle = f;
      c.beginPath();
      c.arc(0, 0, r, 0, 7);
      c.fill();
    }
  });
}

/** The route's dots from home to a landing. */
export function chartRoute(from: Point, to: Point): Point[] {
  return chartRoute2(from, to);
}

/* ----- The town's markers and ring (lane B's, B15b) ----- */

/** What a marker over a tappable thing says it is for. */
export type MarkerKind = MarkKind;

/** How many frames a marker has, and how long each shows. */
export const MARKER_FRAMES = 4;
export const MARKER_FRAME_MS = 180;

/** A marker or the ring painted: its canvas and the point of it that goes on its spot. */
export interface TownMark {
  readonly canvas: HTMLCanvasElement;
  readonly anchor: Point;
}

/** How big a marker is: lane B's quiet one, or the larger one for across the square (B16). */
export type MarkerSize = 'small' | 'large';

/** Whether the chevrons point eight ways; and whether there is a larger marker. */
export const diagonalPointersIn = (): boolean => true;
export const largeMarkersIn = (): boolean => true;

/** A marker for something tappable in town, by kind, at a frame of its bob. */
export const townMarker = (
  kind: MarkerKind,
  frame: number,
  _time: TimeOfDay,
  size: MarkerSize = 'small',
): TownMark | null => marker(kind, ((frame % 4) + 4) % 4, size);

/** Which way the edge-of-screen pointer points: four ways, and the diagonals once lane B draws them. */
export type PointerDirection =
  'left' | 'right' | 'up' | 'down' | 'up-left' | 'up-right' | 'down-left' | 'down-right';

/** The arrow at the edge of the screen. */
export const townPointer = (
  direction: PointerDirection,
  frame: number,
  _time: TimeOfDay,
): TownMark | null => pointer(direction, ((frame % 4) + 4) % 4);

/** The ring round the thing a tap would use, `w` across, at a frame. */
export const townRing = (w: number, frame: number, _time: TimeOfDay): TownMark | null =>
  ring(Math.max(16, Math.round(w)), ((frame % 4) + 4) % 4);

/* ----- The ferryman, the boat's sign and its lantern (lane B's, B15b) ----- */

/** The ferryman's figure. */
export const FERRYMAN_FIGURE: Townsfolk2 = 'ferryman';

/** A town piece this scene places itself (the art lane's layout does not hold these). */
export interface StandInPiece {
  readonly id: string;
  /** Where its foot is, in town pixels: the middle of its foot on its base line. */
  readonly foot: Point;
  /** Its print at a time of day. */
  picture(time: TimeOfDay, now?: number): Seen;
  readonly w: number;
  readonly h: number;
  /** The line it is sorted by among those standing. */
  readonly base: number;
  /** Its picture's top-left, from its foot. */
  readonly offset: Point;
  /** How wide it is itself: the rest of its print is the shadow it throws, which is nothing to tap. */
  readonly body: number;
}

const pieces = new Map<string, Seen>();

function placed(
  id: 'boat_sign' | 'boat_lantern',
  foot: Point,
  base: number,
  body?: number,
): StandInPiece {
  const [w, h, ax, ay] = job[id] as [number, number, number, number];
  return {
    id,
    foot,
    w: w / DETAIL,
    h: h / DETAIL,
    base,
    offset: { x: ax / DETAIL, y: ay / DETAIL },
    body: body ?? w / DETAIL,
    picture: (time) => {
      const key = `${id} ${time}`;
      let p = pieces.get(key);
      if (!p) pieces.set(key, (p = new Seen(`job/${id}.${time}.webp`, w, h)));
      return p;
    },
  };
}

/** Where the foot of the rowing boat's bow lantern is. */
const BOAT_LANTERN_AT: Point = { x: 566, y: 1491 };

/**
 * The boat's sign, on the quay west of the ferryman, where it reads over the
 * boat from the square and keeps the way down to the boat open.
 */
export const BOAT_SIGN: StandInPiece = placed(
  'boat_sign',
  { x: 14 * 24 + 12, y: 59 * 24 + 22 },
  59 * 24 + 22,
  44,
);

/** The lantern in the boat's bow: drawn right after the boat (it is in it). */
export const BOAT_LANTERN: StandInPiece = placed('boat_lantern', BOAT_LANTERN_AT, 1523);

/* ----- The cave ----- */

/** Which drawing a creature is, by the rules' id for it. */
export const foeArtId = (monster: string): string => monster;

/* ----- A dungeon's day on the chart ----- */

export { modifierIcon } from '../art/dungeonIcons';

/** How often the chart's pennant flutters a frame. */
export const PENNANT_FRAME_MS = 200;

/** The chart's pennant for a landing with a modifier today, at a frame of its flutter. */
export function chartPennant(frame = 0): ChartPiece | null {
  const f = ((frame % 4) + 4) % 4;
  return chartSign(`pennant ${f}`, 22, 28, { x: 3, y: 25 }, (c) => chartPennantSign(c, f));
}

/** A dungeon's seal: bronze once cleared, or gold. */
export function chartSeal(id: string, tier: 'cleared' | 'gold'): ChartPiece | null {
  const gold = tier === 'gold';
  return drawn(`seal ${id} ${tier}`, 32, gold ? 38 : 32, { x: 16, y: 16 }, (c) =>
    seal(c, id, gold),
  );
}
