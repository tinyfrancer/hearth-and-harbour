import { describe, expect, it } from 'vitest';
import { DETAIL } from '../../src/art/town2/raster';
import { redrawn, type Frame, type Standing } from '../../src/scene/draw';
import { mergeBoxes } from '../../src/scene/stage';

// jsdom cannot paint, so images here are only their sizes: all the patch rules look at.
// A print holds `DETAIL` dots to an art pixel.
const image = (w: number, h: number) =>
  ({ width: w * DETAIL, height: h * DETAIL }) as HTMLCanvasElement;
const standing = (x: number, y: number, w: number, h: number, base: number): Standing => ({
  image: image(w, h),
  x,
  y,
  base,
});

const barrel = standing(100, 100, 13, 17, 116);
const crate = standing(108, 110, 15, 15, 124);
const lamp = standing(300, 300, 9, 29, 328);

function frame(walker: Standing | null, underfoot: Standing[] = []): Frame {
  return {
    backdrop: '#000',
    scale: 4,
    camera: { x: 0, y: 0 },
    still: image(448, 640),
    standing: [barrel, crate, lamp],
    underfoot,
    target: null,
    marker: { light: '#fff', ink: '#000' },
    actors: walker ? [walker] : [],
    above: [],
  };
}

const whole = { x: 0, y: 0, w: 448, h: 640 };

describe('redrawing a patch', () => {
  it('draws again only the things that cross the walker, with him in depth order', () => {
    // Feet between the barrel's base and the crate's: in front of the barrel, behind the crate.
    const hero = standing(90, 70, 40, 50, 120);
    const { boxes, list } = redrawn(frame(hero), whole);
    expect(boxes).toEqual([{ x: 90, y: 70, w: 40, h: 50 }]);
    expect(list).toEqual([barrel, hero, crate]);
  });

  it('draws the walker and the people who turn to him each in depth order among the rest', () => {
    // Someone standing behind the barrel, and the walker in front of everything.
    const person = standing(95, 80, 40, 47, 110);
    const hero = standing(100, 90, 40, 50, 130);
    const f = { ...frame(hero), actors: [hero, person] };
    const { list } = redrawn(f, whole);
    expect(list).toEqual([person, barrel, crate, hero]);
  });

  it('draws nothing again where nothing moves', () => {
    expect(redrawn(frame(null), whole).list).toEqual([]);
    const hero = standing(90, 70, 40, 50, 120);
    // A patch away from the walker (a gull out at sea) leaves the still picture as it is.
    expect(redrawn(frame(hero), { x: 250, y: 400, w: 10, h: 6 }).list).toEqual([]);
  });

  it('draws again what stands on ground that is laid over, such as foam under a boat', () => {
    const foam = standing(0, 330, 448, 2, 0);
    const boat = standing(200, 320, 35, 23, 351);
    const f = { ...frame(null, [foam]), standing: [barrel, boat] };
    expect(redrawn(f, { x: 0, y: 330, w: 448, h: 2 }).list).toEqual([boat]);
  });
});

describe('mergeBoxes', () => {
  it('merges boxes that overlap or touch, and keeps apart ones that do not', () => {
    expect(
      mergeBoxes([
        { x: 0, y: 0, w: 10, h: 10 },
        { x: 10, y: 0, w: 5, h: 5 },
        { x: 100, y: 100, w: 4, h: 4 },
      ]),
    ).toEqual([
      { x: 0, y: 0, w: 15, h: 10 },
      { x: 100, y: 100, w: 4, h: 4 },
    ]);
  });

  it('merges a chain into one', () => {
    const merged = mergeBoxes([
      { x: 0, y: 0, w: 5, h: 5 },
      { x: 20, y: 0, w: 5, h: 5 },
      { x: 4, y: 0, w: 17, h: 2 },
    ]);
    expect(merged).toEqual([{ x: 0, y: 0, w: 25, h: 5 }]);
  });

  it('keeps apart boxes that only touch at a corner, when the one box would be mostly empty', () => {
    const apart = mergeBoxes([
      { x: 0, y: 0, w: 40, h: 40 },
      { x: 39, y: 39, w: 40, h: 40 },
    ]);
    expect(apart).toHaveLength(2);
  });
});
