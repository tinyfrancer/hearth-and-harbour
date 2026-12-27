/*
 * What shows while the town is still coming in: a card with a little of the
 * harbour on it, drawn with a pen, the rowing boat pulling in toward the quay
 * as the work goes on, the town's name, a line, and a bar.
 *
 * Progress is honest: the boat's place and the bar are real steps, a quarter
 * at a time, and nothing moves ahead of them. Only the swell and the boat's
 * bob move with time, which the Town tab passes in.
 */
import { h } from '../ui/dom';
import { INK } from '../ink/marks';
import type { Size } from './camera';
import type { TimeOfDay } from './daylight';

/** The picture's height, and the most it takes across, in CSS pixels. */
export const CARD_H = 116;
export const CARD_MOST = 330;
/** The most across on a wide screen (a desktop's). */
export const CARD_WIDE = 640;
/** How much of the picture's right is the quay. */
export const QUAY_W = 74;
/** How long each beat of the swell and the boat's bob lasts. */
export const SWELL_MS = 420;

/** How wide the picture is on a screen: a phone's card, wider on a wide screen. */
export function cardWidth(screen?: Size): number {
  if (!screen) return CARD_MOST;
  return Math.max(
    Math.min(CARD_MOST, screen.width - 60),
    Math.min(CARD_WIDE, screen.width - 60) * 0.5,
  );
}

/** Where the boat's bow is with `progress` (0 to 1) of the work done: from off the left to the quay. */
export const boatX = (progress: number, width: number): number =>
  16 + (width - QUAY_W - 34) * Math.max(0, Math.min(1, progress));

type Colours = Readonly<
  Record<'sky' | 'low' | 'hill' | 'sea' | 'light' | 'stone' | 'face' | 'hull' | 'wood', string>
>;
const DAY: Colours = {
  sky: '#a9d3d8',
  low: '#f3e2b4',
  hill: '#7fa77c',
  sea: '#3f8fa3',
  light: '#c5e6e0',
  stone: '#d6cdb8',
  face: '#a79c88',
  hull: '#c4482c',
  wood: '#c08a55',
};
const DUSK: Colours = {
  sky: '#24406b',
  low: '#c9a877',
  hill: '#2b4c5c',
  sea: '#1d4266',
  light: '#7fa9b8',
  stone: '#7a86ad',
  face: '#535f8d',
  hull: '#8f3a34',
  wood: '#8a6248',
};

function draw(c: CanvasRenderingContext2D, w: number, k: number, beat: number, C: Colours): void {
  const H = CARD_H;
  const sea = 46;
  c.lineJoin = 'round';
  c.lineCap = 'round';
  c.strokeStyle = INK;
  const fill = (colour: string, path: () => void, line = 2): void => {
    c.fillStyle = colour;
    c.beginPath();
    path();
    c.fill();
    if (line > 0) {
      c.lineWidth = line;
      c.stroke();
    }
  };
  c.fillStyle = C.sky;
  c.fillRect(0, 0, w, sea);
  c.fillStyle = C.low;
  c.fillRect(0, 26, w, sea - 26);
  fill(C.hill, () => {
    c.moveTo(-4, sea + 4);
    c.lineTo(-4, 34);
    for (let x = 0; x <= w + 8; x += 8)
      c.lineTo(x, 34 + 5 * Math.sin(x / 47) + 3 * Math.sin(x / 17));
    c.lineTo(w + 8, sea + 4);
  });
  c.fillStyle = C.sea;
  c.fillRect(0, sea, w, H - sea);
  c.lineWidth = 2;
  c.beginPath();
  c.moveTo(0, sea);
  c.lineTo(w, sea);
  c.stroke();
  // The swell: long strokes, rocking to and fro, the nearer the longer.
  const sway = [0, 1, 2, 1][beat % 4]!;
  for (let r = 0; r < 7; r++) {
    const y = sea + 9 + r * 9.5;
    const every = 52 + r * 13;
    c.lineWidth = 1.4 + r * 0.14;
    c.strokeStyle = r % 2 ? C.light : INK;
    c.globalAlpha = r % 2 ? 0.7 : 0.42;
    for (let x = -every + ((r * 29) % every) + sway * (r % 2 ? 2.5 : -2.5); x < w; x += every) {
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(x + 14 + r * 4, y);
      c.stroke();
    }
  }
  c.globalAlpha = 1;
  c.strokeStyle = INK;
  // The quay, its cargo and a lamp.
  const q = w - QUAY_W;
  fill(C.face, () => c.rect(q, 44, QUAY_W + 6, H));
  fill(C.stone, () => c.rect(q - 3, 38, QUAY_W + 9, 9));
  c.lineWidth = 1.2;
  for (let r = 0; r < 4; r++)
    for (let x = q + (r % 2) * 11; x < w; x += 22) {
      c.beginPath();
      c.moveTo(x, 47 + r * 18);
      c.lineTo(x, 65 + r * 18);
      c.moveTo(q, 65 + r * 18);
      c.lineTo(w, 65 + r * 18);
      c.stroke();
    }
  fill(C.wood, () => c.rect(q + 36, 18, 21, 20));
  c.beginPath();
  c.moveTo(q + 36, 18);
  c.lineTo(q + 57, 38);
  c.stroke();
  fill('#3a3550', () => c.rect(q + 14, 6, 3, 32), 1.4);
  fill('#ffd98a', () => c.rect(q + 10, 1, 11, 10), 1.8);
  // The boat, pulling in.
  const x = boatX(k, w);
  const y = 82 + (beat % 2 ? 1.5 : 0);
  c.globalAlpha = 0.35;
  c.fillStyle = INK;
  c.beginPath();
  c.ellipse(x - 26, y + 13, 42, 6, 0, 0, 7);
  c.fill();
  c.globalAlpha = 1;
  fill(C.wood, () => {
    c.moveTo(x - 62, y - 9);
    c.quadraticCurveTo(x - 24, y - 3, x + 13, y - 13);
    c.quadraticCurveTo(x + 8, y + 10, x - 6, y + 12);
    c.lineTo(x - 48, y + 12);
    c.quadraticCurveTo(x - 60, y + 6, x - 62, y - 9);
  });
  fill(
    C.hull,
    () => {
      c.moveTo(x - 60, y + 1);
      c.quadraticCurveTo(x - 24, y + 5, x + 9, y);
      c.quadraticCurveTo(x + 4, y + 10, x - 6, y + 12);
      c.lineTo(x - 48, y + 12);
      c.quadraticCurveTo(x - 57, y + 8, x - 60, y + 1);
    },
    1.6,
  );
  // An oar, forward and back.
  const swing = beat % 2 ? 9 : -7;
  c.lineWidth = 4;
  c.beginPath();
  c.moveTo(x - 30, y - 9);
  c.lineTo(x - 36 + swing, y + 20);
  c.stroke();
  c.strokeStyle = C.stone;
  c.lineWidth = 1.8;
  c.stroke();
}

/** The loading card: the scene, the town's name and a line, and the bar of steps. */
export function loadingScene(
  time: TimeOfDay,
  screen?: Size,
): {
  el: HTMLElement;
  /** Brings it up to `progress` (0 to 1) at the scene's time `now`. */
  update(progress: number, now: number): void;
} {
  const canvas = h('canvas', { class: 'scene-loading-picture', attrs: { 'aria-hidden': 'true' } });
  const dpr = typeof devicePixelRatio === 'number' && devicePixelRatio > 0 ? devicePixelRatio : 1;
  const width = Math.round(cardWidth(screen));
  canvas.width = Math.round(width * dpr);
  canvas.height = Math.round(CARD_H * dpr);
  canvas.style.width = `${width}px`;
  canvas.style.height = `${CARD_H}px`;
  const fill = h('span', { class: 'scene-loading-fill' });
  const el = h('div', { class: 'scene-loading', attrs: { role: 'status' } }, [
    h(
      'div',
      {
        class: 'scene-loading-card',
        attrs: { style: `width: min(100%, ${Math.max(364, width + 34)}px)` },
      },
      [
        canvas,
        h('h2', { text: 'Gullwick' }),
        h('p', { text: 'The tide is bringing the town in.' }),
        h('span', { class: 'scene-loading-bar', attrs: { 'aria-hidden': 'true' } }, [fill]),
      ],
    ),
  ]);
  let shown = '';
  const update = (progress: number, now: number): void => {
    // In whole quarters, as steps rather than a smooth slide.
    const k = Math.round(progress * 4) / 4;
    const beat = Math.floor(Math.max(0, now) / SWELL_MS);
    const key = `${k} ${beat}`;
    if (key === shown) return;
    shown = key;
    fill.style.transform = `scaleX(${k})`;
    const ctx = typeof ImageData === 'undefined' ? null : canvas.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    draw(ctx, width, k, beat, time === 'day' ? DAY : DUSK);
  };
  update(0, 0);
  return { el, update };
}
