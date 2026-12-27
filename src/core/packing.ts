import type { Content, DungeonDef, PackDef } from './content';
import type { GameState } from './state';

/**
 * Packing for a trip: one thing the hero takes along, trip after trip, that
 * changes what comes home. Each rule in a sentence:
 * - One thing is chosen for every trip, wherever it goes, and stays chosen
 *   until something else (or nothing) is; choosing uses nothing up.
 * - Each trip uses its row's `qty` from the bank as it reaches the first room
 *   (src/core/idleRun.ts); when there is not enough, trips go on without.
 * - It never changes how the fights go, only what they and the way home bring.
 */

/** A pack's row, own rows only; undefined for null or an id the tables do not hold. */
export function packDef(content: Content, id: string | null | undefined): PackDef | undefined {
  return id && content.packs && Object.hasOwn(content.packs, id) ? content.packs[id] : undefined;
}

/** Whether a bank has enough of it for a trip. */
export const afford = (bank: Readonly<Record<string, number>>, pack: PackDef): boolean =>
  (bank[pack.id] ?? 0) >= pack.qty;

/** Choose what is packed for trips from now on, or null for nothing. */
export function choosePack(state: GameState, id: string | null, content: Content): GameState {
  const chosen = packDef(content, id)?.id ?? null;
  return chosen === state.tripPack ? state : { ...state, tripPack: chosen };
}

/** What packing something does on trips to a dungeon, plainly: "A quarter more of the usual drops". */
export function packWords(pack: PackDef, dungeon: DungeonDef, content: Content): string {
  const more = (by: number): string => `${Math.round((by - 1) * 100)}%`;
  const words: string[] = [];
  if (pack.loot) words.push(`${more(pack.loot)} more of the usual drops`);
  if (pack.rare) words.push(`rare finds ${more(pack.rare)} more often`);
  const got = pack.gather && dungeon.gather?.[pack.gather];
  if (got) {
    const name = content.items[got.item]?.name ?? got.item;
    words.push(`${got.min} to ${got.max} ${name} each trip`);
  }
  const all = words.join(', ');
  return all.charAt(0).toUpperCase() + all.slice(1);
}
