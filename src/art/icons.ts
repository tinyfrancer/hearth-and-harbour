/**
 * Pictures for things the game names by id: the menus ask for an icon wherever
 * one would go and show it if there is one. Every icon is printed in ink on one
 * sheet (`ink/icons.webp`); an id with no picture is simply null.
 */
import sheetFacts from '../ink/icons.json';
import { sheet, whenIn } from '../ink/ink';

export { TIERS, lockIcon, tierBadge, type Tier } from './tierBadge';

const AT: ReadonlyMap<string, number> = new Map(sheetFacts.names.map((n, i) => [n, i]));
const idsOf = (kind: string): readonly string[] =>
  sheetFacts.names.filter((n) => n.startsWith(`${kind}-`)).map((n) => n.slice(kind.length + 1));

export const ITEM_ICON_IDS: readonly string[] = idsOf('item');
export const SKILL_ICON_IDS: readonly string[] = idsOf('skill');
export const TAB_ICON_IDS: readonly string[] = idsOf('tab');

/**
 * How big an icon is on screen, in CSS pixels: a little taller than a line of
 * the menus' 18px text, so it sits beside a heading without crowding it.
 */
export const ICON_CSS = 36;

const ratio = (): number =>
  typeof devicePixelRatio === 'number' && devicePixelRatio > 0 ? devicePixelRatio : 1;

/** An icon by its name on the sheet, on a canvas `css` CSS pixels square; null for one nobody has drawn. */
export function printedIcon(name: string, css = ICON_CSS): HTMLCanvasElement | null {
  const at = AT.get(name);
  if (at === undefined) return null;
  const canvas = document.createElement('canvas');
  // The name always sits beside it, so the picture is not read out twice.
  canvas.setAttribute('aria-hidden', 'true');
  canvas.className = 'icon ink-icon';
  const side = Math.max(1, Math.round(css * ratio()));
  canvas.width = side;
  canvas.height = side;
  canvas.style.width = `${side / ratio()}px`;
  canvas.style.height = `${side / ratio()}px`;
  canvas.dataset.icon = name;
  if (typeof ImageData === 'undefined') return canvas;
  const print = sheet('icons.webp');
  whenIn([print], () => {
    const c = canvas.getContext('2d');
    if (!c || !print.now) return;
    const { cell, cols } = sheetFacts;
    c.imageSmoothingEnabled = true;
    c.imageSmoothingQuality = 'high';
    c.drawImage(
      print.now,
      (at % cols) * cell,
      Math.floor(at / cols) * cell,
      cell,
      cell,
      0,
      0,
      side,
      side,
    );
  });
  return canvas;
}

export const itemIcon = (itemId: string, css?: number): HTMLCanvasElement | null =>
  printedIcon(`item-${itemId}`, css);

export const skillIcon = (skillId: string, css?: number): HTMLCanvasElement | null =>
  printedIcon(`skill-${skillId}`, css);

/**
 * A picture for one of the app's bottom tabs (`skills`, `bank`, `character`,
 * `town`, `menu`), or null for any other id (the bar keeps its glyph then).
 * The page's own styles dim it in the tabs that are not open.
 */
export function tabIcon(tabId: string): Element | null {
  const icon = printedIcon(`tab-${tabId}`, 40);
  if (!icon) return null;
  const span = document.createElement('span');
  span.className = 'tab-icon';
  span.setAttribute('aria-hidden', 'true');
  span.append(icon);
  return span;
}
