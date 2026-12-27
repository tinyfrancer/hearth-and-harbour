import type { StatId } from './state';

/**
 * The shape of the game's tables. Core defines the shapes and the rules that
 * read them; `src/data/` fills them in. Rules take the tables as an argument,
 * so core imports nothing and tests can run on tables of their own.
 */
export interface SkillDef {
  id: string;
  name: string;
  /** The doing word for an action of this skill: "Chopping". */
  verb: string;
  /** The heading the Skills tab lists it under: "Gathering". Groups appear in table order. */
  group: string;
  /**
   * What the hero is drawn doing while an action of this skill runs (or, for
   * a combat skill, while fighting in its style): an id of the art's loops of
   * the hero at work. Named here, in the tables, so the menus never guess it
   * from a skill's name. Left out, the hero stands and breathes.
   */
  activity?: string;
}

export interface ItemDef {
  id: string;
  name: string;
  description: string;
  /** Coins for selling one. */
  value: number;
  /** What drinking one does, for an item that is a potion. */
  potion?: PotionDef;
  /** Where it is worn and what it gives, for an item that can be worn or wielded. */
  equip?: EquipDef;
  /** Hit points one restores, for something that can go in the food slot and be eaten. */
  heals?: number;
}

/**
 * Where the character wears things, in order. Wave 20 added `back`, the
 * ninth, for a cloak: until then the red cloak was worn at the neck, so a
 * knight chose his cloak or an amulet (save version 12 moves it).
 */
export const SLOTS = [
  'head',
  'body',
  'legs',
  'main_hand',
  'off_hand',
  'neck',
  'back',
  'wrist',
  'ammo',
] as const;
export type Slot = (typeof SLOTS)[number];

/** How the character fights: decided by the weapon in the main hand, and melee without one. */
export type CombatStyle = 'melee' | 'ranged';

/**
 * What wearing an item does. The numbers are the three totals combat reads,
 * and each defaults to nothing. With a `style`, an item's attack and strength
 * count only while the character fights that way: a bow's and an arrow's are
 * ranged attack and ranged strength, a sword's are melee. Armour always counts.
 */
export interface EquipDef {
  slot: Slot;
  /** Held in both hands: wielding it empties the off hand. Only for the main hand. */
  twoHanded?: boolean;
  /** For a weapon, how it fights; for anything else, the style its numbers belong to. */
  style?: CombatStyle;
  attack?: number;
  strength?: number;
  armour?: number;
  /**
   * The level needed to put it on. Checked only when it is put on: whatever
   * a character already wears stays worn.
   */
  requires?: { skill: string; level: number };
}

/**
 * What a potion does to each completion it lasts for. Every kind is a whole
 * number per completion, so there is never a fraction left over for time cut
 * up differently to round another way.
 */
export type PotionEffect =
  /** This much more skill XP per completion, in percent, rounded once per completion. */
  | { kind: 'xp'; percent: number }
  /** Completions this much quicker, in percent, rounded to whole milliseconds. */
  | { kind: 'speed'; percent: number }
  /** A completion's items over again on the completion that uses every Nth charge. */
  | { kind: 'extra'; every: number };

/**
 * A potion lasts a number of completions, not a length of time: drinking one
 * gives `charges`, each completion of an action it helps uses one, and it ends
 * on the completion that uses the last. Counted that way it changes only on a
 * completion, as `advance` needs, so an hour away spends exactly what an hour
 * of play would.
 */
export interface PotionDef {
  charges: number;
  /** The skills whose actions it helps, by skill id. */
  skills: readonly string[];
  effect: PotionEffect;
}

/** One repeatable thing to do: the row format every idle skill is written in. */
export interface ActionDef {
  id: string;
  skill: string;
  name: string;
  /** Skill level needed to start it. */
  level: number;
  /**
   * The tier of content it belongs to (S22): left out, tier 1. A row of a
   * later tier is shown but closed until that tier opens (src/core/tiers.ts).
   */
  tier?: number;
  /** How long one completion takes. */
  durationMs: number;
  /** Skill XP per completion. */
  xp: number;
  /**
   * What each completion takes from the bank. An action that cannot pay for
   * its next completion stops, live or away.
   */
  uses?: readonly { item: string; qty: number }[];
  /** What each completion puts in the bank. */
  gives: readonly { item: string; qty: number }[];
  /**
   * The heading it is listed under on a skill page with many actions
   * ("Bronze"). Groups appear in table order.
   */
  group?: string;
  /**
   * For a theft: an attempt on a mark, which works by chance instead of
   * always (src/core/thieving.ts). Its `gives` is empty, its `xp` is paid for
   * a success only, and mastery of the mark makes success likelier instead
   * of making attempts quicker. Potions do not help it.
   */
  steal?: StealDef;
}

/**
 * A mark: someone (or something) to rob. An attempt takes the action's
 * `durationMs`; it succeeds with a chance set by the thief's rating against
 * `difficulty`, and pays coins and maybe something from `loot`. Failure is
 * being caught: a stun of `stunMs` in which nothing happens, and no other cost.
 */
export interface StealDef {
  description: string;
  difficulty: number;
  stunMs: number;
  /** Coins every success pays, from the first number to the second. */
  coins: readonly [number, number];
  /** What a success may also bring: each rolled on its own, one chance in `oneIn`. */
  loot: readonly (DropDef & { oneIn: number })[];
}

/** Somewhere to fight, holding the monsters whose `area` names it. Listed in table order. */
export interface AreaDef {
  id: string;
  name: string;
  description: string;
  /**
   * The tier of content it belongs to (S22): left out, tier 1. A row of a
   * later tier is shown but closed until that tier opens (src/core/tiers.ts).
   */
  tier?: number;
}

/** Something a monster leaves behind: between `min` and `max` of an item, each equally likely. */
export interface DropDef {
  item: string;
  min: number;
  max: number;
}

/**
 * A monster, as numbers on the same scale as the character's (src/core/combat.ts):
 * `attack` against the character's defence rating, `defence` against the
 * character's attack rating, and blows of 1 to `maxHit` every `speedMs`.
 */
export interface MonsterDef {
  id: string;
  name: string;
  description: string;
  /** The AreaDef it is found in. */
  area: string;
  /** Its combat level, to show beside it: roughly the level a character should be to take it on. */
  level: number;
  hp: number;
  attack: number;
  defence: number;
  maxHit: number;
  speedMs: number;
  /** Coins every kill drops, from the first number to the second. */
  coins: readonly [number, number];
  /** What every kill drops. */
  always: readonly DropDef[];
  /** What a kill may drop: each rolled on its own, one chance in `oneIn`. */
  rare: readonly (DropDef & { oneIn: number })[];
  /**
   * What the notice board asks for this monster (src/core/bounty.ts): between
   * the two numbers of kills, and the bounty points it pays. A monster
   * without one is never posted.
   */
  bounty?: BountyDef;
  /** Only to be fought while the bounty held names it. */
  bountyOnly?: boolean;
  /**
   * How much XP fighting it pays, in percent of the usual (100 if left out):
   * every blow's XP to the attacking skill, Defence and Vitality, rounded
   * once a blow (`foeXp`, src/core/combat.ts). Damage per second grows only
   * with the level while the curve grows faster, so a later tier's monsters
   * pay more for each point, as its actions pay more XP each.
   */
  xpPercent?: number;
  /**
   * The tier of content it belongs to (S22): left out, tier 1. A row of a
   * later tier is shown but closed until that tier opens (src/core/tiers.ts).
   */
  tier?: number;
}

export interface BountyDef {
  kills: readonly [number, number];
  points: number;
}

/** Something the bounty shop sells for points: `qty` of an item at a time. */
export interface ShopEntry {
  id: string;
  item: string;
  qty: number;
  /** Bounty points. */
  cost: number;
  /** Sold only to a character who holds none, in the bank or worn. */
  once?: boolean;
  /**
   * The tier of content it belongs to (S22): left out, tier 1. A row of a
   * later tier is shown but closed until that tier opens (src/core/tiers.ts).
   */
  tier?: number;
}

/**
 * Something the general store sells for coins: either `qty` of an item at a
 * time, or a lasting `perk` that is bought once and kept.
 */
export type StoreEntry = {
  id: string;
  price: number;
  /** Its tier (S22): sold only once that tier is open. Left out, tier 1. */
  tier?: number;
} & (
  | {
      item: string;
      qty: number;
      /** Sold only to a character who holds none, in the bank or worn. */
      once?: boolean;
      perk?: undefined;
    }
  | { perk: PerkDef; item?: undefined; qty?: undefined; once?: undefined }
);

/**
 * The screens that show the lasting things owned that change them, by name:
 * the potion panel and a potion's card in the bank are `potions`. A new place
 * is a screen calling `perksFor` (src/core/store.ts) with its name.
 */
export type PerkPlace = 'potions';

/** A lasting thing from the store: no item, just a difference the rules make from then on. */
export interface PerkDef {
  name: string;
  /** What it is, in a line of flavour. */
  description: string;
  /**
   * What owning it does, plainly and in numbers, for the store and for every
   * place it shows: "Every potion you drink helps 50% more actions".
   */
  effect: string;
  /** Where it is shown once owned, beside what it changes. */
  shows: readonly PerkPlace[];
  /** Every potion drunk gives this many percent more charges, rounded down. */
  potionCharges?: number;
}

/**
 * A dungeon: somewhere the boat takes the hero on trips (src/core/idleRun.ts),
 * its clears kept in the save, and its loot listed in the collection log.
 */
export interface DungeonDef {
  id: string;
  /** Its name. Never shown while it is `comingSoon`. */
  name: string;
  /** What it is, in a line, for the harbour chart and the menus. */
  description: string;
  /** Its place on the harbour chart and in the menus' lists, from the first (1). */
  order: number;
  /** The combat level it is meant for (src/core/bounty.ts `combatLevel`): advice, never a gate. */
  recommended: number;
  /** What has to be done before the boat will take you there. */
  unlock: DungeonUnlock;
  /**
   * What unlocks it, in a line for the player: "Clear the Tidepool Cave."
   * Shown beside a locked landing; for one open from the start, says so.
   */
  unlockText: string;
  /**
   * A landing on the chart with nothing there yet: shown as a silhouette with
   * what will unlock it, its name and everything else kept back. It is never
   * open, its clears never count, and it has no loot or cast.
   */
  comingSoon?: boolean;
  /**
   * Paid into the bank once, by the first trip home from it, on top of
   * whatever that trip found.
   */
  firstClear?: readonly { item: string; qty: number }[];
  /** Item ids it can give up, in the order the collection log lists them. */
  loot: readonly string[];
  /**
   * Who is fought in it, in the order they are listed, with their
   * numbers. Their kills are kept like any monster's, and the bestiary shows
   * their level and drops; no bounty is posted on them.
   *
   * A row may share its id with a table monster (the cave's dock rats): it is
   * the same creature, met somewhere else. Its numbers here are how it fights
   * in this dungeon only; its kills, drops seen and bounty count go to the one
   * bestiary entry under that id, and the tables' row is the one the bestiary
   * shows (`foeRow`). Its drops should be among the table row's, so what it is
   * seen to drop is kept.
   */
  cast?: readonly DungeonFoe[];
  /**
   * The modifiers its days are drawn from (`DUNGEON_MODIFIERS` ids), each in
   * turn in an order that is shuffled afresh each time round
   * (`dailyModifier`, src/core/progress.ts). Left out or empty, it has none.
   */
  modifiers?: readonly string[];
  /** What there is to aim for there, trip after trip (src/core/tripGoals.ts), in the order shown. */
  goals?: readonly TripGoalDef[];
  /** What a trip home brings besides, when something packed for it gathers (src/core/packing.ts). */
  gather?: Readonly<Partial<Record<GatherKind, { item: string; min: number; max: number }>>>;
  /**
   * The tier of idle content its first clear opens (`tierUnlocked`), and what
   * that tier will bring, in a line for the menus while it has not come yet.
   */
  opens?: { tier: number; brings: string };
  /**
   * What a trip there is (src/core/idleRun.ts). Left out, the hero cannot be
   * sent.
   */
  idle?: IdleDungeonDef;
}

/**
 * A trip to a dungeon: its rooms in order (who is met together, from the
 * dungeon's own `cast`, and the walk to them), and the row home and back
 * between trips.
 */
export interface IdleDungeonDef {
  rooms: readonly IdleRoomDef[];
  /** Rowing home and back between runs, in milliseconds. The hero heals meanwhile. */
  tripMs: number;
}

export interface IdleRoomDef {
  /** Which picture of the dungeon it is met in (`ink/trips`), as a trip's card shows it. */
  look?: string;
  /** Cast ids, met together, struck in this order. */
  foes: readonly string[];
  /** Walking to them from where the last room was cleared (or from the boat), in milliseconds. */
  walkMs: number;
}

/**
 * What a day's modifier does, as a closed set of plain numbers. Each is a
 * multiplier; left out, it is 1. Every modifier is kind: easier, or more
 * found, never harder.
 * - `foeSpeed`: foes strike this many times as often (every wait divided by it), rounded.
 * - `loot`: the regular drops (what a foe drops on every kill) count this many times over, rounded.
 * - `coins`: every purse counts this many times over, rounded.
 */
export interface ModifierEffects {
  foeSpeed?: number;
  loot?: number;
  coins?: number;
}

/** What a trip can gather on the way, given the thing to do it with. */
export type GatherKind = 'fish' | 'herbs';

/**
 * Something worth packing for a trip (src/core/packing.ts): so many of an item, used up on each
 * trip that sets out with it, and what it changes about what comes home. Multipliers, 1 for no
 * change; a new kind of effect is code, a new thing to pack is a row.
 */
export interface PackDef {
  /** The ItemDef id packed, and the row's own id. */
  id: string;
  /** How many a trip uses. */
  qty: number;
  /** What it is for, in a line. */
  text: string;
  /** How much of the usual drops comes home. */
  loot?: number;
  /** How often the rare drops turn up. */
  rare?: number;
  /** What is gathered there on the way home (`DungeonDef.gather`). */
  gather?: GatherKind;
}

/** What a trip goal counts at its dungeon, and how many it asks for. */
export type TripGoalRule =
  /** Trips home. */
  | { kind: 'trips'; count: number }
  /** Different things found on those met there; every one there is, if `count` is left out. */
  | { kind: 'finds'; count?: number }
  /** Trips home on which the hero was down to a tenth of their hit points, or less. */
  | { kind: 'closeCalls'; count: number }
  /** Trips home with something packed. */
  | { kind: 'packed'; count: number };

/** Something to aim for at a dungeon, met once and paid once. */
export interface TripGoalDef {
  /** Stable: saves keep it. */
  id: string;
  name: string;
  /** What to do, plainly. */
  text: string;
  rule: TripGoalRule;
  reward: { coins: number; bountyPoints: number };
}

export interface ModifierDef {
  id: string;
  name: string;
  /** A line of flavour; the plain effect is worded from `effects` (`effectWords`). */
  text: string;
  effects: ModifierEffects;
}

/**
 * What opens a dungeon: nothing (open from the start), a combat level, or a
 * first clear of another dungeon.
 */
export type DungeonUnlock =
  { kind: 'none' } | { kind: 'combat'; level: number } | { kind: 'cleared'; dungeon: string };

/** One of several things, or none: rolled once a kill, one chance in `oneIn` that it is any. */
export interface PickDrop {
  readonly items: readonly string[];
  readonly oneIn: number;
}

/**
 * One of a dungeon's cast: a monster's row in the tables' own shape (so the
 * combat formulas work on it unchanged), less what only the idle game uses
 * (an area, a bounty), plus a drop that is one thing or another.
 */
export interface DungeonFoe extends Omit<MonsterDef, 'area' | 'bounty' | 'bountyOnly'> {
  readonly pick?: PickDrop;
}

/**
 * Something to have done. Earned the moment the state shows it (src/core/
 * achievements.ts), live or on return, and kept for good.
 */
export interface AchievementDef {
  id: string;
  name: string;
  /** What it asks, in a line. A hidden one shows it only once earned. */
  text: string;
  hidden?: boolean;
  rule: AchievementRule;
}

/** What an achievement asks of the state, read the same way every time. */
export type AchievementRule =
  /**
   * A skill at a level: the one named, or any of a group's, or any at all;
   * with `all`, every one of them.
   */
  | { kind: 'level'; level: number; skill?: string; group?: string; all?: boolean }
  /** Levels of every skill in the tables, added up. */
  | { kind: 'total'; level: number }
  /** Mastery of any one action at a level. */
  | { kind: 'mastery'; level: number }
  /**
   * `count` of these items in the collection log (all of them if left out):
   * for owning a thing, however it came. A skill's own firsts are `made`.
   */
  | { kind: 'found'; items: readonly string[]; count?: number }
  /**
   * Done, by the character's own hand, an action that gives one of these
   * items: read from mastery, which only doing an action earns, so a sand
   * crab's shells or a fish bought from the store do not count as foraging
   * or cooking. A theft is never one (its loot is chance, not what it gives).
   */
  | { kind: 'made'; items: readonly string[] }
  /** So many different things in the collection log, of those the tables hold. */
  | { kind: 'collected'; count: number }
  /** Kills of a monster, or of any monster at all, in the bestiary. */
  | { kind: 'kills'; count: number; monster?: string }
  /** Every one of these worn at once. */
  | { kind: 'worn'; items: readonly string[] }
  /** Clears of a dungeon: trips home from it. */
  | { kind: 'cleared'; dungeon: string; count?: number }
  /**
   * A dungeon cleared under so many of its modifiers, each counted
   * once (every one it draws from, if `count` is left out).
   */
  | { kind: 'underModifiers'; dungeon: string; count?: number }
  /**
   * Something that can no longer be done (dungeons were played by hand once):
   * never met now, kept by whoever earned it, and not listed for anyone else.
   */
  | { kind: 'past' }
  /** Every trip goal of a dungeon met, or of every dungeon that has any. */
  | { kind: 'goals'; dungeon?: string }
  /** Trips finished, to one dungeon or to all of them together. */
  | { kind: 'idleRuns'; count: number; dungeon?: string }
  /** Coins in hand at once. */
  | { kind: 'coins'; amount: number }
  /** Pockets picked, or times caught, at all marks together. */
  | { kind: 'thefts'; count: number; caught?: boolean }
  /** One of the running counts (`GameState.stats`) at least this high. */
  | { kind: 'stat'; stat: StatId; count: number }
  /** The house (S18): this furnishing built, or so many of any (all of them if both are left out). */
  | { kind: 'furnished'; id?: string; count?: number }
  /** The house at least this comfortable (`comfortOf`, src/core/house.ts). */
  | { kind: 'comfort'; amount: number };

/* ----- The house (S18) ----- */

/** The rooms of the house, from the roof down. The hall is there from the start. */
export const ROOMS = ['loft', 'hall', 'cellar'] as const;
export type RoomId = (typeof ROOMS)[number];

/**
 * What a place to show things takes: something worn in one of these slots, or
 * anything at all (`'any'`). A closed set, read by `mayShow` (src/core/house.ts).
 */
export type SpotTakes = readonly Slot[] | 'any';

/** One place in the house to put something you have found. */
export interface SpotDef {
  /** `<furnishing>.<slug>`: kept in the save, so never changed. */
  id: string;
  /** What the place is called, for its picker and a screen reader: "Head". */
  name: string;
  takes: SpotTakes;
}

/**
 * What a furnishing does beyond comfort, as a closed set:
 * - `speed`: actions of these skills quicker, in percent, added to a potion's.
 * - `rest`: rest banked for this many hours away, in place of the usual
 *   (`REST_HOURS`); the longest built counts.
 * - `restXp`: rested XP this many percent higher, on top of `REST_XP`.
 */
export type HouseEffect =
  | { kind: 'speed'; skills: readonly string[]; percent: number }
  | { kind: 'rest'; hours: number }
  | { kind: 'restXp'; percent: number };

/** Something to build in the house, once, for coins and things from the bank. */
export interface FurnishingDef {
  id: string;
  name: string;
  /** A line of flavour. */
  description: string;
  room: RoomId;
  /** What building it takes. */
  coins: number;
  uses: readonly { item: string; qty: number }[];
  /** Furnishings that have to be built first (a bed wants a loft). */
  needs?: readonly string[];
  /** The tier it belongs to: left out, tier 1. */
  tier?: number;
  /** How much cosier it makes the house by itself. */
  comfort: number;
  effect?: HouseEffect;
  /** Places it gives to show things found. */
  spots?: readonly SpotDef[];
  /** Hangs the trophies of dungeons cleared (`Content.trophies`). */
  trophies?: true;
  /** Shows a star for each achievement earned. */
  stars?: true;
}

/** What hangs on the wall once a dungeon has been cleared, and what joins it for going back. */
export interface TrophyDef {
  /** The DungeonDef id it comes from. */
  id: string;
  name: string;
  description: string;
  /** What is added to its plaque, each after so many trips home, fewest first. */
  more?: readonly { trips: number; name: string; description: string }[];
}

/** Something left in the bottom of the boat, found once so many trips have come home (src/core/boat.ts). */
export interface BoatFind {
  readonly item: string;
  readonly trips: number;
}

export interface Content {
  skills: Readonly<Record<string, SkillDef>>;
  items: Readonly<Record<string, ItemDef>>;
  actions: Readonly<Record<string, ActionDef>>;
  /** Where to fight. Tables made for a test of something else may leave it out. */
  areas?: Readonly<Record<string, AreaDef>>;
  /** Who to fight there. Tables made for a test of something else may leave it out. */
  monsters?: Readonly<Record<string, MonsterDef>>;
  /** What bounty points buy, in the order the shop lists it. */
  shop?: Readonly<Record<string, ShopEntry>>;
  /** What the general store sells for coins, in the order it lists it. */
  store?: Readonly<Record<string, StoreEntry>>;
  /** The dungeons scenes run, as far as the rules need them. */
  dungeons?: Readonly<Record<string, DungeonDef>>;
  /** What a day can do to a dungeon (`DungeonDef.modifiers` names which a dungeon draws). */
  modifiers?: Readonly<Record<string, ModifierDef>>;
  /** What can be packed for a trip, by item id, in the order it is offered. */
  packs?: Readonly<Record<string, PackDef>>;
  /** What turns up in the bottom of the boat, in order. */
  boat?: readonly BoatFind[];
  /** Things to have done, in the order the page lists them. */
  achievements?: Readonly<Record<string, AchievementDef>>;
  /** What can be built in the house, in the order it lists them. */
  house?: Readonly<Record<string, FurnishingDef>>;
  /** What a dungeon's trips hang on the house's wall, by dungeon id. */
  trophies?: Readonly<Record<string, TrophyDef>>;
}
