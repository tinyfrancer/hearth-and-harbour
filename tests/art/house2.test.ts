import { describe, expect, it } from 'vitest';
import { DETAIL } from '../../src/art/town2/raster';
import {
  FIRE2,
  FIRE2_FRAMES,
  FLOOR_PIECES,
  FURNISHING2,
  HOUSE2_H,
  HOUSE2_W,
  LADDER,
  LADDER_AT,
  ROOMS2,
  SPOT2,
  STAND_AT,
  STARS2,
  STARS2_MOST,
  TROPHY2_IDS,
  WALK2_FROM,
  WALK2_TO,
  firePixels,
  housePixels,
  standFigure,
  type HouseScene,
} from '../../src/art/houseArt';
import { furnish, trophy } from '../../src/art/house2/pieces';
import { tgrid } from '../../src/art/town2/cells';

// The house cut open (S18): the plan's numbers are what taps and feet go by,
// so the drawing is held to them here. Pure pixels, no canvas.

const ALL = Object.keys(FURNISHING2);
const scene = (more: Partial<HouseScene> = {}): HouseScene => ({
  built: [],
  shown: {},
  trophies: [],
  stars: 0,
  ...more,
});
/** The columns and rows in which two grids differ, or null if nowhere. */
const changed = (a: ArrayLike<unknown>, b: ArrayLike<unknown>, w: number) => {
  let [x0, y0, x1, y1] = [Infinity, Infinity, -1, -1];
  for (let i = 0; i < a.length; i++) {
    if (a[i] === b[i]) continue;
    const [x, y] = [i % w, Math.floor(i / w)];
    [x0, y0, x1, y1] = [Math.min(x0, x), Math.min(y0, y), Math.max(x1, x), Math.max(y1, y)];
  }
  return x1 < 0 ? null : { x0, y0, x1: x1 + 1, y1: y1 + 1 };
};
/** Whether two pictures are the same, pixel for pixel: a plain walk, where `toEqual` takes seconds. */
const same = (a: ArrayLike<unknown>, b: ArrayLike<unknown>): boolean => {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false;
  return true;
};
const furnished = (built: readonly string[], stars = 0) => {
  const g = tgrid(HOUSE2_W, HOUSE2_H);
  furnish(g, new Set(built), stars);
  return g.d;
};

describe('the house’s plan', () => {
  it('keeps everything inside its own room, and off the ladder', () => {
    for (const [id, b] of Object.entries(FURNISHING2)) {
      const room = ROOMS2[b.room];
      expect(b.x, id).toBeGreaterThanOrEqual(room.wall.x);
      expect(b.x + b.w, id).toBeLessThanOrEqual(room.wall.x + room.wall.w);
      expect(b.y, id).toBeGreaterThanOrEqual(room.wall.y);
      expect(b.y + b.h, id).toBeLessThanOrEqual(room.floor[1]);
      expect(b.x >= LADDER.x + LADDER.w || b.x + b.w <= LADDER.x, id).toBe(true);
    }
  });

  it('puts every place to show things on the furnishing it belongs to', () => {
    for (const [spot, { x, y }] of Object.entries(SPOT2)) {
      const b = FURNISHING2[spot.split('.')[0]!]!;
      expect(x - 12 >= b.x && x + 12 <= b.x + b.w, spot).toBe(true);
      expect(y - 14 >= b.y && y + 14 <= b.y + b.h, spot).toBe(true);
    }
    const stand = FURNISHING2.armour_stand!;
    expect(STAND_AT.x > stand.x && STAND_AT.x < stand.x + stand.w).toBe(true);
    const chart = FURNISHING2.star_chart!;
    expect(STARS2.x + (STARS2.across - 1) * STARS2.step).toBeLessThan(chart.x + chart.w);
    expect(STARS2.y + (STARS2.down - 1) * STARS2.rowStep).toBeLessThan(chart.y + chart.h);
    const hearth = FURNISHING2.hearth!;
    expect(FIRE2.x > hearth.x && FIRE2.x + FIRE2.w < hearth.x + hearth.w).toBe(true);
    expect(LADDER_AT > WALK2_FROM && LADDER_AT < WALK2_TO).toBe(true);
  });
});

describe('the house drawn', () => {
  it.each(ALL.filter((id) => id !== 'loft' && id !== 'cellar'))(
    'draws %s, and draws it where the plan says',
    (id) => {
      const b = FURNISHING2[id]!;
      const room = b.room === 'hall' ? [] : [b.room];
      // The fireback is part of a lit hearth; the rest stand by themselves.
      const under = id === 'fireback' ? ['hearth'] : room;
      const box = changed(furnished(under, 30), furnished([...under, id], 30), HOUSE2_W)!;
      expect(box, id).not.toBeNull();
      // Its shadow falls a few pixels past it, right and down, and a flue, a lamp's cord or a hook
      // may reach a little above or beside what there is to tap.
      expect(box.x0, 'left').toBeGreaterThanOrEqual(b.x - 1);
      expect(box.y0, 'top').toBeGreaterThanOrEqual(b.y - 12);
      expect(box.x1, 'right').toBeLessThanOrEqual(b.x + b.w + 9);
      expect(box.y1, 'foot').toBeLessThanOrEqual(b.y + b.h + 5);
      // And it fills a fair part of what a thumb is told to hit.
      if (!FLOOR_PIECES.includes(id) && id !== 'armour_stand') {
        expect((box.x1 - box.x0) / b.w, 'width').toBeGreaterThan(0.6);
        expect((box.y1 - box.y0) / b.h, 'height').toBeGreaterThan(0.6);
      }
    },
  );

  it('puts up a star for each earned, and no more than the chart holds', () => {
    const at = (stars: number) => furnished(['star_chart'], stars);
    expect(same(at(1), at(0))).toBe(false);
    expect(same(at(STARS2_MOST), at(STARS2_MOST - 1))).toBe(false);
    const most = housePixels(scene({ built: ['star_chart'], stars: STARS2_MOST }), 'day');
    const over = housePixels(scene({ built: ['star_chart'], stars: 900 }), 'day');
    expect(same(over.data, most.data)).toBe(true);
  });

  it('has a trophy to hang for every plaque, no larger than it', () => {
    for (const id of TROPHY2_IDS) {
      const pic = trophy(id)!;
      expect(pic, id).not.toBeNull();
      expect(Math.max(pic.w, pic.h), id).toBeLessThanOrEqual(27);
    }
    expect(trophy('nowhere')).toBeNull();
  });

  it('is one picture of the size it says, that opens up, fills and lights as it should', () => {
    const empty = housePixels(scene(), 'day');
    expect([empty.width, empty.height, empty.data.length]).toEqual([
      HOUSE2_W * DETAIL,
      HOUSE2_H * DETAIL,
      HOUSE2_W * HOUSE2_H * DETAIL ** 2 * 4,
    ]);
    const rowOf = (time: 'day' | 'dusk', built: string[], shown = {}) =>
      housePixels(scene({ built, shown }), time).data;
    // Opening the loft changes nothing above its own ceiling.
    const loft = changed(
      empty.data.filter((_, i) => i % 4 === 0),
      rowOf('day', ['loft']).filter((_, i) => i % 4 === 0),
      HOUSE2_W * DETAIL,
    )!;
    // A cell's print can lean into the one above it by half.
    expect(loft.y0).toBeGreaterThanOrEqual((ROOMS2.loft.wall.y - 1) * DETAIL);
    expect(same(rowOf('dusk', ['hearth']), rowOf('day', ['hearth']))).toBe(false);
    // What is on show is in the picture; what is not of the art's is left out, never thrown on.
    const bare = rowOf('day', ['loft', 'cabinet']);
    expect(same(rowOf('day', ['loft', 'cabinet'], { 'cabinet.1': 'pearl' }), bare)).toBe(false);
    expect(same(rowOf('day', ['loft', 'cabinet', 'moat'], { 'cabinet.1': 'nothing' }), bare)).toBe(
      true,
    );
    // Nothing stands on a shelf that is not there.
    expect(same(rowOf('day', ['loft'], { 'cabinet.1': 'pearl' }), rowOf('day', ['loft']))).toBe(
      true,
    );
  });

  it('dresses the stand: wood where it is bare, the thing itself where it is not', () => {
    const bare = standFigure([]);
    const dressed = standFigure(['iron_helmet', 'iron_breastplate']);
    expect([bare.w, bare.h]).toEqual([56, 72]);
    expect(Array.from(dressed.d)).not.toEqual(Array.from(bare.d));
    expect(Array.from(standFigure(['nothing']).d)).toEqual(Array.from(bare.d));
  });

  it('moves the fire, each frame its own, and round again', () => {
    const frames = Array.from({ length: FIRE2_FRAMES }, (_, f) => firePixels(f, 'day').data);
    for (let f = 1; f < FIRE2_FRAMES; f++) expect(frames[f]).not.toEqual(frames[f - 1]);
    expect(firePixels(FIRE2_FRAMES, 'day').data).toEqual(frames[0]);
    expect(frames[0]).toHaveLength(FIRE2.w * FIRE2.h * DETAIL ** 2 * 4);
  });
});
