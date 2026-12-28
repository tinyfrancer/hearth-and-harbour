import type { Content, DungeonDef } from '../core/content';
import { firstClearOf } from '../core/run';
import { listed } from './format';

/**
 * What a first clear brought and where it went, in sentences of its own: what
 * was `taken` up on the way home (`takenUp`) is in the hand or the food slot,
 * and the rest is in the bank. Starts with a space, or is nothing.
 */
export function firstClearWords(
  dungeon: DungeonDef,
  taken: readonly string[],
  content: Content,
): string {
  const hand: string[] = [];
  const on: string[] = [];
  const food: string[] = [];
  const bank: string[] = [];
  for (const { item, qty } of firstClearOf(dungeon, content)) {
    const def = content.items[item]!;
    const slot = def.equip?.slot;
    const place = !taken.includes(item) ? bank : !slot ? food : slot === 'main_hand' ? hand : on;
    place.push(qty === 1 ? `a ${def.name}` : `${qty} ${def.name}`);
  }
  const said = (where: string, things: readonly string[]): string =>
    things.length > 0 ? ` ${where}: ${listed(things)}.` : '';
  return (
    said('In your hand', hand) +
    said('Put on', on) +
    said('In your food slot', food) +
    said('Into the bank', bank)
  );
}
