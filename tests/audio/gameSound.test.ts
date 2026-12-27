import { describe, expect, it } from 'vitest';
import { GameSound, soundSettings, type Speaker } from '../../src/audio/gameSound';
import type { Whereabouts } from '../../src/audio/heard';
import { newGame, type GameState } from '../../src/core/state';
import { CONTENT } from '../../src/data';
import { memoryPrefs } from '../../src/persistence/Prefs';

const fresh = newGame('Cody', 5);
const menus: Whereabouts = { page: 'menus', dusk: false };

function heard(): { speaker: Speaker; said: string[] } {
  const said: string[] = [];
  return {
    said,
    speaker: {
      wake: () => said.push('wake'),
      configure: ({ on, volume, places }) => said.push(`${on} ${volume} ${places}`),
      play: (cue, level = 1) => said.push(level < 1 ? `${cue} far off` : cue),
      enter: () => undefined,
    },
  };
}

describe('the sound’s settings', () => {
  it('are on to begin with, and remembered once changed', () => {
    const prefs = memoryPrefs();
    expect(soundSettings(prefs)).toEqual({ on: true, volume: 0.7, places: true });
    new GameSound(prefs, CONTENT).choose({ on: false, volume: 0.25 });
    expect(soundSettings(prefs)).toEqual({ on: false, volume: 0.25, places: true });
    new GameSound(prefs, CONTENT).choose({ on: true, places: false });
    expect(soundSettings(prefs)).toEqual({ on: true, volume: 0.25, places: false });
  });

  it('do without a volume that makes no sense', () => {
    for (const bad of ['loud', '-1', '7', 'NaN'])
      expect(soundSettings(memoryPrefs({ 'sound-volume': bad })).volume).toBe(0.7);
    expect(soundSettings(memoryPrefs({ 'sound-volume': '0' })).volume).toBe(0);
  });

  it('start the sound from the tap that asks for it, and not from the one that stops it', () => {
    const { speaker, said } = heard();
    const sound = new GameSound(memoryPrefs(), CONTENT, speaker);
    sound.choose({ on: false });
    sound.choose({ on: true });
    expect(said).toEqual(['false 0.7 true', 'true 0.7 true', 'wake']);
  });
});

describe('what is worth hearing', () => {
  const make = () => {
    const { speaker, said } = heard();
    return { sound: new GameSound(memoryPrefs(), CONTENT, speaker), said };
  };

  it('is the best of a moment’s news, once', () => {
    const { sound, said } = make();
    sound.news('level');
    sound.news('triumph');
    sound.news('award');
    sound.frame(menus, fresh);
    sound.frame(menus, fresh);
    expect(said).toEqual(['triumph']);
  });

  it('is one bell for all of the time away', () => {
    const { sound, said } = make();
    sound.news('level');
    sound.news('award');
    sound.welcome();
    sound.frame(menus, fresh);
    expect(said).toEqual(['home']);
  });

  it('is a button’s own knock only when it did nothing with a sound', () => {
    const { sound, said } = make();
    sound.pressed(false);
    sound.pressed(true);
    sound.did(fresh, { ...fresh, coins: fresh.coins + 5 });
    sound.pressed(false);
    sound.pressed(false);
    expect(said).toEqual(['tap', 'turn', 'coins', 'tap']);
  });

  it('is work close by, or a long way off from another page', () => {
    const { sound, said } = make();
    const action = Object.values(CONTENT.actions).find(({ skill }) => skill === 'woodcutting')!;
    const before: GameState = { ...fresh, action: { id: action.id, progressMs: 0 } };
    const after = { ...before, mastery: { [action.id]: 1 } };
    sound.time(before, after, { page: 'skill', skill: 'woodcutting', dusk: false });
    sound.time(before, after, { page: 'skill', skill: 'fishing', dusk: false });
    sound.time(before, after, menus);
    expect(said).toEqual(['chop', 'chop far off', 'chop far off']);
  });
});
