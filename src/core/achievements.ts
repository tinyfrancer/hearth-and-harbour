import type { AchievementDef, AchievementRule, Content } from './content';
import { noteFinds } from './collection';
import { dungeonDef } from './dungeons';
import { builtDefs, comfortOf, isBuilt } from './house';
import { modifierPool } from './progress';
import { goalMet, settleGoals, type GoalMet } from './tripGoals';
import { masteryLevel, masteryXp, skillLevel, stat, type GameState } from './state';

/**
 * Achievements: each is a rule that reads the state (AchievementRule in
 * src/core/content.ts), and is earned the first time the state shows it.
 * Earned is for good: losing the thing later (selling the sword, spending
 * the coins) takes nothing back. They are looked for after every change,
 * live or on return, never inside `advance`, so they cannot bend time.
 */

/** Whether the state shows what a rule asks, now. */
export function meets(state: GameState, rule: AchievementRule, content: Content): boolean {
  switch (rule.kind) {
    case 'level': {
      const skills = Object.values(content.skills)
        .filter((skill) => (rule.skill ? skill.id === rule.skill : true))
        .filter((skill) => (rule.group ? skill.group === rule.group : true));
      const reached = (skill: { id: string }) => skillLevel(state, skill.id) >= rule.level;
      return rule.all ? skills.length > 0 && skills.every(reached) : skills.some(reached);
    }
    case 'total':
      return totalLevel(state, content) >= rule.level;
    case 'mastery':
      return Object.keys(state.mastery).some((id) => masteryLevel(state, id) >= rule.level);
    case 'found': {
      const found = new Set(state.collection);
      const have = rule.items.filter((item) => found.has(item)).length;
      return have >= (rule.count ?? rule.items.length);
    }
    case 'made': {
      const wanted = new Set(rule.items);
      return Object.values(content.actions).some(
        (action) =>
          !action.steal &&
          masteryXp(state, action.id) > 0 &&
          action.gives.some(({ item }) => wanted.has(item)),
      );
    }
    case 'collected':
      return state.collection.filter((id) => Object.hasOwn(content.items, id)).length >= rule.count;
    case 'kills':
      return rule.monster
        ? (state.bestiary[rule.monster]?.kills ?? 0) >= rule.count
        : Object.values(state.bestiary).reduce((sum, r) => sum + r.kills, 0) >= rule.count;
    case 'worn': {
      const worn = new Set(Object.values(state.equipment).map((slot) => slot!.item));
      return rule.items.every((item) => worn.has(item));
    }
    case 'cleared':
      return (state.dungeons[rule.dungeon]?.clears ?? 0) >= (rule.count ?? 1);
    case 'past':
      return false;
    case 'goals': {
      const goals = Object.values(content.dungeons ?? {})
        .filter((dungeon) => !rule.dungeon || dungeon.id === rule.dungeon)
        .flatMap((dungeon) => (dungeon.goals ?? []).map((goal) => ({ in: dungeon.id, goal })));
      return goals.length > 0 && goals.every(({ in: id, goal }) => goalMet(state, id, goal.id));
    }
    case 'underModifiers': {
      const dungeon = dungeonDef(content, rule.dungeon);
      const pool = dungeon ? modifierPool(dungeon, content) : [];
      const under = (state.dungeons[rule.dungeon]?.modifiers ?? []).filter((id) =>
        pool.includes(id),
      );
      const wanted = rule.count ?? pool.length;
      return wanted > 0 && under.length >= wanted;
    }
    case 'idleRuns': {
      const runs = rule.dungeon
        ? (state.dungeons[rule.dungeon]?.idleRuns ?? 0)
        : Object.values(state.dungeons).reduce((sum, record) => sum + (record.idleRuns ?? 0), 0);
      return runs >= rule.count;
    }
    case 'coins':
      return state.coins >= rule.amount;
    case 'thefts':
      return (
        Object.values(state.marks).reduce(
          (sum, mark) => sum + (rule.caught ? mark.caught : mark.picked),
          0,
        ) >= rule.count
      );
    case 'stat':
      return stat(state, rule.stat) >= rule.count;
    case 'furnished':
      if (rule.id) return isBuilt(state, rule.id);
      return (
        builtDefs(state, content).length >=
        Math.max(1, rule.count ?? Object.keys(content.house ?? {}).length)
      );
    case 'comfort':
      return comfortOf(state, content).total >= rule.amount;
  }
}

/**
 * The achievements there are to show a character: all that can be earned, and
 * any from the past (`past`) this one earned while it could be.
 */
export function listed(state: GameState, content: Content): AchievementDef[] {
  const had = new Set(state.achievements);
  return Object.values(content.achievements ?? {}).filter(
    (def) => def.rule.kind !== 'past' || had.has(def.id),
  );
}

/** Every skill's level added up, untrained ones as 1. */
export function totalLevel(state: GameState, content: Content): number {
  return Object.keys(content.skills).reduce((sum, id) => sum + skillLevel(state, id), 0);
}

/**
 * The state with every achievement it now shows added, in table order, and
 * the ones just earned; the same state and none if nothing is new.
 */
export function award(
  state: GameState,
  content: Content,
): { state: GameState; earned: AchievementDef[] } {
  const had = new Set(state.achievements);
  const earned = Object.values(content.achievements ?? {}).filter(
    (def) => !had.has(def.id) && meets(state, def.rule, content),
  );
  if (earned.length === 0) return { state, earned };
  return {
    state: { ...state, achievements: [...state.achievements, ...earned.map((def) => def.id)] },
    earned,
  };
}

/**
 * Bring the collection log, trip goals and achievements up to date with a
 * state: what the app does after every change, so a thing found, the goal it
 * meets and an achievement it earns arrive together.
 */
export function takeStock(
  state: GameState,
  content: Content,
): { state: GameState; earned: AchievementDef[]; met: GoalMet[] } {
  const goals = settleGoals(noteFinds(state), content);
  return { ...award(goals.state, content), met: goals.met };
}
