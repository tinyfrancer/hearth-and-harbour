/**
 * Legs and boots, the one pair everyone stands on: the weight on the near leg,
 * straight under them, the far one eased, its knee out and its foot turned.
 * Each narrows from the thigh to the ankle and daylight shows between them
 * from the knee down, so a figure stands rather than being propped on posts.
 * Boots have a cuff, a shaft drawn in at the ankle, a heel and a toe.
 */
import { DEPTH } from '../depth';
import type { Mat } from '../town2/ramps';
import { runs, type Extent, type Part2 } from './engine';

const rows = (a: number, b: number, x0: number, x1: number): Extent[] =>
  Array.from({ length: b - a + 1 }, (_, i): Extent => [a + i, x0, x1]);

/** Both legs in trousers from row `from` to the boots' cuffs. */
export const legsFrom = (from: number): Extent[] =>
  [
    ...rows(40, 47, 21, 28),
    ...rows(48, 50, 21, 27),
    ...rows(51, 53, 21, 26),
    ...rows(54, 57, 20, 26),
    ...rows(58, 60, 21, 26),
    ...rows(40, 47, 29, 35),
    ...rows(48, 50, 30, 36),
    ...rows(51, 53, 31, 36),
    ...rows(54, 57, 31, 36),
    ...rows(58, 60, 31, 36),
  ].filter(([y]) => y >= from);

/**
 * A pair of boots in a material, their cuffs on row `cuff` (60, or higher for
 * a sea boot), or only the far one, for someone with a peg.
 */
export function boots(
  mat: Mat,
  {
    depth = DEPTH.FEET,
    cuff = 60,
    near = true,
  }: { depth?: number; cuff?: number; near?: boolean } = {},
): Part2 {
  const tall = cuff < 58 ? 1 : 0;
  const lines: [number, string, string][] = [
    [cuff, '01122334', '01122334'],
    [cuff + 1, '34444455', '34444455'],
  ];
  for (let y = cuff + 2; y < 65; y++)
    lines.push(tall && y < 62 ? [y, '1222334', '1222334'] : [y, '.122334', '.122334']);
  lines.push(
    [65, '0122334', '.1122234'],
    [66, '01122334', '.11222334'],
    [67, '112222334', '.122222334'],
    [68, '222333444', '.233333444'],
    [69, '555555.555', '.555.555555'],
  );
  const toe: Record<number, number> = { 66: 19, 67: 18, 68: 18, 69: 18 };
  return runs(
    depth,
    lines.map(([y, n, f]) => {
      const far = [30, f] as const;
      return near ? [y, [toe[y] ?? 20, n] as const, far] : [y, far];
    }),
    { mat },
  );
}
