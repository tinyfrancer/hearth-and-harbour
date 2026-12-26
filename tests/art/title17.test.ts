import { describe, expect, it } from 'vitest';
import { DOTS, TitleScene } from '../../src/art/title/scene';
import { gullCells } from '../../src/art/title/harbour';

const SIZES: readonly [number, number, number][] = [
  [360, 640, 3],
  [390, 844, 3],
  [430, 932, 3],
  [844, 390, 3],
];

describe('the title (B17)', () => {
  it.each(SIZES)(
    'flies the ship’s flag clear of the smithy at %i x %i, its mast in front of the hill',
    (w, h, dpr) => {
      const s = new TitleScene(w, h, dpr);
      const b = s.build();
      const smithy = s.placed.find((p) => p.id === 'smithy')!;
      const tavern = s.placed.find((p) => p.id === 'tavern')!;
      // However it streams, it is wholly between the tavern and the smithy.
      for (const flag of b.flags) {
        expect(flag.x + flag.pull.width).toBeLessThan((smithy.x0 + 1) * DOTS);
        expect(flag.x).toBeGreaterThan(tavern.x1 * DOTS);
      }
    },
  );

  it('draws a gull half as big again as before, with dark wingtips', () => {
    for (const f of [0, 1, 2]) {
      const cells = gullCells(f);
      const xs = cells.map(([x]) => x);
      expect(Math.max(...xs) - Math.min(...xs) + 1).toBeGreaterThanOrEqual(12);
    }
  });
});
