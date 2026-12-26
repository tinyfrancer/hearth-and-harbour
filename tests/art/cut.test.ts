import { describe, expect, it } from 'vitest';
import { cutEdge, outlines, pressCut } from '../../src/art/print/cut';
import { KEY_LABEL, type Inks, type Plate } from '../../src/art/print/press';

/** A plate from rows: `.` nothing, `k` the key line, a digit an ink (2 on). */
function plate(rows: readonly string[]): Plate {
  const w = rows[0]!.length;
  const d = Uint16Array.from(rows.join(''), (ch) =>
    ch === '.' ? 0 : ch === 'k' ? KEY_LABEL : Number(ch),
  );
  return { w, h: rows.length, d };
}
const RGB = [0, 0, 0, 10, 10, 30, 200, 0, 0, 0, 200, 0, 0, 0, 200];
const INKS: Inks = {
  rgb: Uint8Array.from(RGB),
  stroke: Uint8Array.from(RGB),
  mark: new Uint8Array(RGB.length / 3),
};

const edgesOf = (rows: readonly string[]) => {
  const p = plate(rows);
  return outlines({ x0: 0, y0: 0, x1: p.w, y1: p.h }, (x, y) => p.d[y * p.w + x] !== 0);
};
/** The area a closed run of points holds. */
const area = (p: readonly number[]) => {
  let sum = 0;
  for (let i = 0; i < p.length; i += 2) {
    const j = (i + 2) % p.length;
    sum += p[i]! * p[j + 1]! - p[j]! * p[i + 1]!;
  }
  return Math.abs(sum) / 2;
};

describe('the knife', () => {
  it('walks every edge once, holes too', () => {
    expect(edgesOf(['22', '22'])).toEqual([[0, 0, 0, 2, 2, 0, 1, 2, 2, 2, 2, 2, 0, 2, 3, 2]]);
    expect(edgesOf(['222', '2.2', '222'])).toHaveLength(2);
    // Two cells that touch only at a corner are two shapes, unless the ink goes on through it.
    expect(edgesOf(['2.', '.2'])).toHaveLength(2);
    const p = plate(['2.', '.2']);
    const inside = (x: number, y: number) => p.d[y * 2 + x] !== 0;
    expect(outlines({ x0: 0, y0: 0, x1: 2, y1: 2 }, inside, () => true)).toHaveLength(1);
  });

  it('cuts a slope of even steps as one straight stroke, and keeps a block a block', () => {
    // A wedge falling one row in two: its long side is one line, so few points are left.
    const wedge = Array.from({ length: 8 }, (_, y) => '2'.repeat(2 + y * 2).padEnd(18, '.'));
    const [runs] = edgesOf(wedge);
    const cut = cutEdge(runs!);
    expect(runs!.length / 4).toBeGreaterThan(14);
    expect(cut.length / 2).toBeLessThan(10);
    // A big square loses only its tips.
    const [square] = edgesOf(Array.from({ length: 10 }, () => '2'.repeat(10)));
    expect(area(cutEdge(square!))).toBeGreaterThan(98);
  });

  it('puts every flat ink down at full strength, with nothing between: no hatching', () => {
    const rows = Array.from({ length: 12 }, () => 'k'.repeat(12)).map((r, y) =>
      y === 0 || y === 11 ? r : `k${'2'.repeat(5)}${'3'.repeat(5)}k`,
    );
    const pull = pressCut(plate(rows), INKS, 4);
    expect([pull.width, pull.height]).toEqual([48, 48]);
    const at = (x: number, y: number) => [
      ...pull.data.subarray((y * 48 + x) * 4, (y * 48 + x) * 4 + 4),
    ];
    for (let y = 8; y < 40; y++) {
      for (let x = 8; x < 20; x++) expect(at(x, y)).toEqual([200, 0, 0, 255]);
      for (let x = 28; x < 40; x++) expect(at(x, y)).toEqual([0, 200, 0, 255]);
    }
  });

  it('keeps a single lit cell in an eye, and a slanting blade whole', () => {
    const eye = pressCut(plate(['kkkk', 'k4kk', 'kkkk', 'kkkk']), INKS, 4);
    const mid = (6 * 16 + 6) * 4;
    expect(eye.data[mid + 2]).toBeGreaterThan(150);
    // One cell wide, stepping one in three, in its line: the ink shows in every row of dots.
    const rows = Array.from({ length: 12 }, (_, y) => {
      const x = 2 + Math.floor(y / 3);
      return [...'.'.repeat(8)]
        .map((c, i) => (i === x ? '4' : Math.abs(i - x) === 1 ? 'k' : c))
        .join('');
    });
    const blade = pressCut(plate(rows), INKS, 4);
    for (let y = 4; y < 44; y++) {
      let best = 0;
      for (let x = 0; x < 32; x++) best = Math.max(best, blade.data[(y * 32 + x) * 4 + 2]!);
      expect(best, `row ${y}`).toBeGreaterThan(150);
    }
  });

  it('asks for a whole number of dots a cell', () => {
    expect(() => pressCut(plate(['2']), INKS, 1.5)).toThrow();
  });
});
