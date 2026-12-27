import { autoHandIn } from './bounty';
import { comeRound, hurt, maxHp } from './combat';
import type { Content, DungeonDef, DungeonFoe, MonsterDef } from './content';
import type { GameState, MonsterRecord } from './state';

/** What a dungeon's cast is and gives up, and the runs kept from when dungeons were played by hand. */

/**
 * A foe's row, from the monster tables or a dungeon's cast; undefined for
 * anything else. Own rows only: an id like `constructor` is no monster.
 */
export function foeRow(content: Content, id: string): MonsterDef | DungeonFoe | undefined {
  if (content.monsters && Object.hasOwn(content.monsters, id)) return content.monsters[id];
  for (const dungeon of Object.values(content.dungeons ?? {})) {
    const foe = dungeon.cast?.find((row) => row.id === id);
    if (foe) return foe;
  }
  return undefined;
}

/** Whether kills of `id` are kept: a monster of the tables, or one of a dungeon's cast. */
export function knownFoe(content: Content, id: string): boolean {
  return foeRow(content, id) !== undefined;
}

/** Every item a foe's own row says it can drop: always, rare, and one-thing-or-another. */
export function foeDrops(foe: MonsterDef | DungeonFoe): string[] {
  return [
    ...foe.always.map((drop) => drop.item),
    ...foe.rare.map((drop) => drop.item),
    ...(('pick' in foe && foe.pick?.items) || []),
  ];
}

/**
 * What a dungeon's first clear pays (`DungeonDef.firstClear`): only items the
 * tables hold, in whole positive amounts. Nothing for a landing to come.
 */
export function firstClearOf(
  dungeon: DungeonDef,
  content: Content,
): { item: string; qty: number }[] {
  if (dungeon.comingSoon) return [];
  return (dungeon.firstClear ?? []).flatMap(({ item, qty }) =>
    Object.hasOwn(content.items, item) && whole(qty) > 0 ? [{ item, qty: whole(qty) }] : [],
  );
}

const whole = (value: number | undefined): number =>
  typeof value === 'number' && Number.isFinite(value) && value > 0 ? Math.floor(value) : 0;

/**
 * What was picked up in a run played by hand and never finished, as an old
 * save may still hold it (`GameState.run`). Dungeons are trips now
 * (src/core/idleRun.ts), so such a run is never taken up again.
 */
export interface RunSpoils {
  /** XP earned, by skill id. */
  xp?: Readonly<Record<string, number>>;
  /** Items picked up, by item id. */
  loot?: Readonly<Record<string, number>>;
  coins?: number;
  /** How many were eaten from the food slot. */
  foodEaten?: number;
  /** How many were shot from the ammunition slot. */
  arrowsUsed?: number;
  /** The hero's hit points when the run was left; 0 is a knock-out. Left out, health is unchanged. */
  hp?: number;
  /** Kills, by monster id. One the tables do not hold counts for nothing. */
  kills?: Readonly<Record<string, number>>;
  /** What each foe was seen to drop: item ids by monster id. */
  dropped?: Readonly<Record<string, readonly string[]>>;
}

/**
 * Bring home what was carried in a run left part way: what was eaten and shot
 * is taken from the food and ammunition slots, the XP, loot and coins are paid
 * in, and the run is over. It was never finished, so it is no clear. Amounts
 * that are not whole and positive count as nothing.
 */
export function settleRun(state: GameState, spoils: RunSpoils, content: Content): GameState {
  const skills = { ...state.skills };
  for (const [skill, gained] of Object.entries(spoils.xp ?? {})) {
    if (whole(gained) > 0) skills[skill] = (skills[skill] ?? 0) + whole(gained);
  }
  const bank = { ...state.bank };
  for (const [item, gained] of Object.entries(spoils.loot ?? {})) {
    if (whole(gained) > 0) bank[item] = (bank[item] ?? 0) + whole(gained);
  }

  let food = state.food;
  const eaten = Math.min(whole(spoils.foodEaten), food?.qty ?? 0);
  if (food && eaten > 0) {
    // Nothing is kept at zero: the last one eaten empties the slot.
    food = food.qty > eaten ? { item: food.item, qty: food.qty - eaten } : null;
  }

  let equipment = state.equipment;
  const quiver = equipment.ammo;
  const shot = Math.min(whole(spoils.arrowsUsed), quiver?.qty ?? 0);
  if (quiver && shot > 0) {
    equipment = { ...equipment };
    if (quiver.qty > shot) equipment.ammo = { item: quiver.item, qty: quiver.qty - shot };
    else delete equipment.ammo;
  }

  const settled: GameState = {
    ...state,
    skills,
    bank,
    coins: state.coins + whole(spoils.coins),
    food,
    equipment,
  };
  let bestiary = state.bestiary;
  let bounty = state.bounty;
  for (const [monster, amount] of Object.entries(spoils.kills ?? {})) {
    const killed = whole(amount);
    if (killed === 0 || !knownFoe(content, monster)) continue;
    const known: MonsterRecord = bestiary[monster] ?? { kills: 0, seen: [] };
    bestiary = { ...bestiary, [monster]: { ...known, kills: known.kills + killed } };
    // As in an idle fight: kills count while the bounty is held, up to what it asks.
    if (bounty?.monster === monster && bounty.done < bounty.count) {
      bounty = { ...bounty, done: Math.min(bounty.count, bounty.done + killed) };
    }
  }
  for (const [monster, items] of Object.entries(spoils.dropped ?? {})) {
    const row = foeRow(content, monster);
    if (!row || !Array.isArray(items)) continue;
    const can = foeDrops(row);
    const known: MonsterRecord = bestiary[monster] ?? { kills: 0, seen: [] };
    const fresh = items.filter(
      (item, at) =>
        typeof item === 'string' &&
        can.includes(item) &&
        !known.seen.includes(item) &&
        items.indexOf(item) === at,
    );
    if (fresh.length > 0) {
      bestiary = { ...bestiary, [monster]: { ...known, seen: [...known.seen, ...fresh] } };
    }
  }
  if (bestiary !== state.bestiary) settled.bestiary = bestiary;
  if (bounty !== state.bounty) settled.bounty = bounty;

  // Read after the XP is in: a Vitality level from the run raises the most there can be.
  if (
    typeof spoils.hp === 'number' &&
    Number.isFinite(spoils.hp) &&
    !state.fight &&
    !state.idleRun
  ) {
    const most = maxHp(settled);
    const hp = Math.min(Math.floor(spoils.hp), most);
    settled.health = hp > 0 ? hurt(hp, most) : comeRound(most);
  }
  // A settled run is over: nothing of it is kept to take up again. A bounty it
  // finished is handed in by itself if auto bounty is on, as a fight's would be.
  settled.run = null;
  return autoHandIn(settled, content);
}
