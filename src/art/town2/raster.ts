/**
 * Prints a C-scale picture, and keeps the result on canvases so it is pulled
 * once and reused. Cells become labels, labels become ink (../print/press.ts),
 * and the lights in it are shed over the sheet (../print/light.ts).
 *
 * A picture is printed at `detail` dots a cell. Menus print at exactly the
 * dots their canvas has; scenes print once at `DETAIL` and scale.
 */
import { deviceSize } from '../canvas';
import { shedOn, type RgbaImage } from '../raster';
import { layInks, layLabels } from '../print/inks';
import { pressCut } from '../print/cut';
import { press, type Inks } from '../print/press';
import type { Picture2, TGrid } from './cells';
import type { Palette2 } from './ramps';

/**
 * Dots a cell for everything a scene keeps on a canvas. Two: a phone shows a
 * cell on three of its own pixels, and a print scaled up by half stays clean
 * (its edges are soft already, and it is drawn smoothed), where three would
 * put the town past the largest canvas a phone allows.
 */
export const DETAIL = 2;

interface Set2 {
  readonly inks: Inks;
  readonly label: Uint16Array;
}
const sets = new WeakMap<Uint8Array, Set2>();

/** A palette made ready for the press; kept for as long as the palette is. */
export function inkSet(palette: Pick<Palette2, 'rgb' | 'mark'>): Set2 {
  let set = sets.get(palette.rgb);
  if (!set) {
    set = {
      inks: layInks(palette.rgb, (id) => (palette.mark[id] ?? 0) as 0 | 1 | 2 | 3),
      label: layLabels(palette.rgb),
    };
    sets.set(palette.rgb, set);
  }
  return set;
}

/** A grid's cells as the labels this palette prints them by. */
export function plateOf(grid: TGrid, palette: Palette2): Uint16Array {
  const { label } = inkSet(palette);
  const { d } = grid;
  const out = new Uint16Array(d.length);
  for (let i = 0; i < d.length; i++) out[i] = d[i] ? (label[d[i] as number] as number) : 0;
  return out;
}

/** Where a picture is cut from a bigger sheet, so its strokes and edges join its neighbours'. */
export interface CutFrom {
  readonly x0: number;
  readonly y0: number;
  /** The rows of cells just above and below, where there are any. */
  readonly above?: ArrayLike<number>;
  readonly below?: ArrayLike<number>;
}

/**
 * The picture printed at `detail` dots a cell, a whole number. Light spills
 * past a thing's edge as a halo unless `halo` is off.
 */
export function rasterize2(
  pic: Picture2,
  palette: Palette2,
  detail = 1,
  o: { from?: CutFrom; halo?: boolean } = {},
): RgbaImage {
  const { inks, label } = inkSet(palette);
  const { w, h } = pic.grid;
  if (pic.cut) {
    const pull = pressCut({ w, h, d: plateOf(pic.grid, palette) }, inks, detail);
    shedOn(pull, detail, pic.glows, palette, o.halo ?? true);
    return pull;
  }
  const row = (cells?: ArrayLike<number>): Uint16Array | undefined =>
    cells && Uint16Array.from(cells, (c) => (c ? (label[c] as number) : 0));
  const above = row(o.from?.above);
  const below = row(o.from?.below);
  const pull = press({ w, h, d: plateOf(pic.grid, palette) }, inks, detail, {
    x0: o.from?.x0 ?? 0,
    y0: o.from?.y0 ?? 0,
    ...(above ? { above } : {}),
    ...(below ? { below } : {}),
  });
  shedOn(pull, detail, pic.glows, palette, o.halo ?? true);
  return pull;
}

/** Copies an image onto a canvas of its size. Without pixel support (jsdom) it only sizes it. */
function put(canvas: HTMLCanvasElement, image: RgbaImage, width: number, height: number): void {
  canvas.width = width;
  canvas.height = height;
  if (typeof ImageData === 'undefined') return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.putImageData(new ImageData(image.data as Uint8ClampedArray<ArrayBuffer>, image.width), 0, 0);
}

/**
 * A canvas element showing `pic` at `scale` device pixels per art pixel,
 * sized so its pixels land exactly on device pixels (as `pixelCanvas` does
 * for the current art).
 */
export function pixelCanvas2(
  pic: Picture2,
  palette: Palette2,
  scale: number,
  dpr: number,
  label?: string,
): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.className = 'pixel-art';
  if (label) {
    canvas.setAttribute('role', 'img');
    canvas.setAttribute('aria-label', label);
  }
  const width = deviceSize(pic.grid.w, scale, dpr);
  const height = deviceSize(pic.grid.h, scale, dpr);
  canvas.style.width = `${width / dpr}px`;
  canvas.style.height = `${height / dpr}px`;
  put(canvas, rasterize2(pic, palette, scale), width, height);
  return canvas;
}

/** Redraws a canvas made by `pixelCanvas2` with a picture of the same size (another palette or time of day). */
export function repaint2(
  canvas: HTMLCanvasElement,
  pic: Picture2,
  palette: Palette2,
  scale: number,
): void {
  put(canvas, rasterize2(pic, palette, scale), canvas.width, canvas.height);
}

const sprites = new Map<string, HTMLCanvasElement>();

/**
 * The picture on an offscreen canvas at `DETAIL` dots an art pixel, made once
 * per key and palette and kept. A scene draws it at its size in art pixels
 * (`artW`, `artH`), so a frame never prints anything. A menu that shows it
 * larger asks for more dots (`menuDetail`) and draws it at the size it knows.
 */
export function spriteCanvas(
  key: string,
  pic: Picture2,
  palette: Palette2,
  detail = DETAIL,
): HTMLCanvasElement {
  // B20: a palette may carry a key of its own (the Burrow's levels of the dark share dusk's name).
  const id = `${key} ${(palette as { key?: string }).key ?? palette.name} ${detail}`;
  let canvas = sprites.get(id);
  if (!canvas) {
    canvas = document.createElement('canvas');
    put(
      canvas,
      rasterize2(pic, palette, detail, { halo: false }),
      pic.grid.w * detail,
      pic.grid.h * detail,
    );
    sprites.set(id, canvas);
  }
  return canvas;
}

/** Lets go of every kept canvas (a scene leaving the town can free the memory). */
export function forgetSprites(): void {
  sprites.clear();
}

/**
 * Dots an art pixel for something a menu draws at `scale` device pixels each:
 * as many as it shows, never more than six, past which nobody can tell and a
 * phone feels the wait.
 */
export const menuDetail = (scale: number): number =>
  Math.max(DETAIL, Math.min(6, Math.round(scale)));

/** A kept picture's size in art pixels: its canvas holds `DETAIL` dots to each. */
export const artW = (image: { readonly width: number }): number => image.width / DETAIL;
export const artH = (image: { readonly height: number }): number => image.height / DETAIL;
