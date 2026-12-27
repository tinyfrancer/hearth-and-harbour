/*
 * The one place the C-scale town gets its people from: the hero in the
 * player's look and gear, and the townsfolk by today's ids, from lane B's
 * door (`src/art/character2.ts`). Nothing else in the scene looks at how a
 * figure is drawn: it gets canvases of the declared size with the soles'
 * middle at the declared anchor, lit by whatever lights the scene hands in.
 *
 * A figure is painted either onto a canvas here (the hero, whose look and gear
 * change, and anyone who walks about) or as plain pixels (`pixels`), which a
 * worker can make: the townsfolk who stand still are painted off the main
 * thread with the rest of the town.
 *
 * Walking and breathing (lane B's B9) come through the same door as poses:
 * which of lane B's facings and which frame. Only the doors and constants
 * are relied on, never what the frames look like, so lane B can redraw them.
 */
import type { Look } from '../art/character';
import { STRIKE2_FRAMES, WALK2_FRAMES, WALK2_STRIDE, type Facing2 } from '../art/figures';
import { DETAIL } from '../art/town2/raster';
import type { Glow } from '../art/raster';
import { FOLK_INK, folkArt } from '../ink/folk';
import { DUSK_DARK, heroArt, isBow, lightColour, warmHero, type PoseSet } from '../ink/hero';
import { ready, tint, whenIn, type InkArt } from '../ink/ink';
import type { TimeOfDay } from './daylight';
import type { Facing, Play, Way } from './play';

/** A C-scale figure's canvas, in art pixels: room for a person 64 tall, a full swing and what they hold. */
export const FIGURE2_W = 152;
export const FIGURE2_H = 136;
/** The column the figure stands on, facing right; facing left it is the mirror of it (`FIGURE2_W - 1 - x`). */
export const FIGURE2_ANCHOR_X = 64;
/** The row of the soles of the feet: the figure's base line, its lowest row drawn. */
export const FIGURE2_SOLE_Y = 105;
const W = FIGURE2_W;
const H = FIGURE2_H;
const ANCHOR_X = FIGURE2_ANCHOR_X;
const SOLE_Y = FIGURE2_SOLE_Y;

/** The frames of a breath as printed, and how long each shows. */
export const IDLE2_FRAMES = 4;
export const IDLE2_FRAME_MS = 420;

/** The townsfolk, by lane B's ids: the three with work to offer, and the villagers. */
export const TOWNSFOLK2 = [
  'smith',
  'trader',
  'pirate',
  'alewife',
  'market',
  'docker',
  'elder',
  'ferryman',
] as const;
export type Townsfolk2 = (typeof TOWNSFOLK2)[number];

/**
 * How a figure stands this frame: walking (a frame of lane B's stride, in
 * one of its facings), striking (a frame of the hero's blow, in one of its
 * facings), or standing (a frame of the breath, facing left or right, the
 * left the mirror of the right).
 */
export interface Pose2 {
  readonly walking: boolean;
  readonly facing: Facing2;
  readonly frame: number;
  /** A frame of the hero's blow (`STRIKE2_FRAMES`), not of the walk or the breath. */
  readonly striking?: boolean;
}

/** Standing as drawn: facing right, breath out. */
export const STANDING2: Pose2 = { walking: false, facing: 'right', frame: 0 };

/** Every pose a walker can show: each facing's stride, and the breath each way. */
export const POSES2: readonly Pose2[] = [
  ...(['right', 'left', 'down', 'up'] as const).flatMap((facing) =>
    Array.from({ length: WALK2_FRAMES }, (_, frame) => ({ walking: true, facing, frame })),
  ),
  ...(['right', 'left', 'down', 'up'] as const).flatMap((facing) =>
    Array.from({ length: IDLE2_FRAMES }, (_, frame) => ({ walking: false, facing, frame })),
  ),
];

/** Every frame of the hero's blow, in each facing: what a fight warms ahead as well. */
export const STRIKE_POSES2: readonly Pose2[] = (['right', 'left', 'down', 'up'] as const).flatMap(
  (facing) =>
    Array.from({ length: STRIKE2_FRAMES }, (_, frame) => ({
      walking: false,
      facing,
      frame,
      striking: true,
    })),
);

/** A pose as a short key, for keeping its pictures. */
export const poseKey = (p: Pose2): string =>
  `${p.striking ? 'k' : p.walking ? 'w' : 's'}${p.facing}${p.frame}`;

/** The column of the canvas the soles' middle is on, in this pose. */
export const anchorOf = (p: Pose2): number => (p.facing === 'left' ? W - 1 - ANCHOR_X : ANCHOR_X);

/**
 * Which of lane B's facings a walker going `way` shows, having last gone
 * `side` across. The one place this is decided.
 *
 * Toward the camera, lane B's down frames; away, its back view (B10b's
 * `'up'`); across, and on any diagonal `wayAfter` keeps across, the side
 * frames of the way he goes, never mirrored here (lane B's `'left'` keeps the
 * sword in his right hand).
 */
export function walkFacing(way: Way, side: Facing): Facing2 {
  if (way === 'down') return 'down';
  if (way === 'up') return 'up';
  return side;
}

/**
 * The frame of a stride after walking `walked` art pixels from where the
 * walk began: by distance, never by time, so the planted foot stays put on
 * the ground at any speed. `stride` is how far the ground moves under the
 * feet a frame (lane B's `WALK2_STRIDE` for the hero, `TOWNSFOLK2_STRIDE`
 * for the townsfolk).
 */
export function strideFrame(walked: number, stride: number): number {
  return Math.floor(Math.max(0, walked) / stride) % WALK2_FRAMES;
}

/** The frame of the breath at `now` (the scene's clock), a little out of step by `phase`. */
export function breathFrame(now: number, phase = 0): number {
  return Math.floor(Math.max(0, now + phase) / IDLE2_FRAME_MS) % IDLE2_FRAMES;
}

/** The hero's pose as he walks or stands (`play`), at the scene's time `now`. */
export function heroPose(play: Play, now: number): Pose2 {
  if (play.walker.path.length > 0)
    return {
      walking: true,
      facing: walkFacing(play.way ?? 'across', play.facing),
      frame: strideFrame(play.walked - (play.strideFrom ?? 0), WALK2_STRIDE),
    };
  // Standing, he faces the way he last went; at the very start, toward us.
  return {
    walking: false,
    facing: play.way ? walkFacing(play.way, play.facing) : 'down',
    frame: breathFrame(now),
  };
}

/** A figure as the C-scale town shows it. */
export interface Figure2 {
  /** The canvas's size: always `FIGURE2_W` x `FIGURE2_H`. */
  readonly w: number;
  readonly h: number;
  /** Where its drawn pixels lie standing as drawn (facing right), inclusive: crown to soles, and side to side. */
  readonly drawn: {
    readonly top: number;
    readonly bottom: number;
    readonly left: number;
    readonly right: number;
  };
  /**
   * The figure in a pose, at `DETAIL` dots an art pixel, in a time of
   * day's colours, lit by `glows` (in the canvas's own pixels, as the caller
   * has placed it). Empty pixels stay empty: the ground beneath is already
   * lit. Painted onto `into` if given (a canvas of the figure's size, to
   * reuse one), else a new canvas. Null where nothing can be painted (no
   * canvas, as in tests).
   */
  paint(
    pose: Pose2,
    time: TimeOfDay,
    glows: readonly Glow[],
    into?: HTMLCanvasElement,
  ): HTMLCanvasElement | null;
  /** Fetches the prints it is made of ahead of need. */
  warm(): Promise<void>;
}

/** Which way a figure faces as printed. */
const wayOf = (f: Facing2): 0 | 2 | 4 => (f === 'down' ? 0 : f === 'up' ? 4 : 2);
/** The column the soles' middle is on: mirrored, one dot over, as `anchorOf` has it. */
const footOf = (pose: Pose2): number => anchorOf(pose) + (pose.facing === 'left' ? 1 : 0);

/** The player's character in their look and gear, as the C-scale town shows them. */
export function heroFigure2(look: Look, worn: readonly string[]): Figure2 {
  const bow = worn.some(isBow);
  return figureOf(
    (pose) => {
      const set: PoseSet = pose.striking
        ? bow
          ? 'shoot'
          : 'strike'
        : pose.walking
          ? 'walk'
          : 'idle';
      return heroArt(look, worn, set, wayOf(pose.facing), pose.frame, {
        ax: footOf(pose),
        ay: SOLE_Y,
        left: pose.facing === 'left',
      });
    },
    () => warmHero(look, worn),
  );
}

/** One of the townsfolk by today's id, or null for an id nobody has drawn. */
export function townsfolkFigure2(id: string): Figure2 | null {
  if (!FOLK_INK.includes(id)) return null;
  const art = (pose: Pose2): InkArt =>
    folkArt(id, pose.walking ? 1 : 0, wayOf(pose.facing), pose.frame, {
      ax: footOf(pose),
      ay: SOLE_Y,
      left: pose.facing === 'left',
    });
  return figureOf(art, () => new Promise((done) => whenIn(art(STANDING2).needs, done)));
}

/** How brightly the lights given fall on someone whose soles' middle is at (x, y), 0 to 1. */
export function lampOn(glows: readonly Glow[], x: number, y: number): number {
  let sum = 0;
  for (const g of glows) {
    const d = Math.hypot(g.x - x, (g.y - (y - 24)) * 1.15) / (g.radius * 1.7);
    if (d < 1) sum += (1 - d) * Math.min(1, g.strength * 2.6);
  }
  return Math.min(1, sum);
}

function figureOf(art: (pose: Pose2) => InkArt, warm: () => Promise<void>): Figure2 {
  return {
    w: W,
    h: H,
    drawn: { top: SOLE_Y - 64, bottom: SOLE_Y, left: ANCHOR_X - 14, right: ANCHOR_X + 15 },
    warm,
    paint(pose, time, glows, into) {
      if (typeof ImageData === 'undefined' || typeof document === 'undefined') return null;
      const print = art(pose);
      if (!ready(print.needs)) {
        whenIn(print.needs, () => undefined);
        return null;
      }
      const canvas = into ?? document.createElement('canvas');
      if (canvas.width !== W * DETAIL) canvas.width = W * DETAIL;
      if (canvas.height !== H * DETAIL) canvas.height = H * DETAIL;
      const ctx = canvas.getContext('2d');
      if (!ctx) return null;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      print.draw(ctx, DETAIL, time);
      if (time === 'dusk')
        tint(ctx, lightColour({ dark: DUSK_DARK, lamp: lampOn(glows, footOf(pose), SOLE_Y) }));
      return canvas;
    },
  };
}
