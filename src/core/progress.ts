import type { Content, DungeonDef, ModifierDef, ModifierEffects } from './content';
import { dungeonDef, mayEnter } from './dungeons';
import { Dice } from './rng';
import type { GameState } from './state';

/**
 * What a day is like at a dungeon (S16), and whether the hero may be sent
 * there. Each rule in a sentence:
 * - Each dungeon has a modifier a day (or none, if it draws from none),
 *   changing at local midnight. Its modifiers come round in turn, every one
 *   once before any comes again, in an order shuffled afresh each time round
 *   and never the same two days running. The day and the dungeon alone decide
 *   it (a hash, not the save's dice), so it is the same on any phone and for
 *   a new character, and reading it rolls nothing.
 * - The hero may be sent on trips to any dungeon the boat goes to.
 *
 * Time is passed in, never read: the day comes from `now` and the phone's
 * offset from UTC, both handed in by the app.
 */

export const DAY_MS = 24 * 60 * 60 * 1000;

/** The day `now` falls on where the phone is, counted from the epoch: `utcOffset` is minutes ahead of UTC. */
export function localDay(now: number, utcOffset = 0): number {
  return Math.floor((now + utcOffset * 60_000) / DAY_MS);
}

/** Milliseconds from `now` to the next local midnight. */
export function msToMidnight(now: number, utcOffset = 0): number {
  return (localDay(now, utcOffset) + 1) * DAY_MS - utcOffset * 60_000 - now;
}

/** A modifier's row, own rows only. */
export function modifierDef(content: Content, id: string): ModifierDef | undefined {
  return content.modifiers && Object.hasOwn(content.modifiers, id)
    ? content.modifiers[id]
    : undefined;
}

/** The modifiers a dungeon draws its days from, those the tables hold, in its row's order. */
export function modifierPool(dungeon: DungeonDef, content: Content): string[] {
  if (dungeon.comingSoon) return [];
  return [...new Set(dungeon.modifiers ?? [])].filter((id) => modifierDef(content, id));
}

/** A whole number from a dungeon's id, the same on every phone (FNV-1a). */
function saltOf(id: string): number {
  let hash = 0x811c9dc5;
  for (let at = 0; at < id.length; at += 1) {
    hash = Math.imul(hash ^ id.charCodeAt(at), 0x01000193) >>> 0;
  }
  return hash;
}

/** The order the pool comes round in for one turn of it, before the fix at its start. */
function shuffled(turn: number, salt: number, size: number): number[] {
  const dice = new Dice((salt ^ Math.imul(turn, 0x9e3779b1)) >>> 0);
  const order = Array.from({ length: size }, (_, at) => at);
  for (let at = size - 1; at > 0; at -= 1) {
    const other = Math.floor(dice.next() * (at + 1));
    [order[at], order[other]] = [order[other]!, order[at]!];
  }
  return order;
}

/** Which of a pool of `size` falls on `day`, for a dungeon of `salt`. */
function pick(day: number, salt: number, size: number): number {
  if (size === 1) return 0;
  // Two can only take turns, if never the same two days running.
  if (size === 2) return (((day + salt) % 2) + 2) % 2;
  const turn = Math.floor(day / size);
  const order = shuffled(turn, salt, size);
  // A turn never opens with the day the last one closed on. Only the first two
  // places move, so the last turn's last place is its shuffle's own.
  if (order[0] === shuffled(turn - 1, salt, size)[size - 1]) {
    [order[0], order[1]] = [order[1]!, order[0]!];
  }
  return order[day - turn * size]!;
}

/** The modifier on a dungeon on a local day (`localDay`), or null if it draws from none. */
export function modifierOn(day: number, dungeonId: string, content: Content): string | null {
  const dungeon = dungeonDef(content, dungeonId);
  const pool = dungeon ? modifierPool(dungeon, content) : [];
  if (pool.length === 0) return null;
  return pool[pick(day, saltOf(dungeonId), pool.length)]!;
}

/**
 * Today's modifier on a dungeon, or null: the day `now` falls on where the
 * phone is (`utcOffset` minutes ahead of UTC; the app passes it in).
 */
export function dailyModifier(
  now: number,
  dungeonId: string,
  content: Content,
  utcOffset = 0,
): string | null {
  return modifierOn(localDay(now, utcOffset), dungeonId, content);
}

/** What a modifier does, by id; nothing for null or an id the tables do not hold. */
export function effectsOf(content: Content, id: string | null | undefined): ModifierEffects {
  return (id && modifierDef(content, id)?.effects) || {};
}

const times = (value: number | undefined): number =>
  typeof value === 'number' && Number.isFinite(value) && value > 0 ? value : 1;

/** A foe's numbers under a modifier: the wait between its blows. */
export function foeUnder<T extends { speedMs: number }>(foe: T, effects: ModifierEffects): T {
  const speed = times(effects.foeSpeed);
  return speed === 1 ? foe : { ...foe, speedMs: Math.max(1, Math.round(foe.speedMs / speed)) };
}

/** A reward multiplier (`loot`, `coins`) applied to a whole amount, rounded. */
export function scaled(amount: number, multiplier: number | undefined): number {
  const by = times(multiplier);
  return by === 1 ? amount : Math.round(amount * by);
}

/** How much more or less, in whole percent, for words. */
const percent = (value: number): number => Math.round(Math.abs(value - 1) * 100);

/** What a modifier does, plainly, a line a part, in the order the parts are listed. */
export function effectWords(effects: ModifierEffects): string[] {
  const words: string[] = [];
  const more = (value: number | undefined, up: string, down: string): void => {
    const by = times(value);
    if (by !== 1)
      words.push(
        by > 1 ? up.replace('#', `${percent(by)}%`) : down.replace('#', `${percent(by)}%`),
      );
  };
  more(effects.foeSpeed, 'Foes strike # more often', 'Foes strike # less often');
  more(effects.loot, '# more of the usual drops', '# fewer of the usual drops');
  more(effects.coins, '# more coins', '# fewer coins');
  return words;
}

/** Whether the hero may be sent on a trip to a dungeon: the boat goes there, and the row says who is met. */
export function mayIdle(state: GameState, dungeonId: string, content: Content): boolean {
  const dungeon = dungeonDef(content, dungeonId);
  return Boolean(
    dungeon?.idle && dungeon.idle.rooms.length > 0 && mayEnter(state, dungeonId, content),
  );
}
