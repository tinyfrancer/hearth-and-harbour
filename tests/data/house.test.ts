import { describe, expect, it } from 'vitest';
import { FURNISHING2, SPOT2, STAND_PREFIX, STARS2_MOST, TROPHY2_IDS } from '../../src/art/houseArt';
import { advance, startAction } from '../../src/core/actions';
import { collectionSources } from '../../src/core/collection';
import { ROOMS } from '../../src/core/content';
import {
  build,
  buildProblem,
  comfortOf,
  findIds,
  houseRank,
  restCap,
  restPerHour,
  restUp,
  showComfort,
  show,
  spotsIn,
  mayShow,
} from '../../src/core/house';
import { newGame, type GameState } from '../../src/core/state';
import { itemTier, tierOf } from '../../src/core/tiers';
import { CONTENT } from '../../src/data';
import { HOUR, at, bestGatheringHour, value } from './economy';
import { GROTTO_CLEARED } from './fighting';

// The house's table (S18), and its balance, held by simulation as the rest of
// the game's is (tests/data/pacing.test.ts).

const defs = Object.values(CONTENT.house!);
const empty = newGame('Sim', 0);
const holding = (built: string[], more: Partial<GameState> = {}): GameState => ({
  ...empty,
  ...more,
  house: { built, shown: {}, rested: 0 },
});
/** Everything built, everything found, cleared and earned, and the best of it on show. */
const finished = (): GameState => {
  let state = holding(
    defs.map(({ id }) => id),
    {
      collection: Object.keys(CONTENT.items),
      achievements: Object.keys(CONTENT.achievements!),
      dungeons: Object.fromEntries(Object.keys(CONTENT.trophies!).map((id) => [id, { clears: 1 }])),
    },
  );
  for (const spot of spotsIn(state, CONTENT)) {
    const free = mayShow(state, spot, CONTENT).filter(
      (id) => !Object.values(state.house.shown).includes(id),
    );
    const best = free.sort((a, b) => showComfort(b, CONTENT) - showComfort(a, CONTENT))[0]!;
    const result = show(state, spot.id, best, CONTENT);
    if (!result.ok) throw new Error(result.reason);
    state = result.state;
  }
  return state;
};
/** What a furnishing costs, all told: its coins, and what its things would have sold for. */
const cost = (id: string): number => {
  const def = CONTENT.house![id]!;
  return def.coins + def.uses.reduce((sum, { item, qty }) => sum + qty * value(item), 0);
};

describe('the house’s table', () => {
  it('has a row for every furnishing under its own id, over real things, in a real room', () => {
    const got = new Set(collectionSources(CONTENT).flatMap((source) => source.items));
    const spots: string[] = [];
    defs.forEach((def, at) => {
      expect(CONTENT.house![def.id], def.id).toBe(def);
      expect(ROOMS, def.id).toContain(def.room);
      expect(def.name.length, def.id).toBeGreaterThan(2);
      expect(def.description.length, def.id).toBeGreaterThan(20);
      expect(Number.isInteger(def.coins) && def.coins > 0, def.id).toBe(true);
      expect(def.comfort, def.id).toBeGreaterThan(0);
      expect(def.uses.length, def.id).toBeGreaterThan(0);
      for (const { item, qty } of def.uses) {
        expect(CONTENT.items[item], `${def.id}: ${item}`).toBeDefined();
        expect(got.has(item), `${def.id}: nothing gives ${item}`).toBe(true);
        expect(Number.isInteger(qty) && qty > 0, `${def.id}: ${item}`).toBe(true);
        // Nothing of a later tier than the thing it goes into, or it would wait on nothing said.
        expect(itemTier(CONTENT, item), `${def.id}: ${item}`).toBeLessThanOrEqual(tierOf(def));
      }
      // What has to come first is listed first, so the whole list can be built from the top.
      for (const id of def.needs ?? []) {
        expect(
          defs.slice(0, at).map((d) => d.id),
          `${def.id} needs ${id}`,
        ).toContain(id);
      }
      if (def.effect?.kind === 'speed') {
        for (const skill of def.effect.skills) expect(CONTENT.skills[skill], skill).toBeDefined();
      }
      for (const spot of def.spots ?? []) {
        expect(spot.id.startsWith(`${def.id}.`), spot.id).toBe(true);
        spots.push(spot.id);
      }
    });
    expect(new Set(spots).size).toBe(spots.length);
  });

  it('opens a room before anything goes in it', () => {
    for (const def of defs) {
      if (def.room === 'hall' || def.id === def.room) continue;
      let state = holding(
        defs.map(({ id }) => id).filter((id) => id !== def.id && id !== def.room),
        { coins: 1e9, dungeons: GROTTO_CLEARED },
      );
      state = { ...state, bank: Object.fromEntries(def.uses.map((u) => [u.item, u.qty])) };
      // Taken straight or by way of something else that stands there, the room comes first.
      const chain = (id: string): string[] =>
        (CONTENT.house![id]!.needs ?? []).flatMap((n) => [n, ...chain(n)]);
      expect(chain(def.id), def.id).toContain(def.room);
      if ((def.needs ?? []).includes(def.room)) {
        expect(buildProblem(state, def, CONTENT), def.id).toMatch(/^Needs this first/);
      }
    }
  });

  it('is drawn: every furnishing, place and trophy has its spot in the picture', () => {
    expect(Object.keys(FURNISHING2).sort()).toEqual(defs.map(({ id }) => id).sort());
    for (const def of defs) expect(FURNISHING2[def.id]!.room, def.id).toBe(def.room);
    const places = defs.flatMap((def) => (def.spots ?? []).map(({ id }) => id));
    expect(places.filter((id) => !id.startsWith(STAND_PREFIX)).sort()).toEqual(
      Object.keys(SPOT2).sort(),
    );
    expect([...TROPHY2_IDS].sort()).toEqual(Object.keys(CONTENT.trophies!).sort());
    for (const id of TROPHY2_IDS) expect(CONTENT.dungeons![id], id).toBeDefined();
    // Room on the chart for every star there is to earn.
    expect(Object.keys(CONTENT.achievements!).length).toBeLessThanOrEqual(STARS2_MOST);
  });

  it('counts as finds the things luck or hunting gives, and not what is made or bought', () => {
    const finds = findIds(CONTENT);
    for (const id of ['smugglers_cutlass', 'pearl', 'poachers_longbow']) {
      expect(finds.has(id), id).toBe(true);
    }
    for (const id of ['pine_logs', 'bronze_sword', 'iron_arrows', 'feathers']) {
      expect(finds.has(id), id).toBe(false);
    }
  });
});

describe('what the house costs', () => {
  it('lights the hearth within a new character’s first hour', () => {
    expect(cost('hearth')).toBeLessThan(bestGatheringHour(1) / 4);
    // 25 pine logs, 10 shells: minutes of chopping and foraging at level 1.
    let ms = 0;
    for (const { item, qty } of CONTENT.house!.hearth!.uses) {
      const action = Object.values(CONTENT.actions).find(
        (a) => a.level === 1 && a.gives.some((g) => g.item === item),
      )!;
      ms += qty * action.durationMs;
    }
    expect(ms).toBeLessThan(HOUR / 4);
  });

  it('furnishes tier 1 for four to six hours’ earnings at level 20', () => {
    const all = defs.filter((def) => tierOf(def) === 1).reduce((sum, def) => sum + cost(def.id), 0);
    expect(all / bestGatheringHour(20)).toBeGreaterThan(4);
    expect(all / bestGatheringHour(20)).toBeLessThan(6);
  });

  it('asks a few hours of a level 39 purse for tier 2’s three', () => {
    const all = defs.filter((def) => tierOf(def) === 2).reduce((sum, def) => sum + cost(def.id), 0);
    expect(all / bestGatheringHour(39, true)).toBeGreaterThan(3);
    expect(all / bestGatheringHour(39, true)).toBeLessThan(10);
  });

  it('can be built from the top of the list to the bottom', () => {
    let state: GameState = {
      ...empty,
      coins: 1e9,
      dungeons: GROTTO_CLEARED,
      bank: Object.fromEntries(Object.keys(CONTENT.items).map((id) => [id, 1e6])),
    };
    for (const def of defs) {
      const result = build(state, def.id, CONTENT);
      expect(result.ok, def.id).toBe(true);
      if (result.ok) state = result.state;
    }
    expect(state.house.built).toHaveLength(defs.length);
  });
});

describe('what the house is worth', () => {
  it('reaches its last name only with nearly everything built, shown and won', () => {
    const { total } = comfortOf(finished(), CONTENT);
    expect(houseRank(total).next).toBeNull();
    const plain = comfortOf(holding(defs.map(({ id }) => id)), CONTENT).total;
    expect(houseRank(plain).next).not.toBeNull();
    // Everything in tier 1 with bare shelves stops a point short of snug: it wants something on show.
    const tier1 = comfortOf(
      holding(defs.filter((def) => tierOf(def) === 1).map(({ id }) => id)),
      CONTENT,
    ).total;
    expect(tier1).toBe(24);
    expect(houseRank(tier1)).toEqual({ name: 'Lived in', next: 25 });
  });

  // A night's eight hours away, then so long at level-20 willow, against the same with no house.
  const { skills } = at('woodcutting', 20);
  const after = (house: GameState, hours: number): number => {
    const xp = (state: GameState): number => {
      const started = startAction({ ...state, skills }, 'chop_willow', CONTENT);
      if (!started.ok) throw new Error(started.reason);
      const morning = restUp(started.state, 8 * HOUR, CONTENT);
      return advance(morning, hours * HOUR, CONTENT).skills.woodcutting! - skills.woodcutting!;
    };
    return xp(house) / xp(empty);
  };

  it('makes a sit-down after a night away worth it: a quarter more XP in half an hour from a hearth alone', () => {
    expect(after(holding(['hearth']), 0.5)).toBeGreaterThan(1.2);
    expect(after(holding(['hearth']), 0.5)).toBeLessThan(1.35);
    expect(after(finished(), 0.5)).toBe(1.75);
  });

  it('never rushes a day’s idling: under 1% from a hearth, under 6% from the finest house', () => {
    expect(after(holding(['hearth']), 16)).toBeGreaterThan(1);
    expect(after(holding(['hearth']), 16)).toBeLessThan(1.01);
    expect(after(finished(), 16)).toBeGreaterThan(1.03);
    expect(after(finished(), 16)).toBeLessThan(1.06);
  });

  it('rests a new house 24 an hour, and the finest about four times that', () => {
    expect(restPerHour(holding(['hearth']), CONTENT)).toBe(24);
    expect(restPerHour(finished(), CONTENT)).toBeGreaterThan(90);
    expect(restPerHour(finished(), CONTENT)).toBeLessThan(120);
    expect(restCap(finished(), CONTENT)).toBeLessThan(1900);
  });

  it('makes a trade 5% quicker with its bench, never more than a potion does', () => {
    for (const def of defs) {
      if (def.effect?.kind !== 'speed') continue;
      expect(def.effect.percent, def.id).toBe(5);
    }
  });
});
