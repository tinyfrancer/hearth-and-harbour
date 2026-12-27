import { describe, expect, it } from 'vitest';
import { advance, startAction } from '../../src/core/actions';
import type { ActionDef } from '../../src/core/content';
import { markChance } from '../../src/core/thieving';
import { newGame, skillLevel, type GameState } from '../../src/core/state';
import { CONTENT } from '../../src/data';
import {
  GATHERING,
  bestFightHour,
  bestGatheringHour,
  chainOf,
  chainPremium,
  fightHour,
  skillHour,
  thievingHour,
  usedWorth,
  madeWorth,
  value,
} from './economy';
import {
  GROTTO_CLEARED,
  characterAt,
  fight,
  hourOf,
  hoursToLevel as hoursOfFighting,
} from './fighting';
import {
  bountyChoices,
  bountyPoints,
  handInBounty,
  readBoard,
  takeBounty,
} from '../../src/core/bounty';
import { actionLock } from '../../src/core/tiers';
import { xpForLevel } from '../../src/core/xp';
import { idleHourOf } from './idleRuns';

/** An hour of trips at the level a dungeon is meant for, by its day: trips, XP, coins' worth earned. */
const TRIPS: Record<string, [number, number, number]> = {
  'tidepool_cave null': [27, 7290, 2067],
  'tidepool_cave slack_tide': [26, 7140, 3166],
  'tidepool_cave rich_pickings': [27, 7290, 3130],
  'brinebeards_grotto null': [5, 19000, 41935],
  'thistlewood_burrow null': [6, 64081, 150127],
};

const HOUR = 60 * 60 * 1000;

/**
 * Plays a skill the way a sensible player would: always the best action open,
 * looked at again once a minute. Returns the hours it took to reach `target`.
 *
 * Whatever the skill's recipes use is kept topped up, so an artisan skill is
 * timed with its materials on hand, as its pacing assumes.
 */
function hoursToLevel(skill: string, target: number): number {
  const actions = Object.values(CONTENT.actions).filter((action) => action.skill === skill);
  const best = (state: GameState): string =>
    actions
      .filter((action) => action.level <= skillLevel(state, skill))
      .sort((a, b) => b.xp / b.durationMs - a.xp / a.durationMs)[0]!.id;
  const plenty = Object.fromEntries(
    actions.flatMap((action) => action.uses ?? []).map(({ item }) => [item, 1_000_000]),
  );

  let state = newGame('Sim', 0);
  let elapsed = 0;
  while (skillLevel(state, skill) < target) {
    state = { ...state, bank: { ...state.bank, ...plenty } };
    const started = startAction(state, best(state), CONTENT);
    if (!started.ok) throw new Error(started.reason);
    state = advance(started.state, 60_000, CONTENT);
    elapsed += 60_000;
    if (elapsed > 1000 * HOUR) throw new Error(`${skill} never reached ${target}`);
  }
  return elapsed / HOUR;
}

// Balance is held here, by simulation, and not by eye. Tier 1 of a skill is an
// afternoon of idling, so that ten or so skills make a first week.
describe('pacing', () => {
  it('gets a fresh character a first level within the first half minute', () => {
    let state = newGame('Sim', 0);
    const started = startAction(state, 'chop_pine', CONTENT);
    if (!started.ok) throw new Error(started.reason);
    state = advance(started.state, 30_000, CONTENT);
    expect(skillLevel(state, 'woodcutting')).toBeGreaterThanOrEqual(2);
  });

  it.each(['woodcutting', 'fishing', 'mining', 'foraging'])(
    'takes %s through tier 1 (level 20) in about three hours',
    (skill) => {
      const hours = hoursToLevel(skill, 20);
      expect(hours).toBeGreaterThan(2.5);
      expect(hours).toBeLessThan(3.5);
    },
  );

  it.each(['cooking', 'smithing', 'crafting', 'fletching', 'alchemy'])(
    'takes %s through tier 1 in about two hours with the materials on hand',
    (skill) => {
      const hours = hoursToLevel(skill, 20);
      expect(hours).toBeGreaterThan(1.6);
      expect(hours).toBeLessThan(2.4);
    },
  );
});

// A combat skill is paced like a gathering one: about three hours to level 20,
// fighting the strongest monster of the character's level in that level's
// gear with food on hand (tests/data/fighting.ts). Melee or Ranged follows the
// weapon; Defence and Vitality come along with either.
describe('pacing of combat', () => {
  it.each([
    ['melee', 'melee'],
    ['defence', 'melee'],
    ['vitality', 'melee'],
    ['ranged', 'ranged'],
    ['defence', 'ranged'],
    ['vitality', 'ranged'],
  ] as const)('takes %s through tier 1 in about three hours, fighting with %s', (skill, style) => {
    const { hours, deaths } = hoursOfFighting(skill, 20, style);
    expect(hours).toBeGreaterThan(2.5);
    expect(hours).toBeLessThan(3.5);
    // A sensible player at their own level does not die on the way.
    expect(deaths).toBe(0);
  });
});

// A potion's strength is a number held here, beside what it costs to make:
// a dozen or so seconds of Foraging, Crafting and Alchemy for one. Each case is a
// fresh character doing a level-1 action for an hour, once with the potion
// drunk at the start and once without; the potion runs out within the hour.
describe('what a potion is worth', () => {
  const hourOf = (actionId: string, potion: string | null): GameState => {
    const action = CONTENT.actions[actionId]!;
    const plenty = Object.fromEntries((action.uses ?? []).map(({ item }) => [item, 1_000_000]));
    const state: GameState = {
      ...newGame('Sim', 0),
      bank: plenty,
      potion: potion ? { item: potion, charges: CONTENT.items[potion]!.potion!.charges } : null,
    };
    const started = startAction(state, actionId, CONTENT);
    if (!started.ok) throw new Error(started.reason);
    return advance(started.state, HOUR, CONTENT);
  };
  const gained = (actionId: string, potion: string) => {
    const [aided, plain] = [hourOf(actionId, potion), hourOf(actionId, null)];
    const action = CONTENT.actions[actionId]!;
    const item = action.gives[0]!.item;
    expect(aided.potion, `${potion} lasts less than the hour`).toBeNull();
    return {
      items: (aided.bank[item] ?? 0) - (plain.bank[item] ?? 0),
      xp: (aided.skills[action.skill] ?? 0) - (plain.skills[action.skill] ?? 0),
    };
  };

  it.each([
    // 150 chops at 2.7s instead of 3s: the time saved chops sixteen more.
    ['sage_tonic', 'chop_pine', { items: 16, xp: 160 }],
    // 150 shrimp at 11 XP instead of 10.
    ['steady_draught', 'cook_shrimp', { items: 0, xp: 150 }],
    // A log over again on every fifth of 150 charges.
    ['glowcap_tincture', 'chop_pine', { items: 30, xp: 0 }],
    // 200 chops at 12 XP instead of 10: 10 x 1.15 rounds up.
    ['midnight_oil', 'chop_pine', { items: 0, xp: 400 }],
  ])('pins %s at a fixed gain over an hour of %s', (potion, actionId, expected) => {
    expect(gained(actionId, potion)).toEqual(expected);
  });
});

// Thieving is paced like a gathering skill, and pays in coins: somewhat more
// than selling what gathering brings in, never absurdly more. A sensible thief
// picks the mark that pays best for what they are after, counting the time
// lost to being caught, and looks again once a minute.
describe('pacing of Thieving', () => {
  const marks = Object.values(CONTENT.actions).filter((action) => action.steal);
  /** What a mark is expected to pay a millisecond, in XP or coins, at the thief's chance now. */
  const worth = (state: GameState, mark: ActionDef, of: 'xp' | 'coins'): number => {
    const steal = mark.steal!;
    const chance = markChance(state, mark);
    const each = of === 'xp' ? mark.xp : (steal.coins[0] + steal.coins[1]) / 2;
    return (chance * each) / (mark.durationMs + (1 - chance) * steal.stunMs);
  };
  const bestMark = (state: GameState, of: 'xp' | 'coins'): string =>
    marks
      .filter((mark) => mark.level <= skillLevel(state, 'thieving'))
      .sort((a, b) => worth(state, b, of) - worth(state, a, of))[0]!.id;
  /** A minute at a time, the best mark (or action) chosen afresh each minute. */
  const minutes = (start: GameState, count: number, choose: (s: GameState) => string) => {
    let state = start;
    for (let minute = 0; minute < count; minute += 1) {
      const started = startAction(state, choose(state), CONTENT);
      if (!started.ok) throw new Error(started.reason);
      state = advance(started.state, 60_000, CONTENT);
    }
    return state;
  };

  it('takes Thieving through tier 1 in about three hours', () => {
    let state = newGame('Sim', 0);
    let hours = 0;
    while (skillLevel(state, 'thieving') < 20) {
      state = minutes(state, 1, (now) => bestMark(now, 'xp'));
      hours += 1 / 60;
      if (hours > 10) throw new Error('Thieving never reached 20');
    }
    expect(hours).toBeGreaterThan(2.5);
    expect(hours).toBeLessThan(3.5);
  });

  it.each([
    // Coins in the hour, and what the loot that came with them would sell for.
    [1, 39532, 6237],
    [10, 56760, 6290],
    [20, 80562, 22368],
  ])(
    'pays a fixed purse in an hour from level %i: %i coins, and loot worth %i',
    (level, coins, loot) => {
      expect(thievingHour(level)).toEqual({ coins, loot });
      // Better than an hour's gathering sold, but not by a mile.
      const gathered = bestGatheringHour(level);
      expect(coins / gathered).toBeGreaterThan(1.2);
      expect(coins / gathered).toBeLessThan(1.6);
    },
  );
});

// What things sell for (src/data/items.ts) is set by what an hour of the
// skill that makes them should earn, and held here. Each case is an hour from
// a level, played for coins: the best-paying thing open, looked at again each
// minute (tests/data/economy.ts). The story the numbers tell:
// - gathering pays more the further up a skill you are, and the four
//   gathering skills pay about the same as each other;
// - a made thing sells for more than what went into it, so an hour of an
//   artisan skill with the materials on hand earns something of its own; but
//   gathering and making the whole chain pays only a little better than
//   selling what was gathered, so selling the raw goods is never foolish;
// - Thieving pays somewhat better than gathering (above);
// - fighting, for money, sits between the two, after the fish it eats.
describe('what an hour earns', () => {
  it.each([
    // Coins an hour of each gathering skill brings in, sold, from levels 1, 10 and 20.
    ['woodcutting', [23050, 31500, 50400]],
    ['fishing', [25920, 32710, 51000]],
    ['mining', [24940, 33000, 48000]],
    ['foraging', [28530, 38685, 54000]],
  ] as const)('pins %s at a fixed purse from levels 1, 10 and 20', (skill, purses) => {
    const hours = [1, 10, 20].map((level) => skillHour(skill, level).gross);
    expect(hours).toEqual(purses);
    expect(hours[1]!).toBeGreaterThan(hours[0]!);
    expect(hours[2]!).toBeGreaterThan(hours[1]! * 1.3);
  });

  it('pays the four gathering skills about the same at the same level', () => {
    for (const level of [1, 10, 20]) {
      const hours = GATHERING.map((skill) => skillHour(skill, level).gross);
      expect(Math.max(...hours) / Math.min(...hours), `level ${level}`).toBeLessThan(1.3);
    }
  });

  it.each([
    // What an hour of each artisan skill adds to its materials, from levels 1, 10 and 20.
    ['cooking', [36720, 55380, 78000]],
    ['smithing', [44955, 59400, 84000]],
    ['crafting', [43620, 50400, 61200]],
    ['fletching', [42450, 51000, 81000]],
    ['alchemy', [60958, 69864, 79560]],
  ] as const)('pins what an hour of %s earns over its materials', (skill, earned) => {
    const hours = [1, 10, 20].map((level) => skillHour(skill, level));
    expect(hours.map((hour) => hour.earned)).toEqual(earned);
    expect(earned[1]).toBeGreaterThan(earned[0]);
    expect(earned[2]).toBeGreaterThan(earned[1]);
    // Something of its own, but not so much that gathering is the poor relation.
    for (const [index, level] of [1, 10, 20].entries()) {
      const ratio = earned[index]! / bestGatheringHour(level);
      expect(ratio, `level ${level}`).toBeGreaterThan(1);
      expect(ratio, `level ${level}`).toBeLessThan(2.2);
    }
  });

  it('sells every made thing for more than what went into it', () => {
    for (const action of Object.values(CONTENT.actions)) {
      if (!action.uses) continue;
      expect(madeWorth(action), action.id).toBeGreaterThan(usedWorth(action));
    }
  });

  it('pays a whole chain from gathering a little better than selling what was gathered', () => {
    const made = [
      ...new Set(
        Object.values(CONTENT.actions)
          .filter((action) => action.uses)
          .map((action) => action.gives[0]!.item),
      ),
    ];
    let chains = 0;
    for (const item of made) {
      const premium = chainPremium(item);
      // Leather and its goods come from fighting, not gathering.
      if (premium === null) {
        expect(chainOf(item), item).toBeNull();
        continue;
      }
      chains += 1;
      expect(premium, item).toBeGreaterThan(1);
      expect(premium, item).toBeLessThan(1.25);
    }
    expect(chains).toBeGreaterThan(30);
  });

  it.each([
    // The best-paying fight for money at a level, with melee, after the fish eaten.
    [1, 'dock_rat', 32953],
    [10, 'thieving_gull', 48060],
    [20, 'footpad', 66979],
  ] as const)(
    'pays a fight for money at level %i (%s) between gathering and thieving: %i',
    (level, monster, earned) => {
      const best = bestFightHour(level);
      expect([best.monster, best.earned]).toEqual([monster, earned]);
      expect(earned / bestGatheringHour(level)).toBeGreaterThan(1);
      expect(earned).toBeLessThan(thievingHour(level).coins);
    },
  );

  it('prices the store’s dear things at a few hours’ earnings, mid-tier', () => {
    const hour = bestGatheringHour(10);
    const dear = Object.values(CONTENT.store!).filter((entry) => entry.price > hour);
    expect(dear.map((entry) => entry.id)).toEqual(['potion_case', 'velvet_cap']);
    for (const entry of dear) {
      expect(entry.price / hour, entry.id).toBeGreaterThan(1.5);
      expect(entry.price / hour, entry.id).toBeLessThan(5);
    }
  });

  it('makes the strongest monster at a level pay its way, unless it is an animal', () => {
    // Animals carry no purse: a boar or a wolf is fought for XP and hides.
    for (const level of [1, 20]) {
      const hour = fightHour(level);
      expect(hour.earned / bestGatheringHour(level), hour.monster).toBeGreaterThan(1);
    }
    expect(fightHour(10).monster).toBe('bramble_boar');
    expect(fightHour(10).coins).toBe(0);
  });
});

// Bounties (wave 13). Cody's review: "I only got marsh trolls over and over".
// The board used to post only what was within six levels, and past level 26
// only the troll; and each monster paid fixed points, so a rat's bounty paid
// a quarter of a troll's for the same time (14 and 60 points an hour at level
// 30). Now it posts everything open, and an offer pays for the time it should
// take (src/core/bounty.ts): whatever is hunted, an hour pays about the same,
// rising a little with the level. Each case is the real fight, in that level's
// gear, an hour long, against every monster the board may post: the points an
// hour of an average-sized bounty on it pays.
describe('what an hour of bounties pays', () => {
  const perHour = (level: number): Record<string, number> =>
    Object.fromEntries(
      bountyChoices(characterAt(level), CONTENT).map((monster) => {
        const [least, most] = monster.bounty!.kills;
        const count = Math.round((least + most) / 2);
        const { kills } = hourOf(level, monster.id);
        return [monster.id, (bountyPoints(level, monster, count) * kills) / count];
      }),
    );

  it.each([
    // Combat level, how many monsters are open, and the least and most an hour pays.
    [5, 3, 22, 25],
    [10, 5, 31, 38],
    [20, 10, 42, 49],
    [30, 10, 53, 58],
  ])(
    'pays about the same an hour for everything open at level %i (%i open): %i to %i points',
    (level, open, least, most) => {
      const hours = Object.values(perHour(level));
      expect(hours).toHaveLength(open);
      expect(Math.floor(Math.min(...hours))).toBe(least);
      expect(Math.floor(Math.max(...hours))).toBe(most);
      // The easiest is never the poor relation of the hardest.
      expect(Math.min(...hours) / Math.max(...hours)).toBeGreaterThan(0.8);
    },
  );

  it('offers a different monster bounty after bounty at level 30, every one of them in time', () => {
    let state = ok(readBoard(characterAt(30), CONTENT));
    const hunted: string[] = [];
    for (let round = 0; round < 80; round += 1) {
      state = ok(takeBounty(state, CONTENT));
      hunted.push(state.bounty!.monster);
      state = ok(
        handInBounty(
          { ...state, bounty: { ...state.bounty!, done: state.bounty!.count } },
          CONTENT,
        ),
      );
    }
    expect(hunted.every((monster, at) => monster !== hunted[at - 1])).toBe(true);
    expect(new Set(hunted).size).toBe(10);
    // Leaning to a fair fight: the troll comes up far more than the rat.
    const times = (id: string) => hunted.filter((monster) => monster === id).length;
    expect(times('marsh_troll')).toBeGreaterThan(times('dock_rat'));
  });
});

// Trips to a dungeon ("send the hero there", src/core/idleRun.ts) find
// everything a dungeon has, so what holds them is the hour: at the level a
// dungeon is meant for, an hour of trips pays less, in XP and in coins after
// the fish eaten, than the best idle fight, on any of its days. What they are
// for is what nothing else gives: the first reward, what a clear opens, and
// the rarest things. `idleHourOf` is the real rules in that level's gear with
// plenty of fish; XP is the attacking skill's, as the other combat cases count
// it, and all three combat skills' together, as several foes at once give
// Defence more to do.
describe('what an hour of trips pays', () => {
  /** An idle fight's hour, all three combat skills' XP together. */
  const fightAllXp = (level: number, monster: string, tier2 = false): number => {
    let state = fight(characterAt(level, { seed: 1, food: 100_000, tier2 }), monster);
    const before = { ...state.skills };
    for (let minute = 0; minute < 60; minute += 1) {
      state = advance(state, 60_000, CONTENT);
      if (!state.fight) state = fight(state, monster);
    }
    return ['melee', 'defence', 'vitality'].reduce(
      (sum, id) => sum + (state.skills[id] ?? 0) - (before[id] ?? 0),
      0,
    );
  };
  const open = (level: number): string[] =>
    Object.values(CONTENT.monsters!)
      .filter((monster) => monster.level <= level && !monster.bountyOnly)
      .map((monster) => monster.id);

  it.each([
    ['tidepool_cave', 1, false],
    ['brinebeards_grotto', 20, false],
    ['thistlewood_burrow', 40, true],
  ] as const)(
    'is less at %s, level %i, than the best idle fight there',
    (dungeon, level, tier2) => {
      const fights = open(level).map((id) => hourOf(level, id, { tier2 }).xpPerHour);
      const bestXp = Math.max(...fights);
      const bestAll = Math.max(...open(level).map((id) => fightAllXp(level, id, tier2)));
      const bestEarned = bestFightHour(level, tier2).earned;
      for (const modifier of [null, ...(CONTENT.dungeons![dungeon]!.modifiers ?? [])]) {
        const day = idleHourOf(level, dungeon, { modifier, tier2 });
        const on = `${dungeon} ${modifier}`;
        expect(day.knockedOut, on).toBe(false);
        expect(day.xp, on).toBeLessThan(bestXp);
        expect(day.allXp, on).toBeLessThan(bestAll);
        expect(day.earned, on).toBeLessThan(bestEarned);
        // Pinned so a change is seen: trips, XP, and coins' worth after the fish, an hour.
        expect([day.runs, day.xp, Math.round(day.earned)], on).toEqual(TRIPS[on]);
      }
    },
    240_000,
  );

  // Packing takes making the thing first, so it may bring a trip's hour level with the best fight's,
  // and is worth its price wherever the drops are worth anything (not in the cave, a first errand).
  it.each([
    ['tidepool_cave', 1, false],
    ['brinebeards_grotto', 20, false],
    ['thistlewood_burrow', 40, true],
  ] as const)(
    'is level with it at the most at %s, level %i, whatever is packed',
    (dungeon, level, tier2) => {
      const best = bestFightHour(level, tier2).earned;
      const hours = 4;
      const packed = (id: string | null): number => {
        const state = characterAt(level, { seed: 1, food: 100_000, tier2 });
        const bank = id ? { ...state.bank, [id]: 100_000 } : state.bank;
        const day = idleHourOf(level, dungeon, { hours, state: { ...state, tripPack: id, bank } });
        const used = id ? CONTENT.packs![id]!.qty * value(id) * day.runs : 0;
        return day.earned - used;
      };
      const plain = packed(null);
      for (const id of Object.keys(CONTENT.packs!)) {
        const earned = packed(id);
        expect(earned, `${dungeon} ${id}`).toBeLessThan(best * 1.2);
        if (level > 1) expect(earned, `${dungeon} ${id}`).toBeGreaterThan(plain);
      }
    },
    240_000,
  );

  it('pays for its fish over a night, at the levels a dungeon is first come home from', () => {
    for (const [dungeon, level, tier2] of [
      ['brinebeards_grotto', 20, false],
      ['thistlewood_burrow', 40, true],
    ] as const) {
      const night = idleHourOf(level, dungeon, { hours: 6, tier2 });
      expect(night.knockedOut, dungeon).toBe(false);
      expect(night.earned, dungeon).toBeGreaterThan(night.food);
    }
  }, 240_000);
});

function ok(result: { ok: true; state: GameState } | { ok: false; reason: string }): GameState {
  if (!result.ok) throw new Error(result.reason);
  return result.state;
}

// Tier 2 (S22), levels 20 to 40, opened by Brinebeard's Grotto's first clear,
// held to tier 1's limits on the same curve: about three hours a gathering or
// combat skill from 20 to 40, about two an artisan skill with its materials
// on hand, Thieving about three; each hour's earnings told the same story as
// tier 1's. Every case starts at level 20 with the grotto cleared.
// Pinned so a change is seen: an hour from levels 30 and 40, tier 2 open: what each gathering
// skill sells for, what each artisan skill adds to its materials, Thieving's coins, and the
// best fight for money (melee, after the fish eaten).
/** What each of tier 2's potions adds to an hour of a level-20 tier 2 action (S22). */
const TIER2_POTIONS: Record<string, { items: number; xp: number }> = {
  // 200 chops at 3.4 s instead of 4: the time saved chops 31 more.
  holly_tonic: { items: 31, xp: 2542 },
  // 200 cooks at 2.25 s instead of 2.5: twenty more.
  forgehand_draught: { items: 20, xp: 1540 },
  // A log over again on every fourth of 200 charges.
  duskbloom_tincture: { items: 50, xp: 0 },
  // 250 chops at 98 XP instead of 82.
  twilight_elixir: { items: 0, xp: 4000 },
};

const TIER2_EARNED: Record<number, Record<string, number>> = {
  30: {
    woodcutting: 87180,
    fishing: 86250,
    mining: 82740,
    foraging: 90430,
    cooking: 140724,
    smithing: 146004,
    crafting: 145104,
    fletching: 181359,
    alchemy: 140134,
    thieving: 127457,
    brigand: 118387,
  },
  40: {
    woodcutting: 102000,
    fishing: 96000,
    mining: 96600,
    foraging: 105000,
    cooking: 161160,
    smithing: 167280,
    crafting: 169200,
    fletching: 221520,
    alchemy: 156000,
    thieving: 166090,
    hobgoblin: 165264,
  },
};

/** Hours from level `from` to `target` in a skill, the best open action each minute, tier 2 open. */
function tier2Hours(skill: string, from: number, target: number): number {
  const actions = Object.values(CONTENT.actions).filter((action) => action.skill === skill);
  const plenty = Object.fromEntries(
    actions.flatMap((action) => action.uses ?? []).map(({ item }) => [item, 1_000_000]),
  );
  const rate = (state: GameState, action: ActionDef): number => {
    if (!action.steal) return action.xp / action.durationMs;
    const chance = markChance(state, action);
    return (chance * action.xp) / (action.durationMs + (1 - chance) * action.steal.stunMs);
  };
  let state: GameState = {
    ...newGame('Sim', 0),
    dungeons: GROTTO_CLEARED,
    skills: { [skill]: xpForLevel(from) },
  };
  let elapsed = 0;
  while (skillLevel(state, skill) < target) {
    state = { ...state, bank: { ...state.bank, ...plenty } };
    const best = actions
      .filter((action) => actionLock(state, action, CONTENT) === null)
      .sort((a, b) => rate(state, b) - rate(state, a))[0]!;
    const started = startAction(state, best.id, CONTENT);
    if (!started.ok) throw new Error(started.reason);
    state = advance(started.state, 60_000, CONTENT);
    elapsed += 60_000;
    if (elapsed > 100 * HOUR) throw new Error(`${skill} never reached ${target}`);
  }
  return elapsed / HOUR;
}

describe('pacing of tier 2 (S22)', () => {
  it.each(['woodcutting', 'fishing', 'mining', 'foraging', 'thieving'])(
    'takes %s from 20 to 40 in about three hours',
    (skill) => {
      const hours = tier2Hours(skill, 20, 40);
      expect(hours).toBeGreaterThan(2.5);
      expect(hours).toBeLessThan(3.5);
    },
  );

  it.each(['cooking', 'smithing', 'crafting', 'fletching', 'alchemy'])(
    'takes %s from 20 to 40 in about two hours with the materials on hand',
    (skill) => {
      const hours = tier2Hours(skill, 20, 40);
      expect(hours).toBeGreaterThan(1.6);
      expect(hours).toBeLessThan(2.4);
    },
  );

  it.each([
    ['melee', 'melee'],
    ['defence', 'melee'],
    ['vitality', 'melee'],
    ['ranged', 'ranged'],
    ['defence', 'ranged'],
    ['vitality', 'ranged'],
  ] as const)(
    'takes %s from 20 to 40 in about three hours, fighting with %s',
    (skill, style) => {
      const { hours, deaths } = hoursOfFighting(skill, 40, style, 20);
      expect(hours).toBeGreaterThan(2.5);
      expect(hours).toBeLessThan(3.5);
      expect(deaths).toBe(0);
    },
    240_000,
  );

  it('opens nothing of tier 2 to a level-40 character who has not cleared the grotto', () => {
    const state: GameState = { ...newGame('Sim', 0), skills: { woodcutting: xpForLevel(40) } };
    const result = startAction(state, 'chop_yew', CONTENT);
    expect(result).toEqual({ ok: false, reason: 'Clear Brinebeard’s Grotto.' });
    const cleared = startAction({ ...state, dungeons: GROTTO_CLEARED }, 'chop_yew', CONTENT);
    expect(cleared.ok).toBe(true);
  });
});

describe('what an hour of tier 2 earns (S22)', () => {
  it.each([30, 40])(
    'tells tier 1’s story at level %i',
    (level) => {
      const gathered = Object.fromEntries(
        GATHERING.map((skill) => [skill, skillHour(skill, level, true).gross]),
      );
      const made = Object.fromEntries(
        ['cooking', 'smithing', 'crafting', 'fletching', 'alchemy'].map((skill) => [
          skill,
          skillHour(skill, level, true).earned,
        ]),
      );
      const best = bestGatheringHour(level, true);
      const thief = thievingHour(level, true);
      const fight = bestFightHour(level, true);
      // Gathering pays more than tier 1's best at 20 (54,000), and the four skills alike.
      const hours = Object.values(gathered);
      expect(Math.min(...hours)).toBeGreaterThan(54_000 * 1.3);
      expect(Math.max(...hours) / Math.min(...hours)).toBeLessThan(1.3);
      // Making pays something of its own, never so much that gathering is the poor relation.
      for (const [skill, earned] of Object.entries(made)) {
        expect(earned / best, skill).toBeGreaterThan(1);
        expect(earned / best, skill).toBeLessThan(2.2);
      }
      // Thieving somewhat better than gathering; fighting for money between the two.
      expect(thief.coins / best).toBeGreaterThan(1.2);
      expect(thief.coins / best).toBeLessThan(1.6);
      expect(fight.earned / best, fight.monster).toBeGreaterThan(1);
      expect(fight.earned, fight.monster).toBeLessThan(thief.coins);
      // Wave 20: the best fight for money is tier 2's own (it was the tier-1 smuggler at 30, and
      // the ogre 3.5% under Thieving at 40), at least a quarter over gathering, and at 30 at least
      // a twentieth under Thieving. That is about all the room there is: a character in tier-2
      // gear farms the tier-1 marsh troll for 0.92 of Thieving at 30, and the troll cannot pay
      // less without failing tier 1's limit at 20 (it pays its way there by 4%), so tier 2's best
      // must sit between the troll and Thieving.
      expect(CONTENT.monsters![fight.monster]!.tier, fight.monster).toBe(2);
      expect(fight.earned / best, fight.monster).toBeGreaterThan(1.25);
      // At 40 the knight wears the cloak and the gold amulet together (their own slots since
      // wave 20), and farms the troll for 0.99 of Thieving (164,631): tier 2's best can only
      // sit between them, so at 40 the margin is the existing one, under Thieving at all.
      expect(fight.earned / thief.coins, fight.monster).toBeLessThan(level === 30 ? 0.95 : 1);
      expect({
        ...gathered,
        ...made,
        thieving: thief.coins,
        [fight.monster]: fight.earned,
      }).toEqual(TIER2_EARNED[level]);
    },
    240_000,
  );
});

// Bounties past the grotto (S22): the board posts tier 2's monsters beside
// tier 1's, and whatever is hunted an hour pays about the same, as below 20.
describe('what an hour of bounties pays in tier 2 (S22)', () => {
  it.each([
    // Combat level, how many monsters are open, and the least and most an hour pays.
    [30, 13, 60, 69],
    // Wave 20: at 40 the knight wears the cloak and the amulet together (69 to 83 before).
    [40, 17, 75, 90],
  ])(
    'pays about the same an hour for everything open at level %i (%i open): %i to %i points',
    (level, open, least, most) => {
      const hours = bountyChoices(characterAt(level, { tier2: true }), CONTENT).map((monster) => {
        const [fewest, many] = monster.bounty!.kills;
        const count = Math.round((fewest + many) / 2);
        const { kills } = hourOf(level, monster.id, { tier2: true });
        return (bountyPoints(level, monster, count) * kills) / count;
      });
      expect(hours).toHaveLength(open);
      expect([Math.floor(Math.min(...hours)), Math.floor(Math.max(...hours))]).toEqual([
        least,
        most,
      ]);
      expect(Math.min(...hours) / Math.max(...hours)).toBeGreaterThan(0.8);
    },
  );
});

// Tier 2's potions (S22), each pinned as tier 1's are: an hour of a level-20
// tier 2 action past the grotto with it and without, the potion running out
// within the hour.
describe('what a tier 2 potion is worth (S22)', () => {
  const hourOf = (actionId: string, potion: string | null): GameState => {
    const action = CONTENT.actions[actionId]!;
    const plenty = Object.fromEntries((action.uses ?? []).map(({ item }) => [item, 1_000_000]));
    const state: GameState = {
      ...newGame('Sim', 0),
      dungeons: GROTTO_CLEARED,
      skills: { [action.skill]: xpForLevel(20) },
      bank: plenty,
      potion: potion ? { item: potion, charges: CONTENT.items[potion]!.potion!.charges } : null,
    };
    const started = startAction(state, actionId, CONTENT);
    if (!started.ok) throw new Error(started.reason);
    return advance(started.state, HOUR, CONTENT);
  };

  it.each([
    ['holly_tonic', 'chop_driftwood'],
    ['forgehand_draught', 'cook_mackerel'],
    ['duskbloom_tincture', 'chop_driftwood'],
    ['twilight_elixir', 'chop_driftwood'],
  ])('pins %s at a fixed gain over an hour of %s', (potion, actionId) => {
    const [aided, plain] = [hourOf(actionId, potion), hourOf(actionId, null)];
    const action = CONTENT.actions[actionId]!;
    const item = action.gives[0]!.item;
    expect(aided.potion, `${potion} lasts less than the hour`).toBeNull();
    expect({
      items: (aided.bank[item] ?? 0) - (plain.bank[item] ?? 0),
      xp: (aided.skills[action.skill] ?? 0) - (plain.skills[action.skill] ?? 0),
    }).toEqual(TIER2_POTIONS[potion]);
  });
});
