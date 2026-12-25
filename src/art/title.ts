/**
 * The title screen's picture: the harbour as the sun goes down, printed as one
 * block (title/poster.ts), with the name along the rings of the sky. Owned by
 * the art lane; the menu puts its button and version line inside `safe`.
 *
 * It is cut at the screen's own size, so every edge is as sharp as the screen.
 * The still parts are printed on the first `draw` and kept; each frame copies
 * them and lays what moves over them (the light on the water, smoke, windows,
 * gulls, a boat). `draw(ms)` depends only on `ms`: any frame can be painted on
 * its own, in any order.
 *
 * Reduced motion: call `draw(0)` once and never again; frame 0 is a composed
 * still.
 */
import { alive, plan, still } from './title/poster';

/** How often to redraw while the title is showing, in ms; nothing on it needs more. */
export const TITLE_FRAME_MS = 60;

/** The most dots a CSS pixel the picture is cut at: past this nobody can tell, and a frame costs more. */
const MOST_DETAIL = 2.5;

interface TitleSceneHandle {
  /** The picture. Its CSS size is exactly the screen asked for. */
  readonly canvas: HTMLCanvasElement;
  /** Paints the picture at time `ms` (any number; the same `ms` always paints the same frame). */
  draw(ms: number): void;
  /** Where the menu may place its button and version line, in CSS pixels from the canvas's top-left. */
  readonly safe: { x: number; y: number; w: number; h: number };
  /** Lets go of the pixels and the canvas's memory; the handle draws nothing after. */
  dispose(): void;
}

/** Settles once the name's letters can be drawn (or never will be): wait for it before the first `draw`. */
export async function titleReady(): Promise<void> {
  const fonts = typeof document === 'undefined' ? undefined : document.fonts;
  if (!fonts?.load) return;
  await Promise.race([
    fonts.load('900 80px Alegreya', 'Hearth & Harbour'),
    new Promise((done) => setTimeout(done, 1500)),
  ]).catch(() => undefined);
}

/** The title scene for a screen `widthCss` by `heightCss` CSS pixels at `dpr`. */
export function titleScene(widthCss: number, heightCss: number, dpr: number): TitleSceneHandle {
  const p = plan(widthCss, heightCss);
  const k = Math.min(Math.max(1, dpr), MOST_DETAIL);
  const canvas = document.createElement('canvas');
  canvas.className = 'pixel-art title-scene';
  canvas.setAttribute('role', 'img');
  canvas.setAttribute('aria-label', 'Hearth & Harbour: the harbour as the sun goes down');
  canvas.width = Math.round(widthCss * k);
  canvas.height = Math.round(heightCss * k);
  canvas.style.width = `${widthCss}px`;
  canvas.style.height = `${heightCss}px`;
  let gone = false;
  let ctx: CanvasRenderingContext2D | null = null;
  let kept: HTMLCanvasElement | null = null;
  return {
    canvas,
    safe: p.safe,
    draw(ms: number) {
      // jsdom has no canvas to draw on; ImageData is checked first so it is never asked.
      if (gone || typeof ImageData === 'undefined') return;
      ctx ??= canvas.getContext('2d');
      if (!ctx) return;
      if (!kept) {
        kept = document.createElement('canvas');
        kept.width = canvas.width;
        kept.height = canvas.height;
        const once = kept.getContext('2d');
        if (!once) return;
        once.setTransform(k, 0, 0, k, 0, 0);
        still(once, p);
      }
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.drawImage(kept, 0, 0);
      ctx.setTransform(k, 0, 0, k, 0, 0);
      alive(ctx, p, ms);
    },
    dispose() {
      gone = true;
      ctx = null;
      for (const c of [canvas, kept]) if (c) c.width = c.height = 0;
      kept = null;
    },
  };
}
