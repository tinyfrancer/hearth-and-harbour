/**
 * How the menus say which tier a thing is: a small shield with the tier's
 * numeral, in the tier's own metal, inked; and a padlock for what is not open.
 */
import { EMBER, INK, PAPER } from '../ink/marks';
import { printedIcon } from './icons';

export type Tier = 1 | 2 | 3 | 4;
export const TIERS: readonly Tier[] = [1, 2, 3, 4];

/** Each tier's shield: its light side, its dark side and its numeral. */
const METALS: Readonly<Record<Tier, readonly [string, string, string]>> = {
  1: ['#d08a4e', '#9a5a30', 'I'],
  2: ['#a9bcc4', '#6d828d', 'II'],
  3: ['#f0bd55', '#b98228', 'III'],
  4: [EMBER, '#8a2a1c', 'IV'],
};
const W = 24;
const H = 28;

export function tierBadge(n: Tier): Element {
  const canvas = document.createElement('canvas');
  const dpr = typeof devicePixelRatio === 'number' && devicePixelRatio > 0 ? devicePixelRatio : 1;
  canvas.width = Math.round(W * dpr);
  canvas.height = Math.round(H * dpr);
  canvas.style.width = `${canvas.width / dpr}px`;
  canvas.style.height = `${canvas.height / dpr}px`;
  canvas.className = 'icon tier-badge';
  canvas.setAttribute('role', 'img');
  canvas.setAttribute('aria-label', `Tier ${n}`);
  const c = typeof ImageData === 'undefined' ? null : canvas.getContext('2d');
  if (!c) return canvas;
  const [light, dark, numeral] = METALS[n];
  c.scale(canvas.width / W, canvas.height / H);
  const shield = (): void => {
    c.beginPath();
    c.moveTo(2.4, 3.4);
    c.quadraticCurveTo(8, 4.2, 12, 1.8);
    c.quadraticCurveTo(16, 4.2, 21.6, 3.4);
    c.quadraticCurveTo(22.6, 19, 12, 26);
    c.quadraticCurveTo(1.4, 19, 2.4, 3.4);
    c.closePath();
  };
  shield();
  c.fillStyle = light;
  c.fill();
  c.save();
  shield();
  c.clip();
  c.fillStyle = dark;
  c.beginPath();
  c.moveTo(14.5, 0);
  c.quadraticCurveTo(17, 14, 9, 28);
  c.lineTo(24, 28);
  c.lineTo(24, 0);
  c.fill();
  c.restore();
  shield();
  c.strokeStyle = INK;
  c.lineWidth = 2.2;
  c.lineJoin = 'round';
  c.stroke();
  // The numeral, cut in strokes so it is the same on every phone.
  c.lineCap = 'round';
  const strokes = (): void => {
    c.beginPath();
    const bars =
      numeral === 'IV' ? [-4] : numeral.split('').map((_, i, a) => (i - (a.length - 1) / 2) * 4);
    for (const x of bars) {
      c.moveTo(12 + x, 9.4);
      c.lineTo(12 + x, 17);
    }
    if (numeral === 'IV') {
      c.moveTo(11, 9.4);
      c.lineTo(13.4, 17);
      c.lineTo(16, 9.4);
    }
    c.stroke();
  };
  c.lineWidth = 4;
  strokes();
  c.strokeStyle = PAPER;
  c.lineWidth = 1.9;
  strokes();
  return canvas;
}

/** A padlock icon for a locked row, labelled "Locked". */
export function lockIcon(): Element {
  const el = printedIcon('lock', 28)!;
  el.removeAttribute('aria-hidden');
  el.setAttribute('role', 'img');
  el.setAttribute('aria-label', 'Locked');
  return el;
}
