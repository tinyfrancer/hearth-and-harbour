import type { ActionDef, Content, FurnishingDef, SpotDef, TrophyDef } from './content';
import { bankCount, type GameState } from './state';
import { tierLock, tierOf } from './tiers';

/**
 * The house (S18): somewhere to put it all. Each rule in a sentence:
 * - A furnishing is built once, for coins and things from the bank, and kept
 *   for good; some want another built first, and some a tier opened.
 * - A place to show things (`SpotDef`) takes any item of its kind the
 *   character has ever held (the collection log). Showing a thing uses
 *   nothing up and takes nothing from the bank, and each stands in one place.
 * - Comfort is one number: what is built, what is on show (a find counts
 *   double), the trophies hung and the stars earned. It is worked out from the
 *   save and never kept in it.
 * - Time away banks rest, so many completions for each hour by comfort, up to
 *   a cap; each completion of an action done rested pays more XP. Thefts and
 *   fights are not helped, as potions do not help them.
 *
 * Rest is banked by `restUp`, once, when the player comes back, beside
 * `catchUp` and never inside `advance`: `advance` only spends it, a
 * completion at a time, so time cut up differently still comes out the same.
 */

/** Hours away that bank rest, until something better to sleep in is built. */
export const REST_HOURS = 8;
/** How much more XP a rested completion pays, in percent, before anything adds to it. */
export const REST_XP = 50;
/** Completions an hour away banks in a house with a hearth and nothing else to say for it. */
export const REST_BASE = 20;
/** Points of comfort to one completion more an hour. */
export const COMFORT_PER_REST = 1;
/** What a trophy on the wall is worth in comfort. */
export const TROPHY_COMFORT = 3;
/** What each thing added to a trophy, for going back, is worth on top. */
export const EXTRA_COMFORT = 2;
/** Achievements to a point of comfort, once there is somewhere to pin their stars. */
export const STARS_PER_COMFORT = 5;
const HOUR_MS = 60 * 60 * 1000;
/** The furnishing nobody rests without. */
export const HEARTH = 'hearth';

export type HouseResult = { ok: true; state: GameState } | { ok: false; reason: string };

const own = <T>(table: Readonly<Record<string, T>> | undefined, id: string): T | undefined =>
  table && Object.hasOwn(table, id) ? table[id] : undefined;

/** A furnishing's row, or undefined for an id the tables do not hold. */
export const furnishingDef = (content: Content, id: string): FurnishingDef | undefined =>
  own(content.house, id);

export const isBuilt = (state: GameState, id: string): boolean => state.house.built.includes(id);

/** Every furnishing built that the tables still hold, in table order. */
export function builtDefs(state: GameState, content: Content): FurnishingDef[] {
  if (state.house.built.length === 0) return [];
  return Object.values(content.house ?? {}).filter((def) => isBuilt(state, def.id));
}

/** "150,000", as the store writes its prices. */
const grouped = (amount: number): string => Math.floor(amount).toLocaleString('en-GB');

/**
 * Why a furnishing cannot even be started on yet, whatever is in the bank: its
 * tier is closed, or something else has to be built first. Null when only its
 * price is left to find.
 */
export function furnishingLock(
  state: GameState,
  def: FurnishingDef,
  content: Content,
): string | null {
  const locked = tierLock(state, tierOf(def), content);
  if (locked) return locked;
  const first = (def.needs ?? []).find((id) => !isBuilt(state, id));
  return first ? `Needs this first: ${furnishingDef(content, first)?.name ?? first}.` : null;
}

/** What a furnishing's price is short of, coins included (`item` null), in the order it is listed. */
export function shortOf(
  state: GameState,
  def: FurnishingDef,
): { item: string | null; need: number; have: number }[] {
  return [
    { item: null as string | null, need: def.coins, have: state.coins },
    ...def.uses.map(({ item, qty }) => ({ item, need: qty, have: bankCount(state, item) })),
  ].filter(({ need, have }) => have < need);
}

/** Why a furnishing cannot be built now, or null if it can. */
export function buildProblem(
  state: GameState,
  def: FurnishingDef,
  content: Content,
): string | null {
  if (isBuilt(state, def.id)) return 'Built already.';
  const locked = furnishingLock(state, def, content);
  if (locked) return locked;
  const short = shortOf(state, def)[0];
  if (!short) return null;
  const what = short.item === null ? 'coins' : (content.items[short.item]?.name ?? short.item);
  return `Needs ${grouped(short.need)} ${what}; you have ${grouped(short.have)}.`;
}

/** Build a furnishing: its price out of the purse and the bank, and it is there for good. */
export function build(state: GameState, id: string, content: Content): HouseResult {
  const def = furnishingDef(content, id);
  if (!def) return { ok: false, reason: 'There is no such thing to build.' };
  const problem = buildProblem(state, def, content);
  if (problem) return { ok: false, reason: problem };
  const bank = { ...state.bank };
  for (const { item, qty } of def.uses) {
    const left = (bank[item] ?? 0) - qty;
    if (left > 0) bank[item] = left;
    else delete bank[item];
  }
  const next = {
    ...state,
    coins: state.coins - def.coins,
    bank,
    house: { ...state.house, built: [...state.house.built, id] },
  };
  // The first fire lit is sat by for an hour, so what rest does is felt at once.
  return { ok: true, state: id === HEARTH ? restUp(next, HOUR_MS, content) : next };
}

/* ----- Showing things ----- */

/** Every place to show things in what is built, in table order. */
export function spotsIn(state: GameState, content: Content): SpotDef[] {
  return builtDefs(state, content).flatMap((def) => def.spots ?? []);
}

/** Whether a place takes an item, by the tables alone (not whether it has been found). */
export function takes(spot: SpotDef, itemId: string, content: Content): boolean {
  const item = own(content.items, itemId);
  if (!item) return false;
  return spot.takes === 'any' || (!!item.equip && spot.takes.includes(item.equip.slot));
}

/** The items found that could stand in a place, in table order. */
export function mayShow(state: GameState, spot: SpotDef, content: Content): string[] {
  const found = new Set(state.collection);
  return Object.keys(content.items).filter((id) => found.has(id) && takes(spot, id, content));
}

/** The place an item stands in now, or null. */
export function shownAt(state: GameState, itemId: string): string | null {
  return Object.entries(state.house.shown).find(([, item]) => item === itemId)?.[0] ?? null;
}

/**
 * Put something found in a place (or, with null, clear it). It moves there if
 * it stood somewhere else, and whatever stood there before goes back in its box.
 */
export function show(
  state: GameState,
  spotId: string,
  itemId: string | null,
  content: Content,
): HouseResult {
  const spot = spotsIn(state, content).find(({ id }) => id === spotId);
  if (!spot) return { ok: false, reason: 'There is nowhere like that to put it.' };
  const shown = { ...state.house.shown };
  if (itemId === null) {
    delete shown[spotId];
  } else {
    if (!takes(spot, itemId, content)) return { ok: false, reason: 'That does not go there.' };
    if (!state.collection.includes(itemId)) {
      return { ok: false, reason: 'You have not found one of those yet.' };
    }
    const was = shownAt(state, itemId);
    if (was) delete shown[was];
    shown[spotId] = itemId;
  }
  return { ok: true, state: { ...state, house: { ...state.house, shown } } };
}

/**
 * Dress a furnishing's places in what the character wears now: each place
 * for a slot takes what is in that slot, and one whose slot is empty is
 * cleared. For the armour stand, in one tap.
 */
export function dressAsWorn(state: GameState, furnishingId: string, content: Content): HouseResult {
  const def = isBuilt(state, furnishingId) ? furnishingDef(content, furnishingId) : undefined;
  const spots = def?.spots ?? [];
  if (spots.length === 0) return { ok: false, reason: 'There is nothing there to dress.' };
  let next = state;
  for (const spot of spots) {
    const slot = spot.takes === 'any' ? undefined : spot.takes[0];
    const item = slot ? (state.equipment[slot]?.item ?? null) : null;
    const result = show(next, spot.id, item, content);
    if (!result.ok) return result;
    next = result.state;
  }
  return { ok: true, state: next };
}

const finds = new WeakMap<Content, ReadonlySet<string>>();

/**
 * The items that are finds: got only by luck or by hunting, never simply
 * made, gathered, bought for coins at will or dropped by every kill. A rare
 * drop, a dungeon's treasure, something from the bounty shop. Worth more on
 * show. Read from the tables, once.
 */
export function findIds(content: Content): ReadonlySet<string> {
  const known = finds.get(content);
  if (known) return known;
  const common = new Set<string>();
  for (const action of Object.values(content.actions)) {
    for (const { item } of action.gives) common.add(item);
  }
  for (const entry of Object.values(content.store ?? {})) {
    if (entry.item && !entry.once) common.add(entry.item);
  }
  const foes = [
    ...Object.values(content.monsters ?? {}),
    ...Object.values(content.dungeons ?? {}).flatMap((dungeon) => dungeon.cast ?? []),
  ];
  for (const foe of foes) for (const { item } of foe.always) common.add(item);
  const set = new Set(Object.keys(content.items).filter((id) => !common.has(id)));
  finds.set(content, set);
  return set;
}

/** What one thing on show is worth in comfort: a find is worth two of anything else. */
export const showComfort = (itemId: string, content: Content): number =>
  findIds(content).has(itemId) ? 2 : 1;

/* ----- Trophies, stars and comfort ----- */

/** How many additions to its trophy a dungeon's trips have earned (`TrophyDef.more`). */
export const trophyExtras = (state: GameState, trophy: TrophyDef): number =>
  (trophy.more ?? []).filter(({ trips }) => (state.dungeons[trophy.id]?.clears ?? 0) >= trips)
    .length;

/** What going back earned for the wall between two states: each addition's name, in table order. */
export function trophyNews(before: GameState, after: GameState, content: Content): string[] {
  return Object.values(content.trophies ?? {}).flatMap((trophy) =>
    (trophy.more ?? [])
      .slice(trophyExtras(before, trophy), trophyExtras(after, trophy))
      .map(({ name }) => name),
  );
}

/** The trophies won, whether or not there is a wall for them yet, in table order. */
export function trophiesWon(state: GameState, content: Content): TrophyDef[] {
  return Object.values(content.trophies ?? {}).filter(
    (trophy) => (state.dungeons[trophy.id]?.clears ?? 0) > 0,
  );
}

/** The stars earned, of the achievements the tables hold. */
export const starsEarned = (state: GameState, content: Content): number =>
  state.achievements.filter((id) => own(content.achievements, id)).length;

/** Where the house's comfort comes from. */
export interface Comfort {
  total: number;
  /** What is built, by itself. */
  furnishings: number;
  /** Things found, on show in places that are built. */
  shown: number;
  trophies: number;
  stars: number;
}

export function comfortOf(state: GameState, content: Content): Comfort {
  const built = builtDefs(state, content);
  const furnishings = built.reduce((sum, def) => sum + def.comfort, 0);
  const shown = built
    .flatMap((def) => def.spots ?? [])
    .reduce((sum, { id }) => {
      const item = state.house.shown[id];
      return item && own(content.items, item) ? sum + showComfort(item, content) : sum;
    }, 0);
  const trophies = built.some((def) => def.trophies)
    ? trophiesWon(state, content).reduce(
        (sum, trophy) => sum + TROPHY_COMFORT + trophyExtras(state, trophy) * EXTRA_COMFORT,
        0,
      )
    : 0;
  const stars = built.some((def) => def.stars)
    ? Math.floor(starsEarned(state, content) / STARS_PER_COMFORT)
    : 0;
  return {
    total: furnishings + shown + trophies + stars,
    furnishings,
    shown,
    trophies,
    stars,
  };
}

/** What a house this comfortable is called, dearest last. */
const RANKS: readonly { from: number; name: string }[] = [
  { from: 0, name: 'Four walls and an echo' },
  { from: 4, name: 'Out of the wind' },
  { from: 12, name: 'Lived in' },
  { from: 25, name: 'Snug' },
  { from: 42, name: 'A proper home' },
  { from: 62, name: 'The talk of the quay' },
  { from: 80, name: 'The envy of Gullwick' },
];

/** The house's standing at a comfort, and what the next asks (null at the last). */
export function houseRank(comfort: number): { name: string; next: number | null } {
  let at = 0;
  while (at + 1 < RANKS.length && comfort >= RANKS[at + 1]!.from) at += 1;
  return { name: RANKS[at]!.name, next: RANKS[at + 1]?.from ?? null };
}

/* ----- What it does ----- */

/** Completions of rest each hour away banks: none without a hearth to come home to. */
export function restPerHour(state: GameState, content: Content): number {
  if (!isBuilt(state, HEARTH) || !furnishingDef(content, HEARTH)) return 0;
  return REST_BASE + Math.floor(comfortOf(state, content).total / COMFORT_PER_REST);
}

/** The hours away that bank rest. */
export function restHours(state: GameState, content: Content): number {
  return builtDefs(state, content).reduce(
    (most, { effect }) => (effect?.kind === 'rest' ? Math.max(most, effect.hours) : most),
    REST_HOURS,
  );
}

/** The most rest the house can bank. */
export const restCap = (state: GameState, content: Content): number =>
  restPerHour(state, content) * restHours(state, content);

/** How much more XP a rested completion pays here, in percent. */
export function restXp(state: GameState, content: Content): number {
  return builtDefs(state, content).reduce(
    (sum, { effect }) => (effect?.kind === 'restXp' ? sum + effect.percent : sum),
    REST_XP,
  );
}

/**
 * Bank the rest that `awayMs` away earned, never past the cap; rest already
 * held is never taken away. The same state when there is nothing to add.
 */
export function restUp(state: GameState, awayMs: number, content: Content): GameState {
  if (!(awayMs > 0) || !Number.isFinite(awayMs)) return state;
  const earned = Math.floor((restPerHour(state, content) * awayMs) / HOUR_MS);
  const rested = Math.min(state.house.rested + earned, restCap(state, content));
  return rested > state.house.rested ? { ...state, house: { ...state.house, rested } } : state;
}

/** Whether being rested helps an action at all: everything but a theft. */
export const restHelps = (action: ActionDef): boolean => !action.steal;

/** How much quicker the house makes an action, in percent: every furnishing for its skill, added up. */
export function quickerAtHome(state: GameState, action: ActionDef, content: Content): number {
  if (state.house.built.length === 0) return 0;
  return builtDefs(state, content).reduce(
    (sum, { effect }) =>
      effect?.kind === 'speed' && effect.skills.includes(action.skill) ? sum + effect.percent : sum,
    0,
  );
}
