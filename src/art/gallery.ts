/** The art gallery, from the menu: every face, skill and item printed for the game, together. */
import { ITEM_ICON_IDS, SKILL_ICON_IDS, itemIcon, skillIcon } from './icons';
import { PORTRAIT2_IDS, portrait2 } from './portraits2';

function part(title: string, pictures: readonly (Element | null)[], cls: string): HTMLElement {
  const section = document.createElement('section');
  section.className = 'gallery-part';
  const h = document.createElement('h3');
  h.textContent = title;
  const wall = document.createElement('div');
  wall.className = `gallery-wall ${cls}`;
  for (const p of pictures) if (p) wall.append(p);
  section.append(h, wall);
  return section;
}

export function artGallery(): HTMLElement {
  const el = document.createElement('div');
  el.className = 'gallery';
  el.append(
    part(
      'Faces',
      PORTRAIT2_IDS.map((id) => portrait2(id)),
      'faces',
    ),
    part(
      'Skills',
      SKILL_ICON_IDS.map((id) => skillIcon(id, 56)),
      'icons',
    ),
    part(
      'Everything you can hold',
      ITEM_ICON_IDS.map((id) => itemIcon(id, 56)),
      'icons',
    ),
  );
  return el;
}
