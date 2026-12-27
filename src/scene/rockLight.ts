/*
 * The light on the rock. After dark something kindles on top of it now and
 * then, for a few breaths; with the right thing on show at home, it stays.
 * Nobody in town explains it (docs/design.md, section 12).
 */
import type { TimeOfDay } from './daylight';
import type { Box } from './things';
import type { Point } from './tileMap';

/** The find that has a lamp cut into it. */
export const LAMP_STONE = 'lamp_stone';

/** The top of the rock, where a lamp would stand, in the town's art pixels. */
export const ROCK_TOP: Point = { x: 72, y: 1688 };

/** Everything the light touches: its rings, and its path on the water. */
export const ROCK_LIGHT_BOX: Box = { x: 20, y: 1634, w: 104, h: 218 };

/** From one kindling to the next, and how long it burns and takes to come and go, ms. */
const ROUND_MS = 48_000;
const BURNS_MS = 13_000;
const COMES_MS = 1_800;
/** It is printed at so many strengths, as everything here is flat ink. */
const STEPS = 6;

/** How brightly it burns, 0 to 1, by the app's clock. */
export function rockLight(now: number, time: TimeOfDay, kept: boolean): number {
  if (time !== 'dusk') return 0;
  if (kept) return 1;
  const at = ((now % ROUND_MS) + ROUND_MS) % ROUND_MS;
  if (at >= BURNS_MS) return 0;
  const level = Math.min(at, BURNS_MS - at) / COMES_MS;
  return Math.min(1, Math.ceil(level * STEPS) / STEPS);
}

const RINGS = [
  [46, 'rgb(255 140 60 / 16%)'],
  [31, 'rgb(255 160 66 / 24%)'],
  [17, 'rgb(255 190 92 / 38%)'],
] as const;

/** A flame's outline standing on (0, 0), `h` tall, its tip blown `lean` to one side. */
function flame(ctx: CanvasRenderingContext2D, h: number, w: number, lean: number): void {
  ctx.beginPath();
  ctx.moveTo(lean, -h);
  ctx.bezierCurveTo(w * 0.5 + lean * 0.4, -h * 0.62, w, -h * 0.42, w * 0.62, -h * 0.12);
  ctx.quadraticCurveTo(0, h * 0.12, -w * 0.62, -h * 0.12);
  ctx.bezierCurveTo(-w, -h * 0.42, -w * 0.35 + lean * 0.4, -h * 0.55, lean, -h);
  ctx.closePath();
}

/** Draws it over the town, in art pixels, at a strength `rockLight` gave. */
export function drawRockLight(ctx: CanvasRenderingContext2D, level: number, now: number): void {
  if (level <= 0) return;
  const frame = Math.floor(now / 170);
  const lean = [0, 1.1, 0.4, -0.9, -0.3, 0.8][((frame % 6) + 6) % 6]!;
  ctx.save();
  ctx.translate(ROCK_TOP.x, ROCK_TOP.y);
  ctx.globalAlpha = level;
  for (const [r, colour] of RINGS) {
    ctx.fillStyle = colour;
    ctx.beginPath();
    ctx.ellipse(0, -7, r + lean * 0.5, r * 0.94, 0, 0, 2 * Math.PI);
    ctx.fill();
  }
  // Its path on the water at the rock's foot: cut strokes, shorter as they come nearer.
  ctx.fillStyle = '#ffb257';
  for (let i = 0; i < 5; i += 1) {
    const wide = 15 - i * 2 + ((frame + i) % 3);
    ctx.globalAlpha = level * (0.75 - i * 0.12);
    ctx.fillRect(-wide / 2 + (i % 2 ? 4 : -3), 130 + i * 6.5, wide, 1.8);
  }
  ctx.globalAlpha = level;
  const tall = 15 * (0.55 + 0.45 * level) + (frame % 2);
  flame(ctx, tall, 6.4, lean * 1.6);
  ctx.lineWidth = 2.6;
  ctx.lineJoin = 'round';
  ctx.strokeStyle = '#12132a';
  ctx.stroke();
  ctx.fillStyle = '#ff8a3c';
  ctx.fill();
  flame(ctx, tall * 0.62, 3.9, lean);
  ctx.fillStyle = '#ffe2a0';
  ctx.fill();
  ctx.restore();
}
