import { describe, expect, it } from 'vitest';
import type { Content, DungeonDef } from '../../src/core/content';
import { dungeonStatus, dungeonsInOrder, mayEnter, newlyOpened } from '../../src/core/dungeons';
import { advanceIdleRun, startIdleRun, takenUp } from '../../src/core/idleRun';
import { settleRun } from '../../src/core/run';
import { newGame, type GameState } from '../../src/core/state';
import { xpForLevel } from '../../src/core/xp';
import { CONTENT } from '../../src/data';

const row = (id: string, order: number, extra: Partial<DungeonDef> = {}): DungeonDef => ({
  id,
  name: id,
  description: '',
  order,
  recommended: 1,
  unlock: { kind: 'none' },
  unlockText: `Rule for ${id}.`,
  loot: [],
  ...extra,
});

const tables: Content = {
  skills: {},
  items: { sword: { id: 'sword', name: 'Sword', description: '', value: 1 } },
  actions: {},
  // Out of order in the table, so the chart's order shows.
  dungeons: {
    keep: row('keep', 3, { unlock: { kind: 'combat', level: 10 }, recommended: 12 }),
    cave: row('cave', 1, { firstClear: [{ item: 'sword', qty: 1 }] }),
    cove: row('cove', 2, { unlock: { kind: 'cleared', dungeon: 'cave' } }),
    later: row('later', 4, { comingSoon: true, unlock: { kind: 'none' } }),
  },
};

const fresh = (): GameState => newGame('Cody', 0);
/** As it stands after `clears` trips home from a dungeon. */
const cleared = (state: GameState, dungeon: string, clears = 1): GameState => ({
  ...state,
  dungeons: { ...state.dungeons, [dungeon]: { clears } },
});
const fighter = (level: number): GameState => {
  const xp = xpForLevel(level);
  return { ...fresh(), skills: { melee: xp, defence: xp, vitality: xp } };
};

describe('dungeonStatus', () => {
  it('opens a dungeon with no rule from the start, and says what its rule is', () => {
    expect(dungeonStatus(fresh(), 'cave', tables)).toEqual({
      id: 'cave',
      state: 'open',
      unlock: 'Rule for cave.',
      recommended: 1,
      clears: 0,
    });
  });

  it('locks one behind a first clear until that dungeon is cleared', () => {
    expect(dungeonStatus(fresh(), 'cove', tables)?.state).toBe('locked');
    const home = cleared(fresh(), 'cave');
    expect(dungeonStatus(home, 'cove', tables)?.state).toBe('open');
    expect(dungeonStatus(home, 'cave', tables)).toMatchObject({ state: 'cleared', clears: 1 });
  });

  it('locks one behind a combat level until the character reaches it', () => {
    expect(dungeonStatus(fighter(9), 'keep', tables)?.state).toBe('locked');
    expect(dungeonStatus(fighter(10), 'keep', tables)?.state).toBe('open');
  });

  it('never opens a landing to come, whatever is done, nor counts a clear of it', () => {
    expect(dungeonStatus(fighter(99), 'later', tables)?.state).toBe('soon');
    const tried = cleared(fresh(), 'later');
    expect(dungeonStatus(tried, 'later', tables)).toMatchObject({ state: 'soon', clears: 0 });
    expect(mayEnter(tried, 'later', tables)).toBe(false);
  });

  it('knows nothing of an id the tables do not hold', () => {
    expect(dungeonStatus(fresh(), 'atlantis', tables)).toBeNull();
    expect(dungeonStatus(fresh(), 'constructor', tables)).toBeNull();
    expect(mayEnter(fresh(), 'atlantis', tables)).toBe(false);
  });

  it('lets the boat go to open and cleared dungeons only', () => {
    const home = cleared(fresh(), 'cave');
    expect(['cave', 'cove', 'keep'].map((id) => mayEnter(fresh(), id, tables))).toEqual([
      true,
      false,
      false,
    ]);
    expect(['cave', 'cove'].map((id) => mayEnter(home, id, tables))).toEqual([true, true]);
  });

  it('lists the chart in its order, not the table’s', () => {
    expect(dungeonsInOrder(tables).map((d) => d.id)).toEqual(['cave', 'cove', 'keep', 'later']);
  });

  it('shows the real chart to a new character: the cave and the grotto open, the burrow locked, the rest to come', () => {
    const states = dungeonsInOrder(CONTENT).map(
      (d) => `${d.id} ${dungeonStatus(fresh(), d.id, CONTENT)!.state}`,
    );
    expect(states).toEqual([
      'tidepool_cave open',
      'brinebeards_grotto open',
      'thistlewood_burrow locked',
      'unknown_2 soon',
      'unknown_3 soon',
    ]);
  });
});

// Wave 21: what a change opened, for the menus to say so.
describe('newlyOpened', () => {
  it('names the landings a first clear or a level opened, and nothing already open or still to come', () => {
    const before = fresh();
    const home = cleared(before, 'cave');
    expect(newlyOpened(before, home, tables).map((d) => d.id)).toEqual(['cove']);
    // A second clear opens nothing new.
    expect(newlyOpened(home, cleared(before, 'cave', 2), tables)).toEqual([]);
    // A level gained opens the keep; the landing to come never.
    expect(newlyOpened(fighter(9), fighter(10), tables).map((d) => d.id)).toEqual(['keep']);
    expect(newlyOpened(before, before, tables)).toEqual([]);
  });

  it('opens Thistlewood Burrow on the grotto’s first clear', () => {
    const before = fresh();
    const after = cleared(before, 'brinebeards_grotto');
    expect(newlyOpened(before, after, CONTENT).map((d) => d.id)).toEqual(['thistlewood_burrow']);
    expect(mayEnter(after, 'thistlewood_burrow', CONTENT)).toBe(true);
    // Its own first clear opens nothing yet: the landing after it is still to come.
    const burrow = cleared(after, 'thistlewood_burrow');
    expect(newlyOpened(after, burrow, CONTENT)).toEqual([]);
  });
});

describe('a first trip home', () => {
  const HOUR = 60 * 60 * 1000;
  /** Sent to the cave, an hour gone: many trips home, for a hero who can hold their own. */
  const anHour = (state: GameState): GameState => {
    const sent = startIdleRun(state, 'tidepool_cave', CONTENT, Date.UTC(2026, 9, 11, 12));
    if (!sent.ok) throw new Error(sent.reason);
    return advanceIdleRun(sent.state, HOUR, CONTENT);
  };

  /** With a sword and food of their own already, so there is nothing to take up. */
  const provided = (): GameState => ({
    ...fighter(10),
    equipment: { main_hand: { item: 'iron_sword', qty: 1 } },
    food: { item: 'cooked_herring', qty: 500 },
  });

  it('takes the sword in hand and the shrimp to eat where there was nothing, and says which', () => {
    const before = fighter(10);
    const first = anHour(before);
    expect(first.equipment.main_hand).toEqual({ item: 'bronze_sword', qty: 1 });
    expect(first.bank.bronze_sword).toBeUndefined();
    expect(first.bank.cooked_shrimp).toBeUndefined();
    const cave = CONTENT.dungeons!.tidepool_cave!;
    expect(takenUp(before, first, cave, CONTENT)).toEqual(['bronze_sword', 'cooked_shrimp']);
    expect(takenUp(provided(), anHour(provided()), cave, CONTENT)).toEqual([]);
  });

  it('is the same sum however the time is cut up, the sword in hand from the second trip on', () => {
    const start = startIdleRun(fighter(1), 'tidepool_cave', CONTENT, Date.UTC(2026, 9, 11, 12));
    if (!start.ok) throw new Error(start.reason);
    const whole = advanceIdleRun(start.state, HOUR / 2, CONTENT);
    expect(whole.dungeons.tidepool_cave!.clears).toBeGreaterThan(2);
    for (const step of [977, 61_234]) {
      let state = start.state;
      for (let spent = 0; spent < HOUR / 2; spent += step)
        state = advanceIdleRun(state, Math.min(step, HOUR / 2 - spent), CONTENT);
      expect(state).toEqual(whole);
    }
  });

  it('pays the cave’s sword and five shrimp once, on top of what was found, and never again', () => {
    const first = anHour(provided());
    expect(first.dungeons.tidepool_cave!.clears).toBeGreaterThan(5);
    expect([first.bank.bronze_sword, first.bank.cooked_shrimp]).toEqual([1, 5]);
    // Nothing the cave's foes drop: only the reward is of these.
    const again = anHour({ ...first, idleRun: null });
    expect(again.dungeons.tidepool_cave!.clears).toBeGreaterThan(
      first.dungeons.tidepool_cave!.clears,
    );
    expect([again.bank.bronze_sword, again.bank.cooked_shrimp]).toEqual([1, 5]);
  });

  it('pays nothing until a trip has come home', () => {
    const sent = startIdleRun(fighter(10), 'tidepool_cave', CONTENT, 0);
    if (!sent.ok) throw new Error(sent.reason);
    const rowing = advanceIdleRun(sent.state, 30_000, CONTENT);
    expect([rowing.bank, rowing.dungeons]).toEqual([{}, {}]);
  });
});

describe("the cave's rats and crabs", () => {
  it('are the shore’s own: one bestiary entry, a bounty on them counted, drops seen', () => {
    const hunting: GameState = {
      ...fresh(),
      bestiary: { dock_rat: { kills: 10, seen: [] } },
      bounty: { monster: 'dock_rat', count: 12, done: 3, points: 5 },
    };
    const after = settleRun(
      hunting,
      {
        kills: { dock_rat: 2, sand_crab: 2, old_snapper: 1 },
        dropped: { dock_rat: ['hide'], sand_crab: ['seashells'], old_snapper: ['seashells'] },
      },
      CONTENT,
    );
    expect(after.bestiary.dock_rat).toEqual({ kills: 12, seen: ['hide'] });
    expect(after.bestiary.sand_crab).toEqual({ kills: 2, seen: ['seashells'] });
    expect(after.bestiary.old_snapper).toEqual({ kills: 1, seen: ['seashells'] });
    expect(after.bounty?.done).toBe(5);
  });
});
