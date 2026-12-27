/**
 * Faces: each printed in ink on its own dark disc, and the hero's own laid
 * together from the look, the hat and the clothes worn. An element fills
 * whatever square frame it is put in.
 */
import { FACES_INK } from '../ink/folk';
import { heroArt, type HeroLook } from '../ink/hero';
import { inkUrl, whenIn } from '../ink/ink';

export const PORTRAIT2_IDS: readonly string[] = FACES_INK;

/** A face by id, or null for an id with none. */
export function portrait2(id: string): HTMLElement | null {
  if (!FACES_INK.includes(id)) return null;
  const el = document.createElement('div');
  el.className = 'portrait2-art';
  const img = document.createElement('img');
  img.alt = '';
  img.decoding = 'async';
  img.draggable = false;
  img.src = inkUrl(`folk/face-${id}.webp`);
  el.append(img);
  return el;
}

/** The hero's portrait's side in art pixels, and where his soles would be under it. */
const SIDE = 72;

/** The hero's portrait; never null. Drawn sharp up to 144 CSS pixels. */
export function heroPortrait2(look: HeroLook, worn: readonly string[], css = 144): HTMLElement {
  const el = document.createElement('div');
  el.className = 'portrait2-art';
  el.setAttribute('role', 'img');
  el.setAttribute('aria-label', 'Your character');
  const canvas = document.createElement('canvas');
  const dpr = typeof devicePixelRatio === 'number' && devicePixelRatio > 0 ? devicePixelRatio : 1;
  canvas.width = canvas.height = Math.round(css * Math.min(3, dpr));
  el.append(canvas);
  if (typeof ImageData === 'undefined') return el;
  const k = canvas.width / SIDE;
  // The bust is printed 640 dots to the metre, against 136 for everything else.
  const art = heroArt(look, worn, 'bust', 9, 0, {
    ax: SIDE / 2,
    ay: BUST_FOOT,
    shade: false,
    size: BUST_SIZE,
  });
  whenIn(art.needs, () => {
    const c = canvas.getContext('2d');
    if (!c) return;
    c.clearRect(0, 0, canvas.width, canvas.height);
    c.save();
    c.scale(k, k);
    c.beginPath();
    c.arc(SIDE / 2, SIDE / 2, SIDE / 2, 0, 7);
    c.clip();
    c.fillStyle = '#1d2a36';
    c.fillRect(0, 0, SIDE, SIDE);
    // A pool of light behind them, laid in strokes as the other faces have.
    c.strokeStyle = '#2f4756';
    c.lineWidth = 1.5;
    for (let i = -SIDE; i < SIDE; i += 3.2) {
      c.beginPath();
      c.moveTo(i, SIDE);
      c.lineTo(i + SIDE * 0.8, 0);
      c.stroke();
    }
    const g = c.createRadialGradient(30, 24, 4, 34, 32, 34);
    g.addColorStop(0, 'rgb(236 170 84 / 0.55)');
    g.addColorStop(1, 'rgb(236 170 84 / 0)');
    c.fillStyle = g;
    c.fillRect(0, 0, SIDE, SIDE);
    c.restore();
    c.save();
    c.beginPath();
    c.arc(canvas.width / 2, canvas.width / 2, canvas.width / 2, 0, 7);
    c.clip();
    c.imageSmoothingEnabled = true;
    c.imageSmoothingQuality = 'high';
    art.draw(c, k, 'day');
    c.restore();
  });
  return el;
}
const BUST_SIZE = 0.42;
const BUST_FOOT = 180;
