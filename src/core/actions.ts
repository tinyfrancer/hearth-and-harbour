import { leaveTask, rest } from './combat';
import type { ActionDef, Content, PotionDef } from './content';
import { advanceFight } from './fight';
import { quickerAtHome, restHelps, restXp } from './house';
import { advanceIdleRun } from './idleRun';
import { extrasIn, potionFor } from './potions';
import { bankCount, masteryLevel, masteryXp, type GameState } from './state';
import { advanceTheft } from './thieving';
import { actionLock } from './tiers';
import { MAX_LEVEL, masteryXpPer, xpForLevel } from './xp';

export { masteryXpPer };

export type StartResult = { ok: true; state: GameState } | { ok: false; reason: string };

/** Each mastery level past the first makes its action this much quicker: 19.6% at 99. */
export const MASTERY_SPEED_PER_LEVEL = 0.002;

/**
 * How long one completion takes at a mastery level, under a potion if one is
 * helping, and `home` percent quicker for what the house has for it (the two
 * add up). A whole number of milliseconds, rounded once, so that sums of them
 * are exact and time cut into frames adds up to the same as time taken whole.
 * A theft's attempts always take their set time: mastery of a mark makes it
 * surer, not quicker.
 */
export function durationAt(
  action: ActionDef,
  mastery: number,
  potion: PotionDef | null = null,
  home = 0,
): number {
  if (action.steal) return action.durationMs;
  const quicker = home + (potion?.effect.kind === 'speed' ? potion.effect.percent : 0);
  return Math.max(
    1,
    Math.round(
      (action.durationMs * (1 - MASTERY_SPEED_PER_LEVEL * (mastery - 1)) * (100 - quicker)) / 100,
    ),
  );
}

/**
 * Skill XP for one completion, under a potion if one is helping and `rested`
 * percent more if it is done well rested (the two add up). Rounded here,
 * once per completion, so a bonus is never a fraction carried along.
 */
export function xpPerCompletion(
  action: ActionDef,
  potion: PotionDef | null = null,
  rested = 0,
): number {
  const more = rested + (potion?.effect.kind === 'xp' ? potion.effect.percent : 0);
  return Math.round((action.xp * (100 + more)) / 100);
}

/** How long one completion takes this character right now. */
export function actionDuration(state: GameState, action: ActionDef, content: Content): number {
  return durationAt(
    action,
    masteryLevel(state, action.id),
    potionFor(state, action, content),
    quickerAtHome(state, action, content),
  );
}

/** How much more XP the next completion pays for being rested, in percent: 0 when it is not. */
export function restedFor(state: GameState, action: ActionDef, content: Content): number {
  return state.house.rested > 0 && restHelps(action) ? restXp(state, content) : 0;
}

/**
 * Begin an action, dropping whatever was under way: the character does one
 * thing at a time. Starting the action already running leaves it be, so a
 * double tap does not throw away progress.
 */
export function startAction(state: GameState, actionId: string, content: Content): StartResult {
  const action = content.actions[actionId];
  if (!action) {
    return { ok: false, reason: 'There is no such thing to do.' };
  }
  const locked = actionLock(state, action, content);
  if (locked) return { ok: false, reason: locked };
  if (state.action?.id === actionId) {
    return { ok: true, state };
  }
  const short = missingInput(state, action);
  if (short) {
    const item = content.items[short.item]?.name ?? short.item;
    return { ok: false, reason: `Needs ${short.qty} ${item}.` };
  }
  return { ok: true, state: { ...leaveTask(state), action: { id: actionId, progressMs: 0 } } };
}

export function stopAction(state: GameState): GameState {
  return state.action ? { ...state, action: null } : state;
}

/** How many completions the bank can pay for. Infinity for an action that uses nothing. */
export function affordable(state: GameState, action: ActionDef): number {
  let most = Infinity;
  for (const { item, qty } of action.uses ?? []) {
    most = Math.min(most, Math.floor(bankCount(state, item) / qty));
  }
  return most;
}

/** The first thing an action uses that the bank cannot cover once, if any. */
export function missingInput(
  state: GameState,
  action: ActionDef,
): { item: string; qty: number } | null {
  return (action.uses ?? []).find(({ item, qty }) => bankCount(state, item) < qty) ?? null;
}

/**
 * Pay `count` completions of an action: materials out, items, XP and mastery
 * in, and a charge of the potion helping it (if any) for each, and of rest
 * if they are done rested (`rested`, the percent more XP that pays).
 */
function complete(
  state: GameState,
  action: ActionDef,
  count: number,
  potion: PotionDef | null,
  rested: number,
): GameState {
  const charges = potion ? state.potion!.charges : 0;
  const extras =
    potion?.effect.kind === 'extra' ? extrasIn(charges, count, potion.effect.every) : 0;
  const bank = { ...state.bank };
  for (const { item, qty } of action.uses ?? []) {
    const left = (bank[item] ?? 0) - qty * count;
    if (left > 0) bank[item] = left;
    else delete bank[item];
  }
  for (const { item, qty } of action.gives) {
    bank[item] = (bank[item] ?? 0) + qty * (count + extras);
  }
  return {
    ...state,
    bank,
    skills: {
      ...state.skills,
      [action.skill]:
        (state.skills[action.skill] ?? 0) + xpPerCompletion(action, potion, rested) * count,
    },
    mastery: {
      ...state.mastery,
      [action.id]: masteryXp(state, action.id) + masteryXpPer(action) * count,
    },
    potion: !potion
      ? state.potion
      : charges > count
        ? { ...state.potion!, charges: charges - count }
        : null,
    house: rested > 0 ? { ...state.house, rested: state.house.rested - count } : state.house,
  };
}

/**
 * Move the game forward by `ms`. The only way time passes: live play calls it
 * every frame with a few milliseconds and offline catch-up calls it once with
 * hours, and both must land in the same place. So it is worked out in whole
 * completions by arithmetic, never by looping over ticks, and
 * advance(a) then advance(b) always equals advance(a + b).
 *
 * Three things change as it goes: mastery, which makes the action quicker, a
 * potion, which helps until its charges are spent, and rest (S18), which pays
 * more XP until it is used up. So the time is spent in stretches, each at one
 * mastery level under one potion (or none), rested or not, each ending on the
 * completion that reaches the next level or uses the last charge or the last
 * of the rest: at most a hundred or so of them. What the house makes quicker
 * never changes while time passes, only when something is built. Time left
 * over at a boundary carries into the next stretch as milliseconds, so it does
 * not matter where a cut fell.
 *
 * Three things the character can be doing go by chance, a fight, a dungeon
 * run idle and a theft: `advanceFight` (src/core/fight.ts), `advanceIdleRun`
 * (src/core/idleRun.ts) and `advanceTheft` (src/core/thieving.ts) walk them
 * event by event with seeded dice instead, under the same rule.
 *
 * Out of a fight, a hurt character heals as the time passes, whatever else
 * they are doing (`rest`, src/core/combat.ts); a fight that ends heals for
 * whatever of the time is left after it.
 */
export function advance(state: GameState, ms: number, content: Content): GameState {
  if (state.fight) {
    return advanceFight(state, ms, content);
  }
  if (state.idleRun) {
    return advanceIdleRun(state, ms, content);
  }
  if (!(ms > 0)) {
    return state;
  }
  const rested = rest(state, ms);
  return rested.action ? work(rested, ms, content) : rested;
}

/** The action under way, by arithmetic, or a theft, by its walk. */
function work(state: GameState, ms: number, content: Content): GameState {
  const action = content.actions[state.action!.id];
  if (!action || action.durationMs <= 0) {
    // A save can outlive the thing it was doing; stop rather than guess.
    return { ...state, action: null };
  }
  if (action.steal) {
    return advanceTheft(state, action, ms);
  }
  const perCompletion = masteryXpPer(action);
  const home = quickerAtHome(state, action, content);
  /** Time in hand: what was already put into the bar, plus what has just passed. */
  let time = state.action!.progressMs + ms;
  let next = state;
  for (;;) {
    const mastery = masteryLevel(next, action.id);
    const potion = potionFor(next, action, content);
    const rested = restedFor(next, action, content);
    const duration = durationAt(action, mastery, potion, home);
    const byTime = Math.floor(time / duration);
    const canPay = affordable(next, action);
    const toNextMastery =
      mastery >= MAX_LEVEL
        ? Infinity
        : Math.ceil((xpForLevel(mastery + 1) - masteryXp(next, action.id)) / perCompletion);
    const toPotionEnd = potion ? next.potion!.charges : Infinity;
    const toRestEnd = rested > 0 ? next.house.rested : Infinity;
    const count = Math.min(byTime, canPay, toNextMastery, toPotionEnd, toRestEnd);
    if (count > 0) {
      next = complete(next, action, count, potion, rested);
      time -= count * duration;
    }
    // Out of materials: the action ends on the completion that used the last
    // of them, and whatever time is left over is simply not spent. Ending
    // there, and not when the next bar fills, is what keeps this independent
    // of how the time was cut up.
    if (count === canPay) {
      return { ...next, action: null };
    }
    if (count < toNextMastery && count < toPotionEnd && count < toRestEnd) {
      // Time ran out partway through a bar.
      return { ...next, action: { id: action.id, progressMs: time } };
    }
  }
}
