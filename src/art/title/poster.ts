/**
 * The title's print: the harbour as the sun goes down behind your chimney.
 *
 * One block cut by hand in canvas paths, at whatever size the screen is: a sun
 * half gone into the sea, the sky cut in rings round it as lamplight is
 * everywhere else in the game, rays graved across the rings, the town in key
 * ink on its headland with its windows lit, and the name along the rings
 * overhead. The still parts are drawn once; `alive` lays what moves over them
 * (the light on the water, smoke, windows, gulls, a boat riding), all from the
 * time it is given, so any moment can be drawn on its own.
 */
import { EMBER, NIGHT_KEY, PAPER } from '../print/inks';

type Ctx = CanvasRenderingContext2D;
type P = readonly [number, number];
const TURN = Math.PI * 2;

/** The sky's inks from the sun out: ember, brick, plum, and four blues to the night. */
const SKY = ['#f08a3e', '#d9573a', '#a93b46', '#6f2f55', '#462e60', '#2d2b5a', '#1f2349'] as const;
const NIGHT = '#171a38';
const SEA = { light: '#3f8f9e', mid: '#25597a', deep: '#1b3259', dark: '#141d3f' } as const;
const GLINT = ['#ffd79a', '#f59a4c', '#d9573a'] as const;

/** Where everything lies on a screen `w` by `h`: the sun, the sea's edge, and one unit of size. */
export interface Plan {
  readonly w: number;
  readonly h: number;
  /** One unit: a 390th of a phone's width, never more than a tall phone's worth. */
  readonly u: number;
  readonly cx: number;
  readonly horizon: number;
  readonly sun: number;
  /** Where the menu's button and lines go: calm, dark water. */
  readonly safe: { x: number; y: number; w: number; h: number };
}

export function plan(w: number, h: number): Plan {
  const u = Math.min(w / 390, h / 760, 1.5);
  const horizon = Math.round(h * 0.6);
  const safeW = Math.min(w - 48 * u, 340 * u);
  const safeH = Math.min(170 * u, h - horizon - 70 * u);
  return {
    w,
    h,
    u,
    cx: w / 2 - 34 * u,
    horizon,
    sun: 66 * u,
    safe: { x: (w - safeW) / 2, y: h - safeH - 14 * u, w: safeW, h: safeH },
  };
}

/** 0..1 from a whole number, the same every time. */
const chance = (n: number): number => {
  let t = Math.imul(n ^ 0x9e3779b9, 0x85ebca6b);
  t ^= t >>> 13;
  t = Math.imul(t, 0xc2b2ae35);
  return ((t ^ (t >>> 16)) >>> 0) / 4294967296;
};

function shape(ctx: Ctx, points: readonly P[], ink: string): void {
  ctx.fillStyle = ink;
  ctx.beginPath();
  points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath();
  ctx.fill();
}

/** A level stroke, pointed at both ends, as a graver leaves in water. */
function stroke(ctx: Ctx, x: number, y: number, long: number, thick: number): void {
  ctx.beginPath();
  ctx.moveTo(x - long / 2, y);
  ctx.quadraticCurveTo(x, y - thick, x + long / 2, y);
  ctx.quadraticCurveTo(x, y + thick, x - long / 2, y);
  ctx.fill();
}

/* ----- The sky ----- */

/** How far out each ring of the sky reaches, from the sun's middle, in suns. */
const REACH = [1.75, 2.55, 3.45, 4.5, 5.75, 7.2];

function sky(ctx: Ctx, p: Plan): void {
  ctx.fillStyle = NIGHT;
  ctx.fillRect(0, 0, p.w, p.horizon);
  for (let i = REACH.length - 1; i >= 0; i--) {
    const r = p.sun * REACH[i]!;
    ctx.fillStyle = SKY[i + 1]!;
    ctx.beginPath();
    // Cut by hand: each ring's edge wanders a little, its own way.
    for (let a = 0; a <= 96; a++) {
      const t = (a / 96) * TURN;
      const wobble = 1 + 0.012 * Math.sin(t * 9 + i * 2) + 0.008 * Math.sin(t * 23 + i * 5);
      const x = p.cx + Math.cos(t) * r * wobble;
      const y = p.horizon + Math.sin(t) * r * wobble;
      if (a) ctx.lineTo(x, y);
      else ctx.moveTo(x, y);
    }
    ctx.fill();
  }
  // Rays graved across the rings: each in the next ring's lighter ink, so they read as light.
  const rays = 34;
  for (let k = 0; k < rays; k++) {
    const a = -Math.PI + ((k + 0.5) / rays) * Math.PI;
    for (let i = 0; i < REACH.length; i++) {
      const from = p.sun * (i ? REACH[i - 1]! : 1.12);
      const to = p.sun * REACH[i]!;
      const long = to - from;
      const start = from + long * 0.02;
      const end = from + long * (0.45 + 0.4 * chance(k * 7 + i));
      const off = (chance(k * 13 + i * 3) - 0.5) * 0.05;
      const half = (0.017 - i * 0.0012) * start;
      const c = Math.cos(a + off);
      const s = Math.sin(a + off);
      shape(
        ctx,
        [
          [p.cx + c * start - s * half, p.horizon + s * start + c * half],
          [p.cx + c * end, p.horizon + s * end],
          [p.cx + c * start + s * half, p.horizon + s * start - c * half],
        ],
        SKY[i]!,
      );
    }
  }
  // The sun, struck across where it is going down.
  ctx.fillStyle = GLINT[0];
  ctx.beginPath();
  ctx.arc(p.cx, p.horizon, p.sun, 0, TURN);
  ctx.fill();
  ctx.save();
  ctx.clip();
  ctx.fillStyle = '#ffb257';
  for (let k = 0; k < 7; k++) {
    const y = p.horizon - p.sun * (0.06 + k * 0.105);
    const thick = p.sun * (0.05 - k * 0.0065);
    ctx.fillRect(p.cx - p.sun, y - thick, p.sun * 2, thick);
  }
  ctx.restore();
  // Stars, cut as four points, where the sky is night.
  for (let k = 0; k < 46; k++) {
    const x = chance(k + 400) * p.w;
    const y = chance(k + 900) * p.horizon * 0.62;
    if (Math.hypot(x - p.cx, y - p.horizon) < p.sun * 5.9) continue;
    star(ctx, x, y, (0.9 + 1.9 * chance(k + 77)) * p.u);
  }
}

function star(ctx: Ctx, x: number, y: number, r: number): void {
  ctx.fillStyle = PAPER;
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TURN;
    const q = i % 2 ? r * 0.36 : r;
    ctx.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q);
  }
  ctx.fill();
}

/* ----- The land and the town ----- */

/** The far shore, low along the sea's edge on the left. */
function farShore(ctx: Ctx, p: Plan): void {
  const { u, horizon } = p;
  const top = (x: number): number =>
    horizon -
    u *
      (10 +
        13 * Math.sin(x / (62 * u) + 1.1) ** 2 +
        5 * Math.sin(x / (19 * u)) -
        Math.max(0, x / u - (p.cx / u - 84)) * 0.55);
  ctx.fillStyle = '#3a2450';
  ctx.beginPath();
  ctx.moveTo(0, horizon + 1);
  for (let x = 0; x <= p.cx - 40 * u; x += 3) ctx.lineTo(x, Math.min(horizon + 1, top(x)));
  ctx.lineTo(p.cx - 40 * u, horizon + 1);
  ctx.fill();
}

interface House {
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
  readonly roof: number;
  readonly lit: readonly P[];
  readonly chimney?: number;
}

/** The town up its headland, from the quay to the house at the top: places from the sun's middle, in units. */
const HOUSES: readonly House[] = [
  {
    x: 66,
    y: -6,
    w: 24,
    h: 20,
    roof: 13,
    lit: [
      [6, 8],
      [15, 8],
    ],
  },
  {
    x: 92,
    y: -9,
    w: 30,
    h: 27,
    roof: 15,
    lit: [
      [6, 8],
      [19, 8],
      [12, 18],
    ],
    chimney: 22,
  },
  { x: 124, y: -16, w: 22, h: 23, roof: 14, lit: [[8, 8]] },
  {
    x: 148,
    y: -21,
    w: 34,
    h: 30,
    roof: 17,
    lit: [
      [6, 9],
      [16, 9],
      [25, 9],
      [16, 20],
    ],
    chimney: 7,
  },
  {
    x: 184,
    y: -28,
    w: 28,
    h: 26,
    roof: 15,
    lit: [
      [7, 9],
      [18, 9],
    ],
  },
  { x: 80, y: -36, w: 24, h: 18, roof: 12, lit: [[9, 7]] },
  {
    x: 108,
    y: -47,
    w: 26,
    h: 20,
    roof: 13,
    lit: [
      [6, 7],
      [16, 7],
    ],
    chimney: 19,
  },
  {
    x: 164,
    y: -60,
    w: 28,
    h: 22,
    roof: 14,
    lit: [
      [8, 8],
      [17, 8],
    ],
  },
];

/** Your house, on the brow with its door to the sea, and where its smoke goes up. */
const HOME: House = {
  x: 112,
  y: -88,
  w: 44,
  h: 27,
  roof: 23,
  lit: [
    [8, 9],
    [28, 9],
  ],
  chimney: 33,
};
/** Every window in town, and where its light stands, for `alive` to waver. */
const mouthOf = (h: House): P => [h.x + (h.chimney ?? 0) + 3.5, h.y - h.h - h.roof * 0.62 - 9];

function headland(ctx: Ctx, p: Plan): void {
  const { u, cx, horizon } = p;
  const at = (x: number, y: number): P => [cx + x * u, horizon + y * u];
  const right = (p.w - cx) / u + 4;
  const hill: P[] = [at(50, 3), at(60, -4), at(74, -14), at(82, -32), at(96, -46), at(104, -72)];
  hill.push(at(112, -87), at(134, -92), at(160, -89), at(176, -76), at(200, -70));
  for (let x = 220; x < right; x += 14) hill.push(at(x, -66 - 10 * Math.sin(x / 31)));
  hill.push(at(right, -64), at(right, 3));
  shape(ctx, hill, NIGHT_KEY);
  // The slope graved with the last of the light, falling away from the sun.
  ctx.save();
  ctx.beginPath();
  hill.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.clip();
  for (let k = 0; k < 90; k++) {
    const x = 54 + chance(k) * Math.min(170, right - 54);
    const y = -84 + chance(k + 300) * 84;
    const long = 7 + 9 * chance(k + 600);
    const [a, b] = at(x, y);
    shape(
      ctx,
      [
        [a, b],
        [a + long * u, b + long * 0.62 * u],
        [a + long * 0.5 * u, b + (long * 0.31 + 1.5) * u],
      ],
      k % 3 ? '#3a2450' : '#7a2f48',
    );
  }
  ctx.restore();
  // Pines along the brow, and by the house.
  for (const [x, y, tall] of [
    [100, -62, 17],
    [165, -86, 21],
    [173, -80, 16],
    [206, -68, 24],
    [214, -67, 18],
    [232, -70, 26],
    [246, -73, 20],
  ] as const) {
    if (x > right) continue;
    const [a, b] = at(x, y);
    const t = tall * u;
    ctx.fillStyle = NIGHT_KEY;
    ctx.fillRect(a - 1.2 * u, b - 2 * u, 2.4 * u, 6 * u);
    for (let i = 0; i < 3; i++) {
      const base = b - (t * i) / 4;
      const half = t * (0.34 - i * 0.075);
      shape(
        ctx,
        [
          [a - half, base],
          [a, base - t * 0.52],
          [a + half, base],
        ],
        NIGHT_KEY,
      );
    }
  }
  for (const h of [...HOUSES, HOME]) if (h.x < right) house(ctx, p, h, h === HOME);
}

function house(ctx: Ctx, p: Plan, h: House, home: boolean): void {
  const { u, cx, horizon } = p;
  const x = cx + h.x * u;
  const y = horizon + h.y * u;
  const w = h.w * u;
  const tall = h.h * u;
  const roof = h.roof * u;
  const eave = 3.4 * u;
  const lean = w * 0.2;
  // A rim of paper round it, as a block's edge leaves, then the house in key ink.
  const outline: P[] = [
    [x, y],
    [x, y - tall],
    [x - eave, y - tall],
    [x + lean, y - tall - roof],
    [x + w - lean, y - tall - roof],
    [x + w + eave, y - tall],
    [x + w, y - tall],
    [x + w, y],
  ];
  if (h.chimney) {
    const c = x + h.chimney * u;
    shape(
      ctx,
      [
        [c, y - tall - roof * 0.4],
        [c, y - tall - roof - 7 * u],
        [c + 7 * u, y - tall - roof - 7 * u],
        [c + 7 * u, y - tall - roof * 0.4],
      ],
      home ? '#a93b46' : NIGHT_KEY,
    );
  }
  shape(ctx, outline, home ? '#5b3152' : '#231f45');
  shape(ctx, outline.slice(2, 6), home ? '#a93b46' : '#4a2650');
  // Courses of the roof, struck across on the side the sun catches.
  ctx.fillStyle = home ? '#e2602e' : '#7a2f48';
  for (let i = 1; i < 4; i++) {
    const ry = y - tall - (roof * i) / 4;
    const inset = -eave + ((lean + eave) * i) / 4;
    stroke(ctx, x + inset + w * 0.24, ry, w * 0.4, 1.1 * u);
  }
  ctx.fillStyle = NIGHT_KEY;
  ctx.fillRect(x - eave, y - tall - 0.8 * u, w + 2 * eave, 1.6 * u);
  for (const [a, b] of h.lit) pane(ctx, x + a * u, y - tall + b * u, u, home);
  if (home) {
    ctx.fillStyle = GLINT[1];
    ctx.fillRect(x + 18.5 * u, y - 15 * u, 6.5 * u, 15 * u);
    ctx.fillStyle = NIGHT_KEY;
    ctx.fillRect(x + 21.4 * u, y - 15 * u, 0.9 * u, 15 * u);
  }
}

function pane(ctx: Ctx, x: number, y: number, u: number, home: boolean): void {
  const w = (home ? 7 : 4.6) * u;
  const h = (home ? 7.4 : 5.6) * u;
  ctx.fillStyle = GLINT[0];
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = NIGHT_KEY;
  ctx.fillRect(x + w / 2 - 0.45 * u, y, 0.9 * u, h);
  ctx.fillRect(x, y + h / 2 - 0.4 * u, w, 0.8 * u);
}

/* ----- The sea ----- */

function sea(ctx: Ctx, p: Plan): void {
  const deep = p.h - p.horizon;
  const bands = [SEA.light, SEA.mid, SEA.deep, SEA.dark];
  const edges = [0, 0.055, 0.2, 0.44];
  bands.forEach((ink, i) => {
    const y = p.horizon + deep * edges[i]!;
    ctx.fillStyle = ink;
    ctx.beginPath();
    ctx.moveTo(0, p.h);
    ctx.lineTo(0, y);
    for (let x = 0; x <= p.w; x += 4)
      ctx.lineTo(
        x,
        y +
          (i ? 2.2 * p.u * Math.sin(x / (23 * p.u) + i) + 1.2 * p.u * Math.sin(x / (9 * p.u)) : 0),
      );
    ctx.lineTo(p.w, p.h);
    ctx.fill();
  });
  // The swell: long strokes in the ink above, further apart as they come nearer.
  for (let row = 0; row < 26; row++) {
    const t = row / 26;
    const y = p.horizon + deep * (0.02 + 0.98 * t ** 1.5);
    const at = (y - p.horizon) / deep;
    const next = edges.findIndex((e) => e > at);
    const band = (next < 0 ? bands.length : next) - 1;
    ctx.fillStyle = band <= 0 ? '#74b8b8' : bands[band - 1]!;
    ctx.globalAlpha = band === 3 ? 0.6 : 1;
    const n = Math.ceil(7 - 3 * t);
    for (let k = 0; k < n; k++) {
      const x = ((k + chance(row * 31 + k)) / n) * p.w * 1.1 - p.w * 0.05;
      const long = (16 + 58 * t) * (0.6 + 0.8 * chance(row * 17 + k)) * p.u;
      stroke(ctx, x, y, long, (0.7 + 1.5 * t) * p.u);
    }
  }
  ctx.globalAlpha = 1;
  // The dark under the headland.
  const { u } = p;
  ctx.fillStyle = NIGHT_KEY;
  for (let row = 0; row < 9; row++) {
    const y = p.horizon + (2 + row * 5.5) * u;
    const from = p.cx + (52 + row * 5) * u;
    const long = p.w - from + 40 * u;
    if (long > 0) stroke(ctx, from + long / 2, y, long, (5.2 - row * 0.5) * u);
  }
}

/* ----- The name ----- */

/** Letters set along a ring round the sun, each turned with it. */
function arc(
  ctx: Ctx,
  text: string,
  cx: number,
  cy: number,
  r: number,
  size: number,
  each: (letter: string) => void,
): void {
  ctx.font = `900 ${size}px Alegreya, 'Iowan Old Style', Georgia, serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  const widths = [...text].map((c) => ctx.measureText(c).width);
  const whole = widths.reduce((a, b) => a + b, 0);
  let along = -whole / 2;
  [...text].forEach((c, i) => {
    const mid = along + widths[i]! / 2;
    along += widths[i]!;
    ctx.save();
    ctx.translate(cx + Math.sin(mid / r) * r, cy - Math.cos(mid / r) * r);
    ctx.rotate(mid / r);
    each(c);
    ctx.restore();
  });
}

function name(ctx: Ctx, p: Plan): void {
  const { u, w } = p;
  // Round a ring far below, wide enough that the longer line keeps clear of both edges.
  const cy = p.horizon + 330 * u;
  const lines: readonly (readonly [string, number])[] = [
    ['Hearth', 94],
    ['& Harbour', 74],
  ];
  const top = Math.max(58 * u, p.horizon * 0.2);
  let y = top;
  for (const [text, size] of lines) {
    const px = Math.min(size * u, w * 0.26);
    y += px * 0.74;
    const r = cy - y;
    arc(ctx, text, w / 2, cy, r, px, (c) => {
      ctx.lineJoin = 'round';
      ctx.strokeStyle = NIGHT_KEY;
      ctx.lineWidth = 11 * u;
      ctx.strokeText(c, 0, 2.5 * u);
      ctx.fillStyle = EMBER;
      ctx.fillText(c, 0, 4 * u);
      ctx.fillStyle = PAPER;
      ctx.fillText(c, 0, 0);
    });
    y += px * 0.16;
  }
}

/** Everything that never moves. */
export function still(ctx: Ctx, p: Plan): void {
  sky(ctx, p);
  farShore(ctx, p);
  sea(ctx, p);
  headland(ctx, p);
  name(ctx, p);
}

/* ----- What moves ----- */

/** A step of time held still, as prints flicker rather than slide: which one, of steps `ms` long. */
const beat = (t: number, ms: number): number => Math.floor(Math.max(0, t) / ms);

/** The sun's road on the water: strokes of light, each coming and going on its own beat. */
function road(ctx: Ctx, p: Plan, ms: number): void {
  const deep = p.safe.y - p.horizon + 26 * p.u;
  for (let row = 0; row < 22; row++) {
    const t = row / 22;
    const y = p.horizon + deep * (0.015 + 0.985 * t ** 1.25);
    const n = 1 + (row % 3 === 0 ? 1 : 0);
    for (let k = 0; k < n; k++) {
      const s = beat(ms + row * 211 + k * 97, 750);
      const shift = (chance(s * 29 + row * 7 + k) - 0.5) * (18 + 46 * t) * p.u;
      const long = (p.sun * 1.7 - p.sun * 0.75 * t) * (0.35 + 0.65 * chance(s * 13 + row + k * 5));
      ctx.fillStyle = GLINT[row < 5 ? 0 : row < 13 ? 1 : 2]!;
      stroke(ctx, p.cx + shift, y, long, (1.5 + 1.9 * t) * p.u);
    }
  }
}

/** Smoke from a chimney: flat puffs growing as they rise and lean. */
function smoke(ctx: Ctx, p: Plan, ms: number, h: House, big: boolean): void {
  const [mx, my] = mouthOf(h);
  const n = big ? 16 : 7;
  for (let i = 0; i < n; i++) {
    const t = (((ms / (big ? 7600 : 6200) + i / n) % 1) + 1) % 1;
    const rise = (big ? 58 : 26) * t;
    const lean = -(big ? 40 : 15) * t ** 1.6 + 3 * Math.sin(t * 7 + i);
    const r = (big ? 2.8 + 9 * t : 1.6 + 4 * t) * (1 - 0.45 * t ** 3);
    ctx.globalAlpha = Math.min(1, (1 - t) * 2.2) * 0.92;
    ctx.fillStyle = big ? '#f3d9b8' : '#8a6a7e';
    ctx.beginPath();
    ctx.arc(p.cx + (mx + lean) * p.u, p.horizon + (my - rise) * p.u, r * p.u, 0, TURN);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

/** Each window's light on the dark round it, wavering a little out of step. */
function windows(ctx: Ctx, p: Plan, ms: number): void {
  const right = (p.w - p.cx) / p.u;
  [...HOUSES, HOME].forEach((h, i) => {
    if (h.x > right) return;
    const strong = 0.13 + 0.07 * chance(beat(ms + i * 331, 260) * 7 + i);
    ctx.fillStyle = `rgb(255 178 87 / ${strong.toFixed(3)})`;
    for (const [a, b] of h.lit) {
      const x = p.cx + (h.x + a + 2.5) * p.u;
      const y = p.horizon + (h.y - h.h + b + 3) * p.u;
      for (const r of h === HOME ? [13, 7.5] : [8, 4.6]) {
        ctx.beginPath();
        ctx.arc(x, y, r * p.u, 0, TURN);
        ctx.fill();
      }
    }
  });
}

/** A fishing boat at her mooring, riding the swell, a lantern at her mast. */
function boat(ctx: Ctx, p: Plan, ms: number): void {
  const { u } = p;
  const ride = Math.sin(ms / 1500);
  ctx.save();
  ctx.translate(Math.max(70 * u, p.cx - 104 * u), p.horizon + (50 + ride * 1.6) * u);
  ctx.rotate(Math.sin(ms / 1900) * 0.022);
  ctx.scale(u, u);
  ctx.fillStyle = NIGHT_KEY;
  for (let i = 0; i < 4; i++) stroke(ctx, 2, 14 + i * 5, 96 - i * 17, 3.4 - i * 0.5);
  const hull: P[] = [
    [-42, -3],
    [40, -7],
    [49, -13],
    [40, 9],
    [30, 14],
    [-32, 14],
  ];
  shape(ctx, hull, NIGHT_KEY);
  shape(
    ctx,
    [
      [-37, 1],
      [40, -3],
      [37, 5],
      [-34, 7],
    ],
    '#a93b46',
  );
  ctx.fillStyle = PAPER;
  stroke(ctx, 2, 0.5, 72, 1.1);
  // The mast and a furled sail on its yard.
  shape(
    ctx,
    [
      [-2, -4],
      [-0.6, -76],
      [1.4, -76],
      [3, -4],
    ],
    NIGHT_KEY,
  );
  shape(
    ctx,
    [
      [2, -70],
      [30, -16],
      [27, -13],
      [2, -20],
    ],
    PAPER,
  );
  shape(
    ctx,
    [
      [2, -58],
      [24, -17],
      [2, -20],
    ],
    '#e8c795',
  );
  ctx.strokeStyle = NIGHT_KEY;
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.moveTo(0, -75);
  ctx.lineTo(47, -12);
  ctx.moveTo(0, -75);
  ctx.lineTo(-40, -4);
  ctx.stroke();
  shape(
    ctx,
    [
      [-30, -4],
      [-30, -17],
      [-13, -17],
      [-11, -4],
    ],
    NIGHT_KEY,
  );
  ctx.fillStyle = GLINT[0];
  ctx.fillRect(-25.5, -13.5, 7, 6);
  const glow = 0.16 + 0.06 * chance(beat(ms, 240));
  ctx.fillStyle = `rgb(255 178 87 / ${glow.toFixed(3)})`;
  for (const r of [18, 10]) {
    ctx.beginPath();
    ctx.arc(-22, -10.5, r, 0, TURN);
    ctx.fill();
  }
  ctx.restore();
}

/** Gulls going over, three strokes each, their wings on a slow beat. */
function gulls(ctx: Ctx, p: Plan, ms: number): void {
  ctx.fillStyle = PAPER;
  for (let i = 0; i < 4; i++) {
    const lap = 30000 + i * 7000;
    const t = (((ms + 9000 + i * 8300) % lap) + lap) % lap;
    const x = p.w * 1.1 - (t / lap) * p.w * 1.25;
    const y =
      p.horizon - (92 + i * 21) * p.u + 9 * p.u * Math.sin(ms / 2600 + i * 2) + (i % 2) * 18 * p.u;
    const flap = Math.sin(ms / 230 + i * 1.7) * 0.5 + 0.1;
    const s = (7.5 - i) * p.u;
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(
        x + side * s * 0.7,
        y - s * (0.75 * flap + 0.35),
        x + side * s * 1.6,
        y - s * flap * 0.8,
      );
      ctx.quadraticCurveTo(x + side * s * 0.75, y - s * (0.45 * flap), x, y + s * 0.24);
      ctx.fill();
    }
  }
}

/** Everything that moves, at time `ms`, laid over the still. */
export function alive(ctx: Ctx, p: Plan, ms: number): void {
  road(ctx, p, ms);
  windows(ctx, p, ms);
  smoke(ctx, p, ms, HOUSES[1]!, false);
  smoke(ctx, p, ms + 2100, HOUSES[3]!, false);
  smoke(ctx, p, ms, HOME, true);
  gulls(ctx, p, ms);
  boat(ctx, p, ms);
}
