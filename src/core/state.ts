import type { Slot } from './content';
import type { RunSpoils } from './run';
import { seedFrom } from './rng';
import { levelForXp } from './xp';

/**
 * The whole saved game. Everything the rules know lives here and nothing here
 * knows how it is shown. A change of shape or meaning bumps
 * `GAME_STATE_VERSION` and adds a migration step.
 *
 * States are never changed in place: every rule returns a new one.
 */
export const GAME_STATE_VERSION = 14;

/** The character's house (S18, src/core/house.ts): what is built, what is on show, and rest. */
export interface House {
  /** FurnishingDef ids built, each once, in the order built. */
  built: string[];
  /** What stands in each place to show things, by SpotDef id: an item id, each shown once. */
  shown: Record<string, string>;
  /** Completions still to be done well rested, each paying more XP. A whole number. */
  rested: number;
}

export interface ActiveAction {
  /** An ActionDef id. */
  id: string;
  /** Time already put into the completion under way. */
  progressMs: number;
  /**
   * A theft only: milliseconds left of being stunned after getting caught,
   * during which nothing happens and `progressMs` is 0. Left out when not
   * stunned, never kept at 0.
   */
  stunMs?: number;
}

/** The potion last drunk, while it has charges left. */
export interface ActivePotion {
  /** The ItemDef id of the potion, whose `potion` says what it does. */
  item: string;
  /** Completions it has left to help with: a whole number, never zero. */
  charges: number;
}

/**
 * How the character looks, by the ids the art offers (`LOOK_CHOICES` in
 * `src/art/character.ts`). Core never knows the choices, so it never checks
 * them: a part left out, or one the art no longer offers, is drawn as the
 * art's first choice for it. A character made before looks is all left out.
 */
export interface Look {
  skin?: string;
  hair?: string;
  hairColour?: string;
  /** `'none'` for a bare chin, the art's own default; a character made before beards has it. */
  beard?: string;
}

/** What is in one equipment slot: one of a thing, or a whole stack of ammunition. */
export interface Worn {
  /** An ItemDef id whose `equip` names this slot. */
  item: string;
  /** Always 1, except ammunition, which is worn as a stack. Never zero. */
  qty: number;
}

/**
 * A fight under way: the character against one monster after another of a
 * kind, until told to stop, out of arrows, or dead. Everything the next
 * event depends on is here, so a fight carries on from a save exactly.
 */
export interface Fight {
  /** A MonsterDef id. */
  monster: string;
  /** The character's hit points: above zero, at most the Vitality maximum. */
  hp: number;
  /** The monster's hit points. Zero while the next one is on its way. */
  foeHp: number;
  /** Milliseconds until the character's next blow. */
  playerMs: number;
  /**
   * Milliseconds until the monster's next blow, or, while `foeHp` is zero,
   * until the next monster arrives.
   */
  foeMs: number;
  /** What this fight has come to so far, for the fight screen's tally. */
  kills: number;
  coins: number;
  /** Items dropped, by item id. */
  loot: Record<string, number>;
  /** Food eaten. */
  eaten: number;
  /** Arrows shot. */
  arrows: number;
}

/** What the character has learnt of one kind of monster. */
export interface MonsterRecord {
  kills: number;
  /** The item ids it has been seen to drop, in the order first seen. */
  seen: string[];
}

/** What the character knows of one mark (a theft's ActionDef), from robbing it. */
export interface MarkRecord {
  /** Successes. */
  picked: number;
  /** Times caught. */
  caught: number;
  /** The item ids it has been seen to give up, besides coins, in the order first seen. */
  seen: string[];
}

/** The bounty the character holds from the notice board. */
export interface Bounty {
  /** A MonsterDef id. */
  monster: string;
  /** Kills asked for. */
  count: number;
  /** Kills made since it was taken, never more than `count`. Equal: ready to hand in. */
  done: number;
  /**
   * Bounty points handing it in pays, fixed when it was offered. Left out
   * only on a bounty taken before offers carried points (save version 8),
   * which pays its monster's old row instead.
   */
  points?: number;
}

/** A notice on the board: a bounty on offer, to be taken as it stands. */
export interface BountyOffer {
  monster: string;
  count: number;
  points: number;
}

/**
 * A dungeon run under way, kept so a reload or a dropped page takes it up
 * again (design in docs/status/lane-a.md, "A run that survives a reload").
 * `data` is the scene's own snapshot, opaque to the rules and to the save:
 * `scene` is its version, and a snapshot the scene cannot read is settled
 * from `spoils`, which are in core's own shape, so nothing picked up is lost.
 */
export interface SavedRun {
  dungeon: string;
  scene: number;
  spoils: RunSpoils;
  data: unknown;
}

/**
 * Hit points out of a fight, when the character is hurt. They come back by
 * themselves with time (`rest` in src/core/combat.ts): `regenMs` is the time
 * already put towards the next one.
 */
export interface Health {
  /** Above zero and below the most the character can have. */
  hp: number;
  regenMs: number;
}

/** What the character has done in one dungeon. */
export interface DungeonRecord {
  /** Trips that came home (and, before dungeons were trips, runs played to the end). */
  clears: number;
  /** The quickest of those played by hand, in milliseconds: kept from old saves, as are the next three. */
  bestMs?: number;
  /** The least damage taken in a clear that reported it. */
  leastDamage?: number;
  /** The least eaten in a clear that reported it. */
  leastFood?: number;
  /** Its challenges done, each once, in the order done. */
  challenges?: string[];
  /** The modifiers it has been cleared under (ModifierDef ids), each once, in order. */
  modifiers?: string[];
  /** Trips finished there (src/core/idleRun.ts). */
  idleRuns?: number;
  /** Trips finished there that were close calls (`CLOSE_CALL`). */
  closeCalls?: number;
  /** Trips finished there with something packed. */
  packed?: number;
  /** Its trip goals met and paid for (TripGoalDef ids), each once, in the order met. */
  goals?: string[];
}

/** One foe of an idle run's room still standing: its row in the cast, its hit points, its wait. */
export interface IdleFoe {
  id: string;
  hp: number;
  /** Milliseconds until its next blow. */
  ms: number;
}

/**
 * A dungeon run over and over unattended (src/core/idleRun.ts), after it has
 * been cleared by hand: the third thing the character can be doing, beside an
 * action and a fight. Everything the next event depends on is here, so it
 * carries on from a save exactly.
 */
export interface IdleRun {
  /** A DungeonDef id, with `idle` rooms. */
  dungeon: string;
  /**
   * The calendar its runs read the day's modifier from: the epoch ms the
   * runs have been paid up to (moved on by `advance` with the time it
   * spends, and set to the app's clock when the runs start or the idle
   * clock starts again), and the phone's offset from UTC in minutes (local
   * minus UTC) when it was last set.
   */
  clock: number;
  utcOffset: number;
  /** The modifier of the run under way, fixed as it set out; null for none. */
  modifier: string | null;
  /** What the trip under way has with it (a PackDef id), used up as its first room was reached; or null. */
  packed: string | null;
  /** Whether the trip under way has been a close call (`CLOSE_CALL`). */
  close: boolean;
  /** The room under way, from 0, in `IdleDungeonDef.rooms`. */
  room: number;
  /** Milliseconds still to walk (or row) before the room's foes are met; 0 while fighting. */
  walkMs: number;
  /** The hero's hit points: above zero. */
  hp: number;
  /** Milliseconds until the hero's next blow, while fighting. */
  playerMs: number;
  /** The room's foes still standing, in the order they are struck; empty while walking. */
  foes: IdleFoe[];
  /** What these runs have come to since they were started, for the menus' tally. */
  runs: number;
  kills: number;
  coins: number;
  loot: Record<string, number>;
  eaten: number;
  arrows: number;
}

/**
 * Running counts of things the rest of the state does not keep, for
 * achievements to read. A count never begun reads as 0 and is left out.
 */
export type StatId =
  /** Bounties handed in. */
  | 'bounties'
  /** Bounties handed in since the last swap, and the most there have ever been. */
  | 'streak'
  | 'bestStreak'
  /** Potions drunk. */
  | 'potions'
  /** Things bought from the general store. */
  | 'bought';

export interface GameState {
  version: number;
  name: string;
  /** Epoch ms the character was made. */
  createdAt: number;
  /** Epoch ms of the last save: what offline progress (S3) measures from. */
  savedAt: number;
  /** Total XP by skill id. A skill never trained has no entry and reads as 0. */
  skills: Record<string, number>;
  /** How many of each item, by item id. Nothing is stored at zero. */
  bank: Record<string, number>;
  coins: number;
  /** Mastery XP by action id: practice at one particular thing. Unpractised reads as 0. */
  mastery: Record<string, number>;
  /**
   * The one thing the character is doing, or null when idle, fighting or
   * running a dungeon unattended. At most one of `action`, `fight` and
   * `idleRun` is ever set.
   */
  action: ActiveAction | null;
  /** The fight under way, or null. */
  fight: Fight | null;
  /** One potion at a time; null when none is working. */
  potion: ActivePotion | null;
  look: Look;
  /** What is worn, by slot. An empty slot has no entry. */
  equipment: Partial<Record<Slot, Worn>>;
  /** The food slot: a stack of one kind of cooked food, eaten in a fight. Null when empty. */
  food: Worn | null;
  /** Eat when hit points fall below this percentage of the most there can be. */
  eatAt: number;
  /** Where the dice have got to (src/core/rng.ts). A whole number from 0 to 2^32 - 1. */
  rng: number;
  /** What the character knows of each monster, by MonsterDef id. Never fought reads as nothing. */
  bestiary: Record<string, MonsterRecord>;
  /** What the character knows of each mark, by ActionDef id. Never robbed reads as nothing. */
  marks: Record<string, MarkRecord>;
  /** The bounty held, or null. One at a time. */
  bounty: Bounty | null;
  /** Earned by handing bounties in, spent in the bounty shop. */
  bountyPoints: number;
  /**
   * The notice board's offers, while no bounty is held: up to three, each a
   * different monster. Empty while one is held, and before the board is read.
   */
  bountyBoard: BountyOffer[];
  /** The monster of the bounty last handed in or given up, which the next board avoids. */
  lastBounty: string | null;
  /** Hand a bounty in and take the next by itself, the moment a fight finishes it. */
  autoBounty: boolean;
  /**
   * Hit points out of a fight while hurt; null when at full health. In a
   * fight the fight's own `hp` is the truth and this is always null.
   */
  health: Health | null;
  /**
   * Every item id the character has ever held (in the bank, worn, in the food
   * slot or drunk), in the order first found: the collection log.
   */
  collection: string[];
  /** The ids of the achievements earned, in the order they were earned. */
  achievements: string[];
  /** What the character has done in each dungeon, by dungeon id. Never cleared reads as nothing. */
  dungeons: Record<string, DungeonRecord>;
  stats: Partial<Record<StatId, number>>;
  /** The general store's lasting things bought (StoreEntry ids with a `perk`), in order bought. */
  perks: string[];
  /** A dungeon run under way, as the scene last handed it over; null when none is. */
  run: SavedRun | null;
  /**
   * A dungeon being run unattended, or null. At most one of `action`,
   * `fight` and `idleRun` is ever set.
   */
  idleRun: IdleRun | null;
  /** What the hero packs for each trip while there is any (a PackDef id), or null for nothing. */
  tripPack: string | null;
  /**
   * One-off things remembered for good (src/core/remembered.ts): short keys a
   * scene or menu chose, such as `'town.pan'`, each once, in the order first
   * remembered. Only ever added to.
   */
  seen: string[];
  house: House;
}

/** Eat below half health, unless the player says otherwise. */
export const DEFAULT_EAT_AT = 50;

export const NAME_MAX_LENGTH = 16;

/** A typed name as it will be stored: trimmed, inner runs of space collapsed. */
export function cleanName(raw: string): string {
  return raw.trim().replace(/\s+/g, ' ');
}

/** What is wrong with a name, in words for the player, or null if it will do. */
export function nameProblem(raw: string): string | null {
  const name = cleanName(raw);
  if (name.length === 0) {
    return 'Your character needs a name.';
  }
  if (name.length > NAME_MAX_LENGTH) {
    return `Names can be up to ${NAME_MAX_LENGTH} characters.`;
  }
  return null;
}

export function newGame(name: string, now: number, look: Look = {}): GameState {
  return {
    version: GAME_STATE_VERSION,
    name: cleanName(name),
    createdAt: now,
    savedAt: now,
    skills: {},
    bank: {},
    coins: 0,
    mastery: {},
    action: null,
    potion: null,
    look,
    equipment: {},
    fight: null,
    food: null,
    eatAt: DEFAULT_EAT_AT,
    rng: seedFrom(now),
    bestiary: {},
    marks: {},
    bounty: null,
    bountyPoints: 0,
    bountyBoard: [],
    lastBounty: null,
    autoBounty: false,
    health: null,
    collection: [],
    achievements: [],
    dungeons: {},
    stats: {},
    perks: [],
    run: null,
    idleRun: null,
    tripPack: null,
    seen: [],
    house: { built: [], shown: {}, rested: 0 },
  };
}

export function stat(state: GameState, id: StatId): number {
  return state.stats[id] ?? 0;
}

export function skillXp(state: GameState, skill: string): number {
  return state.skills[skill] ?? 0;
}

export function skillLevel(state: GameState, skill: string): number {
  return levelForXp(skillXp(state, skill));
}

export function bankCount(state: GameState, item: string): number {
  return state.bank[item] ?? 0;
}

export function masteryXp(state: GameState, action: string): number {
  return state.mastery[action] ?? 0;
}

/** Mastery runs 1-99 on the same curve as skills. */
export function masteryLevel(state: GameState, action: string): number {
  return levelForXp(masteryXp(state, action));
}
