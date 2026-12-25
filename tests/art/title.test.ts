import { describe, expect, it } from 'vitest';
import { TITLE_FRAME_MS, titleReady, titleScene } from '../../src/art/title';
import { titleGallery } from '../../src/art/title/gallery';
import { alive, plan, still } from '../../src/art/title/poster';

/** A canvas that writes down everything asked of it, so two drawings can be compared. */
function recorder(): { ctx: CanvasRenderingContext2D; log: string[] } {
  const log: string[] = [];
  const ctx = new Proxy(
    {},
    {
      get(_t, k) {
        if (k === 'measureText') return (t: string) => ({ width: 20 * t.length });
        return (...a: unknown[]) => log.push(`${String(k)} ${a.join(' ')}`);
      },
      set(_t, k, v) {
        log.push(`${String(k)} = ${String(v)}`);
        return true;
      },
    },
  ) as unknown as CanvasRenderingContext2D;
  return { ctx, log };
}

const SCREENS: readonly [number, number][] = [
  [360, 640],
  [390, 844],
  [430, 932],
  [844, 390],
  [768, 1024],
  [1280, 800],
];

describe('the title', () => {
  it.each(SCREENS)('leaves the menu calm water to stand on at %i x %i', (w, h) => {
    const p = plan(w, h);
    expect(p.safe.x).toBeGreaterThanOrEqual(0);
    expect(p.safe.x + p.safe.w).toBeLessThanOrEqual(w);
    // Under the sea's edge, inside the screen, with room for a thumb's button and two lines.
    expect(p.safe.y).toBeGreaterThan(p.horizon);
    expect(p.safe.y + p.safe.h).toBeLessThanOrEqual(h);
    expect(p.safe.h).toBeGreaterThanOrEqual(h < 500 ? 60 : 110);
    expect(p.safe.w).toBeGreaterThanOrEqual(240 * Math.min(1, p.u));
  });

  it('draws the same moment the same way, whatever was drawn before it', () => {
    const p = plan(390, 844);
    const a = recorder();
    alive(a.ctx, p, 41_250);
    const b = recorder();
    alive(b.ctx, p, 7);
    b.log.length = 0;
    alive(b.ctx, p, 41_250);
    expect(b.log).toEqual(a.log);
    // And it does move.
    const c = recorder();
    alive(c.ctx, p, 41_250 + 900);
    expect(c.log).not.toEqual(a.log);
  });

  it('never asks a canvas for a place or a size that is not a number', () => {
    for (const [w, h] of SCREENS) {
      const { ctx, log } = recorder();
      still(ctx, plan(w, h));
      for (const ms of [0, 1, 60_000, 86_400_000]) alive(ctx, plan(w, h), ms);
      expect(log.filter((l) => /NaN|undefined|Infinity/.test(l))).toEqual([]);
    }
  });

  it('says the name', () => {
    const { ctx, log } = recorder();
    still(ctx, plan(390, 844));
    const said = log.filter((l) => l.startsWith('strokeText')).map((l) => l.split(' ')[1]);
    expect(said.join('')).toBe('Hearth&Harbour');
  });
});

describe('titleScene, the door', () => {
  it('covers the screen exactly, holds no more dots than the eye can use, and lets go', async () => {
    await titleReady();
    const t = titleScene(390, 844, 3);
    expect(t.canvas.style.width).toBe('390px');
    expect(t.canvas.style.height).toBe('844px');
    expect(t.canvas.width * t.canvas.height).toBeLessThan(2_200_000);
    expect(t.canvas.getAttribute('aria-label')).toContain('Hearth & Harbour');
    t.draw(0);
    t.draw(1000);
    t.dispose();
    expect(t.canvas.width).toBe(0);
    t.draw(2000);
    expect(TITLE_FRAME_MS).toBeGreaterThanOrEqual(33);
  });

  it('shows in the gallery on a tap', () => {
    const { button, section } = titleGallery();
    button.click();
    expect(section.querySelectorAll('canvas')).toHaveLength(3);
  });
});
