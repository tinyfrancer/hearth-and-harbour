import {
  FIRE2,
  FIRE2_FRAMES,
  FIRE2_FRAME_MS,
  FURNISHING2,
  HOUSE2_H,
  HOUSE2_W,
  LADDER_AT,
  ROOMS2,
  WALK2_FROM,
  WALK2_TO,
  firePixels,
  housePixels,
  onCanvas,
  type Box2,
  type HouseScene,
  type RoomArtId,
} from '../art/houseArt';
import { artH, artW } from '../art/town2/raster';
import {
  FIGURE2_ANCHOR_X,
  FIGURE2_SOLE_Y,
  IDLE2_FRAMES,
  IDLE2_FRAME_MS,
  WALK2_STRIDE,
  c2Scale,
  characterIdle2,
  characterWalk2,
} from '../art/character2';
import { h } from './dom';
import type { DrawnLook } from './look';

/*
 * The house on screen (S18): the art's picture of it cut open, its fire
 * moving, and the hero at home in it. A tap on something walks him over to
 * it, by the ladder if it is on another floor. The picture is drawn once and
 * kept until something in the house changes; a frame draws only what moved.
 */

export type TimeOfDay = Parameters<typeof housePixels>[1];

/** Evening from six until six, as in town (src/scene/daylight.ts). */
export const houseLight = (hour: number): TimeOfDay => (hour >= 18 || hour < 6 ? 'dusk' : 'day');

/** How fast he walks indoors and climbs, in art pixels a second. */
const WALK_SPEED = 72;
const CLIMB_SPEED = 56;

/** Where the hero is in the house, kept by the app so a redraw does not send him back to the door. */
export interface AtHome {
  room: RoomArtId;
  x: number;
  /** The row his soles are on: a floor's, or part of the way up the ladder. */
  y: number;
  facing: 'left' | 'right';
  /** Where he is off to, or null. */
  to: { room: RoomArtId; x: number } | null;
  /** How far he has walked, for which step he is on. */
  gone: number;
  /** The app's clock when he last moved. */
  at: number | null;
}

/** Just in at the door, and off to the fire. */
export const comeHome = (): AtHome => ({
  room: 'hall',
  x: 42,
  y: ROOMS2.hall.feet,
  facing: 'right',
  to: { room: 'hall', x: 252 },
  gone: 0,
  at: null,
});

/** Where he stands to look at something: beside it on whichever side is nearer, on its own floor. */
export function besideIt(id: string, from: number): { room: RoomArtId; x: number } | null {
  const b = FURNISHING2[id];
  if (!b) return null;
  const sides = [b.x - 14, b.x + b.w + 14].filter((x) => x >= WALK2_FROM && x <= WALK2_TO);
  const x = sides.sort((a, c) => Math.abs(a - from) - Math.abs(c - from))[0] ?? b.x + b.w / 2;
  return { room: b.room, x };
}

/** Moves him on by `ms`: along his floor to the ladder, up or down it, and along to where he is going. */
export function stepHome(me: AtHome, ms: number): AtHome {
  if (!me.to || !(ms > 0)) return me;
  let { room, x, y, facing, gone } = me;
  const { to } = me;
  let left = ms / 1000;
  // At most three legs: to the ladder, the climb, and along the other floor.
  for (let leg = 0; leg < 3 && left > 0; leg += 1) {
    const climbing = y !== ROOMS2[room].feet;
    if (room !== to.room || climbing) {
      if (!climbing && x !== LADDER_AT) {
        const far = LADDER_AT - x;
        const step = Math.min(Math.abs(far), left * WALK_SPEED);
        x += Math.sign(far) * step;
        gone += step;
        facing = far < 0 ? 'left' : 'right';
        left -= step / WALK_SPEED;
        if (x !== LADDER_AT) break;
      }
      const goal = ROOMS2[to.room].feet;
      const up = goal - y;
      const step = Math.min(Math.abs(up), left * CLIMB_SPEED);
      y += Math.sign(up) * step;
      gone += step;
      left -= step / CLIMB_SPEED;
      if (y === goal) room = to.room;
      // On the ladder he belongs to neither floor until he steps off it.
      else return { ...me, room, x, y, facing, gone };
      continue;
    }
    const far = to.x - x;
    const step = Math.min(Math.abs(far), left * WALK_SPEED);
    x += Math.sign(far) * step;
    gone += step;
    if (far !== 0) facing = far < 0 ? 'left' : 'right';
    left -= step / WALK_SPEED;
    if (x === to.x) return { ...me, room, x, y, facing, gone, to: null };
  }
  return { ...me, room, x, y, facing, gone };
}

/** Straight to where he was going: for a player who asked for less motion. */
export const jumpHome = (me: AtHome): AtHome =>
  me.to ? { ...me, room: me.to.room, x: me.to.x, y: ROOMS2[me.to.room].feet, to: null } : me;

const still = (): boolean =>
  typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

/** The last picture drawn, kept: opening the page again, or a card, redraws nothing. */
let kept: { key: string; picture: HTMLCanvasElement } | null = null;
const fires = new Map<string, HTMLCanvasElement>();

function pictureOf(scene: HouseScene, time: TimeOfDay): HTMLCanvasElement {
  const key = JSON.stringify([scene, time]);
  if (kept?.key !== key) kept = { key, picture: onCanvas(housePixels(scene, time)) };
  return kept.picture;
}

function fireOf(frame: number, time: TimeOfDay): HTMLCanvasElement {
  const key = `${frame} ${time}`;
  let canvas = fires.get(key);
  if (!canvas) fires.set(key, (canvas = onCanvas(firePixels(frame, time))));
  return canvas;
}

/** Something in the picture that answers to a tap. */
export interface Hotspot {
  id: string;
  /** What a screen reader calls it: "The hearth", "Build: Rag rug". */
  label: string;
  /** Not built yet: a dashed outline with a plus, bright when it can be paid for now. */
  ghost: null | 'dear' | 'ready';
}

export interface HouseStage {
  readonly el: HTMLElement;
  /** Shows the moment `now` on the app's clock. */
  frame(now: number): void;
  /** Sends the hero over to something. */
  visit(id: string): void;
  /** Marks which hotspot's card is open. */
  mark(id: string | null): void;
  /** Whether a ghost can be paid for now. */
  ready(id: string, can: boolean): void;
}

/** The part of a box that is worth a thumb: never less than this on a side, in art pixels. */
const LEAST = 40;
const roomy = (b: Box2): Box2 => {
  const w = Math.max(b.w, LEAST);
  const t = Math.max(b.h, LEAST);
  const x = Math.min(Math.max(0, b.x - (w - b.w) / 2), HOUSE2_W - w);
  const y = Math.min(Math.max(0, b.y - (t - b.h) / 2), HOUSE2_H - t);
  return { x, y, w, h: t };
};

/** Air left between something and the card or the screen's edge it is brought clear of. */
const CLEAR = 12;

/**
 * How far to scroll (up is less than nothing) so that something stands clear
 * between the screen's top and the open card's; its top wins if both cannot be.
 */
export function scrollToSpot(
  top: number,
  card: number,
  spot: { readonly top: number; readonly bottom: number },
): number {
  const over = spot.top - CLEAR - top;
  if (over < 0) return over;
  return Math.min(over, Math.max(0, spot.bottom + CLEAR - card));
}

/** Brings something in the picture clear of the card open below it, gliding unless less motion was asked for. */
export function revealSpot(page: HTMLElement, id: string): void {
  const screen = page.closest<HTMLElement>('#screen');
  const spot = page.querySelector(`[data-house-spot="${id}"]`);
  const card = page.querySelector('[data-house-sheet]');
  if (!screen || !spot || !card) return;
  const box = screen.getBoundingClientRect();
  // Not laid out (a test, or a page being left): there is nothing to measure.
  if (box.height === 0) return;
  const sheet = card.getBoundingClientRect();
  const by = scrollToSpot(
    box.top,
    sheet.height > 0 ? sheet.top : box.bottom,
    spot.getBoundingClientRect(),
  );
  if (by === 0) return;
  const top = screen.scrollTop + by;
  if (!still() && typeof screen.scrollTo === 'function') {
    screen.scrollTo({ top, behavior: 'smooth' });
  } else {
    screen.scrollTop = top;
  }
}

/** A room still shut up is one big thing to tap. */
export function hotspotBox(id: string, built: ReadonlySet<string>): Box2 | null {
  if ((id === 'loft' || id === 'cellar') && !built.has(id)) {
    const { wall } = ROOMS2[id];
    return { x: wall.x + 60, y: wall.y + 18, w: wall.w - 120, h: wall.h - 26 };
  }
  const b = FURNISHING2[id];
  return b ? roomy(b) : null;
}

export function houseStage(
  scene: HouseScene,
  time: TimeOfDay,
  hero: { look: DrawnLook; worn: readonly string[] },
  hotspots: readonly Hotspot[],
  me: AtHome,
  onTap: (id: string) => void,
): HouseStage {
  const dpr = typeof devicePixelRatio === 'number' && devicePixelRatio > 0 ? devicePixelRatio : 1;
  const wide = typeof innerWidth === 'number' && innerWidth > 0 ? innerWidth : 390;
  const scale = c2Scale(wide, dpr);
  const css = scale / dpr;
  const canvas = document.createElement('canvas');
  canvas.className = 'pixel-art house-picture';
  canvas.width = HOUSE2_W * scale;
  canvas.height = HOUSE2_H * scale;
  canvas.style.width = `${HOUSE2_W * css}px`;
  canvas.style.height = `${HOUSE2_H * css}px`;
  canvas.setAttribute('role', 'img');
  canvas.setAttribute(
    'aria-label',
    'Your house, cut open: the loft, the hall and the cellar, one above the other.',
  );
  // jsdom has no pixels to draw on; it gets the sizes and what can be tapped.
  const ctx = typeof ImageData === 'undefined' ? null : canvas.getContext('2d');
  const built = new Set(scene.built);
  const lit = built.has('hearth');

  const spots = new Map<string, HTMLElement>();
  const els = hotspots.flatMap((spot) => {
    const b = hotspotBox(spot.id, built);
    if (!b) return [];
    const el = h(
      'button',
      {
        class: `house-spot${spot.ghost ? ` ghost ${spot.ghost}` : ''}`,
        attrs: {
          type: 'button',
          'data-house-spot': spot.id,
          'aria-label': spot.label,
          'aria-pressed': 'false',
          style: `left:${b.x * css}px;top:${b.y * css}px;width:${b.w * css}px;height:${b.h * css}px`,
        },
        on: { click: () => onTap(spot.id) },
      },
      [
        spot.ghost &&
          h('span', { class: 'house-plus', text: '+', attrs: { 'aria-hidden': 'true' } }),
      ],
    );
    spots.set(spot.id, el);
    return [el];
  });
  const el = h(
    'div',
    {
      class: 'house-scene',
      attrs: { style: `width:${HOUSE2_W * css}px;height:${HOUSE2_H * css}px` },
    },
    [canvas, ...els],
  );

  let shown = '';
  const frame = (now: number): void => {
    if (me.to && still()) Object.assign(me, jumpHome(me));
    else if (me.to) Object.assign(me, stepHome(me, Math.min(now - (me.at ?? now), 250)));
    me.at = now;
    const moving = me.to !== null;
    const climbing = me.y !== ROOMS2[me.room].feet;
    const flame = lit ? Math.floor(now / FIRE2_FRAME_MS) % FIRE2_FRAMES : 0;
    const breath = Math.floor(now / IDLE2_FRAME_MS) % IDLE2_FRAMES;
    const step = Math.floor(me.gone / WALK2_STRIDE);
    // Drawn on whole art pixels, so he never shimmers against the boards.
    const x = Math.round(me.x);
    const y = Math.round(me.y);
    const key = [flame, x, y, moving ? step : `b${breath}`, me.facing].join(' ');
    if (key === shown) return;
    shown = key;
    canvas.dataset.hero = `${me.room} ${x} ${y}`;
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(pictureOf(scene, time), 0, 0, canvas.width, canvas.height);
    if (lit) {
      ctx.drawImage(
        fireOf(flame, time),
        FIRE2.x * scale,
        FIRE2.y * scale,
        FIRE2.w * scale,
        FIRE2.h * scale,
      );
    }
    const figure = moving
      ? characterWalk2(hero.look, hero.worn, time, climbing ? 'up' : me.facing, step)
      : characterIdle2(hero.look, hero.worn, time, breath);
    ctx.drawImage(
      figure,
      (x - FIGURE2_ANCHOR_X) * scale,
      (y - FIGURE2_SOLE_Y) * scale,
      artW(figure) * scale,
      artH(figure) * scale,
    );
  };

  return {
    el,
    frame,
    visit(id) {
      const to = besideIt(id, me.x);
      // A room not opened up has no floor to stand on yet.
      if (!to || (to.room !== 'hall' && !built.has(to.room))) return;
      me.to = to;
    },
    mark(id) {
      for (const [spot, button] of spots) button.setAttribute('aria-pressed', String(spot === id));
    },
    ready(id, can) {
      const ghost = spots.get(id);
      if (!ghost?.classList.contains('ghost')) return;
      ghost.classList.toggle('ready', can);
      ghost.classList.toggle('dear', !can);
    },
  };
}
