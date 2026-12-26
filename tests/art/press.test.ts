import { describe, expect, it } from 'vitest';
import { layInks, layLabels } from '../../src/art/print/inks';
import { ringAt, shed } from '../../src/art/print/light';
import { KEY_LABEL, MARK, press, type Inks, type Mark } from '../../src/art/print/press';

/** Inks for four labels: the key line, two flats, and one cut by `mark`. */
function inks(mark: Mark = MARK.none): Inks {
  const rgb = new Uint8Array(5 * 3);
  const stroke = new Uint8Array(5 * 3);
  [0, 10, 200, 90, 160].forEach((v, i) => rgb.fill(v, i * 3, i * 3 + 3));
  stroke.set(rgb);
  stroke.fill(60, 12, 15);
  return { rgb, stroke, mark: Uint8Array.from([0, 0, 0, 0, mark]) };
}
const plate = (rows: string[]) => ({
  w: rows[0]!.length,
  h: rows.length,
  d: Uint8Array.from(rows.join(''), (c) => (c === '.' ? 0 : Number(c))),
});
const red = (p: { width: number; data: ArrayLike<number> }, x: number, y: number) =>
  p.data[(y * p.width + x) * 4]!;

describe('the press', () => {
  it('prints a flat as one ink, whole dots a cell, bare paper bare', () => {
    const p = press(plate(['222', '222', '...']), inks(), 3);
    expect([p.width, p.height]).toEqual([9, 9]);
    expect(red(p, 4, 1)).toBe(200);
    expect(p.data[(8 * 9 + 4) * 4 + 3]).toBe(0);
    expect(() => press(plate(['2']), inks(), 1.5)).toThrow('whole number');
  });

  it('cuts the stairs of a slope away into a slant', () => {
    const rows = Array.from({ length: 12 }, (_, y) => '2'.repeat(y) + '3'.repeat(12 - y));
    const p = press(plate(rows), inks(), 4);
    // Along the slope the edge moves a dot or so a row, never a cell's jump of four.
    const edges = Array.from({ length: 28 }, (_, k) => {
      let x = 0;
      while (red(p, x, k + 10) > 145) x++;
      return x;
    });
    for (let k = 1; k < edges.length; k++) expect(edges[k]! - edges[k - 1]!).toBeLessThanOrEqual(3);
    expect(edges.at(-1)! - edges[0]!).toBeGreaterThan(22);
  });

  it('keeps a line one cell wide whole', () => {
    const p = press(plate(['22222', '11111', '22222']), inks(), 4);
    expect(KEY_LABEL).toBe(1);
    for (let x = 0; x < 20; x++) expect(Math.min(red(p, x, 5), red(p, x, 6))).toBeLessThan(60);
  });

  it('joins a sheet printed in strips without a seam', () => {
    const rows = Array.from({ length: 16 }, (_, y) =>
      Array.from({ length: 16 }, (_, x) => ((x * 7 + y * 5) % 11 < 5 ? 4 : 3)).join(''),
    );
    for (const mark of [MARK.hatch, MARK.ripple, MARK.fleck]) {
      const whole = press(plate(rows), inks(mark), 2);
      const top = press(plate(rows.slice(0, 7)), inks(mark), 2, { below: plate([rows[7]!]).d });
      const rest = press(plate(rows.slice(7)), inks(mark), 2, {
        y0: 7,
        above: plate([rows[6]!]).d,
      });
      expect([...top.data, ...rest.data]).toEqual([...whole.data]);
    }
  });

  it('gives the steps of one ink one label, and every line the key’s', () => {
    const rgb = new Uint8Array(24 * 3);
    for (const [cell, v] of [
      [8, 240],
      [9, 200],
      [10, 200],
      [11, 120],
      [14, 10],
      [22, 10],
    ] as const)
      rgb.fill(v, cell * 3, cell * 3 + 3);
    const label = layLabels(rgb);
    expect(label[10]).toBe(label[9]);
    expect(label[11]).not.toBe(label[9]);
    expect([label[14], label[22]]).toEqual([KEY_LABEL, KEY_LABEL]);
    const laid = layInks(rgb, (id) => (id === 1 ? MARK.hatch : MARK.none));
    // Shade is strokes over a lighter ink; the lit side is left clear.
    expect(laid.mark[9]).toBe(MARK.none);
    expect(laid.mark[11]).toBe(MARK.hatch);
    expect(laid.rgb[33]!).toBeGreaterThan(laid.stroke[33]!);
  });
});

describe('lamplight', () => {
  it('is three flat rings, brightest at the heart', () => {
    const steps = new Set(
      Array.from({ length: 200 }, (_, i) => ringAt(i / 200, 0, 0.001).toFixed(3)),
    );
    expect(steps.size).toBeLessThanOrEqual(8);
    expect(ringAt(0, 0, 0.01)).toBeGreaterThan(ringAt(0.5, 0, 0.01));
    expect(ringAt(0.5, 0, 0.01)).toBeGreaterThan(ringAt(0.8, 0, 0.01));
    expect(ringAt(1, 0, 0.01)).toBe(0);
  });

  it('lifts the dark and leaves the bright alone', () => {
    const lit = (v: number) => {
      const data = new Uint8ClampedArray(5 * 5 * 4).fill(v);
      for (let i = 3; i < data.length; i += 4) data[i] = 255;
      const pull = { width: 5, height: 5, data };
      for (let n = 0; n < 12; n++)
        shed(pull, 1, { x: 2.5, y: 2.5, radius: 6, strength: 0.4, rgb: [255, 240, 200] });
      return data[12 * 4]!;
    };
    expect(lit(30)).toBeGreaterThan(150);
    expect(lit(245) - 245).toBeLessThan(11);
  });
});
