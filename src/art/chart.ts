/**
 * The harbour chart: the sea chart the rowing boat opens, each dungeon a
 * landing on it. The paper, its coast and its sea are one print
 * (`ink/chart.webp`); the game's state goes on it as small signs with anchors
 * (`ink/signs.ts`). Words are the scene's, never the picture's.
 */
export const CHART2_W = 340;
export const CHART2_H = 300;

/** A point on the chart, in art pixels from its top-left. */
export interface ChartPoint2 {
  readonly x: number;
  readonly y: number;
}

/** The dungeons' landings, by dungeon id, and three for dungeons to come. */
export const CHART2_LANDINGS: Readonly<Record<string, ChartPoint2>> = {
  tidepool_cave: { x: 239, y: 116 },
  brinebeards_grotto: { x: 106, y: 170 },
  // B20: ashore under the old forest, in the mouth of the river that runs out of it, west of home.
  thistlewood_burrow: { x: 52, y: 84 },
  unknown_1: { x: 250, y: 178 },
  // B16: in the open water south of the western islets (it stood on the first islet's edge).
  unknown_2: { x: 42, y: 154 },
  unknown_3: { x: 196, y: 262 },
};
/** Where the boat sets out from: the town's quay in the bay. */
export const CHART2_HOME: ChartPoint2 = { x: 128, y: 100 };

/**
 * A route's dots from one point to another: a gentle curve (bowed to the
 * right of the way, by `bend` of its length), a dot every `step` pixels,
 * the ends left clear for the markers. Lay a dot at each, or show
 * the first `n` for a boat on its way.
 */
export function chartRoute2(
  from: ChartPoint2,
  to: ChartPoint2,
  o: { step?: number; bend?: number } = {},
): ChartPoint2[] {
  const step = o.step ?? 7;
  const bend = o.bend ?? 0.18;
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const len = Math.hypot(dx, dy) || 1;
  const mx = (from.x + to.x) / 2 - (dy / len) * len * bend;
  const my = (from.y + to.y) / 2 + (dx / len) * len * bend;
  const at = (t: number) => ({
    x: (1 - t) * (1 - t) * from.x + 2 * (1 - t) * t * mx + t * t * to.x,
    y: (1 - t) * (1 - t) * from.y + 2 * (1 - t) * t * my + t * t * to.y,
  });
  // Walk the curve finely and drop a dot every `step` of its length.
  const out: ChartPoint2[] = [];
  let prev = at(0);
  let run = 0;
  const N = 400;
  for (let i = 1; i <= N; i++) {
    const p = at(i / N);
    run += Math.hypot(p.x - prev.x, p.y - prev.y);
    prev = p;
    if (run >= step) {
      run -= step;
      const fromEnd = Math.min(
        Math.hypot(p.x - from.x, p.y - from.y),
        Math.hypot(p.x - to.x, p.y - to.y),
      );
      if (fromEnd > 8) out.push({ x: Math.round(p.x), y: Math.round(p.y) });
    }
  }
  return out;
}
