/*
 * The part of the scene engine that touches a canvas. It is kept thin: where
 * things are, what order they stand in, what the camera sees and how big a
 * pixel is are all worked out by pure functions elsewhere, and this only puts
 * pixels where they say.
 *
 * Everything that never moves (the ground and every thing standing on it) is
 * composed once per palette into one picture of the whole map. A frame copies
 * the part of it the camera sees, then draws over it only what moves (the
 * walker, his shadow, smoke, gulls) and the few standing things that must be
 * drawn again because they stand in front of someone who moves where they
 * overlap. A patch of the frame can be redrawn the same way on its own, so a gull
 * crossing the sky repaints a few pixels round the gull, not the screen.
 */
import type { Palette } from '../art/palette';
import { rasterize, type Picture } from '../art/raster';
import { DETAIL, artH, artW } from '../art/town2/raster';
import type { Box } from './things';
import type { Point } from './tileMap';

/**
 * Each picture is printed once per palette, `DETAIL` dots an art pixel, and
 * is then copied at the scene's scale every frame. Kept for the
 * page's life, so coming back to a scene does not paint it again.
 */
const painted = new WeakMap<Picture, Map<Palette['name'], HTMLCanvasElement | null>>();

/** A picture in a palette, on a canvas of its own; null where the browser cannot draw. */
export function canvasOf(pic: Picture, palette: Palette): HTMLCanvasElement | null {
  let byPalette = painted.get(pic);
  if (!byPalette) {
    byPalette = new Map();
    painted.set(pic, byPalette);
  }
  if (byPalette.has(palette.name)) return byPalette.get(palette.name)!;
  const canvas = paint(pic, palette);
  byPalette.set(palette.name, canvas);
  return canvas;
}

function paint(pic: Picture, palette: Palette): HTMLCanvasElement | null {
  if (typeof ImageData === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = pic.grid.w * DETAIL;
  canvas.height = pic.grid.h * DETAIL;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  // A light around a standing thing would also light the bare paper about it (a
  // halo). The same light is already on the ground beneath, so it is left off
  // here rather than laid twice.
  const image = rasterize(pic, palette, DETAIL, false);
  ctx.putImageData(new ImageData(image.data as Uint8ClampedArray<ArrayBuffer>, image.width), 0, 0);
  return canvas;
}

/**
 * A print ready to copy: a canvas, or a bitmap a worker printed (the C-scale
 * town's, made off the main thread so showing them costs a frame nothing).
 * Always `DETAIL` dots an art pixel; its size in the scene is `artW`, `artH`.
 */
export type Image = HTMLCanvasElement | ImageBitmap;

/** Something to copy onto the frame, with its top-left at whole art pixels. */
export interface Placed {
  readonly image: Image;
  readonly x: number;
  readonly y: number;
}

/** A standing thing, placed, with the line it sorts by. */
export interface Standing extends Placed {
  readonly base: number;
}

/** The box a placed image covers, in art pixels. */
export function boxOf(p: Placed): Box {
  return { x: p.x, y: p.y, w: artW(p.image), h: artH(p.image) };
}

/**
 * The box of something standing still in a composed map, worked out once:
 * every patch drawn asks it of every standing thing, and a picture's size is
 * a call into the browser each time (about a fiftieth of a walking frame's
 * script, measured, before it was kept).
 */
const stillBoxes = new WeakMap<Standing, Box>();
function stillBox(s: Standing): Box {
  let box = stillBoxes.get(s);
  if (!box) {
    box = boxOf(s);
    stillBoxes.set(s, box);
  }
  return box;
}

/**
 * The whole map as it stands with nobody walking: the ground, then every
 * standing thing in depth order. Made once per palette and kept.
 */
export function compose(
  ground: HTMLCanvasElement,
  standing: readonly Standing[],
): HTMLCanvasElement | null {
  const canvas = document.createElement('canvas');
  canvas.width = ground.width;
  canvas.height = ground.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.drawImage(ground, 0, 0);
  for (const s of [...standing].sort((a, b) => a.base - b.base))
    ctx.drawImage(s.image, s.x * DETAIL, s.y * DETAIL);
  return canvas;
}

export interface Frame {
  /** What shows past the map's edges. */
  readonly backdrop: string;
  readonly scale: number;
  readonly camera: Point;
  /** The map with everything that stands still on it (`compose`). */
  readonly still: Image;
  /** Every standing thing, already in `still`, in depth order. */
  readonly standing: readonly Standing[];
  /** Laid on the ground over `still`: the walker's shadow, foam. */
  readonly underfoot: readonly Placed[];
  /** Where a walk on open ground ends, if one is under way. */
  readonly target: Point | null;
  readonly marker: { readonly light: string; readonly ink: string };
  /**
   * Whoever is not in `still` because they move: the walker (and, in a
   * dungeon, whatever comes for him). Each with the line their feet are on.
   */
  readonly actors: readonly Standing[];
  /** Over everything: smoke, gulls. */
  readonly above: readonly Placed[];
  /** Drawn on the ground after what is laid there, before anyone standing: a fight's marks. */
  readonly ground?: ((ctx: CanvasRenderingContext2D) => void) | undefined;
  /** Drawn last, over everything: a fight's health bars and numbers. */
  readonly over?: ((ctx: CanvasRenderingContext2D) => void) | undefined;
}

/** The box the end-of-walk marker covers. */
export function markerBox(at: Point): Box {
  return { x: Math.round(at.x) - 3, y: Math.round(at.y) - 3, w: 7, h: 7 };
}

export function overlaps(a: Box, b: Box): boolean {
  return a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
}

/**
 * What must be drawn again over a patch: the boxes where the still picture
 * is wrong there (under the actors and whatever is laid on the ground), and
 * the standing things that cross those boxes, with the actors among them in
 * depth order. They are drawn clipped to those boxes, so a thing drawn again
 * never lands on one in front of it anywhere else.
 */
export function redrawn(frame: Frame, patch: Box): { boxes: Box[]; list: Standing[] } {
  const boxes: Box[] = [
    ...frame.underfoot.map(boxOf),
    ...(frame.target ? [markerBox(frame.target)] : []),
    ...frame.actors.map(boxOf),
  ].filter((b) => overlaps(b, patch));
  if (boxes.length === 0) return { boxes, list: [] };
  const list: Standing[] = frame.standing.filter((s) => {
    const box = stillBox(s);
    return overlaps(box, patch) && boxes.some((m) => overlaps(m, box));
  });
  for (const actor of frame.actors) {
    if (!overlaps(boxOf(actor), patch)) continue;
    // After anything level with the actor's feet, so the actor is in front.
    const at = list.findIndex((s) => s.base > actor.base);
    list.splice(at === -1 ? list.length : at, 0, actor);
  }
  return { boxes, list };
}

/**
 * Draws one patch of the frame (a box in art pixels, whole numbers), or all
 * of it. Every position is a whole art pixel and the scale whole, so nothing
 * blurs or shimmers.
 */
export function drawFrame(ctx: CanvasRenderingContext2D, frame: Frame, patch: Box): void {
  const { scale, camera, still } = frame;
  ctx.save();
  ctx.setTransform(scale, 0, 0, scale, -camera.x * scale, -camera.y * scale);
  // A print is copied dot for dot where the canvas has its dots, and smoothed where it does not.
  ctx.imageSmoothingEnabled = scale !== DETAIL;
  ctx.beginPath();
  ctx.rect(patch.x, patch.y, patch.w, patch.h);
  ctx.clip();
  const x0 = Math.max(0, patch.x);
  const y0 = Math.max(0, patch.y);
  const x1 = Math.min(artW(still), patch.x + patch.w);
  const y1 = Math.min(artH(still), patch.y + patch.h);
  if (x0 > patch.x || y0 > patch.y || x1 < patch.x + patch.w || y1 < patch.y + patch.h) {
    ctx.fillStyle = frame.backdrop;
    ctx.fillRect(patch.x, patch.y, patch.w, patch.h);
  }
  if (x1 > x0 && y1 > y0) copy(ctx, still, 0, 0, x0, y0, x1, y1);
  for (const p of frame.underfoot) within(ctx, p, patch);
  if (frame.target && overlaps(markerBox(frame.target), patch))
    drawTarget(ctx, frame.target, frame.marker);
  frame.ground?.(ctx);
  const { boxes, list } = redrawn(frame, patch);
  if (list.length > 0) {
    ctx.save();
    ctx.beginPath();
    for (const b of boxes) ctx.rect(b.x, b.y, b.w, b.h);
    ctx.clip();
    const around = within2(bounds(boxes), patch);
    for (const s of list) within(ctx, s, around);
    ctx.restore();
  }
  for (const p of frame.above) within(ctx, p, patch);
  frame.over?.(ctx);
  ctx.restore();
}

/** The smallest box holding every one of `boxes`. */
function bounds(boxes: readonly Box[]): Box {
  let x0 = Infinity;
  let y0 = Infinity;
  let x1 = -Infinity;
  let y1 = -Infinity;
  for (const b of boxes) {
    x0 = Math.min(x0, b.x);
    y0 = Math.min(y0, b.y);
    x1 = Math.max(x1, b.x + b.w);
    y1 = Math.max(y1, b.y + b.h);
  }
  return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
}

/** Where two boxes overlap (empty, with no width, where they do not). */
function within2(a: Box, b: Box): Box {
  const x = Math.max(a.x, b.x);
  const y = Math.max(a.y, b.y);
  return {
    x,
    y,
    w: Math.max(0, Math.min(a.x + a.w, b.x + b.w) - x),
    h: Math.max(0, Math.min(a.y + a.h, b.y + b.h) - y),
  };
}

/**
 * Copies only the part of a placed image inside `clip`. The pixels are the
 * same as copying it whole under a clip (whole art pixels, no smoothing), but
 * a big picture (a building, the shore's foam) redrawn for a figure in front
 * of it costs its overlap with the figure, not its whole size at the scale.
 */
function within(ctx: CanvasRenderingContext2D, p: Placed, clip: Box): void {
  const x0 = Math.max(p.x, clip.x);
  const y0 = Math.max(p.y, clip.y);
  const x1 = Math.min(p.x + artW(p.image), clip.x + clip.w);
  const y1 = Math.min(p.y + artH(p.image), clip.y + clip.h);
  if (x1 <= x0 || y1 <= y0) return;
  copy(ctx, p.image, p.x, p.y, x0, y0, x1, y1);
}

/** Copies the part of an image laid at (x, y) that falls in a box of the scene. */
function copy(
  ctx: CanvasRenderingContext2D,
  image: Image,
  x: number,
  y: number,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
): void {
  const w = x1 - x0;
  const h = y1 - y0;
  ctx.drawImage(image, (x0 - x) * DETAIL, (y0 - y) * DETAIL, w * DETAIL, h * DETAIL, x0, y0, w, h);
}

/** Lays a whole image with its corner at (x, y), at its size in art pixels. */
export function lay(ctx: CanvasRenderingContext2D, image: Image, x: number, y: number): void {
  ctx.drawImage(image, x, y, artW(image), artH(image));
}

/** Where the walk ends: a small cut diamond on the ground, inked round. */
function drawTarget(ctx: CanvasRenderingContext2D, at: Point, colours: Frame['marker']): void {
  const x = Math.round(at.x) + 0.5;
  const y = Math.round(at.y) + 0.5;
  for (const [r, ink] of [
    [3.5, colours.ink],
    [2.1, colours.light],
  ] as const) {
    ctx.fillStyle = ink;
    ctx.beginPath();
    ctx.moveTo(x - r, y);
    ctx.lineTo(x, y - r);
    ctx.lineTo(x + r, y);
    ctx.lineTo(x, y + r);
    ctx.closePath();
    ctx.fill();
  }
}
