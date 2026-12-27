import { describe, expect, it } from 'vitest';
import { advance } from '../../src/core/actions';
import { takeStock } from '../../src/core/achievements';
import { startIdleRun } from '../../src/core/idleRun';
import { newGame, type GameState } from '../../src/core/state';
import { dungeonFinds, goalProgress, goalsMetSince, settleGoals } from '../../src/core/tripGoals';
import { CONTENT } from '../../src/data';
import { characterAt } from '../data/fighting';

const CAVE = 'tidepool_cave';
const GROTTO = 'brinebeards_grotto';
const cave = CONTENT.dungeons![CAVE]!;
const goalOf = (kind: string) => cave.goals!.find(({ rule }) => rule.kind === kind)!;
const fresh = newGame('Cody', 5);

describe('trip goals', () => {
  it('count what the save keeps, and never past what they ask', () => {
    const state: GameState = {
      ...fresh,
      dungeons: { [CAVE]: { clears: 40, packed: 1 } },
      bestiary: {
        dock_rat: { kills: 3, seen: ['hide'] },
        // Something it carries elsewhere is no find of the cave's.
        sand_crab: { kills: 3, seen: ['seashells', 'not_from_here'] },
      },
    };
    expect(goalProgress(state, cave, goalOf('trips'))).toEqual({ have: 10, need: 10 });
    expect(goalProgress(state, cave, goalOf('packed'))).toEqual({ have: 1, need: 3 });
    expect(goalProgress(state, cave, goalOf('finds'))).toEqual({ have: 2, need: 3 });
    expect(dungeonFinds(cave)).toEqual(['hide', 'seashells', 'pearl']);
  });

  it('are met once and paid once, whatever was done before there were any', () => {
    const before: GameState = { ...fresh, coins: 5, dungeons: { [CAVE]: { clears: 40 } } };
    const { state, met } = settleGoals(before, CONTENT);
    expect(met.map(({ goal }) => goal.id)).toEqual([`${CAVE}.trips`]);
    expect([state.coins, state.bountyPoints]).toEqual([505, 2]);
    expect(state.dungeons[CAVE]).toEqual({ clears: 40, goals: [`${CAVE}.trips`] });
    expect(goalsMetSince(before, state, CONTENT)).toEqual(met);
    const again = settleGoals(state, CONTENT);
    expect(again.met).toEqual([]);
    expect(again.state).toBe(state);
  });

  it('wait for a first trip home', () => {
    const seen = { kills: 1, seen: ['hide', 'seashells', 'pearl'] };
    const state: GameState = { ...fresh, bestiary: { dock_rat: seen } };
    expect(settleGoals(state, CONTENT).state).toBe(state);
  });

  it('earn an achievement once every one of them is met', () => {
    const dungeons = Object.fromEntries(
      Object.values(CONTENT.dungeons!)
        .filter(({ goals }) => goals)
        .map(({ id, goals }) => [id, { clears: 1, goals: goals!.map((goal) => goal.id) }]),
    );
    const earned = (state: GameState) => takeStock(state, CONTENT).earned.map(({ id }) => id);
    expect(earned({ ...fresh, dungeons })).toContain('trip_goals');
    dungeons[CAVE]!.goals.pop();
    expect(earned({ ...fresh, dungeons })).not.toContain('trip_goals');
  });

  it('count a close call for eating late, and none for eating at half', () => {
    const calls = (eatAt: number): number => {
      const state = { ...characterAt(30, { seed: 3, food: 100_000 }), eatAt };
      const begun = startIdleRun(state, GROTTO, CONTENT, 0);
      if (!begun.ok) throw new Error(begun.reason);
      const after = advance(begun.state, 3 * 60 * 60 * 1000, CONTENT);
      expect(after.idleRun, `eating at ${eatAt}%`).not.toBeNull();
      return after.dungeons[GROTTO]!.closeCalls ?? 0;
    };
    expect(calls(50)).toBe(0);
    expect(calls(10)).toBeGreaterThan(3);
  });
});
