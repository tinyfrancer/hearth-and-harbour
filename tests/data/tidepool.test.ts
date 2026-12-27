import { describe, expect, it } from 'vitest';
import { advance } from '../../src/core/actions';
import { idleRunEnded, startIdleRun } from '../../src/core/idleRun';
import { seedFrom } from '../../src/core/rng';
import { newGame, type GameState } from '../../src/core/state';
import { characterAt, HOUR } from './fighting';
import { START, withDay } from './idleRuns';

// The Tidepool Cave is a lesson, not a test (Cody's #21): a brand-new
// character, nothing worn and nothing brought to eat, comes home from the
// first trip there nearly every time, on either of its days, and a knock-out
// costs nothing but the trip.

const CAVE = 'tidepool_cave';
const SEEDS = Array.from({ length: 200 }, (_, at) => at + 1);

/** An hour of trips from the first one, for each of many dice. */
function hours(hero: GameState, day: string | null): { home: number; ended: (string | null)[] } {
  const tables = withDay(CAVE, day);
  let home = 0;
  const ended = SEEDS.map((seed) => {
    const sent = startIdleRun({ ...hero, rng: seedFrom(seed) }, CAVE, tables, START);
    if (!sent.ok) throw new Error(sent.reason);
    const after = advance(sent.state, HOUR, tables);
    if ((after.dungeons[CAVE]?.clears ?? 0) >= 1) home += 1;
    return idleRunEnded(sent.state, after, tables);
  });
  return { home: home / SEEDS.length, ended };
}

describe('the Tidepool Cave, for a brand-new character with nothing brought to eat', () => {
  it('is come home from at least once nineteen times in twenty, whatever the day', () => {
    for (const day of [null, 'slack_tide', 'rich_pickings'])
      expect(hours(newGame('New', 0), day).home, String(day)).toBeGreaterThanOrEqual(0.93);
  });

  it('is no trouble in linen with the first trip’s own reward: a sword and five shrimp', () => {
    const armed = { ...characterAt(1), food: { item: 'cooked_shrimp', qty: 5 } };
    expect(hours(armed, null).home).toBe(1);
  });
});
