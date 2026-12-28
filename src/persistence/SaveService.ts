import type { GameState } from '../core/state';

/**
 * Where the game is kept. The game only ever talks to this, so a cloud-backed
 * one can replace the local one later without the rest noticing.
 */
export interface SaveService {
  load(): GameState | null;
  /** Whether it was written: false when storage is full or unavailable. */
  save(state: GameState): boolean;
  /** Puts what is kept by, one deep, and leaves nothing kept. False, and nothing changed, if it can't. */
  putBy(): boolean;
  /** The character put by, or null. */
  before(): GameState | null;
  /** Keeps the one put by again, and puts by what was kept. Null, and nothing changed, if it can't. */
  bringBack(): GameState | null;
}
