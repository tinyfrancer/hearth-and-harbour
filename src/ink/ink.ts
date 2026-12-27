/*
 * The ink prints: pictures drawn once, outside the game, and loaded as they
 * are needed. The rest of the art code still names things by id and gets a
 * `Picture` back; a picture with an ink print of its own (`asInk`) is painted
 * from the print instead of its cells, on whatever canvas asked for it.
 *
 * Nothing here waits: a canvas asked for before its print has come is handed
 * out empty and painted when it does (`inkVersion` goes up, so a scene that
 * copies canvases knows to draw again).
 */

/** Dots an art pixel in every print made for a scene. */
export const INK_DOTS = 3;

/**
 * Which printing this is. A phone keeps every print it has been given for good
 * (`vercel.json`, `public/sw.js`), so when any print changes this goes up, here
 * and in the service worker, and all of them are asked for afresh.
 */
export const PRINTING = 1;

/** Where the prints are, beside the page. */
export const inkUrl = (path: string): string =>
  new URL(
    `ink/${path}?v=${PRINTING}`,
    typeof document === 'undefined' ? 'http://localhost/' : document.baseURI,
  ).href;

let version = 0;
/** Goes up whenever a print arrives and something already handed out changes. */
export const inkVersion = (): number => version;
const waiting = new Set<() => void>();
/** Calls `then` once, the next time any print arrives. */
export const onInk = (then: () => void): void => void waiting.add(then);
let told = false;
export function inkChanged(): void {
  version += 1;
  if (told) return;
  told = true;
  // Several arrive together: told once, after them all.
  setTimeout(() => {
    told = false;
    const all = [...waiting];
    waiting.clear();
    for (const f of all) f();
  }, 0);
}

export type Drawable = HTMLCanvasElement | ImageBitmap | HTMLImageElement;

/** One file, fetched when first asked for. */
export interface Print<T> {
  now: T | null;
  load(): Promise<T | null>;
}

const canLoad = (): boolean =>
  typeof fetch === 'function' && typeof createImageBitmap === 'function';

function print<T>(get: () => Promise<T>): Print<T> {
  let asked: Promise<T | null> | null = null;
  let tries = 0;
  const p: Print<T> = {
    now: null,
    load() {
      if (!canLoad()) return Promise.resolve(null);
      asked ??= get().then(
        (v) => (p.now = v),
        () => {
          // Lost on the way (a phone between towers): asked for again next time, a few times.
          if (++tries < 4) asked = null;
          return null;
        },
      );
      return asked;
    },
  };
  return p;
}

const sheets = new Map<string, Print<ImageBitmap>>();
/** A picture file by its path under `ink/`. */
export function sheet(path: string): Print<ImageBitmap> {
  let s = sheets.get(path);
  if (!s) {
    s = print(async () => {
      const r = await fetch(inkUrl(path));
      if (!r.ok) throw new Error(path);
      return createImageBitmap(await r.blob());
    });
    sheets.set(path, s);
  }
  return s;
}

/** Lets a picture go (it is fetched again, from the browser's own cache, if it is wanted). */
export function dropSheet(path: string): void {
  sheets.get(path)?.now?.close?.();
  sheets.delete(path);
}

const facts = new Map<string, Print<unknown>>();
/** A data file by its path under `ink/`. */
export function data<T>(path: string): Print<T> {
  let d = facts.get(path);
  if (!d) {
    d = print(async () => {
      const r = await fetch(inkUrl(path));
      if (!r.ok) throw new Error(path);
      return (await r.json()) as unknown;
    });
    facts.set(path, d);
  }
  return d as Print<T>;
}

/** How a picture is drawn from its prints. */
export interface InkArt {
  /** Everything it is drawn from, loaded. */
  readonly needs: readonly Print<unknown>[];
  /** Draws it with its top-left at the canvas's, `k` dots an art pixel, by day or dusk. */
  draw(ctx: CanvasRenderingContext2D, k: number, time: 'day' | 'dusk'): void;
}

const arts = new WeakMap<object, InkArt>();
export const inkOf = (pic: object): InkArt | undefined => arts.get(pic);
export function asInk<P extends object>(pic: P, art: InkArt): P {
  arts.set(pic, art);
  return pic;
}

export const ready = (needs: readonly Print<unknown>[]): boolean => needs.every((n) => n.now);

/** Runs `then` now if everything needed is in, or once it is. */
export function whenIn(needs: readonly Print<unknown>[], then: () => void): void {
  if (ready(needs)) {
    then();
    return;
  }
  void Promise.all(needs.map((n) => n.load())).then(() => {
    if (!ready(needs)) return;
    then();
    inkChanged();
  });
}

const last = new WeakMap<HTMLCanvasElement, number>();
let count = 0;

/**
 * Paints a picture's print on a canvas already sized for it. False for a
 * picture with no print: its cells are painted as before.
 */
export function paintInk(
  canvas: HTMLCanvasElement,
  pic: object,
  k: number,
  time: 'day' | 'dusk',
): boolean {
  const art = arts.get(pic);
  if (!art) return false;
  if (typeof ImageData === 'undefined') return true;
  // A canvas lent to another picture since is left to that one.
  const mine = ++count;
  last.set(canvas, mine);
  whenIn(art.needs, () => {
    if (last.get(canvas) !== mine) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    art.draw(ctx, k, time);
    ctx.restore();
  });
  return true;
}

/** Lays a colour over what is drawn on a canvas, keeping its outline: a figure in poor light. */
export function tint(ctx: CanvasRenderingContext2D, colour: string): void {
  const { canvas } = ctx;
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  const s = scratch(canvas.width, canvas.height);
  s.drawImage(canvas, 0, 0);
  ctx.globalCompositeOperation = 'multiply';
  ctx.fillStyle = colour;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.globalCompositeOperation = 'destination-in';
  ctx.drawImage(s.canvas, 0, 0, canvas.width, canvas.height, 0, 0, canvas.width, canvas.height);
  ctx.restore();
}

let spare: CanvasRenderingContext2D | null = null;
/** A canvas to work on, clear, at least this big. Used and done with before anything else asks. */
export function scratch(w: number, h: number): CanvasRenderingContext2D {
  if (!spare) spare = document.createElement('canvas').getContext('2d')!;
  const c = spare.canvas;
  if (c.width < w) c.width = w;
  if (c.height < h) c.height = h;
  spare.setTransform(1, 0, 0, 1, 0, 0);
  spare.globalCompositeOperation = 'source-over';
  spare.globalAlpha = 1;
  spare.clearRect(0, 0, c.width, c.height);
  return spare;
}

/** An empty grid for a picture that is only a print. */
export const blank = (w: number, h: number): { w: number; h: number; d: Int16Array } => ({
  w,
  h,
  d: new Int16Array(w * h),
});

/**
 * Part of a scene drawn straight from its prints, a print at a time as it is
 * needed: what a scene copies in place of a canvas for something too big to
 * keep whole (the town's ground), or that may never come into view.
 * `width` and `height` are in dots.
 */
export abstract class Fetched {
  abstract readonly width: number;
  abstract readonly height: number;
  /** Copies the dots from (sx, sy), `sw` by `sh`, to a box of the scene. */
  abstract copy(
    ctx: CanvasRenderingContext2D,
    sx: number,
    sy: number,
    sw: number,
    sh: number,
    x: number,
    y: number,
    w: number,
    h: number,
  ): void;
}

/** One print of a known size, fetched the first time it would be seen. */
export class Seen extends Fetched {
  readonly width: number;
  readonly height: number;
  private readonly path: string;
  constructor(path: string, width: number, height: number) {
    super();
    this.path = path;
    this.width = width;
    this.height = height;
  }
  get now(): ImageBitmap | null {
    return sheet(this.path).now;
  }
  copy(
    ctx: CanvasRenderingContext2D,
    ...[sx, sy, sw, sh, x, y, w, h]: readonly [
      number,
      number,
      number,
      number,
      number,
      number,
      number,
      number,
    ]
  ): void {
    const s = sheet(this.path);
    if (s.now) ctx.drawImage(s.now, sx, sy, sw, sh, x, y, w, h);
    else whenIn([s], () => undefined);
  }
}

/** A picture cut into square tiles, with a small one of the whole to show while they come. */
export class Tiled extends Fetched {
  readonly width: number;
  readonly height: number;
  private readonly o: {
    readonly tile: number;
    readonly path: (i: number, j: number) => string;
    readonly small: string;
    readonly keep: number;
  };
  /** The tiles lately shown, the longest ago first. */
  private readonly shown = new Set<string>();
  /** How many the view and what is near it need at once: never fewer are kept, or they would come and go for ever. */
  private needed = 0;
  constructor(
    width: number,
    height: number,
    o: { tile: number; path: (i: number, j: number) => string; small: string; keep: number },
  ) {
    super();
    this.width = width;
    this.height = height;
    this.o = o;
  }
  get smallIn(): boolean {
    return !!sheet(this.o.small).now;
  }
  load(): void {
    whenIn([sheet(this.o.small)], () => undefined);
  }
  copy(
    ctx: CanvasRenderingContext2D,
    ...[sx, sy, sw, sh, x, y, w, h]: readonly [
      number,
      number,
      number,
      number,
      number,
      number,
      number,
      number,
    ]
  ): void {
    const { tile, path, small } = this.o;
    const kx = w / sw;
    const ky = h / sh;
    const last = (n: number, all: number): number =>
      Math.min(Math.floor(n / tile), Math.ceil(all / tile) - 1);
    for (let j = Math.max(0, Math.floor(sy / tile)); j <= last(sy + sh - 1, this.height); j++)
      for (let i = Math.max(0, Math.floor(sx / tile)); i <= last(sx + sw - 1, this.width); i++) {
        const ax = Math.max(sx, i * tile);
        const ay = Math.max(sy, j * tile);
        const bx = Math.min(sx + sw, (i + 1) * tile);
        const by = Math.min(sy + sh, (j + 1) * tile);
        if (bx <= ax || by <= ay) continue;
        const at = [
          x + (ax - sx) * kx,
          y + (ay - sy) * ky,
          (bx - ax) * kx,
          (by - ay) * ky,
        ] as const;
        const p = path(i, j);
        const s = sheet(p);
        this.shown.delete(p);
        this.shown.add(p);
        if (s.now) ctx.drawImage(s.now, ax - i * tile, ay - j * tile, bx - ax, by - ay, ...at);
        else {
          const whole = sheet(small).now;
          if (whole) {
            const k = whole.width / this.width;
            ctx.save();
            ctx.imageSmoothingEnabled = true;
            ctx.drawImage(whole, ax * k, ay * k, (bx - ax) * k, (by - ay) * k, ...at);
            ctx.restore();
          }
          whenIn([s], () => undefined);
        }
      }
    if (this.shown.size > this.o.keep) this.trim();
  }
  /** Asks for the tiles a little past a view, so they are in before it gets there. */
  ahead(sx: number, sy: number, sw: number, sh: number): void {
    const { tile, path } = this.o;
    let needed = 0;
    for (let j = Math.max(0, Math.floor(sy / tile)); j * tile < Math.min(this.height, sy + sh); j++)
      for (
        let i = Math.max(0, Math.floor(sx / tile));
        i * tile < Math.min(this.width, sx + sw);
        i++
      ) {
        const p = path(i, j);
        needed += 1;
        this.shown.delete(p);
        this.shown.add(p);
        const s = sheet(p);
        if (!s.now) whenIn([s], () => undefined);
      }
    this.needed = needed;
    if (this.shown.size > this.o.keep) this.trim();
  }
  private trim(): void {
    const keep = Math.max(this.o.keep, this.needed);
    for (const p of this.shown) {
      if (this.shown.size <= keep) return;
      this.shown.delete(p);
      if (sheet(p).now) dropSheet(p);
    }
  }
  forget(): void {
    for (const p of this.shown) dropSheet(p);
    this.shown.clear();
  }
}
