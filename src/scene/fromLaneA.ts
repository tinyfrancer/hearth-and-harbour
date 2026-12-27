/*
 * What the town takes from the core and the shell, in one place: the dungeon
 * table as a chart (`src/core/dungeons.ts`), the day's modifier and trips
 * (`src/core/progress.ts`), and small readers of the Shell's optional hooks.
 */
import type { Content, DungeonDef } from '../core/content';
import type { GameState } from '../core/state';
import type { Shell, ShellRequest } from '../ui/view';

export {
  dungeonStatus,
  dungeonsInOrder,
  GOLD_SEAL_TRIPS,
  type DungeonState,
  type DungeonStatus,
} from '../core/dungeons';
import { dungeonDef } from '../core/dungeons';

/** A dungeon's row on the chart: lane A's `DungeonDef`. */
export type ChartRow = DungeonDef;

/** A dungeon's chart row by id (its name and line), or undefined. */
export function chartRow(content: Content, id: string): ChartRow | undefined {
  return dungeonDef(content, id);
}

/** What the menus asked the town to open, taken once; null for a shell without the hook. */
export function takeRequest(shell: Shell | undefined): ShellRequest | null {
  return shell?.takeRequest?.() ?? null;
}

/** Tells the shell the chart opened, if it listens. */
export function chartOpened(shell: Shell | undefined): void {
  shell?.chartOpened?.();
}

/* ----- The day's modifier, and trips ----- */

export { effectWords, mayIdle, modifierDef } from '../core/progress';

/** Today's modifier on a dungeon, by the shell's clock and time zone; null without one. */
export function todaysModifier(shell: Shell | undefined, dungeon: string): string | null {
  try {
    return shell?.todaysModifier?.(dungeon) ?? null;
  } catch {
    return null;
  }
}

/** Sends the hero on trips to a dungeon, if the shell can and may: true if it did. */
export function sendIn(shell: Shell | undefined, dungeon: string): boolean {
  try {
    return shell?.sendIdle?.(dungeon) === true;
  } catch {
    return false;
  }
}

/** The dungeon the hero is away on trips to, if any (`GameState.idleRun`). */
export function idleRunOf(state: GameState): string | null {
  return state.idleRun?.dungeon ?? null;
}
