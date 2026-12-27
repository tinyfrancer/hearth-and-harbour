import { advance } from '../../src/core/actions';
import { attackSkill } from '../../src/core/combat';
import type { Content } from '../../src/core/content';
import { startIdleRun } from '../../src/core/idleRun';
import { seedFrom } from '../../src/core/rng';
import type { GameState } from '../../src/core/state';
import { CONTENT } from '../../src/data';
import { value, worth } from './economy';
import { characterAt } from './fighting';

// Trips to a dungeon, measured on the real rules and tables, as the pacing
// cases need them: an hour of them.

/** Noon on a day of October 2026: when the simulated trips start. */
export const START = Date.UTC(2026, 9, 11, 12);

/**
 * The tables with a dungeon's days fixed: every day `modifier`, or none.
 * Pinning the day lets a case weigh one modifier at a time.
 */
export function withDay(dungeon: string, modifier: string | null): Content {
  const row = CONTENT.dungeons![dungeon]!;
  return {
    ...CONTENT,
    dungeons: {
      ...CONTENT.dungeons,
      [dungeon]: { ...row, modifiers: modifier ? [modifier] : [] },
    },
  };
}

export interface IdleHour {
  runs: number;
  knockedOut: boolean;
  /** XP of the attacking skill, as the other combat cases count it. */
  xp: number;
  /** XP of every combat skill together. */
  allXp: number;
  coins: number;
  /** What the loot sells for. */
  loot: number;
  /** The fish eaten, as sold instead. */
  food: number;
  /** Coins and loot less the food. */
  earned: number;
}

/**
 * An hour (or `hours`) of trips to a dungeon by a character of a level in that
 * level's gear with plenty of that level's fish, its days fixed to `modifier`.
 * The dungeon is taken as cleared before, so no first reward is counted.
 */
export function idleHourOf(
  level: number,
  dungeon: string,
  {
    modifier = null as string | null,
    seed = 1,
    hours = 1,
    state = null as GameState | null,
    tier2 = false,
  } = {},
): IdleHour {
  const content = withDay(dungeon, modifier);
  const plenty = 100_000;
  const fresh = state ?? characterAt(level, { seed, food: plenty, tier2 });
  const start: GameState = {
    ...fresh,
    rng: seedFrom(seed),
    dungeons: { ...fresh.dungeons, [dungeon]: { clears: 1 } },
    // What turns up in the boat does so once ever: no part of what an hour is worth.
    collection: [...fresh.collection, ...(content.boat ?? []).map(({ item }) => item)],
  };
  const begun = startIdleRun(start, dungeon, content, START, 0);
  if (!begun.ok) throw new Error(begun.reason);
  let at = begun.state;
  for (let minute = 0; minute < 60 * hours; minute += 1) at = advance(at, 60_000, content);
  const skill = attackSkill('melee');
  const gained = (id: string): number => (at.skills[id] ?? 0) - (start.skills[id] ?? 0);
  const eaten = (start.food?.qty ?? 0) - (at.food?.qty ?? 0);
  const banked: Record<string, number> = {};
  for (const [item, qty] of Object.entries(at.bank)) {
    const more = qty - (start.bank[item] ?? 0);
    if (more > 0) banked[item] = more;
  }
  const loot = worth(banked) / hours;
  const coins = (at.coins - start.coins) / hours;
  const food = (eaten * (start.food ? value(start.food.item) : 0)) / hours;
  return {
    runs: (at.dungeons[dungeon]?.idleRuns ?? 0) / hours,
    knockedOut: !at.idleRun,
    xp: gained(skill) / hours,
    allXp: (gained(skill) + gained('defence') + gained('vitality')) / hours,
    coins,
    loot,
    food,
    earned: coins + loot - food,
  };
}
