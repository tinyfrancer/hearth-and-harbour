/*
 * A face in a scene's panel, whole at any screen, in a frame its own size
 * (`.scene-face`).
 */
import { portrait2 } from '../art/portraits2';
import { h } from '../ui/dom';

/** How far across a panel's face is, in CSS pixels: what the fight's top strip has room for. */
export const FACE_MOST = 56;

/** Faces come ready printed: nothing to draw ahead. Asking for one starts it on its way. */
export function warmFaces(ids: Iterable<string>): void {
  for (const id of ids) portrait2(id);
}

/** Someone's face for a panel, or null if nobody has drawn one. The name beside it says who it is. */
export function wholeFace(id: string, most = FACE_MOST): HTMLElement | null {
  const art = portrait2(id);
  if (!art) return null;
  const frame = h('span', { class: 'scene-face', attrs: { 'aria-hidden': 'true' } }, [art]);
  frame.style.width = `${most}px`;
  frame.style.height = `${most}px`;
  return frame;
}
