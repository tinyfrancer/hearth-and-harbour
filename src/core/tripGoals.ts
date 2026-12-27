import type { Content, DungeonDef, TripGoalDef } from './content';
import type { DungeonRecord, GameState } from './state';

/**
 * Trip goals: things to aim for at each dungeon, trip after trip. Each rule in
 * a sentence:
 * - A goal counts something the save keeps already: trips home, close calls,
 *   trips with something packed, or the different things found on those met there (the bestiary's), so what
 *   was done before there were goals counts too.
 * - It is met once and pays once, in coins and bounty points.
 * - Goals are looked for after every change, live or on return, never inside
 *   `advance`, as achievements are, so they cannot bend time.
 */

/** A goal met, and where. */
export interface GoalMet {
  dungeon: DungeonDef;
  goal: TripGoalDef;
}

/** Every different thing those met in a dungeon can be found with, in the order of its cast. */
export function dungeonFinds(dungeon: DungeonDef): string[] {
  return [
    ...new Set(
      (dungeon.cast ?? []).flatMap((foe) => [
        ...foe.always.map(({ item }) => item),
        ...foe.rare.map(({ item }) => item),
        ...(foe.pick?.items ?? []),
      ]),
    ),
  ];
}

/** Those of them found so far. */
function found(state: GameState, dungeon: DungeonDef): number {
  const seen = new Set((dungeon.cast ?? []).flatMap((foe) => state.bestiary[foe.id]?.seen ?? []));
  return dungeonFinds(dungeon).filter((item) => seen.has(item)).length;
}

/** How far along a goal is, and what it asks for; never more than it asks. */
export function goalProgress(
  state: GameState,
  dungeon: DungeonDef,
  goal: TripGoalDef,
): { have: number; need: number } {
  const record: Partial<DungeonRecord> = state.dungeons[dungeon.id] ?? {};
  const { rule } = goal;
  switch (rule.kind) {
    case 'trips':
      return { have: Math.min(record.clears ?? 0, rule.count), need: rule.count };
    case 'closeCalls':
      return { have: Math.min(record.closeCalls ?? 0, rule.count), need: rule.count };
    case 'packed':
      return { have: Math.min(record.packed ?? 0, rule.count), need: rule.count };
    case 'finds': {
      const need = rule.count ?? dungeonFinds(dungeon).length;
      return { have: Math.min(found(state, dungeon), need), need };
    }
  }
}

/** Whether a goal has been met, and so paid for. */
export const goalMet = (state: GameState, dungeonId: string, goalId: string): boolean =>
  state.dungeons[dungeonId]?.goals?.includes(goalId) ?? false;

/** The goals met between two states, in table order. */
export function goalsMetSince(before: GameState, after: GameState, content: Content): GoalMet[] {
  return Object.values(content.dungeons ?? {}).flatMap((dungeon) =>
    (dungeon.goals ?? [])
      .filter(({ id }) => goalMet(after, dungeon.id, id) && !goalMet(before, dungeon.id, id))
      .map((goal) => ({ dungeon, goal })),
  );
}

/**
 * The state with every goal it now shows met, marked and paid, and those just
 * met; the same state and none if nothing is new. A dungeon nobody has come
 * home from yet has no goals to meet.
 */
export function settleGoals(
  state: GameState,
  content: Content,
): { state: GameState; met: GoalMet[] } {
  const met: GoalMet[] = [];
  let { coins, bountyPoints, dungeons } = state;
  for (const dungeon of Object.values(content.dungeons ?? {})) {
    const record = state.dungeons[dungeon.id];
    if (!record || dungeon.comingSoon) continue;
    const now = (dungeon.goals ?? []).filter((goal) => {
      if (goalMet(state, dungeon.id, goal.id)) return false;
      const { have, need } = goalProgress(state, dungeon, goal);
      return need > 0 && have >= need;
    });
    if (now.length === 0) continue;
    for (const goal of now) {
      coins += goal.reward.coins;
      bountyPoints += goal.reward.bountyPoints;
      met.push({ dungeon, goal });
    }
    const goals = [...(record.goals ?? []), ...now.map(({ id }) => id)];
    dungeons = { ...dungeons, [dungeon.id]: { ...record, goals } };
  }
  return met.length > 0
    ? { state: { ...state, coins, bountyPoints, dungeons }, met }
    : { state, met };
}
