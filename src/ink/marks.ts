/*
 * The small things drawn with a pen as the game runs, not printed: the marks
 * over things that can be tapped, the ring round the one a tap would use, the
 * arrow at the screen's edge, and smoke from the chimneys.
 */
import { DETAIL } from '../art/town2/raster';

export interface Mark {
  readonly canvas: HTMLCanvasElement;
  /** The point of it that goes on its spot, in art pixels. */
  readonly anchor: { readonly x: number; readonly y: number };
}
type Time = 'day' | 'dusk';

export const INK = '#1c1511';
export const PAPER = '#f3e7cb';
export const GOLD = '#eeb04a';
export const EMBER = '#c4482c';

const kept = new Map<string, Mark | null>();
/** A drawing kept by its key: `w` by `h` art pixels, drawn in art pixels. */
export function drawn(
  key: string,
  w: number,
  h: number,
  anchor: { x: number; y: number },
  draw: (c: CanvasRenderingContext2D) => void,
): Mark | null {
  if (typeof ImageData === 'undefined' || typeof document === 'undefined') return null;
  let m = kept.get(key);
  if (!m) {
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(w * DETAIL);
    canvas.height = Math.round(h * DETAIL);
    const c = canvas.getContext('2d');
    if (!c) return null;
    c.scale(DETAIL, DETAIL);
    c.lineJoin = 'round';
    c.lineCap = 'round';
    draw(c);
    m = { canvas, anchor };
    kept.set(key, m);
  }
  return m;
}

/* ----- Smoke ----- */

export const SMOKE_FRAMES = 12;
/** One frame of a chimney's smoke, its foot at the anchor: puffs that rise, swell and thin. */
export function smokePuffs(f: number, time: Time): Mark | null {
  const W = 56;
  const H = 84;
  return drawn(`smoke ${f} ${time}`, W, H, { x: 16, y: 80 }, (c) => {
    const puffs = 4;
    for (let i = puffs - 1; i >= 0; i--) {
      const t = ((f / SMOKE_FRAMES + i) % puffs) / puffs;
      const x = 16 + 24 * t * t + 2.5 * Math.sin(t * 9);
      const y = 80 - 70 * t;
      const r = 2.4 + 9 * t;
      const a = Math.min(1, t * 8) * (1 - t) * (time === 'dusk' ? 0.55 : 0.8);
      c.globalAlpha = a;
      c.fillStyle = INK;
      c.beginPath();
      for (const [dx, dy, k] of LUMPS) blob(c, x + dx * r, y + dy * r, r * k + 0.6);
      c.fill();
      c.fillStyle = time === 'dusk' ? '#8d8a96' : '#efe6d2';
      c.beginPath();
      for (const [dx, dy, k] of LUMPS) blob(c, x + dx * r, y + dy * r, r * k - 0.2);
      c.fill();
      c.fillStyle = time === 'dusk' ? '#6a6878' : '#cfc3ab';
      c.beginPath();
      blob(c, x + 0.35 * r, y + 0.35 * r, r * 0.42);
      c.fill();
    }
  });
}
const LUMPS = [
  [0, 0, 0.8],
  [-0.55, 0.15, 0.5],
  [0.55, -0.1, 0.55],
  [0.1, -0.55, 0.5],
] as const;
function blob(c: CanvasRenderingContext2D, x: number, y: number, r: number): void {
  c.moveTo(x + r, y);
  c.arc(x, y, Math.max(0.1, r), 0, 2 * Math.PI);
}

/* ----- Marks over things ----- */

export type MarkKind = 'talk' | 'enter' | 'gather' | 'travel' | 'new';
const SIZES = { small: 17, medium: 22, large: 30 } as const;

/** A paper tag on a point, with what a tap does drawn in it, bobbing. */
export function marker(
  kind: MarkKind,
  frame: number,
  size: keyof typeof SIZES = 'small',
): Mark | null {
  const s = SIZES[size];
  const bob = [0, 0.7, 1.3, 0.7][frame % 4]!;
  const W = s + 4;
  const H = s * 1.36 + 4;
  return drawn(`mark ${kind} ${frame % 4} ${size}`, W, H, { x: W / 2, y: H }, (c) => {
    c.translate(W / 2, 1.5 + s / 2 + (1.3 - bob));
    if (kind === 'new') {
      star(c, s * 0.56 * (1 - 0.06 * bob));
      return;
    }
    const r = s / 2;
    c.beginPath();
    c.arc(0, 0, r, Math.PI * 0.68, Math.PI * 2.32);
    c.lineTo(0, r * 1.62);
    c.closePath();
    c.fillStyle = PAPER;
    c.strokeStyle = INK;
    c.lineWidth = 1.5;
    c.stroke();
    c.fill();
    c.beginPath();
    c.arc(0, 0, r - 1.9, 0.1, 1.5);
    c.strokeStyle = 'rgb(120 84 48 / 0.45)';
    c.lineWidth = 0.9;
    c.stroke();
    c.scale(r / 8.5, r / 8.5);
    c.strokeStyle = INK;
    c.fillStyle = INK;
    c.lineWidth = 1.5;
    PICTURES[kind](c);
  });
}

function star(c: CanvasRenderingContext2D, r: number): void {
  c.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4 - Math.PI / 2;
    const k = i % 2 ? r * 0.36 : r;
    c.lineTo(Math.cos(a) * k, Math.sin(a) * k);
  }
  c.closePath();
  c.fillStyle = GOLD;
  c.strokeStyle = INK;
  c.lineWidth = 2;
  c.stroke();
  c.fill();
  c.beginPath();
  c.arc(-r * 0.1, -r * 0.1, r * 0.16, 0, 7);
  c.fillStyle = '#fff3d0';
  c.fill();
}

const PICTURES: Record<Exclude<MarkKind, 'new'>, (c: CanvasRenderingContext2D) => void> = {
  talk(c) {
    for (const x of [-3.6, 0, 3.6]) {
      c.beginPath();
      c.arc(x, 0, 1.25, 0, 7);
      c.fill();
    }
  },
  enter(c) {
    c.beginPath();
    c.moveTo(-3.6, 4.6);
    c.lineTo(-3.6, -1);
    c.arc(0, -1, 3.6, Math.PI, 0);
    c.lineTo(3.6, 4.6);
    c.closePath();
    c.fillStyle = EMBER;
    c.fill();
    c.stroke();
    c.beginPath();
    c.arc(1.7, 1, 0.7, 0, 7);
    c.fillStyle = PAPER;
    c.fill();
  },
  gather(c) {
    c.beginPath();
    c.moveTo(-4.4, 4.2);
    c.quadraticCurveTo(-4.8, -4, 4.6, -4.8);
    c.quadraticCurveTo(4.6, 4, -4.4, 4.2);
    c.closePath();
    c.fillStyle = '#6f8a3c';
    c.fill();
    c.stroke();
    c.beginPath();
    c.moveTo(-4.4, 4.2);
    c.lineTo(2, -2.2);
    c.lineWidth = 1;
    c.stroke();
  },
  travel(c) {
    c.beginPath();
    c.arc(0, -4, 1.5, 0, 7);
    c.moveTo(0, -2.4);
    c.lineTo(0, 5);
    c.moveTo(-2.8, -0.8);
    c.lineTo(2.8, -0.8);
    c.moveTo(-5, 1);
    c.quadraticCurveTo(-4, 5.2, 0, 5.2);
    c.quadraticCurveTo(4, 5.2, 5, 1);
    c.lineWidth = 1.6;
    c.stroke();
  },
};

/** An arrow at the screen's edge, its tip at the anchor. */
export function pointer(dir: string, frame: number): Mark | null {
  const S = 34;
  const turn: Record<string, number> = {
    right: 0,
    'down-right': 1,
    down: 2,
    'down-left': 3,
    left: 4,
    'up-left': 5,
    up: 6,
    'up-right': 7,
  };
  const a = ((turn[dir] ?? 0) * Math.PI) / 4;
  const tip = 13;
  return drawn(
    `point ${dir} ${frame % 4}`,
    S,
    S,
    { x: S / 2 + Math.cos(a) * tip, y: S / 2 + Math.sin(a) * tip },
    (c) => {
      c.translate(S / 2, S / 2);
      c.rotate(a);
      c.translate([-2, -1, 0, -1][frame % 4]!, 0);
      c.beginPath();
      c.moveTo(12, 0);
      c.quadraticCurveTo(3, -4, -1, -11);
      c.quadraticCurveTo(-3, -5, -11, -4);
      c.lineTo(-11, 4);
      c.quadraticCurveTo(-3, 5, -1, 11);
      c.quadraticCurveTo(3, 4, 12, 0);
      c.closePath();
      c.strokeStyle = INK;
      c.lineWidth = 2.6;
      c.stroke();
      c.fillStyle = GOLD;
      c.fill();
    },
  );
}

/** A ring on the ground round what a tap would use, `w` art pixels across. */
export function ring(w: number, frame: number): Mark | null {
  const rx = w / 2;
  const ry = Math.max(4, rx * 0.42);
  const W = Math.ceil(w + 8);
  const H = Math.ceil(2 * ry + 8);
  return drawn(`ring ${w} ${frame % 4}`, W, H, { x: W / 2, y: H / 2 }, (c) => {
    c.translate(W / 2, H / 2);
    for (const [colour, wide] of [
      [INK, 3],
      [GOLD, 1.6],
    ] as const) {
      c.strokeStyle = colour;
      c.lineWidth = wide;
      for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) / 2 + 0.3 + [0, 0.05, 0.1, 0.05][frame % 4]!;
        c.beginPath();
        c.ellipse(0, 0, rx, ry, 0, a, a + 1.02);
        c.stroke();
      }
    }
  });
}
