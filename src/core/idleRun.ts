import { combatLevelOf, openTo, payBounty, type BountyBook } from './bounty';
import {
  DEFENCE,
  DEFENCE_XP_PER_MAX_HIT,
  PLAYER_ATTACK_MS,
  REGEN_MS,
  VITALITY,
  XP_PER_DAMAGE,
  foeXp,
  attackRating,
  attackSkill,
  comeRound,
  defenceRating,
  hitChance,
  hitPoints,
  hurt,
  leaveTask,
  loadFood,
  maxHpFor,
  maxHitFor,
  rest,
  type ResultOf,
} from './combat';
import type { Content, DungeonDef, DungeonFoe, ModifierEffects } from './content';
import { dungeonDef } from './dungeons';
import { leftInBoat } from './boat';
import { firstClearOf } from './run';
import { combatStyle, equip, equipmentTotals } from './equipment';
import { afford, packDef } from './packing';
import {
  dailyModifier,
  effectsOf,
  foeUnder,
  localDay,
  mayIdle,
  modifierDef,
  modifierOn,
  scaled,
} from './progress';
import { Dice } from './rng';
import {
  skillLevel,
  type GameState,
  type IdleFoe,
  type IdleRun,
  type MonsterRecord,
} from './state';
import { Trained } from './xp';

/**
 * Trips to a dungeon (S16; Cody, Dec 2026: "Let's make them idle
 * dungeons/trips"): the hero is sent there by boat, over and over, as the
 * idle task, live or away. Each rule in a sentence:
 *
 * - A trip is the dungeon's rooms in order (`DungeonDef.idle.rooms`): a walk
 *   to each, then everyone met there at once, every one of them striking the
 *   hero from the moment they are met, the hero striking the first still up.
 *   The blows are idle combat's own (`src/core/fight.ts`, `combat.ts`): the
 *   same ratings, chances, max hits, waits and XP, on the dungeon's own cast
 *   rows.
 * - No breather between foes; the hero eats from the food slot by idle
 *   combat's rule (under the eating line, after a blow lands).
 * - Between trips the hero rows home and back (`tripMs`), healing a hit point
 *   every `REGEN_MS` of it; a new trip starts at once on the far side.
 * - Each trip is made under the day's modifier as it sets out (`modifierOn`
 *   the local day of the trips' calendar): slower foes (`foeUnder`), or more
 *   found (`loot` on the regular drops, `coins`).
 * - A trip that comes home is a clear: it opens what the dungeon's first clear
 *   opens, pays its first-clear reward the first time, and remembers the
 *   modifier it was made under. One that ends in a knock-out is not, but keeps
 *   what was found.
 * - What the hero packs (`GameState.tripPack`, src/core/packing.ts) is taken
 *   from the bank as each trip reaches its first room, while there is enough,
 *   and changes what that trip brings home; a trip there is not enough for
 *   goes without. Called home before then, nothing is used.
 * - A trip home on which a blow left the hero with a tenth of their hit
 *   points or less (`CLOSE_CALL`) is a close call, and counted.
 * - Kills count to the bestiary and to a bounty held; with auto bounty on, the
 *   kill that finishes one hands it in and takes the next, and the trips go on.
 * - Knocked out, the trips are over and the hero comes round as from any
 *   knock-out; out of arrows, likewise over. Potions help no combat, so none
 *   helps a trip.
 *
 * Time: chance, so walked event by event (each walk's end, each blow, in the
 * order they fall; at the same moment the hero strikes first, then the foes in
 * their order), with the save's dice rolled only inside an event and in a
 * fixed order. However the time is cut, the same events fall at the same
 * moments and roll the same dice, so advance(a) then advance(b) equals
 * advance(a + b) exactly, and a night away equals the night in frames.
 */

/** The share of full health a blow has to leave the hero at, or under, for a close call: one in this many. */
export const CLOSE_CALL = 10;

/** Why runs that were going before some time passed are not any more. */
export type IdleRunEnd = 'died' | 'no_arrows' | 'gone';

/** The idle shape of a dungeon, if it has one and every foe of its rooms is in its cast. */
function idleOf(dungeon: DungeonDef | undefined): {
  dungeon: DungeonDef;
  cast: Map<string, DungeonFoe>;
} | null {
  const idle = dungeon?.idle;
  if (!dungeon || dungeon.comingSoon || !idle || idle.rooms.length === 0) return null;
  const cast = new Map((dungeon.cast ?? []).map((foe) => [foe.id, foe]));
  if (!idle.rooms.every((room) => room.foes.length > 0 && room.foes.every((id) => cast.has(id))))
    return null;
  return { dungeon, cast };
}

/** The first walk of a run: rowing out, then to the first room. */
export function setOutMs(dungeon: DungeonDef): number {
  const idle = dungeon.idle!;
  return Math.max(1, idle.tripMs + idle.rooms[0]!.walkMs);
}

/**
 * Send the hero on trips to a dungeon, from `now` on the app's clock with
 * the phone `utcOffset` minutes ahead of UTC (for the day's modifier). It
 * stops whatever else was running; asking again for the one running changes
 * nothing, so a double tap loses nothing.
 */
export function startIdleRun(
  state: GameState,
  dungeonId: string,
  content: Content,
  now: number,
  utcOffset = 0,
): ResultOf {
  if (state.idleRun?.dungeon === dungeonId) return { ok: true, state };
  const shape = idleOf(dungeonDef(content, dungeonId));
  if (!shape) return { ok: false, reason: 'The boat cannot take you there.' };
  if (!mayIdle(state, dungeonId, content)) {
    return { ok: false, reason: shape.dungeon.unlockText };
  }
  if (combatStyle(state, content) === 'ranged' && !state.equipment.ammo) {
    return { ok: false, reason: 'A bow needs arrows. Ready some first.' };
  }
  const left = leaveTask(state);
  const hp = hitPoints(left);
  const offset = Math.round(utcOffset);
  return {
    ok: true,
    state: {
      ...left,
      action: null,
      fight: null,
      health: null,
      idleRun: {
        dungeon: dungeonId,
        clock: Math.max(0, Math.floor(now)),
        utcOffset: offset,
        modifier: dailyModifier(now, dungeonId, content, offset),
        packed: null,
        close: false,
        room: 0,
        walkMs: setOutMs(shape.dungeon),
        hp,
        playerMs: PLAYER_ATTACK_MS,
        foes: [],
        runs: 0,
        kills: 0,
        coins: 0,
        loot: {},
        eaten: 0,
        arrows: 0,
      },
    },
  };
}

/** Call the hero home: the runs stop, and the hit points come out with them. */
export function stopIdleRun(state: GameState): GameState {
  return state.idleRun ? leaveTask(state) : state;
}

/**
 * Set the trips' calendar to the app's clock after time away is paid (a gap
 * longer than the 24-hour cap is not all paid). Only the calendar moves: nothing is
 * paid, and the run under way keeps the modifier it set out with.
 */
export function alignIdleClock(state: GameState, now: number, utcOffset = 0): GameState {
  const run = state.idleRun;
  if (!run) return state;
  const clock = Math.max(0, Math.floor(now));
  const offset = Math.round(utcOffset);
  if (run.clock === clock && run.utcOffset === offset) return state;
  return { ...state, idleRun: { ...run, clock, utcOffset: offset } };
}

/** Move idle runs forward by `ms`: their half of `advance`. A run that ends leaves the rest to heal in. */
export function advanceIdleRun(state: GameState, ms: number, content: Content): GameState {
  let { state: after, left } = walkIdle(state, ms, content);
  // Stopped short with the trips still going is a first clear: on, with what it brought.
  while (left > 0 && after.idleRun) ({ state: after, left } = walkIdle(after, left, content));
  return left > 0 ? rest(after, left) : after;
}

/**
 * What a first clear brought, taken up on the way home where there was
 * nothing: a thing to wear goes on if its place is empty and the level is
 * there, a thing to eat into an empty food slot. The rest stays in the bank.
 */
function takeUp(state: GameState, items: readonly string[], content: Content): GameState {
  let next = state;
  for (const item of items) {
    const def = content.items[item];
    if (def?.equip) {
      if (next.equipment[def.equip.slot] || def.equip.twoHanded) continue;
      const worn = equip(next, item, content);
      if (worn.ok) next = worn.state;
    } else if (def?.heals && !next.food) {
      const loaded = loadFood(next, item, content);
      if (loaded.ok) next = loaded.state;
    }
  }
  return next;
}

/** Which of a first clear's things were taken up between `before` and `after`, by item id. */
export function takenUp(
  before: GameState,
  after: GameState,
  dungeon: DungeonDef,
  content: Content,
): string[] {
  return firstClearOf(dungeon, content)
    .map(({ item }) => item)
    .filter((item) => {
      const slot = content.items[item]?.equip?.slot;
      if (slot) return !before.equipment[slot] && after.equipment[slot]?.item === item;
      // Eaten to the last one is still what became of it.
      return (
        Boolean(content.items[item]?.heals) &&
        !before.food &&
        (after.food?.item === item || !after.bank[item])
      );
    });
}

/** The walk, and the time left when the runs ended, or when a first clear stopped it (0 if neither). */
function walkIdle(
  state: GameState,
  ms: number,
  content: Content,
): { state: GameState; left: number } {
  const run = state.idleRun;
  if (!run || !(ms > 0)) return { state, left: 0 };
  const shape = idleOf(dungeonDef(content, run.dungeon));
  // A save can outlive the dungeon (or a foe) it was running; stop rather than guess.
  if (!shape || run.room >= shape.dungeon.idle!.rooms.length) {
    return { state: leaveTask(state), left: ms };
  }
  const { dungeon, cast } = shape;
  const idle = dungeon.idle!;
  if (run.foes.some((foe) => !cast.has(foe.id))) return { state: leaveTask(state), left: ms };

  const totals = equipmentTotals(state, content);
  const ranged = totals.style === 'ranged';
  const skill = attackSkill(totals.style);
  const attacking = new Trained(state.skills[skill] ?? 0);
  const defence = new Trained(state.skills[DEFENCE] ?? 0);
  const vitality = new Trained(state.skills[VITALITY] ?? 0);
  const otherAttack = skillLevel(state, attackSkill(ranged ? 'melee' : 'ranged'));
  const dice = new Dice(state.rng);
  const healing = state.food ? (content.items[state.food.item]?.heals ?? 0) : 0;

  let { room, walkMs, hp, playerMs, runs, kills, coins, eaten, arrows } = run;
  // A trip saved under a day the tables no longer hold is a plain one.
  let modifier = run.modifier && modifierDef(content, run.modifier) ? run.modifier : null;
  let packed = run.packed;
  /** What the pack does, looked up once a trip; one the tables no longer hold does nothing. */
  let pack = packDef(content, packed);
  let close = run.close;
  let closeCalls = 0;
  let packs = 0;
  let foes: IdleFoe[] = run.foes.map((foe) => ({ ...foe }));
  let food = state.food?.qty ?? 0;
  let ammo = state.equipment.ammo?.qty ?? 0;
  const loot: Record<string, number> = { ...run.loot };
  let bank: Record<string, number> | null = null;
  let records: Record<string, MonsterRecord> | null = null;
  let finished = 0;
  /** The days' modifiers the trips that came home were made under. */
  const under = new Set(state.dungeons[run.dungeon]?.modifiers ?? []);
  let ended: IdleRunEnd | null = null;
  let time = ms;
  /** Home from there for the first time: what it brought may change how the next trip is fought. */
  let first = false;
  let hunting = state.bounty;
  let hunted = hunting?.done ?? 0;
  let book: BountyBook | null = null;

  /** The run's foes as its modifier makes them, worked out once a run. */
  let effects: ModifierEffects = effectsOf(content, modifier);
  const rows = new Map<string, DungeonFoe>();
  const rowsUnder = (): void => {
    rows.clear();
    for (const [id, foe] of cast) rows.set(id, foeUnder(foe, effects));
  };
  rowsUnder();

  const claim = (): void => {
    const level = combatLevelOf(
      Math.max(attacking.level, otherAttack),
      defence.level,
      vitality.level,
    );
    const was = book ?? state;
    book = payBounty(
      {
        bounty: { ...hunting!, done: hunted },
        bountyPoints: was.bountyPoints,
        coins: was.coins,
        stats: was.stats,
        lastBounty: was.lastBounty,
        bountyBoard: was.bountyBoard,
      },
      content,
      level,
      dice,
      true,
      openTo(state, content),
    );
    hunting = book.bounty;
    hunted = 0;
  };

  const gain = (item: string, qty: number): void => {
    bank ??= { ...state.bank };
    loot[item] = (loot[item] ?? 0) + qty;
    bank[item] = (bank[item] ?? 0) + qty;
  };

  const kill = (foe: IdleFoe): void => {
    const row = cast.get(foe.id)!;
    kills += 1;
    records ??= {};
    const record = (records[foe.id] ??= {
      kills: state.bestiary[foe.id]?.kills ?? 0,
      seen: [...(state.bestiary[foe.id]?.seen ?? [])],
    });
    record.kills += 1;
    if (hunting?.monster === foe.id && hunted < hunting.count) hunted += 1;
    coins += scaled(dice.between(row.coins[0], row.coins[1]), effects.coins);
    const drop = (item: string, qty: number): void => {
      if (qty <= 0) return;
      gain(item, qty);
      if (!record.seen.includes(item)) record.seen.push(item);
    };
    const luck = pack?.rare ?? 1;
    for (const { item, min, max } of row.always) {
      const qty = scaled(dice.between(min, max), effects.loot);
      // A share of one is a chance of one: a quarter more of a single shell is one in four of two.
      const more = pack?.loot ? qty * (pack.loot - 1) : 0;
      drop(item, qty + (more > 0 ? Math.floor(more + dice.next()) : 0));
    }
    for (const { item, min, max, oneIn } of row.rare) {
      if (dice.next() * oneIn >= luck) continue;
      drop(item, dice.between(min, max));
    }
    if (row.pick && row.pick.items.length > 0 && dice.next() * row.pick.oneIn < luck) {
      const item = row.pick.items[Math.floor(dice.next() * row.pick.items.length)]!;
      drop(item, 1);
    }
    if (state.autoBounty && hunting && hunting.monster === foe.id && hunted >= hunting.count) {
      claim();
    }
  };

  /** The trip's own thing to bring, out of the bank as its first room is reached. */
  const unpack = (): void => {
    pack = packDef(content, state.tripPack);
    const held = bank ?? state.bank;
    if (!pack || !afford(held, pack)) {
      packed = null;
      pack = undefined;
      return;
    }
    packed = pack.id;
    bank = { ...held };
    const left = held[pack.id]! - pack.qty;
    if (left > 0) bank[pack.id] = left;
    else delete bank[pack.id];
  };

  /** The room's foes arrive, and the hero squares up. */
  const meet = (): void => {
    if (room === 0) unpack();
    foes = idle.rooms[room]!.foes.map((id) => {
      const row = rows.get(id)!;
      return { id, hp: row.hp, ms: row.speedMs };
    });
    playerMs = PLAYER_ATTACK_MS;
  };

  /** A room cleared: on to the next, or the run done and the next set out. */
  const cleared = (): void => {
    foes = [];
    room += 1;
    if (room < idle.rooms.length) {
      walkMs = idle.rooms[room]!.walkMs;
      return;
    }
    runs += 1;
    finished += 1;
    first = finished === 1 && !state.dungeons[dungeon.id]?.clears;
    room = 0;
    // Rowing home and back: a hit point every REGEN_MS of it, at once.
    hp = Math.min(maxHpFor(vitality.level), hp + Math.floor(idle.tripMs / REGEN_MS));
    if (modifier) under.add(modifier);
    // Gathered on the way out: its own dice, and only for a trip that has the thing to do it with.
    const gathered = pack?.gather && dungeon.gather?.[pack.gather];
    if (gathered) gain(gathered.item, dice.between(gathered.min, gathered.max));
    if (packed) packs += 1;
    packed = null;
    pack = undefined;
    if (close) closeCalls += 1;
    close = false;
    // The next trip sets out under its own day's modifier.
    const at = run.clock + (ms - time);
    modifier = modifierOn(localDay(at, run.utcOffset), dungeon.id, content);
    effects = effectsOf(content, modifier);
    rowsUnder();
    walkMs = setOutMs(dungeon);
  };

  const strike = (): void => {
    playerMs = PLAYER_ATTACK_MS;
    if (ranged) {
      ammo -= 1;
      arrows += 1;
    }
    const target = foes[0]!;
    const row = rows.get(target.id)!;
    if (dice.next() < hitChance(attackRating(attacking.level, totals.attack), row.defence)) {
      const most = maxHitFor(attacking.level, totals.strength);
      const dealt = Math.min(dice.between(1, most), target.hp);
      target.hp -= dealt;
      const earned = foeXp(XP_PER_DAMAGE * dealt, row);
      attacking.add(earned);
      vitality.add(Math.floor(earned / 2));
    }
    if (target.hp === 0) {
      foes.shift();
      kill(target);
      if (foes.length === 0) cleared();
    }
  };

  const struck = (foe: IdleFoe): void => {
    const row = rows.get(foe.id)!;
    foe.ms = row.speedMs;
    const earned = foeXp(DEFENCE_XP_PER_MAX_HIT * row.maxHit, row);
    if (dice.next() < hitChance(row.attack, defenceRating(defence.level, totals.armour))) {
      hp -= dice.between(1, row.maxHit);
    }
    defence.add(earned);
    vitality.add(Math.floor(earned / 2));
    if (hp <= 0) {
      ended = 'died';
      return;
    }
    const most = maxHpFor(vitality.level);
    if (hp * CLOSE_CALL <= most) close = true;
    while (food > 0 && healing > 0 && hp * 100 < state.eatAt * most) {
      hp = Math.min(most, hp + healing);
      food -= 1;
      eaten += 1;
    }
  };

  while (!ended && !first) {
    if (foes.length === 0) {
      // Walking (or rowing): the only thing to happen is arriving.
      if (walkMs > time) {
        walkMs -= time;
        time = 0;
        break;
      }
      time -= walkMs;
      walkMs = 0;
      meet();
      continue;
    }
    let step = playerMs;
    for (const foe of foes) step = Math.min(step, foe.ms);
    if (step > time) {
      playerMs -= time;
      for (const foe of foes) foe.ms -= time;
      time = 0;
      break;
    }
    time -= step;
    playerMs -= step;
    for (const foe of foes) foe.ms -= step;
    if (playerMs === 0) {
      if (ranged && ammo === 0) {
        ended = 'no_arrows';
        break;
      }
      strike();
      if (ranged && ammo === 0) ended = 'no_arrows';
      if (ended) break;
      // A room cleared by the blow: its foes struck nothing at the same moment.
      if (foes.length === 0) continue;
    }
    for (const foe of [...foes]) {
      if (foe.ms === 0) struck(foe);
      if (ended) break;
    }
  }

  // Assigned inside the closures above, which the compiler does not follow.
  const end = ended as IdleRunEnd | null;
  const banked = bank as Record<string, number> | null;
  const learnt = records as Record<string, MonsterRecord> | null;
  const paid = book as BountyBook | null;
  const skills = { ...state.skills };
  for (const [id, trained] of [
    [skill, attacking],
    [DEFENCE, defence],
    [VITALITY, vitality],
  ] as const) {
    if (trained.xp !== (state.skills[id] ?? 0)) skills[id] = trained.xp;
  }
  const equipment = { ...state.equipment };
  if (ranged && state.equipment.ammo) {
    if (ammo > 0) equipment.ammo = { item: state.equipment.ammo.item, qty: ammo };
    else delete equipment.ammo;
  }
  const most = maxHpFor(vitality.level);
  const going: IdleRun | null = end
    ? null
    : {
        ...run,
        clock: run.clock + ms - time,
        modifier,
        packed,
        close,
        room,
        walkMs,
        hp,
        playerMs,
        foes,
        runs,
        kills,
        coins,
        loot,
        eaten,
        arrows,
      };
  let next: GameState = {
    ...state,
    skills,
    equipment,
    food: state.food && food > 0 ? { item: state.food.item, qty: food } : null,
    rng: dice.seed,
    health: !end ? null : end === 'died' ? comeRound(most) : hurt(hp, most),
    idleRun: going,
  };
  if (banked) next.bank = banked;
  if (coins !== run.coins) next.coins = state.coins + coins - run.coins;
  if (learnt) next.bestiary = { ...state.bestiary, ...learnt };
  if (finished > 0) {
    const record = state.dungeons[dungeon.id] ?? { clears: 0 };
    next.dungeons = {
      ...state.dungeons,
      [dungeon.id]: {
        ...record,
        clears: record.clears + finished,
        idleRuns: (record.idleRuns ?? 0) + finished,
        ...(packs > 0 ? { packed: (record.packed ?? 0) + packs } : {}),
        ...(closeCalls > 0 ? { closeCalls: (record.closeCalls ?? 0) + closeCalls } : {}),
        ...(under.size > 0 ? { modifiers: [...under] } : {}),
      },
    };
    // The first ever home from there brings its reward once, on top of what was found.
    if (record.clears === 0) {
      next.bank = { ...next.bank };
      const brought = firstClearOf(dungeon, content);
      for (const { item, qty } of brought) next.bank[item] = (next.bank[item] ?? 0) + qty;
      next = takeUp(
        next,
        brought.map(({ item }) => item),
        content,
      );
    }
    const left = leftInBoat(next, finished, content);
    if (left.length > 0)
      next.bank = { ...next.bank, ...Object.fromEntries(left.map((id) => [id, 1])) };
  }
  if (paid) {
    next.coins = (next.coins ?? state.coins) + paid.coins - state.coins;
    next.bountyPoints = paid.bountyPoints;
    next.stats = paid.stats;
    next.lastBounty = paid.lastBounty;
    next.bountyBoard = paid.bountyBoard;
    next.bounty = paid.bounty && { ...paid.bounty, done: hunted };
  } else if (hunting && hunted !== hunting.done) {
    next.bounty = { ...hunting, done: hunted };
  }
  return { state: next, left: end || first ? time : 0 };
}

/**
 * Why idle runs going in `before` are over in `after`, when only time passed;
 * null if they are not. Read from what is left, as `fightEnded` is.
 */
export function idleRunEnded(
  before: GameState,
  after: GameState,
  content: Content,
): IdleRunEnd | null {
  if (!before.idleRun || after.idleRun) return null;
  if (!idleOf(dungeonDef(content, before.idleRun.dungeon))) return 'gone';
  if (combatStyle(after, content) === 'ranged' && !after.equipment.ammo) return 'no_arrows';
  return 'died';
}
