/*
 * The harbour chart on screen: lane B's map, each landing on it with its
 * marker (and its emblem), a button over each (48 px at the least), and
 * under the map the landing picked. Everything a player decides by is in view
 * on a phone without scrolling (390 x 844, and 360 x 740): the map, cropped
 * from above and below (never shrunk) round the landing picked; the
 * dungeon's seal, name and state; today's modifier with its icon and what it
 * does; the level it is meant for; and the way to send the hero there or call
 * them home. The rest (its line, its trips, what to bring) scrolls in a box
 * of its own with a cue while there is more. A dotted route lays itself out
 * from home to the landing picked, the rowboat at its head, timed by the time
 * passed in. Everything on the map is drawn on one canvas at whole device
 * pixels over the map's own; the buttons are only where a thumb lands. Plain
 * DOM over the town; no browser dialogs.
 */
import { artH, artW } from '../art/town2/raster';
import { lay as layImage } from './draw';
import { combatLevel } from '../core/bounty';
import type { Content } from '../core/content';
import type { GameState } from '../core/state';
import { button, h } from '../ui/dom';
import { firstPick, landings, levelWarning, routeShown, whatToBring, type Landing } from './chart';
import {
  chartBoat,
  chartDot,
  chartEmblem,
  chartMarker,
  chartPennant,
  chartRoute,
  chartSeal,
  harbourChart,
  modifierIcon,
  PENNANT_FRAME_MS,
  type ChartPiece,
} from './fromLaneB';
import { effectWords, GOLD_SEAL_TRIPS, idleRunOf, modifierDef } from './fromLaneA';
import type { Point } from './tileMap';

export interface ChartPanelOptions {
  readonly content: Content;
  /** The character as of now: the chart is read from it each time it is built or picked from. */
  readonly state: () => GameState;
  /** Someone's word as the chart opens (the ferryman's), with who says it; none from the boat. */
  readonly say?: { readonly who: string; readonly line: string } | null;
  /** Sends the hero on trips to a dungeon by id. */
  rowOut(id: string): void;
  /** Calls the hero home from the trips under way; left out, the chart offers no such button. */
  callHome?(): void;
  close(): void;
  /** Today's modifier on a dungeon (a modifier id), or null: the shell's, by its clock (S16). */
  today?(id: string): string | null;
}

export interface ChartPanel {
  readonly el: HTMLElement;
  /** Moves the route along; `now` is the app's clock (left out, the route shows whole). */
  update(state: GameState, now?: number): void;
  /** The landing picked. */
  picked(): string | null;
  pick(id: string): void;
}

/** The smallest a landing's button is, in CSS pixels: a thumb's width. */
export const LANDING_CSS = 48;
/** The room the chart's sheet takes round the map, in CSS pixels, each side. */
const SIDE_ROOM = 20;

/**
 * CSS pixels per map pixel: as large as fits, landing on whole device
 * pixels, and never under one device pixel's worth of the phone's own scale
 * (a narrow phone shows the map cropped at its sides rather than tiny).
 */
export function chartScale(mapWidth: number, room: number, dpr: number): number {
  const device = Math.max(1, Math.floor((room * dpr) / mapWidth), Math.floor(dpr));
  return device / dpr;
}

/**
 * How far the map is slid left inside a box `box` CSS pixels wide when it is
 * wider (`width`): so the landings and home are in the middle, as far as the
 * map's edges allow. 0 when it fits.
 */
export function chartShift(width: number, box: number, xs: readonly number[]): number {
  if (width <= box || xs.length === 0) return 0;
  const middle = (Math.min(...xs) + Math.max(...xs)) / 2;
  return Math.round(Math.max(0, Math.min(width - box, middle - box / 2)));
}

const STATE_WORDS: Readonly<Record<Landing['state'], string>> = {
  open: 'Open',
  cleared: 'Cleared',
  locked: 'Locked',
  soon: 'Not yet charted',
};

/** How far short of a landing the route and its boat stop, in map pixels: clear of its marker. */
export const ROUTE_SHORT = 12;

/** A route's dots less those within `ROUTE_SHORT` of the landing, so nothing is laid over its marker. */
export function routeShort(dots: readonly Point[], to: Point): Point[] {
  const kept = dots.filter((p) => Math.hypot(p.x - to.x, p.y - to.y) >= ROUTE_SHORT);
  return kept.length ? kept : dots.slice(0, 1);
}

/**
 * How far the map is slid up inside a box `box` CSS pixels tall when it is
 * taller (`height`): the landing picked (at `y`) in the middle, as far as
 * the map's edges allow. 0 when it fits. The map is cropped, never shrunk.
 */
export function chartShiftY(height: number, box: number, y: number): number {
  if (!(box > 0) || height <= box) return 0;
  return Math.round(Math.max(0, Math.min(height - box, y - box / 2)));
}

/** The chart's pieces at whole device pixels, about one CSS pixel an art pixel. */
function pieceCanvas(piece: ChartPiece | null, dpr: number): HTMLCanvasElement | null {
  if (!piece) return null;
  const k = Math.max(1, Math.round(dpr));
  const c = document.createElement('canvas');
  c.width = artW(piece.canvas) * k;
  c.height = artH(piece.canvas) * k;
  c.style.width = `${c.width / dpr}px`;
  c.style.height = `${c.height / dpr}px`;
  c.setAttribute('aria-hidden', 'true');
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  ctx.drawImage(piece.canvas, 0, 0, c.width, c.height);
  return c;
}

/** The level line, short: what it is meant for, and the character's. */
export function levelWords(recommended: number, level: number): string {
  return `Level ${recommended} · you ${level}`;
}

/** How near an edge of the map, CSS pixels, a landing's name runs inward instead of centred. */
export const NAME_EDGE = 80;

export function chartPanel(o: ChartPanelOptions): ChartPanel {
  const map = harbourChart();
  const dpr = typeof devicePixelRatio === 'number' && devicePixelRatio > 0 ? devicePixelRatio : 1;
  const screenW = typeof innerWidth === 'number' && innerWidth > 0 ? innerWidth : 390;
  // A phone on its side: the map beside the landing picked, not over it (`scene.css`).
  const low =
    typeof innerHeight === 'number' &&
    innerHeight > 0 &&
    innerHeight < 480 &&
    screenW > innerHeight;
  const width = low ? Math.min(Math.round(screenW * 0.55), 380) : Math.min(screenW, 480);
  const room = width - 2 * SIDE_ROOM;
  const k = chartScale(map.width, room, dpr);
  const cssW = Math.round(map.width * k);
  const cssH = Math.round(map.height * k);
  const boxW = Math.min(cssW, room);

  let list = landings(o.state(), o.content, map);
  /** Where the hero is away on trips, as last shown. */
  let awayTo = idleRunOf(o.state());
  let chosen = awayTo ?? firstPick(list);
  /** When the landing was picked, on the app's clock; null until the first frame says. */
  let pickedAt: number | null = null;
  let lastNow: number | undefined;

  const shift = chartShift(
    cssW,
    boxW,
    [...list.map((l) => l.at.x), map.home.x].map((x) => x * k),
  );

  const paper = map.canvas ?? h('div', { class: 'chart-paper-plain' });
  paper.classList.add('chart-paper');
  paper.setAttribute('aria-hidden', 'true');
  paper.style.width = `${cssW}px`;
  paper.style.height = `${cssH}px`;
  const marks = h('canvas', { class: 'chart-route', attrs: { 'aria-hidden': 'true' } });
  marks.width = Math.round(cssW * dpr);
  marks.height = Math.round(cssH * dpr);
  marks.style.width = `${cssW}px`;
  marks.style.height = `${cssH}px`;

  const pins = h('div', { class: 'chart-pins' });
  const sheet = h('div', { class: 'chart-slide' }, [paper, marks, pins]);
  sheet.style.width = `${cssW}px`;
  sheet.style.height = `${cssH}px`;
  // Someone's word as the chart opens, over the top of the map (the land, not the sea).
  const say = o.say
    ? h('p', { class: 'chart-say' }, [
        h('span', { class: 'chart-who', text: `${o.say.who}: ` }),
        o.say.line,
      ])
    : null;
  const mapBox = h('div', { class: 'chart-map' }, [sheet, say]);
  mapBox.style.width = `${boxW}px`;
  // As tall as the map at the most; shorter (cropped) where the phone is short.
  mapBox.style.height = `${cssH}px`;
  /** The map's box as last laid out, and how far the map is slid up in it. */
  let boxH = -1;
  const slide = (): void => {
    const shown = mapBox.clientHeight;
    const l = list.find((x) => x.id === chosen);
    const up = chartShiftY(cssH, shown, (l ? l.at.y - 8 : map.home.y) * k);
    const value = `translate(${-shift}px, ${-up}px)`;
    if (sheet.style.transform !== value) sheet.style.transform = value;
    boxH = shown;
  };
  slide();

  const detail = h('div', { class: 'chart-detail', attrs: { 'aria-live': 'polite' } });

  const closeButton = h('button', {
    class: 'chart-close',
    text: '×',
    attrs: { type: 'button', 'aria-label': 'Close the chart' },
    on: { click: () => o.close() },
  });
  const el = h(
    'section',
    { class: 'chart', attrs: { role: 'dialog', 'aria-label': 'The harbour chart' } },
    [
      h('div', { class: 'chart-sheet' }, [
        h('header', { class: 'chart-head' }, [h('h2', { text: 'The harbour chart' }), closeButton]),
        mapBox,
        detail,
      ]),
    ],
  );

  /** A landing's button: where a thumb picks it, with its name under it. The marker is drawn. */
  const pinFor = (l: Landing): HTMLElement => {
    const b = h(
      'button',
      {
        class: 'chart-landing',
        attrs: {
          type: 'button',
          'data-id': l.id,
          'data-state': l.state,
          'aria-label': `${l.name ?? 'Uncharted'}: ${STATE_WORDS[l.state]}`,
          'aria-pressed': String(l.id === chosen),
        },
        on: { click: () => pick(l.id) },
      },
      [h('span', { class: 'chart-pin-name', text: l.name ?? '?' })],
    );
    // Its middle a little above the landing: over the marker standing on it.
    b.style.left = `${Math.round(l.at.x * k - LANDING_CSS / 2)}px`;
    // Near an edge of the map as it shows (slid by `shift`), its name runs inward, never off it
    // (the Burrow's landing is near the left edge).
    const seenAt = l.at.x * k - shift;
    b.dataset.side = seenAt < NAME_EDGE ? 'start' : seenAt > boxW - NAME_EDGE ? 'end' : 'mid';
    b.style.top = `${Math.round((l.at.y - 8) * k - LANDING_CSS / 2)}px`;
    return b;
  };

  /** The details' box, and whether there is more in it below what shows (its cue). */
  let more: HTMLElement | null = null;
  const moreCue = h('span', {
    class: 'chart-more-cue',
    text: 'More ▾',
    attrs: { 'aria-hidden': 'true' },
  });
  const cue = (): void => {
    if (!more) return;
    const left = more.scrollHeight - more.clientHeight - more.scrollTop;
    const value = String(left > 2);
    if (more.dataset.more !== value) {
      more.dataset.more = value;
      moreCue.hidden = value !== 'true';
    }
  };

  const showDetail = (): void => {
    const state = o.state();
    const l = list.find((x) => x.id === chosen);
    if (!l) {
      more = null;
      detail.replaceChildren(
        h('p', { class: 'muted', text: 'Tap a landing to see what is there.' }),
      );
      return;
    }
    const level = combatLevel(state);
    const warn = levelWarning(state, l);
    const open = l.state === 'open' || l.state === 'cleared';
    const record =
      l.state === 'soon'
        ? null
        : l.clears > 0
          ? `${l.clears} ${l.clears === 1 ? 'trip' : 'trips'} home`
          : 'No trips home yet';
    // The name, with the dungeon's seal once it is cleared (gold after `GOLD_SEAL_TRIPS`).
    const seal =
      l.state === 'cleared'
        ? pieceCanvas(chartSeal(l.id, l.clears >= GOLD_SEAL_TRIPS ? 'gold' : 'cleared'), dpr)
        : null;
    if (seal) seal.classList.add('chart-seal');
    const name = h('div', { class: 'chart-name' }, [
      seal,
      h('h3', { text: l.name ?? 'Uncharted waters' }),
      h('p', {
        class: 'chart-state',
        attrs: { 'data-state': l.state },
        text: idleRunOf(state) === l.id ? 'Away there now' : STATE_WORDS[l.state],
      }),
    ]);

    // S16: the day's modifier, its icon and what it does, plainly.
    const todayId = open ? (o.today?.(l.id) ?? null) : null;
    const today = todayId ? modifierDef(o.content, todayId) : undefined;
    const day = today
      ? h('div', { class: 'chart-day', attrs: { 'data-modifier': today.id } }, [
          h('span', { class: 'chart-day-icon' }, [modifierIcon(today.id)]),
          h('span', { class: 'chart-day-body' }, [
            h('span', { class: 'chart-day-name', text: `Today: ${today.name}` }),
            h('span', {
              class: 'chart-day-words',
              text: effectWords(today.effects).join('. ') + '.',
            }),
          ]),
        ])
      : null;

    const levelLine =
      l.state === 'soon'
        ? null
        : h('p', {
            class: warn ? 'chart-level chart-level-warn' : 'chart-level',
            attrs: { 'aria-label': `Meant for combat level ${l.recommended}. You are ${level}.` },
            text: levelWords(l.recommended, level),
          });
    const row = levelLine && h('div', { class: 'chart-goal-row' }, [levelLine]);

    // The rest scrolls in a box of its own, with a cue while there is more below.
    const away = idleRunOf(state);
    const pack = state.tripPack ? o.content.items[state.tripPack] : undefined;
    const details: (HTMLElement | null)[] = [
      l.state === 'soon' || l.state === 'locked'
        ? h('p', { class: 'chart-unlock', text: l.unlock })
        : null,
      warn ? h('p', { class: 'chart-warn', text: warn }) : null,
      l.description ? h('p', { class: 'muted', text: l.description }) : null,
      record ? h('p', { class: 'chart-record', text: record }) : null,
      open ? h('p', { class: 'chart-bring', text: whatToBring(state, l) }) : null,
      open && pack ? h('p', { class: 'chart-bring', text: `Packed: ${pack.name}.` }) : null,
    ];
    more = h(
      'div',
      { class: 'chart-more', attrs: { tabindex: '0', 'aria-label': 'More about it' } },
      details.filter((p): p is HTMLElement => p !== null),
    );
    more.addEventListener('scroll', cue, { passive: true });
    moreCue.hidden = true;

    // Away there now: the way home. Otherwise the way out, whatever else is under way.
    const go =
      away === l.id
        ? o.callHome && button('Call the hero home', () => o.callHome!(), 'stop')
        : l.rowable && button('Row out', () => o.rowOut(l.id), 'primary');
    if (go) go.classList.add('chart-row');
    const buttons = go ? h('div', { class: 'chart-go' }, [go]) : null;

    const parts: (HTMLElement | null)[] = [
      name,
      day,
      row,
      h('div', { class: 'chart-more-box' }, [more, moreCue]),
      buttons,
    ];
    detail.replaceChildren(...parts.filter((p): p is HTMLElement => p !== null));
    cue();
  };

  const showPins = (): void => {
    pins.replaceChildren(...list.map(pinFor));
  };

  function pick(id: string): void {
    if (!list.some((l) => l.id === id)) return;
    chosen = id;
    pickedAt = lastNow ?? null;
    for (const b of pins.querySelectorAll<HTMLElement>('.chart-landing'))
      b.setAttribute('aria-pressed', String(b.dataset.id === id));
    showDetail();
    slide();
    drawn = -1;
    drawMarks(0);
  }

  let ctx: CanvasRenderingContext2D | null | undefined;
  /** The landings with a modifier today, and the pennants' frame as drawn and as due. */
  const pennants = new Set(
    list
      .filter((l) => (l.state === 'open' || l.state === 'cleared') && o.today?.(l.id))
      .map((l) => l.id),
  );
  let pennantFrame = 0;
  let pennantDrawn = 0;
  /** How much of the route was last drawn: drawn again only when it moves. */
  let drawn = -1;
  const lay = (c: CanvasRenderingContext2D, p: ChartPiece | null, at: Point): void => {
    if (p) layImage(c, p.canvas, Math.round(at.x - p.anchor.x), Math.round(at.y - p.anchor.y));
  };
  const drawMarks = (shown: number): void => {
    const l = list.find((x) => x.id === chosen);
    const dots = l ? routeShort(chartRoute(map.home, l.at), l.at) : [];
    const n = Math.round(dots.length * shown);
    if (n === drawn && pennantFrame === pennantDrawn) return;
    drawn = n;
    pennantDrawn = pennantFrame;
    if (ctx === undefined) {
      try {
        ctx = marks.getContext('2d');
      } catch {
        ctx = null;
      }
    }
    const c = ctx;
    if (!c) return;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, marks.width, marks.height);
    const s = k * dpr;
    c.setTransform(s, 0, 0, s, 0, 0);
    const dot = chartDot();
    for (const p of dots.slice(0, n)) lay(c, dot, p);
    // The boat at the route's head, rowing towards the landing, and stopping short of it:
    // under the markers, so it never covers a landing's pole or the ring.
    if (l && dots.length) {
      const head = dots[Math.min(n, dots.length - 1)]!;
      lay(c, chartBoat(l.at.x < map.home.x ? 'left' : 'right'), head);
    }
    // Each landing's marker standing on it, its emblem beside it; the picked one ringed.
    for (const x of list) {
      // A pennant beside a landing that has a modifier today (lane B's, B17a).
      if (pennants.has(x.id)) lay(c, chartPennant(pennantFrame), { x: x.at.x - 8, y: x.at.y });
      lay(c, chartMarker(x.state), x.at);
      const emblem = x.state === 'soon' ? null : chartEmblem(x.id, x.state === 'locked');
      lay(c, emblem, { x: x.at.x + 16, y: x.at.y - 6 });
    }
    if (l) lay(c, chartMarker('selected'), { x: l.at.x, y: l.at.y - 6 });
  };

  showPins();
  showDetail();

  return {
    el,
    update(state, now) {
      lastNow = now;
      const next = landings(state, o.content, map);
      if (idleRunOf(state) !== awayTo || JSON.stringify(next) !== JSON.stringify(list)) {
        awayTo = idleRunOf(state);
        list = next;
        showPins();
        showDetail();
        drawn = -1;
      }
      // Laid out anew (the phone turned, the sheet shown): the map's crop round the landing.
      if (mapBox.clientHeight !== boxH) slide();
      cue();
      if (now === undefined) {
        drawMarks(1);
        return;
      }
      pickedAt ??= now;
      if (pennants.size) pennantFrame = Math.floor(now / PENNANT_FRAME_MS);
      drawMarks(routeShown(now - pickedAt));
    },
    picked: () => chosen,
    pick,
  };
}
