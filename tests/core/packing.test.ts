import { describe, expect, it } from 'vitest';
import { advance } from '../../src/core/actions';
import { startIdleRun, stopIdleRun } from '../../src/core/idleRun';
import { choosePack, packDef, packWords } from '../../src/core/packing';
import { seedFrom } from '../../src/core/rng';
import type { GameState } from '../../src/core/state';
import { CONTENT } from '../../src/data';
import { characterAt } from '../data/fighting';
import { withDay } from '../data/idleRuns';

const CAVE = 'tidepool_cave';
const GROTTO = 'brinebeards_grotto';
const HOUR = 60 * 60 * 1000;
/** The cave with no days of its own, so a trip differs only by what is packed. */
const PLAIN = withDay(CAVE, null);

function sent(level: number, dungeon: string, extra: Partial<GameState> = {}): GameState {
  const state = characterAt(level, { seed: 1, food: 10_000 });
  const begun = startIdleRun(
    { ...state, rng: seedFrom(1), dungeons: { [dungeon]: { clears: 1 } }, ...extra },
    dungeon,
    PLAIN,
    0,
  );
  if (!begun.ok) throw new Error(begun.reason);
  return begun.state;
}

describe('packing for a trip', () => {
  it('is one choice, of the tables’ own, and takes nothing by itself', () => {
    const state = characterAt(1);
    const chosen = choosePack(state, 'linen', CONTENT);
    expect(chosen).toEqual({ ...state, tripPack: 'linen' });
    expect(choosePack(chosen, 'linen', CONTENT)).toBe(chosen);
    expect(choosePack(chosen, null, CONTENT).tripPack).toBeNull();
    expect(choosePack(chosen, 'constructor', CONTENT).tripPack).toBeNull();
    expect(packDef(CONTENT, 'pearl')).toBeUndefined();
  });

  it('is used as the first room is reached, once a trip, and not if called home before', () => {
    const rowing = sent(5, CAVE, { bank: { linen: 5 }, tripPack: 'linen' });
    const first = rowing.idleRun!.walkMs;
    const nearly = advance(rowing, first - 1, PLAIN);
    expect([nearly.bank.linen, nearly.idleRun!.packed]).toEqual([5, null]);
    expect(stopIdleRun(nearly).bank.linen).toBe(5);
    const there = advance(rowing, first, PLAIN);
    expect([there.bank.linen, there.idleRun!.packed]).toEqual([3, 'linen']);
    // Two trips' worth, then one odd length left: the trips go on without.
    const later = advance(rowing, HOUR, PLAIN);
    expect(later.bank.linen).toBe(1);
    expect(later.dungeons[CAVE]!.packed).toBe(2);
    expect(later.dungeons[CAVE]!.idleRuns).toBeGreaterThan(10);
    expect(later.idleRun!.packed).toBeNull();
  });

  it('leaves nothing behind in the bank at zero', () => {
    const state = sent(5, CAVE, { bank: { feathers: 5 }, tripPack: 'feathers' });
    expect(advance(state, state.idleRun!.walkMs, PLAIN).bank).not.toHaveProperty('feathers');
  });

  it('changes what comes home and never how the fights go', () => {
    const hours = 40 * HOUR;
    const plenty = { linen: 1e6, glowcap: 1e6, feathers: 1e6, shell_vial: 1e6 };
    const trip = (pack: string | null) =>
      advance(sent(20, GROTTO, { bank: plenty, tripPack: pack }), hours, CONTENT).idleRun!;
    const plain = trip(null);
    const sack = trip('linen');
    const lit = trip('glowcap');
    const rate = (run: typeof plain, item: string) => (run.loot[item] ?? 0) / run.runs;
    expect(rate(sack, 'doubloon') / rate(plain, 'doubloon')).toBeCloseTo(1.15, 1);
    expect(rate(lit, 'tricorn') / rate(plain, 'tricorn')).toBeGreaterThan(1.2);
    expect(rate(lit, 'doubloon') / rate(plain, 'doubloon')).toBeCloseTo(1, 1);
    const { fish, herbs } = CONTENT.dungeons![GROTTO]!.gather!;
    for (const [pack, got] of [
      ['feathers', fish!],
      ['shell_vial', herbs!],
    ] as const) {
      const run = trip(pack);
      expect(rate(plain, got.item)).toBe(0);
      expect(rate(run, got.item), pack).toBeGreaterThanOrEqual(got.min);
      expect(rate(run, got.item), pack).toBeLessThanOrEqual(got.max);
    }
  });

  it('lands in the same place however the time is cut', () => {
    for (const tripPack of ['linen', 'glowcap', 'feathers', 'shell_vial']) {
      const start = sent(5, CAVE, { bank: { [tripPack]: 23 }, tripPack });
      const whole = advance(start, HOUR, PLAIN);
      for (const cut of [1, 7_777, start.idleRun!.walkMs, 200_000, 1_234_567]) {
        expect(
          advance(advance(start, cut, PLAIN), HOUR - cut, PLAIN),
          `${tripPack} at ${cut}`,
        ).toEqual(whole);
      }
    }
  });

  it('says plainly what it does at each dungeon', () => {
    const words = (pack: string, dungeon: string) =>
      packWords(CONTENT.packs![pack]!, CONTENT.dungeons![dungeon]!, CONTENT);
    expect(words('linen', CAVE)).toBe('15% more of the usual drops');
    expect(words('glowcap', CAVE)).toBe('Rare finds 50% more often');
    expect(words('feathers', CAVE)).toBe('2 to 4 Raw herring each trip');
  });
});
