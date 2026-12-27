/*
 * Small signs drawn with a pen: what a day's modifier is about, a dungeon's emblem and seal, and what goes on the
 * harbour chart. Each is a few shapes on a 24 by 24 square, inked round and
 * filled flat with one shaded side, as everything printed is.
 */
import { EMBER, GOLD, INK, PAPER } from './marks';

/** A shape: its path, its fill (or none, a line only), and its line's colour and width if it has one. */
interface Shape {
  readonly d: string;
  readonly f?: string;
  readonly s?: string;
  readonly w?: number;
  /** No ink round it: a shade or a glint on what is under it. */
  readonly in?: boolean;
}

const RED = '#c9432f';
const REDD = '#8b2a22';
const GOLDD = '#b57a26';
const STEEL = '#c3d0d3';
const SEA = '#4f9aa6';
const WOOD = '#9a6238';
const WOODD = '#6b3f24';
const BONE = '#efe2c2';

const KINDS = {
  slow: [
    { d: 'M3 11.4L10.4 11.4L3.4 20.4L11 20.4', s: SEA, w: 2.4 },
    { d: 'M12.6 3.4L20.6 3.4L13 13L21.4 13', s: SEA, w: 2.4 },
  ],
  loot: [
    { d: 'M3 10.4C3 5.4 6 3.6 12 3.6C18 3.6 21 5.4 21 10.4Z', f: WOOD },
    { d: 'M3 11.6L21 11.6L21 20.4L3 20.4Z', f: WOOD },
    { d: 'M14 11.6L21 11.6L21 20.4L14 20.4Z', f: WOODD, in: true },
    { d: 'M9.6 9.4L14.4 9.4L14.4 15L9.6 15Z', f: GOLD },
  ],
  modifier: [
    {
      d: 'M12 2.4C12.8 9 15 11.2 21.6 12C15 12.8 12.8 15 12 21.6C11.2 15 9 12.8 2.4 12C9 11.2 11.2 9 12 2.4Z',
      f: GOLD,
    },
    { d: 'M12 2.4C12.8 9 15 11.2 21.6 12C15 12.8 12.8 15 12 21.6Z', f: GOLDD, in: true },
  ],
} satisfies Record<string, readonly Shape[]>;
export type SignKind = keyof typeof KINDS;

/** Each dungeon's emblem. */
const EMBLEMS: Readonly<Record<string, readonly Shape[]>> = {
  tidepool_cave: [
    {
      d: 'M12 20.6L7.6 18.2C3.6 15 2.4 10.6 4.6 7.2C6.6 4 9.6 3 12 3C14.4 3 17.4 4 19.4 7.2C21.6 10.6 20.4 15 16.4 18.2Z',
      f: '#e79a7e',
    },
    { d: 'M12 20L12 5M10.4 19L6.6 7M13.6 19L17.4 7', s: INK, w: 1.2, in: true },
  ],
  brinebeards_grotto: [
    { d: 'M12 6.4L12 20', s: STEEL, w: 2.4 },
    { d: 'M7.4 9.6L16.6 9.6', s: STEEL, w: 2.2 },
    { d: 'M3.6 14C4.4 18.6 8 20.8 12 20.8C16 20.8 19.6 18.6 20.4 14', s: STEEL, w: 2.4 },
    { d: 'M12 2.6A2 2 0 1 1 11.99 2.6', s: STEEL, w: 1.8 },
  ],
  thistlewood_burrow: [
    {
      d: 'M12 11C16 11 18.8 14.4 18 17.6C17.2 20.6 14 20.2 12 19.6C10 20.2 6.8 20.6 6 17.6C5.2 14.4 8 11 12 11Z',
      f: '#6a4a3a',
    },
    {
      d: 'M4.4 8.4A1.9 2.5 0 1 1 4.39 8.4ZM9.2 3.8A1.9 2.6 0 1 1 9.19 3.8ZM14.8 3.8A1.9 2.6 0 1 1 14.79 3.8ZM19.6 8.4A1.9 2.5 0 1 1 19.59 8.4Z',
      f: '#6a4a3a',
    },
  ],
};

/** Draws shapes at `k` dots to a unit, the canvas already where their square's corner goes. */
function pen(c: CanvasRenderingContext2D, shapes: readonly Shape[], flat?: string): void {
  c.lineJoin = 'round';
  c.lineCap = 'round';
  for (const s of shapes) {
    const p = new Path2D(s.d);
    if (!s.in) {
      c.strokeStyle = INK;
      c.lineWidth = (s.w ?? 0) + 2.1;
      c.stroke(p);
    }
    if (flat && s.in) continue;
    if (s.f) {
      c.fillStyle = flat ?? s.f;
      c.fill(p);
    }
    if (s.s) {
      c.strokeStyle = flat ?? s.s;
      c.lineWidth = s.w ?? 1.2;
      c.stroke(p);
    }
  }
}

const ratio = (): number =>
  typeof devicePixelRatio === 'number' && devicePixelRatio > 0 ? devicePixelRatio : 1;

/** A canvas `w` by `h` units at `css` CSS pixels a unit, drawn on in units. */
export function drawnSign(
  w: number,
  h: number,
  css: number,
  draw: (c: CanvasRenderingContext2D) => void,
): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  const dpr = ratio();
  canvas.width = Math.round(w * css * dpr);
  canvas.height = Math.round(h * css * dpr);
  canvas.style.width = `${canvas.width / dpr}px`;
  canvas.style.height = `${canvas.height / dpr}px`;
  canvas.className = 'icon ink-sign';
  canvas.setAttribute('aria-hidden', 'true');
  const c = typeof ImageData === 'undefined' ? null : canvas.getContext('2d');
  if (c) {
    c.scale(canvas.width / w, canvas.height / h);
    draw(c);
  }
  return canvas;
}

export const signIcon = (kind: SignKind, css = 36): HTMLCanvasElement =>
  drawnSign(26, 26, css / 26, (c) => {
    c.translate(1, 1);
    pen(c, KINDS[kind]);
  });

/** A dungeon's emblem alone, `size` units across the canvas's own; flat for one not open. */
export function emblem(
  c: CanvasRenderingContext2D,
  id: string,
  size: number,
  flat?: string,
): boolean {
  const shapes = EMBLEMS[id];
  if (!shapes) return false;
  c.save();
  c.scale(size / 24, size / 24);
  c.translate(-12, -12);
  pen(c, shapes, flat);
  c.restore();
  return true;
}

/** A dungeon's seal: wax for one cleared, gold with ribbons for one gone back to often. */
export function seal(c: CanvasRenderingContext2D, id: string, gold: boolean): void {
  if (gold)
    pen(c, [
      { d: 'M7 22L3.6 35L8 33L10.6 36.6L14 24Z', f: RED },
      { d: 'M25 22L28.4 35L24 33L21.4 36.6L18 24Z', f: REDD },
    ]);
  const pts: string[] = [];
  for (let i = 0; i < 28; i++) {
    const a = (i / 28) * 2 * Math.PI;
    const r = i % 2 ? 13 : 14.4;
    pts.push(`${(16 + r * Math.cos(a)).toFixed(2)} ${(16 + r * Math.sin(a)).toFixed(2)}`);
  }
  pen(c, [
    { d: `M${pts.join('L')}Z`, f: gold ? GOLD : '#c58450' },
    { d: 'M26 6A14 14 0 0 1 6 26C18 25 25 18 26 6Z', f: gold ? GOLDD : '#935a34', in: true },
    { d: 'M16 5.4A10.6 10.6 0 1 1 15.99 5.4Z', f: PAPER },
  ]);
  c.save();
  c.translate(16, 16);
  if (!emblem(c, id, 15)) {
    c.scale(0.6, 0.6);
    c.translate(-12, -12);
    pen(c, KINDS.modifier);
  }
  c.restore();
}
export const sealIcon = (id: string, gold: boolean, css = 1.5): HTMLCanvasElement =>
  drawnSign(32, gold ? 38 : 32, css, (c) => seal(c, id, gold));

/* ----- On the harbour chart ----- */

export type ChartState = 'open' | 'cleared' | 'locked' | 'unknown' | 'selected';
/** A landing's flag, its foot at the origin. */
export function chartFlag(c: CanvasRenderingContext2D, state: ChartState): void {
  if (state === 'selected') {
    c.lineWidth = 3.4;
    for (const [s, w] of [
      [INK, 3.6],
      [EMBER, 1.9],
    ] as const) {
      c.strokeStyle = s;
      c.lineWidth = w;
      for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) / 2 + 0.25;
        c.beginPath();
        c.arc(0, 0, 13.5, a, a + 1.05);
        c.stroke();
      }
    }
    return;
  }
  if (state === 'unknown') {
    pen(c, [{ d: 'M-4 -4L4 4M4 -4L-4 4', s: '#8a6a48', w: 1.4 }]);
    return;
  }
  const colour = state === 'open' ? RED : state === 'cleared' ? GOLD : '#8d8474';
  pen(c, [
    { d: 'M0 0L0 -15', s: WOODD, w: 1.2 },
    { d: 'M0.6 -15C4 -16.6 6 -12.6 11 -14.4L9.4 -11L11 -7.6C6 -6 4 -9.6 0.6 -8.2Z', f: colour },
    { d: 'M-2.6 1.2C-1 -0.6 1 -0.6 2.6 1.2Z', f: '#8a6a48' },
  ]);
  if (state === 'cleared') pen(c, [{ d: 'M3.4 -11.4L5.2 -9.8L8 -13', s: INK, w: 1.2, in: true }]);
}

/** The boat token, rowing right. */
export function chartBoatToken(c: CanvasRenderingContext2D): void {
  pen(c, [
    { d: 'M-9 -2.6L9 -2.6C8.4 1.6 6 3.6 3 3.6L-4.6 3.6C-7 3.6 -8.6 1 -9 -2.6Z', f: WOOD },
    {
      d: 'M-8.4 0L8.4 0C7.6 2.4 5.6 3.6 3 3.6L-4.6 3.6C-6.6 3.6 -7.8 2 -8.4 0Z',
      f: WOODD,
      in: true,
    },
    { d: 'M-0.6 -3L-0.6 -13', s: WOODD, w: 1.2 },
    { d: 'M0.4 -12.6C5 -10.6 6.6 -7.4 6.4 -4.2L0.4 -4.2Z', f: BONE },
    { d: 'M-1.6 -11L-1.6 -4.2L-6 -4.2Z', f: '#d8c79e' },
  ]);
}

/** A pennant that says a day has something about it, its foot at the origin, stirring. */
export function chartPennantSign(c: CanvasRenderingContext2D, frame: number): void {
  const b = [0, 1, 1.8, 1][frame % 4]!;
  pen(c, [
    { d: 'M0 0L0 -20', s: WOODD, w: 1.2 },
    {
      d: `M0.8 -20C6 ${-20 - b} 10 ${-17 + b} 16 ${-16.6 + b}C10 ${-14 + b} 6 ${-14 - b} 0.8 -12.6Z`,
      f: '#7f7fb2',
    },
  ]);
}
