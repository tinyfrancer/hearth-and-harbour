/** The sign the menus put by a dungeon's day, by its modifier's id, drawn in ink (`ink/signs.ts`). */
import { signIcon, type SignKind } from '../ink/signs';

const DAYS: Readonly<Record<string, SignKind>> = { slack_tide: 'slow', rich_pickings: 'loot' };

/** A modifier's icon by its id; never null. */
export const modifierIcon = (id: string): HTMLCanvasElement => signIcon(DAYS[id] ?? 'modifier');
