import { beforeEach, describe, expect, it, vi } from 'vitest';
import { newGame } from '../../src/core/state';
import {
  LocalStorageSaveService,
  STORAGE_KEY,
  UNREADABLE_KEY,
} from '../../src/persistence/LocalStorageSaveService';

describe('LocalStorageSaveService', () => {
  const saves = new LocalStorageSaveService();

  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it('has nothing to load at first', () => {
    expect(saves.load()).toBeNull();
  });

  it('loads back what it saved', () => {
    const state = newGame('Cody', 42);
    expect(saves.save(state)).toBe(true);
    expect(saves.load()).toEqual(state);
  });

  it('puts whoever is here by, and brings them back in exchange', () => {
    const cody = newGame('Cody', 42);
    const meg = newGame('Meg', 43);
    expect(saves.before()).toBeNull();
    expect(saves.bringBack()).toBeNull();
    saves.save(cody);
    expect(saves.putBy()).toBe(true);
    expect(saves.load()).toBeNull();
    expect(saves.before()).toEqual(cody);
    saves.save(meg);
    expect(saves.bringBack()).toEqual(cody);
    expect(saves.load()).toEqual(cody);
    expect(saves.before()).toEqual(meg);
  });

  it('lets go of the copy when nobody is here to take its place', () => {
    saves.save(newGame('Cody', 42));
    saves.putBy();
    expect(saves.bringBack()?.name).toBe('Cody');
    expect(saves.before()).toBeNull();
  });

  it('changes nothing when it may not write', () => {
    saves.save(newGame('Cody', 42));
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('QuotaExceededError');
    });
    expect(saves.putBy()).toBe(false);
    expect(saves.load()?.name).toBe('Cody');
  });

  it('sets a corrupt save aside rather than crashing or destroying it', () => {
    localStorage.setItem(STORAGE_KEY, '{not json');
    expect(saves.load()).toBeNull();
    expect(localStorage.getItem(STORAGE_KEY)).toBeNull();
    expect(localStorage.getItem(UNREADABLE_KEY)).toBe('{not json');
  });

  it('sets a save from a newer build aside', () => {
    const future = JSON.stringify({ ...newGame('Cody', 42), version: 999 });
    localStorage.setItem(STORAGE_KEY, future);
    expect(saves.load()).toBeNull();
    expect(localStorage.getItem(UNREADABLE_KEY)).toBe(future);
  });

  it('reports a refused write instead of throwing', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('QuotaExceededError');
    });
    expect(saves.save(newGame('Cody', 42))).toBe(false);
  });
});
