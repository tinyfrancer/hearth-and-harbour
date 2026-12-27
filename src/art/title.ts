/*
 * The title screen's picture, in ink: the harbour at the blue hour, the inn,
 * the cottage and the forge lit across the water, and on the jetty in front the
 * player's character, in what they wear, fishing while they wait. Owned by the
 * art lane; the menu puts its button and version line inside `safe`.
 *
 * The harbour is one print, larger than any phone, laid so its waterline falls
 * where the screen wants it; the jetty and the name are prints over it. Each
 * frame lays them and what moves: smoke, stars, lamps, light on the water, a
 * gull, the angler and their float. `draw(ms)` depends only on `ms`.
 *
 * Reduced motion: call `draw(0)` once and never again; frame 0 is a composed
 * still.
 */
import type { Look } from './character';
import { heroArt } from '../ink/hero';
import { INK_DOTS, ready, sheet, tint, whenIn } from '../ink/ink';
import { smokePuffs } from '../ink/marks';
import facts from '../ink/title.json';
import { DETAIL } from './town2/raster';

/** How often to redraw while the title is showing, in ms; nothing on it needs more. */
export const TITLE_FRAME_MS = 110;

/** Who is on the jetty: the player's character as they look and what they wear. */
export interface TitleHero {
  readonly look: Partial<Look>;
  readonly worn: readonly string[];
}

interface Box {
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
}

interface TitleSceneHandle {
  /** The picture, covering the screen asked for. */
  readonly canvas: HTMLCanvasElement;
  /** Paints the picture at time `ms` (any number; the same `ms` always paints the same frame). */
  draw(ms: number): void;
  /** Where the menu may place its button and version line, in CSS pixels from the canvas's top-left. */
  readonly safe: Box;
  /** Lets go of the pixels and the canvas's memory; the handle draws nothing after. */
  dispose(): void;
}

/** Where everything on the title goes, in CSS pixels. */
export interface TitleLayout {
  /** CSS pixels a dot of the harbour's print. */
  readonly k: number;
  /** Where the print's top-left is. */
  readonly x: number;
  readonly y: number;
  readonly logo: Box;
  /** Where the middle of the jetty's near end is on the screen, and CSS pixels a dot of its print. */
  readonly jetty: { readonly x: number; readonly y: number; readonly k: number };
  readonly safe: Box;
}

const LOGO = { w: 1020, h: 510 } as const;

export function titleLayout(w: number, h: number): TitleLayout {
  // Three dots to a CSS pixel, or as many fewer as it takes to cover the screen.
  const k = Math.max(1 / 3, w / facts.w, h / facts.h);
  const wide = w > h * 1.2;
  const band = Math.min(150, Math.max(118, h * 0.2));
  const water = Math.min(
    facts.water * k,
    Math.max(h * (wide ? 0.62 : 0.57), h - (facts.h - facts.water) * k),
  );
  const logoW = Math.min(w * 0.86, 400, (h * (wide ? 0.34 : 0.26) * LOGO.w) / LOGO.h);
  const logoH = (logoW * LOGO.h) / LOGO.w;
  const logo = {
    x: (w - logoW) / 2,
    y: wide ? Math.max(6, h * 0.02) : Math.max(44, h * 0.075),
    w: logoW,
    h: logoH,
  };
  const safeW = Math.min(w - 32, 340);
  // A phone on its side has water to spare beside the jetty, not under it.
  const safe = wide
    ? {
        x: w - 16 - Math.min(safeW, w * 0.4),
        y: h - band - 4,
        w: Math.min(safeW, w * 0.4),
        h: band + 4,
      }
    : { x: (w - safeW) / 2, y: h - band, w: safeW, h: band };
  const jk = wide ? Math.min(1 / 3, h / 1500) : 1 / 3;
  return {
    k,
    x: w / 2 - facts.cx * k,
    y: water - facts.water * k,
    logo,
    jetty: {
      x: wide ? w * 0.24 : w / 2 - 22,
      y: wide ? h - 46 : safe.y - 30,
      k: jk,
    },
    safe,
  };
}

/** The beats of a quiet hour's fishing, by frame: mostly waiting, a nod of the rod, now and then a pull. */
const WAITING = [0, 0, 1, 1, 0, 0, 1, 1, 0, 0, 1, 1, 0, 0, 1, 1, 2, 3, 2, 3, 2, 1] as const;
const BEAT_MS = 420;
/** The angler stands this far along from the jetty print's middle, in its dots, and this much larger than printed. */
const HERO_AT = 178;
const HERO_SIZE = 1.5;

/**
 * The title scene for a screen `widthCss` by `heightCss` CSS pixels at `dpr`,
 * with the player's character on the jetty, or nobody there yet.
 */
export function titleScene(
  widthCss: number,
  heightCss: number,
  dpr: number,
  hero: TitleHero | null = null,
): TitleSceneHandle {
  const L = titleLayout(widthCss, heightCss);
  const d = Math.min(3, Math.max(1, dpr));
  const canvas = document.createElement('canvas');
  canvas.className = 'title-scene';
  canvas.setAttribute('role', 'img');
  canvas.setAttribute('aria-label', 'Candle Coast: Hearth. The harbour at nightfall');
  canvas.width = Math.ceil(widthCss * d);
  canvas.height = Math.ceil(heightCss * d);
  canvas.style.width = `${widthCss}px`;
  canvas.style.height = `${heightCss}px`;

  const harbour = sheet('title/harbour.webp');
  const jetty = sheet('title/jetty.webp');
  const logo = sheet('title/logo.webp');
  const angler = [0, 1, 2, 3].map((f) =>
    hero
      ? heroArt(hero.look, hero.worn, 'fishing', 9, f, {
          ax: ROOM.ax,
          ay: ROOM.ay,
          size: HERO_SIZE,
          shade: false,
        })
      : null,
  );
  const figures: (HTMLCanvasElement | null)[] = [null, null, null, null];
  const figure = (f: number): HTMLCanvasElement | null => {
    const art = angler[f];
    if (!art || !ready(art.needs)) return null;
    let c = figures[f] ?? null;
    if (!c) {
      c = document.createElement('canvas');
      c.width = ROOM.w * INK_DOTS;
      c.height = ROOM.h * INK_DOTS;
      const g = c.getContext('2d');
      if (!g) return null;
      art.draw(g, INK_DOTS, 'dusk');
      // The lantern's light from behind them, the night's before.
      tint(g, '#d9b48e');
      figures[f] = c;
    }
    return c;
  };

  let gone = false;
  let shown = -1;
  const paint = (ms: number): void => {
    if (gone || typeof ImageData === 'undefined') return;
    shown = ms;
    const ctx = canvas.getContext('2d');
    if (!ctx || !harbour.now) return;
    ctx.setTransform(d, 0, 0, d, 0, 0);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(harbour.now, L.x, L.y, facts.w * L.k, facts.h * L.k);
    const X = (x: number): number => L.x + x * L.k;
    const Y = (y: number): number => L.y + y * L.k;
    // A few stars brightening and fading.
    ctx.fillStyle = '#fff6da';
    facts.stars.forEach((s, i) => {
      const t = Math.sin(ms / 900 + i * 2.4);
      if (t < 0.35) return;
      ctx.globalAlpha = (t - 0.35) * 1.1;
      ctx.beginPath();
      ctx.arc(X(s[0]!), Y(s[1]!), (s[2]! + 1.1) * L.k, 0, 7);
      ctx.fill();
    });
    ctx.globalAlpha = 1;
    // Smoke from the chimneys, going off on the breeze.
    const f = Math.floor(ms / 260);
    facts.chimneys.forEach((c, i) => {
      const m = smokePuffs((f + i * 5) % 12, 'dusk');
      if (!m) return;
      const k = L.k * (i === 0 ? 1.3 : 1.7);
      ctx.globalAlpha = 0.62;
      ctx.drawImage(
        m.canvas,
        X(c[0]!) - m.anchor.x * k,
        Y(c[1]!) - m.anchor.y * k,
        (m.canvas.width / DETAIL) * k,
        (m.canvas.height / DETAIL) * k,
      );
    });
    ctx.globalAlpha = 1;
    // Lamplight on the water, broken by the swell.
    ctx.lineCap = 'round';
    facts.lamps.forEach((l, i) => {
      for (let j = 0; j < 9; j++) {
        const on = Math.sin(ms / 520 + j * 1.9 + i * 2.7);
        if (on < -0.2) continue;
        const y = facts.water + 26 + j * j * 3.1 + j * 13;
        const half = (9 + j * 4.2) * (0.55 + 0.45 * on);
        const x = l[0]! + Math.sin(ms / 700 + j * 2.3 + i) * (3 + j * 1.6);
        ctx.strokeStyle = j < 3 ? '#ffe2a0' : '#f0b05a';
        ctx.globalAlpha = 0.8 - j * 0.075;
        ctx.lineWidth = Math.max(0.8, 3.2 * L.k);
        ctx.beginPath();
        ctx.moveTo(X(x - half), Y(y));
        ctx.lineTo(X(x + half), Y(y));
        ctx.stroke();
      }
    });
    ctx.globalAlpha = 1;
    gull(ctx, widthCss, L, ms);
    // The jetty, and whoever waits on it.
    const j = L.jetty;
    const [jw, jh, jx, jy] = facts.jetty as [number, number, number, number];
    if (jetty.now) {
      ctx.drawImage(jetty.now, j.x - jx * j.k, j.y - jy * j.k, jw * j.k, jh * j.k);
      // The deck runs on to the screen's edge.
      for (let left = j.x - jx * j.k; left > 0;) {
        const w = PLANKS * j.k;
        left -= w;
        ctx.drawImage(jetty.now, 4, 0, PLANKS, jh, left, j.y - jy * j.k, w + 0.5, jh * j.k);
      }
      glow(
        ctx,
        j.x + LANTERN.x * j.k,
        j.y + LANTERN.y * j.k,
        74 * (j.k * 3),
        0.3 + 0.04 * Math.sin(ms / 170),
      );
    }
    const beat = hero ? WAITING[Math.floor(ms / BEAT_MS) % WAITING.length]! : 0;
    const who = figure(beat) ?? figure(0);
    if (who) {
      const k = j.k;
      const x = j.x + HERO_AT * k;
      const y = j.y + 6 * k;
      ctx.drawImage(
        who,
        x - ROOM.ax * INK_DOTS * k,
        y - ROOM.ay * INK_DOTS * k,
        who.width * k,
        who.height * k,
      );
      float(ctx, x + FLOAT.x * k, y + FLOAT.y * k, k, beat, ms);
    }
    if (logo.now) {
      const b = L.logo;
      ctx.drawImage(logo.now, b.x, b.y, b.w, b.h);
    }
  };
  whenIn([harbour, jetty, logo], () => paint(Math.max(0, shown)));
  if (angler[0]) whenIn(angler[0].needs, () => paint(Math.max(0, shown)));

  return {
    canvas,
    safe: L.safe,
    draw: paint,
    dispose() {
      gone = true;
      canvas.width = 0;
      canvas.height = 0;
      figures.fill(null);
    },
  };
}

/** The angler's canvas, in art pixels, and where their soles are on it. */
const ROOM = { w: 190, h: 170, ax: 70, ay: 140 } as const;
/** The end of the line, from the angler's soles, in the jetty print's dots. */
const FLOAT = { x: 334, y: 86 } as const;
/** The jetty's lantern, from its middle; and how much of its deck repeats toward the screen's edge. */
const LANTERN = { x: -165, y: -350 } as const;
const PLANKS = 244;

function glow(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, a: number): void {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, `rgb(255 206 120 / ${a})`);
  g.addColorStop(0.4, `rgb(255 176 84 / ${a * 0.45})`);
  g.addColorStop(1, 'rgb(255 160 70 / 0)');
  ctx.fillStyle = g;
  ctx.fillRect(x - r, y - r, 2 * r, 2 * r);
}

/** The float at the end of the line, and its rings. */
function float(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  k: number,
  beat: number,
  ms: number,
): void {
  const dip = beat >= 2 ? 7 * k : Math.sin(ms / 640) * 3 * k;
  ctx.lineWidth = Math.max(0.8, 2.4 * k);
  for (const p of [0, 0.5]) {
    const t = (((ms / 2600 + p) % 1) + 1) % 1;
    ctx.globalAlpha = (1 - t) * 0.7;
    ctx.strokeStyle = '#a9ced0';
    ctx.beginPath();
    ctx.ellipse(x1, y1 + 6 * k, (12 + 52 * t) * k, (4 + 15 * t) * k, 0, 0, 7);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  for (const [r, c] of [
    [11, '#1c1511'],
    [7.5, '#e2573f'],
  ] as const) {
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.arc(x1, y1 + dip, r * k, 0, 7);
    ctx.fill();
  }
  ctx.fillStyle = '#fff1cf';
  ctx.beginPath();
  ctx.arc(x1, y1 + dip, 7.5 * k, 0.2, Math.PI - 0.2);
  ctx.fill();
}

/** One gull going over, now and then. */
function gull(ctx: CanvasRenderingContext2D, w: number, L: TitleLayout, ms: number): void {
  const t = (ms % 26_000) / 15_000;
  if (t > 1) return;
  const x = w * (1.08 - 1.2 * t);
  const y = L.y + (facts.water - 560 + 36 * Math.sin(t * 9)) * L.k;
  const flap = Math.sin(ms / 190) * (Math.sin(ms / 1400) > 0 ? 1 : 0.15);
  for (const [lw, c] of [
    [4.4, '#1c1511'],
    [2, '#f4ead2'],
  ] as const) {
    ctx.strokeStyle = c;
    ctx.lineWidth = lw;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(x - 10, y - 5 * flap - 1);
    ctx.quadraticCurveTo(x - 5, y - 5 - 3 * flap, x, y);
    ctx.quadraticCurveTo(x + 5, y - 5 - 3 * flap, x + 10, y - 5 * flap - 1);
    ctx.stroke();
  }
}
