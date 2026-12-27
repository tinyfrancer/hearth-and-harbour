import type { Content } from './content';
import type { GameState } from './state';

/*
 * The bottom of the boat. The boat that takes the hero to a dungeon goes
 * further on its own errands, and now and then something is left in it: once
 * enough trips have come home, each of `Content.boat`'s things turns up, one
 * a homecoming, and once ever. No dice, so how a stretch of time is cut never
 * matters, and a save with its trips behind it finds them on its next.
 */

const tripsOf = (state: GameState): number =>
  Object.values(state.dungeons).reduce((sum, { clears }) => sum + clears, 0);

/** What was in the boat over the last `home` homecomings that brought the state to `after`. */
export function leftInBoat(after: GameState, home: number, content: Content): string[] {
  const left = (content.boat ?? []).filter(
    ({ item }) => !after.collection.includes(item) && !after.bank[item],
  );
  const turned: string[] = [];
  const total = tripsOf(after);
  for (let trip = total - home + 1; trip <= total && turned.length < left.length; trip += 1) {
    const next = left.find(({ item, trips }) => trips <= trip && !turned.includes(item));
    if (next) turned.push(next.item);
  }
  return turned;
}

/** The boat's things found between two states: first held in the later one. */
export function boatNews(before: GameState, after: GameState, content: Content): string[] {
  if (before.dungeons === after.dungeons) return [];
  return (content.boat ?? []).flatMap(({ item }) =>
    !before.collection.includes(item) && !before.bank[item] && after.bank[item] ? [item] : [],
  );
}
