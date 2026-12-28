import type { GameState } from '../core/state';
import { migrateGameState } from './migrations';
import type { SaveService } from './SaveService';

export const STORAGE_KEY = 'hearth-and-harbour:save';
/** A save this build could not read is set aside here rather than destroyed. */
export const UNREADABLE_KEY = 'hearth-and-harbour:save:unreadable';
/** Whoever was here before the game was started over, or another save was loaded. */
export const BEFORE_KEY = 'hearth-and-harbour:save:before';

// Harvested from untitled-boomer-mmo, with one change: that one wiped a save
// it could not migrate. This one moves it aside, so a save from a newer build
// (an old cached page opening after an update) is never lost to a reload.
export class LocalStorageSaveService implements SaveService {
  load(): GameState | null {
    let raw: string | null;
    try {
      raw = localStorage.getItem(STORAGE_KEY);
    } catch {
      return null;
    }
    if (!raw) {
      return null;
    }
    let migrated: GameState | null = null;
    let upgraded = false;
    try {
      const parsed: unknown = JSON.parse(raw);
      migrated = migrateGameState(parsed);
      upgraded = migrated !== null && migrated !== parsed;
    } catch {
      // Unparsable, or a step threw on a shape it did not expect.
    }
    if (!migrated) {
      this.setAside(raw);
      return null;
    }
    if (upgraded) {
      // Persist the upgraded shape so the migration runs once, not every load.
      this.save(migrated);
    }
    return migrated;
  }

  save(state: GameState): boolean {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      return true;
    } catch {
      // Storage unavailable or full: report it rather than crash play.
      return false;
    }
  }

  putBy(): boolean {
    try {
      const kept = localStorage.getItem(STORAGE_KEY);
      if (kept) localStorage.setItem(BEFORE_KEY, kept);
      localStorage.removeItem(STORAGE_KEY);
      return true;
    } catch {
      return false;
    }
  }

  before(): GameState | null {
    try {
      const raw = localStorage.getItem(BEFORE_KEY);
      return raw ? migrateGameState(JSON.parse(raw)) : null;
    } catch {
      return null;
    }
  }

  bringBack(): GameState | null {
    const back = this.before();
    if (!back) return null;
    const kept = localStorage.getItem(STORAGE_KEY);
    if (!this.save(back)) return null;
    try {
      if (kept) localStorage.setItem(BEFORE_KEY, kept);
      else localStorage.removeItem(BEFORE_KEY);
      return back;
    } catch {
      // Whoever is here is not to be lost for the one coming back.
      if (kept) localStorage.setItem(STORAGE_KEY, kept);
      return null;
    }
  }

  private setAside(raw: string): void {
    try {
      localStorage.setItem(UNREADABLE_KEY, raw);
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
  }
}
