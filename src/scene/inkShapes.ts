/*
 * The shapes a fight is marked with, cut as the prints are: smooth edges, flat
 * inks, and shadow or menace laid as strokes. All in art pixels, on whatever
 * canvas they are given, filled with its present fill style; nothing here
 * keeps anything or asks what it is drawing for.
 */
import type { Point } from './tileMap';

type Ctx = CanvasRenderingContext2D;
const TURN = 2 * Math.PI;

/** A filled circle. */
export function disc(ctx: Ctx, cx: number, cy: number, r: number): void {
  if (r <= 0) return;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, TURN);
  ctx.fill();
}

/** A circle's edge, `thick` wide, inside `r`. */
export function ring(ctx: Ctx, cx: number, cy: number, r: number, thick = 1): void {
  if (r <= 0) return;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, TURN);
  if (r > thick) {
    ctx.moveTo(cx + r - thick, cy);
    ctx.arc(cx, cy, r - thick, 0, TURN, true);
  }
  ctx.fill();
}

/** A flat ellipse's edge, for the marks at someone's feet, a line and a half thick. */
export function oval(ctx: Ctx, cx: number, cy: number, rx: number, ry: number): void {
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx + 0.75, ry + 0.75, 0, 0, TURN);
  ctx.moveTo(cx + rx - 0.75, cy);
  ctx.ellipse(cx, cy, rx - 0.75, ry - 0.75, 0, 0, TURN, true);
  ctx.fill();
}

/** Traces a wedge of a disc, `half` its angle either side of `facing`; with `inner`, only its rim. */
export function wedgePath(
  ctx: Ctx,
  cx: number,
  cy: number,
  r: number,
  facing: number,
  half: number,
  inner = 0,
): void {
  ctx.beginPath();
  if (inner <= 0) ctx.moveTo(cx, cy);
  ctx.arc(cx, cy, r, facing - half, facing + half);
  if (inner > 0) ctx.arc(cx, cy, inner, facing + half, facing - half, true);
  ctx.closePath();
}

/** Traces the ground within `r` of the line from `a` to `b`: round at both ends. */
export function lanePath(ctx: Ctx, a: Point, b: Point, r: number): void {
  const along = Math.atan2(b.y - a.y, b.x - a.x);
  ctx.beginPath();
  ctx.arc(b.x, b.y, r, along - Math.PI / 2, along + Math.PI / 2);
  ctx.arc(a.x, a.y, r, along + Math.PI / 2, along + (3 * Math.PI) / 2);
  ctx.closePath();
}

/**
 * Graver's strokes across a box, falling the way the prints' shadows do,
 * `gap` apart and `thick` wide, moved along by `shift`: laid inside whatever
 * the canvas is clipped to.
 */
export function strokes(
  ctx: Ctx,
  box: { readonly x: number; readonly y: number; readonly w: number; readonly h: number },
  gap: number,
  thick: number,
  shift = 0,
): void {
  const { x, y, w, h } = box;
  ctx.beginPath();
  // Laid by the room, not the box, so one mark's strokes run on into the next's.
  const first = Math.floor((x + y) / gap) * gap + (((shift % gap) + gap) % gap) - gap;
  for (let s = first; s < x + y + w + h; s += gap) {
    ctx.moveTo(s - y, y);
    ctx.lineTo(s - y + thick, y);
    ctx.lineTo(s - y - h + thick, y + h);
    ctx.lineTo(s - y - h, y + h);
    ctx.closePath();
  }
  ctx.fill();
}

/** A line from `a` to `b`, `thick` wide, tapering to nothing at `b`: an arrow's shaft, a ray, a streak. */
export function taper(ctx: Ctx, a: Point, b: Point, thick: number): void {
  const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
  const nx = ((b.y - a.y) / len) * (thick / 2);
  const ny = (-(b.x - a.x) / len) * (thick / 2);
  ctx.beginPath();
  ctx.moveTo(a.x + nx, a.y + ny);
  ctx.lineTo(b.x, b.y);
  ctx.lineTo(a.x - nx, a.y - ny);
  ctx.closePath();
  ctx.fill();
}

/** A box with its corners rounded off by `r`. */
export function slab(ctx: Ctx, x: number, y: number, w: number, h: number, r: number): void {
  if (w <= 0 || h <= 0) return;
  const c = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + c, y);
  ctx.arcTo(x + w, y, x + w, y + h, c);
  ctx.arcTo(x + w, y + h, x, y + h, c);
  ctx.arcTo(x, y + h, x, y, c);
  ctx.arcTo(x, y, x + w, y, c);
  ctx.closePath();
  ctx.fill();
}
