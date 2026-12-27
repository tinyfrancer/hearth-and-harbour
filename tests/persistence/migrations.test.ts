import { describe, expect, it } from 'vitest';
import { seedFrom } from '../../src/core/rng';
import { GAME_STATE_VERSION, newGame } from '../../src/core/state';
import { migrateGameState } from '../../src/persistence/migrations';

/** What version 7 adds: nothing robbed, no bounty, and full health. */
const unrobbed = { marks: {}, bounty: null, bountyPoints: 0, health: null };

/** What version 8 adds: a collection log of what the save proves was held, and nothing else yet. */
const logged = (collection: string[]) => ({
  collection,
  achievements: [],
  dungeons: {},
  stats: {},
  perks: [],
});

/**
 * What version 9 adds (wave 13): an unread notice board, no last target,
 * auto bounty off, no run kept, and a bare chin on whatever look there was;
 * what version 10 adds (wave 16): nothing remembered yet; and what version 11
 * adds (wave 17): no dungeon run idle; and what version 13 adds (S18): an empty house.
 */
const boarded = (look: Record<string, string> = {}) => ({
  bountyBoard: [],
  lastBounty: null,
  autoBounty: false,
  run: null,
  look: { beard: 'none', ...look },
  seen: [],
  idleRun: null,
  tripPack: null,
  house: { built: [], shown: {}, rested: 0 },
});

/** What versions 6 and 7 add to a save made at `createdAt`: no fight, no food, dice of its own. */
const unfought = (createdAt: number) => ({
  fight: null,
  food: null,
  eatAt: 50,
  rng: seedFrom(createdAt),
  bestiary: {},
  ...unrobbed,
});

describe('migrateGameState', () => {
  it('passes a current save through untouched', () => {
    const state = newGame('Cody', 5);
    expect(migrateGameState(state)).toBe(state);
  });

  it('refuses what is not a save, and a save from a newer build', () => {
    expect(migrateGameState(null)).toBeNull();
    expect(migrateGameState('save')).toBeNull();
    expect(migrateGameState({ name: 'Cody' })).toBeNull();
    expect(migrateGameState({ version: 1.5 })).toBeNull();
    expect(migrateGameState({ ...newGame('Cody', 5), version: GAME_STATE_VERSION + 1 })).toBeNull();
  });

  it('brings a version 1 save (S1: a name and nothing else) up to date', () => {
    const v1 = { version: 1, name: 'Cody', createdAt: 5, savedAt: 9 };
    expect(migrateGameState(v1)).toEqual({ ...newGame('Cody', 5), savedAt: 9, ...boarded() });
  });

  it('brings a version 2 save (S2 and S3) up to date without touching what it holds', () => {
    const v2 = {
      version: 2,
      name: 'Cody',
      createdAt: 5,
      savedAt: 9,
      skills: { woodcutting: 500 },
      bank: { pine_logs: 50 },
      action: { id: 'chop_pine', progressMs: 100 },
    };
    expect(migrateGameState(v2)).toEqual({
      ...v2,
      version: GAME_STATE_VERSION,
      coins: 0,
      mastery: {},
      potion: null,
      equipment: {},
      ...unfought(5),
      ...logged(['pine_logs']),
      ...boarded(),
    });
  });

  it('brings a version 3 save (S4 and S5) up to date with no potion drunk', () => {
    const v3 = {
      version: 3,
      name: 'Cody',
      createdAt: 5,
      savedAt: 9,
      skills: { cooking: 900 },
      bank: { raw_shrimp: 12, sageleaf: 3 },
      coins: 40,
      mastery: { cook_shrimp: 120 },
      action: { id: 'cook_shrimp', progressMs: 250 },
    };
    expect(migrateGameState(v3)).toEqual({
      ...v3,
      version: GAME_STATE_VERSION,
      potion: null,
      equipment: {},
      ...unfought(5),
      ...logged(['raw_shrimp', 'sageleaf']),
      coins: 400,
      ...boarded(),
    });
  });

  it('brings a version 4 save (S6) up to date with the first look and nothing worn', () => {
    const v4 = {
      version: 4,
      name: 'Cody',
      createdAt: 5,
      savedAt: 9,
      skills: { smithing: 4000 },
      bank: { bronze_sword: 1, bronze_shield: 1, bronze_arrows: 50 },
      coins: 12,
      mastery: { smith_bronze_sword: 300 },
      action: null,
      potion: { item: 'steady_draught', charges: 40 },
    };
    // Gear in the bank stays in the bank: a migration puts nothing on.
    expect(migrateGameState(v4)).toEqual({
      ...v4,
      version: GAME_STATE_VERSION,
      equipment: {},
      ...unfought(5),
      ...logged(['bronze_sword', 'bronze_shield', 'bronze_arrows', 'steady_draught']),
      coins: 120,
      ...boarded(),
    });
  });

  it('brings a version 5 save (S7b) up to date with no fight, no food and dice of its own', () => {
    const v5 = {
      version: 5,
      name: 'Cody',
      createdAt: 1_700_000_000_000,
      savedAt: 1_700_000_009_000,
      skills: { smithing: 4000 },
      bank: { cooked_shrimp: 20 },
      coins: 12,
      mastery: {},
      action: { id: 'cook_shrimp', progressMs: 10 },
      potion: null,
      look: { hair: 'long' },
      equipment: { main_hand: { item: 'bronze_sword', qty: 1 } },
    };
    // Gear stays worn and food stays in the bank: a migration feeds nobody.
    const v6 = migrateGameState(v5);
    expect(v6).toEqual({
      ...v5,
      version: GAME_STATE_VERSION,
      ...unfought(v5.createdAt),
      ...logged(['cooked_shrimp', 'bronze_sword']),
      coins: 120,
      ...boarded({ hair: 'long' }),
    });
    expect(Number.isInteger(v6!.rng) && v6!.rng >= 0 && v6!.rng < 2 ** 32).toBe(true);
    // Two characters made at different times roll different dice.
    expect(migrateGameState({ ...v5, createdAt: 1 })!.rng).not.toBe(v6!.rng);
  });

  it('brings a version 6 save (S8) up to date mid-fight, unrobbed and with no bounty', () => {
    const v6 = {
      ...newGame('Cody', 5),
      version: 6,
      bank: { hide: 3 },
      equipment: { main_hand: { item: 'bronze_sword', qty: 1 } },
      food: { item: 'cooked_shrimp', qty: 10 },
      fight: {
        monster: 'dock_rat',
        hp: 12,
        foeHp: 4,
        playerMs: 800,
        foeMs: 1200,
        kills: 3,
        coins: 6,
        loot: { hide: 3 },
        eaten: 0,
        arrows: 0,
      },
      bestiary: { dock_rat: { kills: 3, seen: ['hide'] } },
    } as Record<string, unknown>;
    for (const key of Object.keys({ ...unrobbed, ...logged([]), ...boarded() })) delete v6[key];
    v6.look = {};
    // The fight keeps its own hit points: health out of a fight is for after it.
    expect(migrateGameState(v6)).toEqual({
      ...v6,
      version: GAME_STATE_VERSION,
      ...unrobbed,
      ...logged(['hide', 'bronze_sword', 'cooked_shrimp']),
      ...boarded(),
    });
  });

  it('brings a version 7 save (S9) up to date with a log of everything it proves was held', () => {
    const v7 = {
      ...newGame('Cody', 5),
      version: 7,
      bank: { pine_logs: 4, hide: 2 },
      equipment: {
        main_hand: { item: 'iron_sword', qty: 1 },
        ammo: { item: 'bronze_arrows', qty: 40 },
      },
      food: { item: 'cooked_cod', qty: 3 },
      potion: { item: 'sage_tonic', charges: 20 },
      bestiary: {
        dock_rat: { kills: 9, seen: ['hide', 'raw_herring'] },
        smuggler: { kills: 2, seen: ['smuggled_tea'] },
      },
      marks: { steal_sailor: { picked: 5, caught: 2, seen: ['pearl', 'smuggled_tea'] } },
      bounty: { monster: 'dock_rat', count: 60, done: 9 },
      bountyPoints: 4,
      coins: 123,
    } as Record<string, unknown>;
    for (const key of Object.keys({ ...logged([]), ...boarded() })) delete v7[key];
    v7.look = { skin: 'tan' };
    // Sold or eaten long ago leaves no trace, so is not in it; everything shown
    // is, once. Prices went up tenfold, and the purse with them.
    expect(migrateGameState(structuredClone(v7))).toEqual({
      ...v7,
      version: GAME_STATE_VERSION,
      coins: 1230,
      ...logged([
        'pine_logs',
        'hide',
        'iron_sword',
        'bronze_arrows',
        'cooked_cod',
        'sage_tonic',
        'raw_herring',
        'smuggled_tea',
        'pearl',
      ]),
      ...boarded({ skin: 'tan' }),
    });
  });

  it('brings a version 8 save (S10 to wave 12) up to date: the board unread, the bounty held at its old pay, a bare chin', () => {
    const v8 = {
      ...newGame('Cody', 5),
      version: 8,
      look: { skin: 'tan', hair: 'long', hairColour: 'red' },
      bounty: { monster: 'marsh_troll', count: 18, done: 7 },
      bountyPoints: 40,
      stats: { bounties: 9, streak: 3, bestStreak: 5 },
      coins: 5000,
    } as Record<string, unknown>;
    for (const key of ['bountyBoard', 'lastBounty', 'autoBounty', 'run', 'seen']) delete v8[key];
    const v9 = migrateGameState(structuredClone(v8))!;
    expect(v9).toEqual({
      ...v8,
      version: GAME_STATE_VERSION,
      ...boarded({ skin: 'tan', hair: 'long', hairColour: 'red' }),
    });
    // The bounty held keeps no offered pay: it pays its monster's old row, as it was taken.
    expect(v9.bounty).toEqual({ monster: 'marsh_troll', count: 18, done: 7 });
  });

  it('brings a version 9 save (waves 13 to 15) up to date with nothing remembered, and all else as it was', () => {
    const v9 = {
      ...newGame('Cody', 5),
      version: 9,
      look: { skin: 'tan', beard: 'full' },
      dungeons: { tidepool_cave: { clears: 2, bestMs: 101_400 } },
      autoBounty: true,
      coins: 5000,
    } as Record<string, unknown>;
    delete v9.seen;
    delete v9.idleRun;
    expect(migrateGameState(structuredClone(v9))).toEqual({
      ...v9,
      version: GAME_STATE_VERSION,
      seen: [],
      idleRun: null,
    });
  });

  it('brings a version 10 save (wave 16) up to date with no dungeon run idle, and its dungeon records as they were', () => {
    const v10 = {
      ...newGame('Cody', 5),
      version: 10,
      dungeons: {
        tidepool_cave: { clears: 3, bestMs: 88_000 },
        brinebeards_grotto: { clears: 1 },
      },
      seen: ['town.pan'],
      fight: null,
    } as Record<string, unknown>;
    delete v10.idleRun;
    // Nothing older can say what a clear took, what it was cleared under or
    // which challenges it met: the records stand as they were, and gain none.
    expect(migrateGameState(structuredClone(v10))).toEqual({
      ...v10,
      version: GAME_STATE_VERSION,
      idleRun: null,
    });
  });

  it('brings a version 11 save (wave 19) up to date with a red cloak worn at the neck moved to the back', () => {
    const worn = {
      head: { item: 'salt_iron_helm', qty: 1 },
      neck: { item: 'red_cloak', qty: 1 },
      ammo: { item: 'iron_arrows', qty: 40 },
    };
    const v11 = { ...newGame('Cody', 5), version: 11, equipment: worn, bank: { gold_amulet: 1 } };
    const { neck, ...rest } = worn;
    expect(migrateGameState(structuredClone(v11))).toEqual({
      ...v11,
      version: GAME_STATE_VERSION,
      equipment: { ...rest, back: neck },
    });
    // Anything else at the neck stays there, and nothing is put on: the amulet stays banked.
    const amulet = { ...v11, equipment: { neck: { item: 'gold_amulet', qty: 1 } }, bank: {} };
    expect(migrateGameState(structuredClone(amulet))).toEqual({
      ...amulet,
      version: GAME_STATE_VERSION,
    });
    const bare = { ...v11, equipment: {} };
    expect(migrateGameState(structuredClone(bare))).toEqual({
      ...bare,
      version: GAME_STATE_VERSION,
    });
  });

  it('brings a version 12 save (the live game before the house) up to date, losing nothing', () => {
    const v12: Record<string, unknown> = {
      ...newGame('Cody', 5),
      version: 12,
      coins: 1234,
      skills: { woodcutting: 9000, cooking: 400 },
      bank: { pine_logs: 60, pearl: 3 },
      equipment: { back: { item: 'red_cloak', qty: 1 } },
      action: { id: 'chop_pine', progressMs: 120 },
      collection: ['pine_logs', 'pearl', 'red_cloak'],
      achievements: ['first_log'],
      dungeons: { tidepool_cave: { clears: 2, bestMs: 90_000 } },
    };
    delete v12.house;
    delete v12.tripPack;
    const moved = migrateGameState(structuredClone(v12));
    // Everything it held is as it was; the house is there, and empty.
    expect(moved).toEqual({
      ...v12,
      version: GAME_STATE_VERSION,
      house: { built: [], shown: {}, rested: 0 },
      tripPack: null,
    });
  });

  it('brings a version 13 save (the live game before packing) up to date in the middle of a trip', () => {
    const idleRun = {
      dungeon: 'tidepool_cave',
      clock: 5,
      utcOffset: -300,
      modifier: 'slack_tide',
      room: 1,
      walkMs: 0,
      hp: 17,
      playerMs: 1200,
      foes: [{ id: 'dock_rat', hp: 4, ms: 900 }],
      runs: 3,
      kills: 21,
      coins: 30,
      loot: { seashells: 4 },
      eaten: 2,
      arrows: 0,
    };
    const v13: Record<string, unknown> = {
      ...newGame('Cody', 5),
      version: 13,
      dungeons: { tidepool_cave: { clears: 14, idleRuns: 14, modifiers: ['slack_tide'] } },
      house: { built: ['hearth', 'trophy_wall'], shown: {}, rested: 40 },
      idleRun,
    };
    delete v13.tripPack;
    expect(migrateGameState(structuredClone(v13))).toEqual({
      ...v13,
      version: GAME_STATE_VERSION,
      tripPack: null,
      idleRun: { ...idleRun, packed: null, close: false },
    });
    const home = { ...v13, idleRun: null };
    expect(migrateGameState(structuredClone(home))).toEqual({
      ...home,
      version: GAME_STATE_VERSION,
      tripPack: null,
    });
    expect(GAME_STATE_VERSION).toBe(14);
  });

  it('walks every step in order and stamps the version as it goes', () => {
    const steps = {
      1: (state: Record<string, unknown>) => ({ ...state, coins: 0 }),
      2: (state: Record<string, unknown>) => ({ ...state, coins: (state.coins as number) + 10 }),
    };
    expect(migrateGameState({ version: 1, name: 'Cody' }, steps, 3)).toEqual({
      version: 3,
      name: 'Cody',
      coins: 10,
    });
  });

  it('refuses a save with a gap in its chain', () => {
    const steps = { 2: (state: Record<string, unknown>) => state };
    expect(migrateGameState({ version: 1 }, steps, 3)).toBeNull();
  });
});
