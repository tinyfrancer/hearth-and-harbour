/**
 * The title screen's picture: the game's own harbour at the blue hour, the inn,
 * the cottage and the forge lit across the water, and on the jetty in front the
 * player's character, in what they wear, fishing while they wait. Owned by the
 * art lane; the menu puts its button and version line inside `safe`.
 *
 * It is composed in the town's cells and printed as the town is (title/scene.ts),
 * `DOTS` dots to a cell, and enlarged by the browser. The still sheet is made
 * on the first `draw` and kept; each frame copies it and lays only what moves
 * (water, smoke, lights, stars, clouds, gulls, the flag, the fisher).
 * `draw(ms)` depends only on `ms`: any frame can be painted on its own, in any
 * order.
 *
 * Reduced motion: call `draw(0)` once and never again; frame 0 is a composed
 * still.
 */
import type { Look } from './character';
import { characterActivityPicture2 } from './character2';
import { rasterize2 } from './town2/raster';
import { DUSK2 } from './town2/ramps';
import { DOTS, NEAR, TitleScene, type Fisher } from './title/scene';

/** How often to redraw while the title is showing, in ms; nothing on it needs more. */
export const TITLE_FRAME_MS = 110;

/** Who is on the jetty: the player's character as they look and what they wear. */
export interface TitleHero {
  readonly look: Partial<Look>;
  readonly worn: readonly string[];
}

interface TitleSceneHandle {
  /** The picture. Its CSS size covers the screen asked for (by under one cell more). */
  readonly canvas: HTMLCanvasElement;
  /** Paints the picture at time `ms` (any number; the same `ms` always paints the same frame). */
  draw(ms: number): void;
  /** Where the menu may place its button and version line, in CSS pixels from the canvas's top-left. */
  readonly safe: { x: number; y: number; w: number; h: number };
  /** Lets go of the pixels and the canvas's memory; the handle draws nothing after. */
  dispose(): void;
}

/** The beats of a quiet hour's fishing, by frame: mostly waiting, a nod of the rod, now and then a pull. */
const WAITING = [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 1, 2, 1, 2, 1, 0, 0, 0] as const;

/** The hero fishing, printed for the jetty. */
export function fisher(hero: TitleHero): Fisher {
  const prints = [0, 1, 2].map((f) =>
    rasterize2(characterActivityPicture2(hero.look, hero.worn, 'fishing', f), DUSK2, DOTS * NEAR, {
      halo: false,
    }),
  );
  return { frames: WAITING.map((f) => prints[f]!), frameMs: 330 };
}

/**
 * The title scene for a screen `widthCss` by `heightCss` CSS pixels at `dpr`,
 * with the player's character on the jetty, or nobody there yet.
 */
export function titleScene(
  widthCss: number,
  heightCss: number,
  dpr: number,
  hero: TitleHero | null = null,
): TitleSceneHandle {
  let scene: TitleScene | null = new TitleScene(widthCss, heightCss, dpr, hero && fisher(hero));
  const L = scene.layout;
  const canvas = document.createElement('canvas');
  canvas.className = 'pixel-art title-scene';
  canvas.setAttribute('role', 'img');
  canvas.setAttribute('aria-label', 'Hearth & Harbour: the harbour at nightfall');
  canvas.width = scene.width;
  canvas.height = scene.height;
  canvas.style.width = `${L.w * L.cssPerArt}px`;
  canvas.style.height = `${L.h * L.cssPerArt}px`;
  let ctx: CanvasRenderingContext2D | null = null;
  let image: ImageData | null = null;
  const k = L.cssPerArt;
  return {
    canvas,
    safe: { x: L.safe.x * k, y: L.safe.y * k, w: L.safe.w * k, h: L.safe.h * k },
    draw(ms: number) {
      if (!scene) return;
      // Without pixel support (jsdom) there is nothing to show a frame on.
      if (typeof ImageData === 'undefined') return;
      const px = scene.frame(ms);
      ctx ??= canvas.getContext('2d');
      if (!ctx) return;
      image ??= new ImageData(
        new Uint8ClampedArray(px.buffer as ArrayBuffer),
        scene.width,
        scene.height,
      );
      ctx.putImageData(image, 0, 0);
    },
    dispose() {
      scene = null;
      image = null;
      ctx = null;
      canvas.width = 0;
      canvas.height = 0;
    },
  };
}
