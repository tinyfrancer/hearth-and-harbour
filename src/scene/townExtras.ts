/*
 * What the town draws beside its painted picture to say what can be tapped
 * (`townMarks.ts` decides; this draws): lane B's markers over things, their
 * ring under the one a tap would use, a beacon spreading on the water round
 * the boat while somewhere new is open, and the pieces this scene places
 * itself (the boat's sign, its bow lantern). All in art pixels on the town's
 * own canvas, as crisp as the town, and each says where it draws so only
 * those patches are drawn again.
 */
import type { Palette } from '../art/palette';
import { DETAIL, artH, artW } from '../art/town2/raster';
import { lay, type Standing } from './draw';
import { townMarker, townPointer, townRing, type PointerDirection } from './fromLaneB';
import type { TimeOfDay } from './daylight';
import type { Play } from './play';
import type { StageExtra } from './stage';
import type { Box, Scene } from './things';
import { pieceBox, STAND_IN_PIECES } from './town2';
import {
  BOAT_HULL,
  BEACON,
  BEACON_MS,
  markFrame,
  marksNow,
  ringOf,
  type BoatPointer,
  type MarkOptions,
} from './townMarks';
import type { Point } from './tileMap';

export interface TownExtraInput {
  readonly scene: Scene;
  readonly play: Play;
  /** The time of day the town's picture is in now. */
  readonly time: TimeOfDay;
  /** The page's clock, ms: what steps the markers and spreads the beacon. */
  readonly now: number;
  readonly marks: MarkOptions;
  /** The thing a tap beside the hero would use (`ringed`), or none. */
  readonly ring: string | null;
  /** The chevron at the screen's edge toward the boat (`boatPointer`), or none. */
  readonly pointer?: BoatPointer | null;
  /**
   * The hero is away running a dungeon unattended (S16): the boat is gone from
   * its mooring. `water` is the town's still, whose open water under the boat
   * is laid over where it was moored; the lantern in its bow goes with it.
   */
  readonly away?: { readonly water: CanvasImageSource } | null;
}

/**
 * A plain chevron for the screen's edge, drawn here until lane B's
 * `townPointer2` is in: gold, keyed in ink, its tip at `at` (art pixels),
 * nudged toward where it points as the markers bob. 10 by 13 before the key.
 */
function plainPointer(
  ctx: CanvasRenderingContext2D,
  at: Point,
  dir: PointerDirection,
  frame: number,
  gold: string,
  ink: string,
): void {
  const nudge = [0, 1, 2, 1][frame % 4]!;
  const turn = { right: 0, down: 0.5, left: 1, up: 1.5 }[dir as 'right'] ?? 0;
  ctx.save();
  ctx.translate(at.x, at.y);
  ctx.rotate(turn * Math.PI);
  ctx.translate(nudge - 2, 0);
  for (const [grow, colour] of [
    [1.2, ink],
    [0, gold],
  ] as const) {
    ctx.fillStyle = colour;
    ctx.beginPath();
    ctx.moveTo(grow * 1.4, 0);
    ctx.lineTo(-6 - grow, -7 - grow * 1.4);
    ctx.lineTo(-10.5 - grow, -7 - grow * 1.4);
    ctx.lineTo(-4.5 - grow, 0);
    ctx.lineTo(-10.5 - grow, 7 + grow * 1.4);
    ctx.lineTo(-6 - grow, 7 + grow * 1.4);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

/** One ring of the beacon on the water: a cut line, broken in three as ripples are. */
function ripple(ctx: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number) {
  ctx.lineWidth = 1.4;
  for (let i = 0; i < 3; i++) {
    const from = (i / 3) * 2 * Math.PI + 0.35;
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, from, from + 1.6);
    ctx.stroke();
  }
}

/**
 * Where the rowing boat is moored, as drawn (its picture's box, art pixels):
 * covered with open water while the hero is away in it.
 */
export const MOORING = {
  x: BOAT_HULL.x - 2,
  y: BOAT_HULL.y - 2,
  w: BOAT_HULL.w + 4,
  h: BOAT_HULL.h + 6,
};

/** The town's extra drawing for a frame. */
export function townExtra(input: TownExtraInput, palette: Palette): StageExtra {
  const gold = palette.colours.gold1;
  const actors: Standing[] = [];
  const boxes: Box[] = [];
  const own = new Set(input.scene.things.map((t) => t.id));
  const away = input.away ?? null;
  for (const { piece } of STAND_IN_PIECES) {
    if (!own.has(piece.id)) continue;
    // The bow lantern rides in the boat: away with it.
    if (away && piece.id === 'boat_lantern') continue;
    const image = piece.picture(input.time, input.now);
    if (!image) continue;
    const box = pieceBox(piece);
    actors.push({ image, x: box.x, y: box.y, base: piece.base });
    boxes.push(box);
  }
  const frame = markFrame(input.now);
  const drawn = marksNow(input.scene, input.play, input.marks).flatMap((m) => {
    const mark = townMarker(m.kind, frame, input.time, m.size);
    if (!mark) return [];
    const x = Math.round(m.at.x - mark.anchor.x);
    const y = Math.round(m.at.y - mark.anchor.y);
    boxes.push({ x: x - 1, y: y - 1, w: artW(mark.canvas) + 2, h: artH(mark.canvas) + 2 });
    return [{ image: mark.canvas, x, y }];
  });
  const thing = input.ring ? input.scene.things.find((t) => t.id === input.ring) : undefined;
  const ring = thing ? ringOf(thing) : null;
  const ringMark = ring ? townRing(2 * ring.rx, frame, input.time) : null;
  const ringAt =
    ring && ringMark
      ? { x: Math.round(ring.x - ringMark.anchor.x), y: Math.round(ring.y - ringMark.anchor.y) }
      : null;
  if (ringMark && ringAt)
    boxes.push({
      x: ringAt.x - 1,
      y: ringAt.y - 1,
      w: artW(ringMark.canvas) + 2,
      h: artH(ringMark.canvas) + 2,
    });
  // While somewhere new is open: the beacon spreading on the water round the boat.
  const beacon = input.marks.somewhereNew && !input.marks.panelOpen;
  if (beacon)
    boxes.push({
      x: BEACON.x - BEACON.rx - 22,
      y: BEACON.y - BEACON.ry - 8,
      w: 2 * BEACON.rx + 44,
      h: 2 * BEACON.ry + 16,
    });
  const spread = (((input.now % BEACON_MS) + BEACON_MS) % BEACON_MS) / BEACON_MS;
  // The way to the boat from off the screen: lane B's chevron, or a plain one until it is in.
  const pointer = input.pointer ?? null;
  const pointed = pointer ? townPointer(pointer.dir, frame, input.time) : null;
  const pointerAt =
    pointer && pointed
      ? {
          x: Math.round(pointer.at.x - pointed.anchor.x),
          y: Math.round(pointer.at.y - pointed.anchor.y),
        }
      : null;
  if (pointer)
    boxes.push(
      pointed && pointerAt
        ? {
            x: pointerAt.x - 1,
            y: pointerAt.y - 1,
            w: artW(pointed.canvas) + 2,
            h: artH(pointed.canvas) + 2,
          }
        : { x: pointer.at.x - 16, y: pointer.at.y - 16, w: 32, h: 32 },
    );
  if (away) boxes.push(MOORING);
  return {
    actors,
    boxes,
    ground:
      ringAt || beacon || away
        ? (ctx) => {
            // The empty mooring: the open water just under it, laid where the boat lay.
            if (away)
              ctx.drawImage(
                away.water,
                MOORING.x * DETAIL,
                (MOORING.y + MOORING.h) * DETAIL,
                MOORING.w * DETAIL,
                MOORING.h * DETAIL,
                MOORING.x,
                MOORING.y,
                MOORING.w,
                MOORING.h,
              );
            if (beacon) {
              // Two rings, a step behind each other, fading as they spread.
              for (const phase of [0, 0.5]) {
                const t = (spread + phase) % 1;
                ctx.globalAlpha = 1 - t;
                ctx.strokeStyle = gold;
                ripple(ctx, BEACON.x, BEACON.y, BEACON.rx + t * 20, BEACON.ry + t * 6);
              }
              ctx.globalAlpha = 1;
            }
            if (ringMark && ringAt) lay(ctx, ringMark.canvas, ringAt.x, ringAt.y);
          }
        : undefined,
    over:
      drawn.length || pointer
        ? (ctx) => {
            for (const d of drawn) lay(ctx, d.image, d.x, d.y);
            if (pointer && pointed && pointerAt) lay(ctx, pointed.canvas, pointerAt.x, pointerAt.y);
            else if (pointer)
              plainPointer(ctx, pointer.at, pointer.dir, frame, gold, palette.colours.ink1);
          }
        : undefined,
  };
}
