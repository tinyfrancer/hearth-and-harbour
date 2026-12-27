import { describe, expect, it } from 'vitest';
import { CONTENT } from '../../src/data';
import { sayingFor } from '../../src/scene/panel';
import { LAMP_STONE, ROCK_LIGHT_BOX, ROCK_TOP, rockLight } from '../../src/scene/rockLight';
import { TOWNSFOLK2_AT } from '../../src/scene/town2Folk';

const everySecond = (kept: boolean): number[] =>
  Array.from({ length: 600 }, (_, i) => rockLight(1_700_000_000_000 + i * 1000, 'dusk', kept));

describe('the light on the rock', () => {
  it('is never there by day', () => {
    expect(rockLight(0, 'day', false)).toBe(0);
    expect(rockLight(5000, 'day', true)).toBe(0);
  });

  it('comes now and then after dark, within a minute of looking, and goes again', () => {
    const levels = everySecond(false);
    const lit = levels.filter((level) => level > 0).length / levels.length;
    expect(lit).toBeGreaterThan(0.15);
    expect(lit).toBeLessThan(0.4);
    for (let from = 0; from + 60 <= levels.length; from += 1)
      expect(Math.max(...levels.slice(from, from + 60))).toBe(1);
  });

  it('stays, with the right thing on show at home', () => {
    expect(CONTENT.items[LAMP_STONE]).toBeDefined();
    expect(everySecond(true).every((level) => level === 1)).toBe(true);
  });

  it('says where it draws', () => {
    expect(ROCK_TOP.x).toBeGreaterThan(ROCK_LIGHT_BOX.x);
    expect(ROCK_TOP.y).toBeGreaterThan(ROCK_LIGHT_BOX.y);
    expect(ROCK_TOP.x).toBeLessThan(ROCK_LIGHT_BOX.x + ROCK_LIGHT_BOX.w);
    expect(ROCK_TOP.y).toBeLessThan(ROCK_LIGHT_BOX.y + ROCK_LIGHT_BOX.h);
  });
});

describe('someone who knows a thing when they see it', () => {
  const knowing = TOWNSFOLK2_AT.filter(({ use }) => use.knows);

  it('says so first, and only once it has been found', () => {
    expect(knowing.length).toBeGreaterThan(1);
    for (const { id, use } of knowing)
      for (const { item, line } of use.knows!) {
        expect(CONTENT.items[item], id).toBeDefined();
        expect(line.length, id).toBeLessThanOrEqual(110);
        expect(sayingFor(use, 'day', 1), id).toBe(use.says![0]);
        expect(
          sayingFor(use, 'day', 1, (it) => it === item),
          id,
        ).toBe(line);
        expect(
          sayingFor(use, 'day', 2, (it) => it === item),
          id,
        ).toBe(use.says![0]);
      }
  });
});
