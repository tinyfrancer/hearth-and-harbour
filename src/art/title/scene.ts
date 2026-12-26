/**
 * The title scene as a print: built once for a screen size, then any frame
 * painted as a pure function of the time passed in. Nothing here reads the
 * clock or keeps state between frames: every frame starts from the same still
 * sheet and lays what moves on top, so a frame depends only on `ms`.
 *
 * Everything is composed in the town's cells and printed `DOTS` dots to a cell
 * by the town's own press: the land and the buildings like the scenery, the
 * pier, the ship, the clouds and the name by the knife.
 *
 * Built once (on the first frame, or `build()`):
 * - `still`: the sky, the moon, the land and the town, its lights shed over it,
 *   and the name;
 * - `mirror`: what each dot of the water shows, the row as far above the
 *   waterline (nearer things about their own waterlines), a thicker pull of
 *   the blue, its lights left bright and drawn out into dashes;
 * - `ripples`: the strokes of each water row, long ones that taper at both
 *   ends, in the water's own dark or the sky's pale;
 * - `front`: the jetty nearest us, and whoever fishes from it.
 * Each frame copies `still`, lays the clouds, stars, smoke and gulls over it,
 * the water row by row, then what stands in it, the flag, the lights that
 * flicker, the buoy and the jetty.
 */
import { hash, stamp, tgrid, type TGrid } from '../town2/cells';
import { inkSet } from '../town2/raster';
import { pressCut } from '../print/cut';
import { press, type Pull } from '../print/press';
import { shed } from '../print/light';
import { TITLE_LABEL, TITLE_PALETTE, TITLE_RGBA, packRgb, rampId, unpack } from './ramps';
import type { Halo } from './light';
import { TOWN_RISE, titleLayout, type Box, type TitleLayout } from './layout';
import { logotype } from './logo';
import { isSky, makeClouds, paintMoon, paintSky, placeStars, starPixels, type Star } from './sky';
import {
  HOUSE_GROUND,
  QUAY_FRONT,
  QUAY_GROUND,
  paintFar,
  paintGarden,
  paintHill,
  paintPath,
  paintQuay,
  type LandFrame,
} from './land';
import { houseSmall, smithySmall, tavernSmall, type Building, type Flicker } from './buildings';
import { buoy, cargo, flagCells, gullCells, pier, quayLamp, ship } from './harbour';
import { FISHER_AT, jetty } from './jetty';

/** Dots a cell, as the town prints. */
export const DOTS = 2;
/** The jetty is nearer: each of its cells is this many of the town's. */
export const NEAR = 2;

/** Where things stand across, from the middle of the town. */
const PLACE = {
  tavernL: -174,
  smithyL: 48,
  houseMid: -6,
  pierMid: -8,
  pierLen: 44,
  // B17: the ship moved left, its mast in the gap between the hill's path and the smithy, so its
  // rigging and flag no longer cross the smithy's face and roof at a phone's width (it lay at 32).
  shipL: -44,
  shipWl: 60,
  quayL: -196,
  quayR: 196,
  lamps: [-182, -36, 40, 176],
  buoy: 104,
} as const;

/** One building as placed: its foot's columns and the ground row under it. */
export interface Placed {
  readonly id: string;
  readonly x0: number;
  readonly x1: number;
  readonly ground: number;
}

/** A printed thing and where its top-left goes, in dots. */
interface Sprite {
  readonly x: number;
  readonly y: number;
  readonly pull: Pull;
}

interface Live {
  readonly x: number;
  readonly y: number;
  readonly a: number;
  readonly b: number;
  readonly id: number;
}

interface Built {
  readonly top: TGrid;
  readonly still: Uint32Array;
  /** 1 a cell where the still sheet shows plain sky (clouds and stars may go there). */
  readonly skyMask: Uint8Array;
  readonly mirror: Uint32Array;
  /** 1 a cell where the water shows something standing in it or its mirror (not the town's). */
  readonly near: Uint8Array;
  /** Per water row of dots: 0 the mirror, 1 a dark stroke, 2 a pale one, `RIPPLE_P` long. */
  readonly ripples: Uint8Array;
  /** Per water row of dots: its ripple band. */
  readonly bandOf: Uint16Array;
  readonly sprites: readonly Sprite[];
  readonly stars: readonly Star[];
  readonly clouds: readonly Sprite[];
  readonly cloudPeriod: number;
  readonly smoke: readonly { x: number; y: number; dark: boolean }[];
  readonly live: readonly Live[];
  readonly flags: readonly Sprite[];
  readonly gulls: readonly Pull[];
  readonly buoy: Sprite;
  readonly gullY: readonly number[];
  readonly front: Sprite;
  readonly placed: readonly Placed[];
  readonly ground: Uint8Array;
  readonly logo: Box;
}

/** Whoever fishes from the jetty: the frames of their loop, printed `DOTS * NEAR` dots a cell. */
export interface Fisher {
  readonly frames: readonly Pull[];
  readonly frameMs: number;
}

/** The ripple pattern's period across, in dots: a power of two, wider than a phone. */
const RIPPLE_P = 2048;
/** The most a ripple moves the mirror sideways, in dots. */
export const RIPPLE_SHIFT = 5;

/** How far ripple band `band` (at water row `d`, in cells) moves the mirror at time `t`, in dots. */
function rippleShift(band: number, d: number, t: number): number {
  const amp = d < 4 ? 0 : d < 30 ? (band % 3 === 0 ? 1 : 2) : d < 140 ? 3 : RIPPLE_SHIFT;
  const period = 2400 + Math.floor(hash(band, 1, 51) * 1800);
  const phase = hash(band, 2, 51);
  return Math.round(amp * Math.sin(((t / period + phase) % 1) * Math.PI * 2));
}

/** A title scene for one screen size; `frame(ms)` paints the picture at time `ms`. */
export class TitleScene {
  readonly layout: TitleLayout;
  /** The picture's size in dots. */
  readonly width: number;
  readonly height: number;
  /** The packed dots of the last frame painted, `width` by `height`. */
  readonly pixels: Uint32Array;
  private readonly fisher: Fisher | null;
  private built: Built | null = null;

  constructor(widthCss: number, heightCss: number, dpr: number, fisher: Fisher | null = null) {
    const logo = logotype();
    this.layout = titleLayout(widthCss, heightCss, dpr, logo.w, logo.h);
    this.width = this.layout.w * DOTS;
    this.height = this.layout.h * DOTS;
    this.pixels = new Uint32Array(this.width * this.height);
    this.fisher = fisher;
  }

  /** The name's box, in cells. */
  get logo(): Box {
    return this.build().logo;
  }

  /** Each building's foot and the row it stands on (for checking it stands on land). */
  get placed(): readonly Placed[] {
    return this.build().placed;
  }

  /** Whether the cell (x, y) was painted as ground a building may stand on. */
  isGround(x: number, y: number): boolean {
    const { w, wl } = this.layout;
    return x >= 0 && y >= 0 && x < w && y < wl && this.build().ground[y * w + x] === 1;
  }

  /** The cell above the water at (x, y), or 0. */
  cellAt(x: number, y: number): number {
    const { w, wl } = this.layout;
    return x >= 0 && y >= 0 && x < w && y < wl ? (this.build().top.d[y * w + x] as number) : 0;
  }

  /** The still sheet's dot at (x, y): everything above the water that does not move. */
  stillAt(x: number, y: number): number {
    return this.build().still[y * this.width + x] as number;
  }

  /** Whether water cell (x, y) shows the pier, the ship or their mirrors rather than the town's. */
  isNear(x: number, y: number): boolean {
    return this.build().near[(y - this.layout.wl) * this.layout.w + x] === 1;
  }

  /** Builds the still layers now (the first frame does it if this is not called). */
  build(): Built {
    this.built ??= build(this.layout, this.fisher !== null);
    return this.built;
  }

  /** Paints the frame for time `ms` into `pixels` and returns them. */
  frame(ms: number): Uint32Array {
    const b = this.build();
    const { w, wl } = this.layout;
    const W = this.width;
    const H = this.height;
    const WL = wl * DOTS;
    const F = this.pixels;
    F.set(b.still);
    const t = Math.max(0, ms);

    // Clouds drift right a dot every 0.9 s, round a strip wider than the screen.
    const period = b.cloudPeriod * DOTS;
    const lead = Math.floor((period - W) / 2);
    const overSky = (x: number, y: number): boolean =>
      b.skyMask[Math.floor(y / DOTS) * w + Math.floor(x / DOTS)] === 1;
    for (const c of b.clouds) {
      const x = ((c.x + Math.floor(t / 900)) % period) - lead;
      lay(F, W, WL, c.pull, x, c.y, overSky);
      lay(F, W, WL, c.pull, x - period, c.y, overSky);
    }
    // Stars, where the sky still shows.
    for (const s of b.stars)
      for (const [dx, dy, step] of starPixels(s, t)) {
        // A point is a small square of dots; a bright one's arms are single dots.
        const arm = dx !== 0 || dy !== 0;
        const x = s.x * DOTS + (arm ? (dx > 0 ? 2 : dx < 0 ? -1 : 0) : 0);
        const y = s.y * DOTS + (arm ? (dy > 0 ? 2 : dy < 0 ? -1 : 0) : 0);
        const size = s.kind < 2 ? 2 : 1;
        for (let j = 0; j < (dy ? 1 : size); j++)
          for (let i = 0; i < (dx ? 1 : size); i++) {
            const at = (y + j) * W + x + i;
            if (x + i < 0 || x + i >= W || y + j < 0 || !overSky(x + i, y + j)) continue;
            if (F[at] === b.still[at]) F[at] = TITLE_RGBA[STAR + step] as number;
          }
      }
    // Smoke from the chimneys, leaning right with the wind.
    b.smoke.forEach((s, k) => smoke(F, W, WL, s.x * DOTS, s.y * DOTS, s.dark, t, k));
    // Two gulls crossing the sky, flapping now and then between glides.
    b.gullY.forEach((gy, k) => {
      const v = k === 0 ? 8.5 : 6.2;
      const span = w + 60;
      const x = ((t * v) / 1000 + k * span * 0.55) % span;
      const y = gy + 2.5 * Math.sin((t / 5200) * Math.PI * 2 + k * 2);
      const cyc = (t + k * 1700) % 3600;
      const f = cyc < 1200 ? ([0, 1, 2, 1][Math.floor(cyc / 150) % 4] as number) : 1;
      lay(F, W, WL, b.gulls[f]!, Math.round((x - 30) * DOTS), Math.round(y * DOTS), overSky);
    });
    // The water, row by row: the mirror shifted by its ripple band, broken by strokes.
    const P = RIPPLE_P;
    for (let d = 0; d < H - WL; d++) {
      const band = b.bandOf[d] as number;
      const sh = rippleShift(band, d / DOTS, t);
      const pace = 150 + Math.floor(hash(band, 3, 51) * 260);
      const dir = band % 2 === 0 ? 1 : -1;
      const scroll = (((Math.floor(t / pace) * dir) % P) + P) % P;
      const row = d * W;
      const rip = d * P;
      const out = (WL + d) * W;
      for (let x = 0; x < W; x++) {
        const k = b.ripples[rip + ((x + scroll) & (P - 1))] as number;
        const sx = x + sh < 0 ? 0 : x + sh >= W ? W - 1 : x + sh;
        const seen = b.mirror[row + sx] as number;
        // Halfway to the depth (a dark stroke) or to the pale of the sky: one shift and an add.
        F[out + x] =
          k === 0 ? seen : (((seen >>> 1) & 0x7f7f7f) + (k === 1 ? DARK_HALF : PALE_HALF)) | ALPHA;
      }
    }
    // What stands in the water, and the flag, streaming.
    for (const s of b.sprites) lay(F, W, H, s.pull, s.x, s.y);
    const flag = b.flags[Math.floor(t / 170) % b.flags.length]!;
    lay(F, W, H, flag.pull, flag.x, flag.y);
    // Lights that flicker: a lamp gutters now and then, the forge's fire breathes.
    for (const l of b.live) {
      const fire = l.id === 40;
      const dim = hash(Math.floor(t / (fire ? 140 : 110)), l.id, 61) > (fire ? 0.55 : 0.93);
      if (!dim || l.x < 0 || l.x >= w || l.y < 0 || l.y * DOTS >= H) continue;
      for (let j = 0; j < DOTS; j++)
        for (let i = 0; i < DOTS; i++) F[(l.y * DOTS + j) * W + l.x * DOTS + i] = l.b;
    }
    // The buoy, bobbing a dot or two either way.
    const bob = Math.round(Math.sin((t / 2600) * Math.PI * 2) * 2);
    lay(F, W, H, b.buoy.pull, b.buoy.x, b.buoy.y + bob);
    // The jetty, and whoever fishes from it: their soles at the jetty's mark.
    lay(F, W, H, b.front.pull, b.front.x, b.front.y);
    const who = this.fisher;
    if (who?.frames.length) {
      const pull = who.frames[Math.floor(t / who.frameMs) % who.frames.length]!;
      const cell = DOTS * NEAR;
      lay(
        F,
        W,
        H,
        pull,
        b.front.x + (FISHER_AT.x - FISHER_AT.anchorX) * cell,
        b.front.y + (FISHER_AT.y - FISHER_AT.soleY) * cell,
      );
    }
    return F;
  }

  /** Lets go of the built layers. */
  dispose(): void {
    this.built = null;
  }
}

/** Lays a print over a sheet of packed dots at (x, y), its soft edges mixed in, where `where` allows. */
function lay(
  F: Uint32Array,
  W: number,
  H: number,
  pull: Pull,
  x: number,
  y: number,
  where?: (x: number, y: number) => boolean,
): void {
  const { width, height, data } = pull;
  for (let j = Math.max(0, -y); j < height && y + j < H; j++)
    for (let i = Math.max(0, -x); i < width && x + i < W; i++) {
      const p = (j * width + i) * 4;
      const a = data[p + 3] as number;
      if (!a || (where && !where(x + i, y + j))) continue;
      const at = (y + j) * W + x + i;
      const over = packRgb(data[p]!, data[p + 1]!, data[p + 2]!);
      F[at] = a === 255 ? over : mix(F[at] as number, unpack(over), a / 255);
    }
}

const STAR = rampId('star') * 8;
/** The water's depth, which its dark strokes lean toward; the sky's pale its light ones catch. */
const DEEP = unpack(TITLE_RGBA[rampId('skyHi') * 8 + 7] as number);
const half = (p: number): number => {
  const [r, g, b] = unpack(p);
  return ((b >> 1) << 16) | ((g >> 1) << 8) | (r >> 1);
};
const DARK_HALF = half(TITLE_RGBA[rampId('skyHi') * 8 + 6] as number);
const PALE_HALF = half(TITLE_RGBA[rampId('skyLo') * 8 + 3] as number);
const ALPHA = 0xff000000 | 0;

/** Puffs rising from a chimney at (x, y), in two flat inks, leaning right and thinning as they go. */
function smoke(
  F: Uint32Array,
  W: number,
  H: number,
  x: number,
  y: number,
  dark: boolean,
  t: number,
  k: number,
): void {
  const n = 7;
  const T = 5200 + k * 500;
  // The oldest first, so each new puff sits in front of the last.
  for (let i = n - 1; i >= 0; i--) {
    const a = (t / T + i / n) % 1;
    const px = x + (Math.pow(a, 1.25) * 19 + Math.sin(a * 5 + k) * 1.4) * DOTS;
    const py = y - (1 + a * 34) * DOTS;
    const r =
      (1.3 + 3.4 * Math.sin(Math.min(1, a * 1.3) * Math.PI * 0.62)) *
      DOTS *
      (a > 0.8 ? (1 - a) * 5 : 1);
    if (r < 0.6) continue;
    const step = (dark ? 4 : 3) + (a > 0.5 ? 1 : 0);
    const lit = unpack(TITLE_RGBA[STAR + step] as number);
    const shade = unpack(TITLE_RGBA[STAR + step + 1] as number);
    for (let yy = Math.max(0, Math.floor(py - r)); yy <= py + r && yy < H; yy++)
      for (let xx = Math.max(0, Math.floor(px - r)); xx <= px + r && xx < W; xx++) {
        const dx = xx + 0.5 - px;
        const dy = yy + 0.5 - py;
        const edge = r - Math.hypot(dx, dy) + 0.5;
        if (edge <= 0) continue;
        const ink = Math.hypot(dx + r * 0.45, dy + r * 0.4) < r * 0.95 ? lit : shade;
        F[yy * W + xx] = mix(F[yy * W + xx] as number, ink, Math.min(1, edge));
      }
  }
}

/** The colour of a cell, or 0. */
const rgba = (c: number): number => (c ? (TITLE_RGBA[c] as number) : 0);

/** Per cell: 1 if it is a light (lit glass, lamps, fire), 1 if it is sky. */
const LIGHT_CELL = new Uint8Array(TITLE_RGBA.length);
const SKY_CELL = new Uint8Array(TITLE_RGBA.length);
for (const m of ['glass', 'lamp', 'fire'] as const)
  LIGHT_CELL.fill(1, rampId(m) * 8, rampId(m) * 8 + 8);
for (let c = 8; c < TITLE_RGBA.length; c++) SKY_CELL[c] = isSky(c) ? 1 : 0;

/** Mixes a packed dot toward an RGB colour by `f`. */
function mix(p: number, rgb: readonly [number, number, number], f: number): number {
  const r = p & 255;
  const g = (p >>> 8) & 255;
  const b = (p >>> 16) & 255;
  return packRgb(
    (r + (rgb[0] - r) * f + 0.5) | 0,
    (g + (rgb[1] - g) * f + 0.5) | 0,
    (b + (rgb[2] - b) * f + 0.5) | 0,
  );
}

/** How far toward the depth water row `d` of `rows` leans: the nearer, the less it mirrors. */
const fade = (d: number, rows: number): number =>
  Math.round(Math.min(0.62, 0.16 + (d / Math.max(1, rows)) * 0.6) * 12) / 12;

/** Prints a grid of the title's cells: scenery by the press, or a thing on its own by the knife. */
function pull(g: TGrid, detail: number, cut: boolean): Pull {
  const { inks } = inkSet(TITLE_PALETTE);
  const plate = { w: g.w, h: g.h, d: Uint16Array.from(g.d, (c) => TITLE_LABEL[c] as number) };
  return cut ? pressCut(plate, inks, detail) : press(plate, inks, detail);
}

const WARM = [255, 158, 72] as const;
/** Sheds the title's halos over a print, in the town's flat rings. */
function light(p: Pull, detail: number, halos: readonly Halo[], halo = true): void {
  for (const h of halos)
    shed(
      p,
      detail,
      {
        x: h.x,
        y: h.y,
        radius: h.r * 1.15,
        strength: Math.min(0.7, h.strength * 1.5),
        rgb: h.rgb ?? WARM,
      },
      halo,
    );
}

function build(L: TitleLayout, fished: boolean): Built {
  const { w, h, wl, cx } = L;
  const W = w * DOTS;
  const f: LandFrame = { w, cx, wl };
  const top = tgrid(w, wl);
  const ground = new Uint8Array(w * wl);
  const logoCells = logotype();
  const logo: Box = { x: L.logoX, y: L.logoY, w: logoCells.w, h: logoCells.h };

  // The sky, down behind the hills.
  const skyBottom = wl - 132;
  const rows = paintSky(top, skyBottom, logo.y + logo.h + 8);
  const last = top.d[(skyBottom - 1) * w] as number;
  top.d.fill(last, skyBottom * w, wl * w);
  // The young moon, right of the name's lower word, low in the dark of the sky.
  const moonBox = paintMoon(
    top,
    Math.min(w - 16, cx + Math.round(logo.w / 2) + 22),
    logo.y + Math.round(logo.h * 0.82),
  );

  // The land, back to front.
  paintFar(top, f);
  paintHill(top, ground, f);
  paintQuay(top, ground, f, PLACE.quayL, PLACE.quayR);
  const halos: Halo[] = [];
  const live: Live[] = [];
  const smokeAt: { x: number; y: number; dark: boolean }[] = [];
  const placed: Placed[] = [];
  paintPath(top, f, PLACE.houseMid, PLACE.pierMid);
  paintGarden(top, f, PLACE.houseMid);
  const place = (b: Building, x: number, groundRow: number) => {
    placed.push({ id: b.id, x0: x + b.footL, x1: x + b.footR, ground: groundRow });
    const y = groundRow - (b.g.h - 1);
    stamp(top, b.g, x, y);
    for (const hl of b.halos) halos.push({ ...hl, x: hl.x + x, y: hl.y + y });
    for (const fl of b.flicker) live.push(liveOf(fl, x, y));
    for (const c of b.chimneys) smokeAt.push({ x: c.x + x, y: c.y + y, dark: c.dark });
  };
  const house = houseSmall();
  place(
    house,
    cx + PLACE.houseMid - Math.round((house.footL + house.footR) / 2),
    wl + HOUSE_GROUND,
  );
  const tavern = tavernSmall();
  place(tavern, cx + PLACE.tavernL - tavern.footL, wl + QUAY_GROUND);
  const smithy = smithySmall();
  place(smithy, cx + PLACE.smithyL - smithy.footL, wl + QUAY_GROUND);
  // Cargo on the quay: barrels by the tavern's door, crates by the smithy.
  for (const [x, kind] of [
    [-110, 'barrel'],
    [-105, 'barrel'],
    [-62, 'crate'],
    [28, 'crate'],
    [22, 'barrel'],
    [160, 'barrel'],
  ] as const)
    cargo(top, cx + x, wl + QUAY_GROUND + 3, kind);
  PLACE.lamps.forEach((lx, i) => {
    const q = quayLamp(top, cx + lx, wl + QUAY_GROUND + 1, 80 + i);
    halos.push(q.halo);
    for (const fl of q.flick) live.push(liveOf(fl, 0, 0));
  });

  // The still sheet: the cells printed, their light shed, and the name cut over them.
  const sheet = pull(top, DOTS, false);
  light(sheet, DOTS, halos);
  const still = new Uint32Array(W * h * DOTS);
  still.set(new Uint32Array(sheet.data.buffer));
  const skyMask = new Uint8Array(w * wl);
  for (let i = 0; i < skyMask.length; i++) skyMask[i] = SKY_CELL[top.d[i] as number] as number;
  for (let y = Math.max(0, moonBox.y); y < moonBox.y + moonBox.h; y++)
    for (let x = Math.max(0, moonBox.x); x < Math.min(w, moonBox.x + moonBox.w); x++)
      skyMask[y * w + x] = 0;

  // What stands in the water: the pier from the quay's front, the ship at anchor.
  const pr = pier(PLACE.pierLen);
  const prX = cx + PLACE.pierMid + pr.dx;
  const prY = wl + QUAY_FRONT + pr.dy;
  const sh = ship();
  const shX = cx + PLACE.shipL;
  const shY = wl + PLACE.shipWl - sh.wl;
  const waterHalos: Halo[] = [
    ...pr.halos.map((hl) => ({ ...hl, x: hl.x + prX, y: hl.y + prY })),
    ...sh.halos.map((hl) => ({ ...hl, x: hl.x + shX, y: hl.y + shY })),
  ];
  // A pier lamp the ship stands in front of is hidden by it: its flicker is not drawn over the hull.
  const underShip = (x: number, y: number) => {
    const i = x - shX;
    const j = y - shY;
    return i >= 0 && j >= 0 && i < sh.g.w && j < sh.g.h && sh.g.d[j * sh.g.w + i] !== 0;
  };
  for (const fl of pr.flicker) {
    const l = liveOf(fl, prX, prY);
    if (!underShip(l.x, l.y)) live.push(l);
  }
  for (const fl of sh.flicker) live.push(liveOf(fl, shX, shY));
  const standing = (g: TGrid, x: number, y: number): Sprite => {
    const p = pull(g, DOTS, true);
    light(
      p,
      DOTS,
      waterHalos.map((hl) => ({ ...hl, x: hl.x - x, y: hl.y - y })),
      false,
    );
    return { x: x * DOTS, y: y * DOTS, pull: p };
  };
  const sprites = [standing(pr.g, prX, prY), standing(sh.g, shX, shY)];

  // The mirror: each water row shows the row as far above the waterline.
  const wh = h - wl;
  const WH = wh * DOTS;
  const WLd = wl * DOTS;
  const mirror = new Uint32Array(W * WH);
  for (let d = 0; d < WH; d++) {
    const from = Math.max(0, WLd - 1 - d) * W;
    const deep = fade(d, WH);
    for (let x = 0; x < W; x++) mirror[d * W + x] = mirrored(still[from + x] as number, deep);
  }
  // Nearer things (the pier, the ship) mirrored about their own waterlines.
  const near = new Uint8Array(w * wh);
  const mirrorNear = (s: Sprite, g: TGrid, gwl: number) => {
    const { width, data } = s.pull;
    for (let j = 0; j < gwl * DOTS; j++) {
      const d = s.y + gwl * DOTS + j - WLd;
      if (d < 0 || d >= WH) continue;
      const deep = fade(d, WH);
      for (let i = 0; i < width; i++) {
        const p = ((gwl * DOTS - 1 - j) * width + i) * 4;
        const a = data[p + 3] as number;
        const x = s.x + i;
        if (!a || x < 0 || x >= W) continue;
        const c = mirrored(packRgb(data[p]!, data[p + 1]!, data[p + 2]!), deep);
        mirror[d * W + x] = mix(mirror[d * W + x] as number, unpack(c), a / 255);
      }
    }
    const x0 = s.x / DOTS;
    const y0 = s.y / DOTS;
    for (let j = 0; j < g.h; j++)
      for (let i = 0; i < g.w; i++) {
        if (!g.d[j * g.w + i] || x0 + i < 0 || x0 + i >= w) continue;
        for (const y of [y0 + j - wl, y0 + 2 * gwl - 1 - j - wl])
          if (y >= 0 && y < wh) near[y * w + x0 + i] = 1;
      }
  };
  mirrorNear(sprites[0]!, pr.g, pr.wl);
  mirrorNear(sprites[1]!, sh.g, sh.wl);
  // Lights are drawn out in dashes; where they are is worked out in cells, a window's bars lost in the blur.
  const lights = new Int16Array(w * wh);
  for (let d = 0; d < Math.min(wh, TOWN_RISE + 8); d++)
    for (let x = 0; x < w; x++)
      if (!near[d * w + x]) lights[d * w + x] = top.d[(wl - 1 - d) * w + x] as number;
  for (const [s, g, gwl] of [
    [sprites[0]!, pr.g, pr.wl],
    [sprites[1]!, sh.g, sh.wl],
  ] as const)
    for (let j = 0; j < gwl; j++)
      for (let i = 0; i < g.w; i++) {
        const y = s.y / DOTS + 2 * gwl - 1 - j - wl;
        const x = s.x / DOTS + i;
        const c = g.d[j * g.w + i] as number;
        if (c && y >= 0 && y < wh && x >= 0 && x < w) lights[y * w + x] = c;
      }
  fillLitBars(lights, w, wh);
  streakLights(lights, mirror, w, wh);
  // Pools of lamplight on the water under the pier's lamp and the ship's lantern.
  const water: Pull = { width: W, height: WH, data: new Uint8ClampedArray(mirror.buffer) };
  light(
    water,
    DOTS,
    waterHalos.map((hl) => ({
      ...hl,
      y: 2 * (wl + PLACE.shipWl) - hl.y - wl,
      strength: hl.strength * 0.5,
    })),
  );

  // The ripples: bands of strokes thin by the quay, thicker toward us. By the quay the mirror is
  // nearly still; in the menu's band the strokes are few, so the button sits on calm water.
  const bandOf = new Uint16Array(WH);
  const bandTop: number[] = [];
  for (let d = 0, band = 0; d < WH; band++) {
    bandTop.push(d);
    const tall = 3 + Math.round((d / WH) * 5);
    for (let j = 0; j < tall && d < WH; j++, d++) bandOf[d] = band;
  }
  bandTop.push(WH);
  const ripples = makeRipples(bandTop, WH, (L.calm - wl) * DOTS);

  // The buoy, on the right of the jetty's end, clear above the calm water.
  const bu = buoy();
  const buoyWl = Math.min(L.calm - 8, wl + Math.round((L.calm - wl) * 0.66));
  const cloudPeriod = Math.max(w + 140, 540);
  const cloudTop = logo.y + logo.h + 8;
  const cloudBottom = Math.max(cloudTop + 20, wl - 112);
  const clouds = makeClouds(cloudPeriod, cloudTop, cloudBottom).map((c) => ({
    x: c.x * DOTS,
    y: c.y * DOTS,
    pull: pull(c.g, DOTS, true),
  }));

  // The name last, over everything it stands before.
  lay(still, W, WLd, pull(logoCells, DOTS, true), logo.x * DOTS, logo.y * DOTS);
  for (let j = 0; j < logoCells.h; j++)
    for (let i = 0; i < logoCells.w; i++)
      if (logoCells.d[j * logoCells.w + i]) skyMask[(logo.y + j) * w + logo.x + i] = 0;

  const stars = placeStars(w, rows[9] ?? skyBottom, cx, [logo, moonBox]);
  const townTop = wl - 190;
  const gap = Math.max(10, townTop - (logo.y + logo.h));
  const gullY = [logo.y + logo.h + Math.round(gap * 0.45), logo.y + logo.h + Math.round(gap * 0.8)];

  // The jetty nearest us, lit by the lantern on its post.
  const j = jetty(Math.ceil(w / NEAR), Math.ceil((h - L.deck) / NEAR), fished);
  const front = pull(j.g, DOTS * NEAR, false);
  light(front, DOTS * NEAR, j.halos, false);
  light(front, DOTS * NEAR, j.glow);

  return {
    top,
    still,
    skyMask,
    mirror,
    near,
    ripples,
    bandOf,
    sprites,
    stars,
    clouds,
    cloudPeriod,
    smoke: smokeAt,
    live,
    flags: [0, 1, 2, 3].map((k) => {
      const c = cellsOf(flagCells(k));
      return {
        x: (shX + sh.flag.x + c.x) * DOTS,
        y: (shY + sh.flag.y + c.y) * DOTS,
        pull: pull(c.g, DOTS, true),
      };
    }),
    gulls: [0, 1, 2].map((k) => pull(cellsOf(gullCells(k)).g, DOTS, true)),
    buoy: {
      x: (cx + PLACE.buoy) * DOTS,
      y: (buoyWl - bu.h + 2) * DOTS,
      pull: pull(bu, DOTS, true),
    },
    gullY,
    front: { x: 0, y: L.deck * DOTS - j.deck * DOTS * NEAR, pull: front },
    placed,
    ground,
    logo,
  };
}

/** Loose cells gathered onto a grid just big enough, and where its corner is. */
function cellsOf(list: readonly (readonly [number, number, number])[]): {
  g: TGrid;
  x: number;
  y: number;
} {
  const xs = list.map((c) => c[0]);
  const ys = list.map((c) => c[1]);
  const x = Math.min(...xs) - 1;
  const y = Math.min(...ys) - 1;
  const g = tgrid(Math.max(...xs) - x + 2, Math.max(...ys) - y + 2);
  for (const [i, j, c] of list) g.d[(j - y) * g.w + i - x] = c;
  return { g, x, y };
}

/** A dot above the water as row `d` of `rows` of the water shows it (rows in dots). */
export const mirrorDot = (p: number, d: number, rows: number): number => mirrored(p, fade(d, rows));

/** A dot as the water shows it: a thicker pull of the blue, unless it is a light. */
function mirrored(p: number, deep: number): number {
  const r = p & 255;
  const g = (p >>> 8) & 255;
  const b = (p >>> 16) & 255;
  if (r > 205 && r > b * 1.25) return mix(p, DEEP, deep * 0.3);
  return mix(packRgb((r * 0.7) | 0, (g * 0.78) | 0, (b * 0.86) | 0), DEEP, deep);
}

/**
 * A lit window mirrors as one patch of light: the bars and frame between lit
 * panes are lost in the water's blur, so they take their neighbours' light.
 */
function fillLitBars(cells: Int16Array, w: number, wh: number): void {
  const fills: number[] = [];
  for (let d = 1; d < wh - 1; d++)
    for (let i = d * w + 1; i < (d + 1) * w - 1; i++) {
      if (LIGHT_CELL[cells[i] as number]) continue;
      const l = cells[i - 1] as number;
      const u = cells[i - w] as number;
      if (LIGHT_CELL[l] && LIGHT_CELL[cells[i + 1] as number]) fills.push(i, l);
      else if (LIGHT_CELL[u] && LIGHT_CELL[cells[i + w] as number]) fills.push(i, u);
    }
  for (let k = 0; k < fills.length; k += 2) cells[fills[k] as number] = fills[k + 1] as number;
}

/**
 * Lights reflect as ladders: each lit cell drawn out downward in level dashes
 * with water between them, longer further from the shore, breaking up as they go.
 */
function streakLights(cells: Int16Array, mirror: Uint32Array, w: number, wh: number): void {
  const W = w * DOTS;
  for (let i = 0; i < cells.length; i++) {
    const c = cells[i] as number;
    if (!LIGHT_CELL[c] || (c & 7) > 3) continue;
    const d = (i / w) | 0;
    const x = i - d * w;
    const len = 3 + Math.round(d * 0.16);
    for (let j = 1; j <= len; j++) {
      const dd = d + j;
      // A light's columns break together, so its dashes are whole.
      if (dd >= wh || dd % 2 === 0 || hash(x >> 3, dd, 71) < (j / (len + 3)) * 0.8) continue;
      const ink = TITLE_RGBA[(c & ~7) | Math.min(4, (c & 7) + (j > len / 2 ? 2 : 1))] as number;
      const lean = Math.round((hash(x >> 3, dd, 72) - 0.5) * 3);
      for (let v = 0; v < DOTS; v++)
        for (let u = 0; u < DOTS; u++) {
          const at = x * DOTS + u + lean;
          if (at >= 0 && at < W) mirror[(dd * DOTS + v) * W + at] = ink;
        }
    }
  }
}

/**
 * The ripples, as the graver leaves them: in each band long level strokes,
 * full in the middle and drawn to a point at both ends, dark ones and here and
 * there a pale one; from row `calm` on, few.
 */
function makeRipples(bandTop: readonly number[], rows: number, calm: number): Uint8Array {
  const out = new Uint8Array(rows * RIPPLE_P);
  for (let band = 0; band + 1 < bandTop.length; band++) {
    const y0 = bandTop[band]!;
    const tall = bandTop[band + 1]! - y0;
    const far = Math.min(1, y0 / Math.max(1, calm));
    const quiet = y0 >= calm;
    let x = Math.floor(hash(band, 4, 81) * 160);
    for (let k = 0; ; k++) {
      x += Math.round((quiet ? 320 : 40 + 110 * far) * (0.4 + 1.2 * hash(band, k, 82)));
      const len = Math.round((quiet ? 90 : 14 + 60 * far) * (0.5 + hash(band, k, 83)));
      if (x + len >= RIPPLE_P) break;
      const ink = hash(band, k, 84) < (quiet ? 0.2 : 0.34) ? 2 : 1;
      const thick = Math.max(1, Math.min(tall - 1, 1 + Math.round(far * 2.4 * hash(band, k, 85))));
      const mid = y0 + (tall - 1) / 2;
      for (let y = y0; y < y0 + tall && y < rows; y++) {
        const off = Math.abs(y - mid) / (thick / 2 + 0.01);
        if (off > 1) continue;
        const reach = (len / 2) * Math.sqrt(1 - off * off * 0.96);
        out.fill(
          ink,
          y * RIPPLE_P + Math.round(x + len / 2 - reach),
          y * RIPPLE_P + Math.round(x + len / 2 + reach),
        );
      }
      x += len;
    }
  }
  return out;
}

function liveOf(f: Flicker, x: number, y: number): Live {
  return { x: f.x + x, y: f.y + y, a: rgba(f.a), b: rgba(f.b), id: f.id };
}
