import { describe, expect, it } from 'vitest';
import { meets } from '../../src/core/achievements';
import type { Content } from '../../src/core/content';
import {
  DAY_MS,
  dailyModifier,
  effectWords,
  foeUnder,
  localDay,
  mayIdle,
  modifierOn,
  msToMidnight,
  scaled,
} from '../../src/core/progress';
import { newGame, type GameState } from '../../src/core/state';
import { CONTENT } from '../../src/data';

const CAVE = 'tidepool_cave';
const GROTTO = 'brinebeards_grotto';
/** Noon UTC on a day in October 2026. */
const NOON = Date.UTC(2026, 9, 11, 12);
const HOUR = 60 * 60 * 1000;

describe('the day', () => {
  it('turns at local midnight, from the time passed in and the phone’s offset', () => {
    const midnight = Date.UTC(2026, 9, 12);
    expect(localDay(midnight - 1)).toBe(localDay(midnight) - 1);
    // An hour ahead of UTC, the day turns an hour sooner by the UTC clock.
    expect(localDay(midnight - HOUR, 60)).toBe(localDay(midnight));
    expect(localDay(midnight - HOUR - 1, 60)).toBe(localDay(midnight) - 1);
    // Behind it, later.
    expect(localDay(midnight + 4 * HOUR, -5 * 60)).toBe(localDay(midnight) - 1);
    expect(msToMidnight(midnight - 1)).toBe(1);
    expect(msToMidnight(midnight - HOUR, 60)).toBe(DAY_MS);
  });
});

describe('the day’s modifier', () => {
  // The cave draws from two; the grotto here from five, to hold the longer round too.
  const FIVE = ['one', 'two', 'three', 'four', 'five'];
  const tables: Content = {
    ...CONTENT,
    modifiers: {
      ...CONTENT.modifiers,
      ...Object.fromEntries(FIVE.map((id) => [id, { id, name: id, text: '', effects: {} }])),
    },
    dungeons: {
      ...CONTENT.dungeons,
      [GROTTO]: { ...CONTENT.dungeons![GROTTO]!, modifiers: FIVE },
    },
  };
  const draws = (dungeon: string, days: number, from = localDay(NOON)) =>
    Array.from({ length: days }, (_, at) => modifierOn(from + at, dungeon, tables));

  it('is the same all day, wherever in the day it is asked', () => {
    for (const dungeon of [CAVE, GROTTO]) {
      const start = Date.UTC(2026, 9, 11);
      const day = dailyModifier(start, dungeon, tables);
      for (let ms = 0; ms < DAY_MS; ms += 37 * 60_000) {
        expect(dailyModifier(start + ms, dungeon, tables)).toBe(day);
      }
      expect(dailyModifier(start + DAY_MS - 1, dungeon, tables)).toBe(day);
    }
  });

  it('changes at local midnight, and is never the same two days running', () => {
    for (const dungeon of [CAVE, GROTTO]) {
      const year = draws(dungeon, 400, localDay(NOON) - 200);
      for (let at = 1; at < year.length; at += 1) expect(year[at]).not.toBe(year[at - 1]);
    }
    // In London's summer the grotto's day turns at 23:00 UTC.
    const turn = Date.UTC(2026, 6, 1, 23);
    expect(dailyModifier(turn - 1, GROTTO, tables, 60)).toBe(
      dailyModifier(turn - 2 * HOUR, GROTTO, tables, 60),
    );
    expect(dailyModifier(turn, GROTTO, tables, 60)).toBe(
      dailyModifier(turn + 2 * HOUR, GROTTO, tables),
    );
  });

  it('comes round evenly: over whole rounds of a dungeon’s days, every one as often as the others', () => {
    for (const dungeon of [CAVE, GROTTO]) {
      const pool = tables.dungeons![dungeon]!.modifiers!;
      const from = Math.floor(localDay(NOON) / pool.length) * pool.length;
      const counts = new Map<string, number>();
      for (const id of draws(dungeon, 70 * pool.length, from))
        counts.set(id!, (counts.get(id!) ?? 0) + 1);
      expect([...counts.keys()].sort()).toEqual([...pool].sort());
      expect([...counts.values()].every((times) => times === 70)).toBe(true);
    }
  });

  it('depends on the day and the dungeon alone: the same on any phone, for any character, rolling no dice', () => {
    const a = draws(GROTTO, 30);
    const b = draws(GROTTO, 30);
    expect(a).toEqual(b);
    // Two dungeons with pools of the same size do not march in step.
    const twin: Content = {
      ...tables,
      dungeons: {
        ...tables.dungeons,
        twin: { ...tables.dungeons![GROTTO]!, id: 'twin' },
      },
    };
    expect(
      draws('twin', 30).map((_, at) => modifierOn(localDay(NOON) + at, 'twin', twin)),
    ).not.toEqual(a);
  });

  it('is none for a landing to come, an unknown id, or a dungeon that draws from none', () => {
    expect(dailyModifier(NOON, 'unknown_2', CONTENT)).toBeNull();
    // Only the cave has days of its own: a hero away on trips cannot answer a hard one.
    expect(dailyModifier(NOON, GROTTO, CONTENT)).toBeNull();
    expect(dailyModifier(NOON, 'thistlewood_burrow', CONTENT)).toBeNull();
    expect(dailyModifier(NOON, 'nowhere', CONTENT)).toBeNull();
    expect(dailyModifier(NOON, 'constructor', CONTENT)).toBeNull();
    const plain: Content = {
      ...CONTENT,
      dungeons: { [CAVE]: { ...CONTENT.dungeons![CAVE]!, modifiers: undefined } },
    };
    expect(dailyModifier(NOON, CAVE, plain)).toBeNull();
  });
});

describe('what a modifier does', () => {
  it('slows a foe’s blows, rounding, never to nothing', () => {
    const rat = { hp: 6, maxHit: 1, speedMs: 3000, name: 'Rat' };
    expect(foeUnder(rat, {})).toBe(rat);
    expect(foeUnder(rat, { foeSpeed: 0.8 })).toEqual({ ...rat, speedMs: 3750 });
    expect(foeUnder({ ...rat, speedMs: 1 }, { foeSpeed: 9 }).speedMs).toBe(1);
    expect(foeUnder(rat, { foeSpeed: Number.NaN })).toBe(rat);
  });

  it('pays a whole amount more, rounded', () => {
    expect([scaled(3, 1.5), scaled(10, 1.5), scaled(7, undefined), scaled(0, 1.5)]).toEqual([
      5, 15, 7, 0,
    ]);
  });

  it('says what it does plainly', () => {
    expect(effectWords(CONTENT.modifiers!.slack_tide!.effects)).toEqual([
      'Foes strike 20% less often',
    ]);
    expect(effectWords(CONTENT.modifiers!.rich_pickings!.effects)).toEqual([
      '50% more of the usual drops',
      '50% more coins',
    ]);
    expect(effectWords({})).toEqual([]);
  });
});

describe('where the hero may be sent', () => {
  it('is any dungeon the boat goes to whose row says who is met', () => {
    const fresh = newGame('Cody', 0);
    expect(mayIdle(fresh, CAVE, CONTENT)).toBe(true);
    expect(mayIdle(fresh, GROTTO, CONTENT)).toBe(true);
    expect(mayIdle(fresh, 'thistlewood_burrow', CONTENT)).toBe(false);
    const cleared = { ...fresh, dungeons: { [GROTTO]: { clears: 1 } } };
    expect(mayIdle(cleared, 'thistlewood_burrow', CONTENT)).toBe(true);
    for (const id of ['unknown_2', 'nowhere', 'constructor'])
      expect(mayIdle(cleared, id, CONTENT), id).toBe(false);
    const bare: Content = {
      ...CONTENT,
      dungeons: { [CAVE]: { ...CONTENT.dungeons![CAVE]!, idle: undefined } },
    };
    expect(mayIdle(fresh, CAVE, bare)).toBe(false);
  });
});

describe('achievements of dungeons', () => {
  const record = (fields: object): GameState => ({
    ...newGame('Cody', 0),
    dungeons: { [CAVE]: { clears: 1, ...fields } },
  });

  it('reads the modifiers cleared under and the trips made', () => {
    const under = { kind: 'underModifiers', dungeon: CAVE } as const;
    expect(meets(record({ modifiers: ['slack_tide'] }), under, CONTENT)).toBe(false);
    expect(meets(record({ modifiers: ['slack_tide'] }), { ...under, count: 1 }, CONTENT)).toBe(
      true,
    );
    expect(meets(record({ modifiers: ['rich_pickings', 'slack_tide'] }), under, CONTENT)).toBe(
      true,
    );
    // A modifier the cave no longer draws counts for nothing.
    expect(meets(record({ modifiers: ['rich_pickings', 'gone'] }), under, CONTENT)).toBe(false);
    expect(meets(record({ idleRuns: 9 }), { kind: 'idleRuns', count: 10 }, CONTENT)).toBe(false);
    expect(
      meets(record({ idleRuns: 10 }), { kind: 'idleRuns', count: 10, dungeon: CAVE }, CONTENT),
    ).toBe(true);
    expect(
      meets(record({ idleRuns: 10 }), { kind: 'idleRuns', count: 1, dungeon: GROTTO }, CONTENT),
    ).toBe(false);
  });
});
