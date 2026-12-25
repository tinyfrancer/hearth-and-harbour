import { describe, expect, it } from 'vitest';
import { parseSprite } from '../../src/art/grid';
import { DAY, DUSK } from '../../src/art/palette';
import { KEY } from '../../src/art/print/inks';
import { picture, rasterize } from '../../src/art/raster';

const pixel = (data: ArrayLike<number>, width: number, x: number, y: number) =>
  Array.from({ length: 4 }, (_, c) => data[(y * width + x) * 4 + c]);
const rgb = (hex: string) => [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16));

describe('rasterize', () => {
  const pic = picture(
    parseSprite(['aaa...', 'aaa...', 'aaa...', '...bbb', '...bbb', '...bbb'], {
      a: 'fire1',
      b: 'ink1',
    }),
  );

  it('turns steps into the palette’s colours, empty pixels clear', () => {
    const image = rasterize(pic, DAY, 1);
    expect([image.width, image.height]).toEqual([6, 6]);
    expect(pixel(image.data, 6, 1, 1)).toEqual([...rgb(DAY.colours.fire1), 255]);
    expect(pixel(image.data, 6, 4, 1)[3]).toBe(0);
    expect(pixel(image.data, 6, 4, 4)).toEqual([...rgb(KEY), 255]);
  });

  it('draws the same picture in the dusk palette', () => {
    const image = rasterize(pic, DUSK, 1);
    expect(pixel(image.data, 6, 4, 4)).toEqual([...rgb(DUSK.colours.ink1), 255]);
  });

  it('prints at any whole detail, each thing where and as large as it was drawn', () => {
    const image = rasterize(pic, DAY, 4);
    expect([image.width, image.height]).toEqual([24, 24]);
    expect(pixel(image.data, 24, 6, 6)).toEqual([...rgb(DAY.colours.fire1), 255]);
    expect(pixel(image.data, 24, 18, 18)).toEqual([...rgb(KEY), 255]);
    expect(pixel(image.data, 24, 18, 6)[3]).toBe(0);
    // Its far corner is cut round, not square.
    expect(pixel(image.data, 24, 23, 23)[3]).toBeGreaterThan(0);
  });

  it('refuses a fractional scale', () => {
    expect(() => rasterize(pic, DAY, 2.5)).toThrow('whole number');
    expect(() => rasterize(pic, DAY, 0)).toThrow('whole number');
  });
});

describe('glows', () => {
  const dark = parseSprite(['kkkkkkk', 'kkkkkkk', 'kkkkkkk'], { k: 'ink1' });
  const at = (pic: ReturnType<typeof picture>, palette: typeof DAY, x: number) =>
    pixel(rasterize(pic, palette, 1).data, 7, x, 1)[0]!;
  const lamp = { x: 3.5, y: 1.5, radius: 4, strength: 0.5 };

  it('only shine when the lights are on', () => {
    const lit = picture(dark, [lamp]);
    expect(at(lit, DAY, 3)).toBe(rgb(KEY)[0]);
    expect(at(lit, DUSK, 3)).toBeGreaterThan(rgb(DUSK.colours.ink1)[0]! + 60);
  });

  it('fall away from the light in flat rings', () => {
    const lit = picture(dark, [lamp]);
    const across = [3, 4, 5, 6].map((x) => at(lit, DUSK, x));
    for (let i = 1; i < across.length; i++) expect(across[i]!).toBeLessThanOrEqual(across[i - 1]!);
    expect(across[3]!).toBeLessThan(across[0]!);
    expect(across[3]!).toBeGreaterThan(rgb(DUSK.colours.ink1)[0]!);
  });

  it('can be lit all day, like a forge', () => {
    expect(at(picture(dark, [{ ...lamp, always: true }]), DAY, 3)).toBeGreaterThan(rgb(KEY)[0]!);
  });

  it('can shine by day only, giving way to a stronger glow at dusk', () => {
    const forge = picture(dark, [{ ...lamp, strength: 0.25, byDay: true }, lamp]);
    const day = at(forge, DAY, 3) - rgb(KEY)[0]!;
    const dusk = at(forge, DUSK, 3) - rgb(DUSK.colours.ink1)[0]!;
    expect(day).toBeGreaterThan(30);
    expect(dusk).toBeGreaterThan(day * 1.6);
  });
});
