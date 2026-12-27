import { itemIcon } from '../art/icons';
import { heroArt } from '../ink/hero';
import { whenIn } from '../ink/ink';
import type { DrawnLook } from './look';

/**
 * The hero drawn large for a menu: printed once at a big size, in every piece
 * of gear, and breathing by the page's own styles (`.hero-figure`).
 */
export interface HeroFigure {
  readonly el: HTMLCanvasElement;
  /** Kept for whoever ticks it: the breath is the page's own. */
  breathe(ms: number): void;
  /** Draws a new look or outfit on the same canvas. */
  dress(look: DrawnLook, worn: readonly string[]): void;
}

/** The figure's room in art pixels, and where his soles are in it. */
export const MENU_FIGURE_W = 58;
export const MENU_FIGURE_H = 80;
const AT = { ax: 23, ay: 76 };
/** The print's dots for a menu (400 to the metre) to a scene's (136), and he stands 64 tall. */
const SIZE = 0.296;

/** Which breath is due at `ms`, of a loop of four. */
const BREATH_MS = 420;
export const breathAt = (ms: number): number => Math.floor(Math.max(ms, 0) / BREATH_MS) % 4;

/** Device pixels to an art pixel for something meant to be `cssScale` CSS pixels to one. */
export const deviceScale = (cssScale: number, dpr: number): number => Math.max(0.5, cssScale * dpr);

const ratio = (): number =>
  typeof devicePixelRatio === 'number' && devicePixelRatio > 0 ? devicePixelRatio : 1;

export function heroFigure(look: DrawnLook, worn: readonly string[], cssScale: number): HeroFigure {
  const dpr = ratio();
  const scale = deviceScale(cssScale, dpr);
  const canvas = document.createElement('canvas');
  canvas.className = 'hero-figure';
  canvas.setAttribute('role', 'img');
  canvas.setAttribute('aria-label', 'Your character');
  canvas.width = Math.round(MENU_FIGURE_W * scale);
  canvas.height = Math.round(MENU_FIGURE_H * scale);
  canvas.style.width = `${canvas.width / dpr}px`;
  canvas.style.height = `${canvas.height / dpr}px`;
  // jsdom has no pixels to draw on; it gets the sizes and what is shown, written on the canvas.
  const ctx = typeof ImageData === 'undefined' ? null : canvas.getContext('2d');
  let draws = 0;
  let wanted = 0;

  const draw = (on: DrawnLook, wears: readonly string[]): void => {
    draws += 1;
    canvas.dataset.draws = String(draws);
    canvas.dataset.look = `${on.skin} ${on.hair} ${on.hairColour}`;
    canvas.dataset.worn = [...wears].sort().join(' ');
    if (!ctx) return;
    const art = heroArt(on, wears, 'full', 9, 0, { ...AT, shade: false, size: SIZE });
    const mine = ++wanted;
    // Until a new piece is in, he stands as he was.
    whenIn(art.needs, () => {
      if (mine !== wanted) return;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      art.draw(ctx, scale, 'day');
    });
  };
  draw(look, worn);

  return { el: canvas, breathe: () => undefined, dress: draw };
}

/** CSS pixels to an art pixel for what is worn, in the doll's squares, unless told otherwise. */
export const DOLL_ICON_SCALE = 3;

/** Art pixels across an item icon. */
export const ICON_ART = 24;

/** The doll's square border, each side (`--px`). */
const SLOT_BORDER = 2;

/** A doll square's side in CSS pixels: an icon at `cssScale` and its border. */
export const dollSlotSize = (_dpr: number = ratio(), cssScale = DOLL_ICON_SCALE): number =>
  ICON_ART * cssScale + 2 * SLOT_BORDER;

/** An item's icon at the doll's size; null when nobody has drawn the item. */
export function dollIcon(itemId: string, cssScale = DOLL_ICON_SCALE): HTMLCanvasElement | null {
  const icon = itemIcon(itemId, ICON_ART * cssScale);
  if (!icon) return null;
  icon.classList.add('doll-icon');
  icon.dataset.item = itemId;
  return icon;
}
