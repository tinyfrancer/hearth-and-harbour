import { describe, expect, it } from 'vitest';
import { deed, passed, placeOf, type Whereabouts } from '../../src/audio/heard';
import { advance, startAction } from '../../src/core/actions';
import { sell } from '../../src/core/bank';
import { startFight } from '../../src/core/combat';
import { equip } from '../../src/core/equipment';
import { build } from '../../src/core/house';
import { startIdleRun } from '../../src/core/idleRun';
import { newGame, type GameState } from '../../src/core/state';
import { CONTENT } from '../../src/data';
import { characterAt } from '../data/fighting';

const fresh = newGame('Cody', 5);
const FRAME = 100;

/** Every cue of `ms` of play, a frame at a time, and how it ended. */
function listen(state: GameState, ms: number): { cues: string[]; end: GameState } {
  const cues: string[] = [];
  let now = state;
  for (let at = 0; at < ms; at += FRAME) {
    const next = advance(now, FRAME, CONTENT);
    cues.push(...passed(now, next, CONTENT).map(({ cue }) => cue));
    now = next;
  }
  return { cues, end: now };
}
const started = (state: GameState, id: string): GameState => {
  const result = startAction(state, id, CONTENT);
  if (!result.ok) throw new Error(result.reason);
  return result.state;
};
const count = (cues: string[], cue: string): number => cues.filter((c) => c === cue).length;

describe('what is heard', () => {
  it('is one chop for each log that lands, and a tune for a level', () => {
    const action = Object.values(CONTENT.actions).find(
      ({ skill, level }) => skill === 'woodcutting' && level === 1,
    )!;
    const { cues, end } = listen(started(fresh, action.id), 60_000);
    const logs = Object.values(end.bank).reduce((sum, n) => sum + n, 0);
    expect(count(cues, 'chop')).toBeGreaterThan(5);
    expect(count(cues, 'chop')).toBeLessThanOrEqual(logs);
    expect(count(cues, 'level')).toBeGreaterThan(0);
  });

  it('has a sound for every kind of work there is', () => {
    const skills = new Set(Object.values(CONTENT.actions).map(({ skill }) => skill));
    for (const skill of skills) {
      const action = Object.values(CONTENT.actions).find((a) => a.skill === skill)!;
      const before: GameState = { ...fresh, action: { id: action.id, progressMs: 0 } };
      const after: GameState = action.steal
        ? { ...before, marks: { [action.id]: { picked: 1, caught: 0, seen: [] } } }
        : { ...before, mastery: { [action.id]: 1 } };
      expect(passed(before, after, CONTENT), skill).toHaveLength(1);
    }
  });

  it('is a fight’s blows, and a foe going down', () => {
    const fight = startFight(characterAt(15), 'dock_rat', CONTENT);
    if (!fight.ok) throw new Error(fight.reason);
    const { cues, end } = listen(fight.state, 60_000);
    expect(count(cues, 'strike')).toBeGreaterThan(3);
    expect(count(cues, 'felled')).toBe(end.fight!.kills);
  });

  it('is a trip’s fights, and the bell each time it comes home', () => {
    const sent = startIdleRun(characterAt(20), 'tidepool_cave', CONTENT, 0, 0);
    if (!sent.ok) throw new Error(sent.reason);
    expect(deed(characterAt(20), sent.state)).toBe('row');
    const { cues, end } = listen(sent.state, 20 * 60_000);
    expect(count(cues, 'strike')).toBeGreaterThan(5);
    expect(count(cues, 'home')).toBe(end.idleRun!.runs);
    expect(count(cues, 'home')).toBeGreaterThan(0);
    expect(count(cues, 'triumph')).toBe(1);
  });

  it('is nothing when nothing happened', () => {
    expect(passed(fresh, fresh, CONTENT)).toEqual([]);
    expect(passed(fresh, { ...fresh, savedAt: 9 }, CONTENT)).toEqual([]);
    expect(deed(fresh, { ...fresh, savedAt: 9 })).toBeNull();
  });
});

describe('a deed', () => {
  const rich: GameState = {
    ...fresh,
    coins: 100_000,
    bank: Object.fromEntries(Object.keys(CONTENT.items).map((id) => [id, 500])),
  };
  it('sounds like what it was', () => {
    expect(deed(rich, sell(rich, 'pine_logs', 5, CONTENT))).toBe('coins');
    const worn = equip(rich, 'linen_tunic', CONTENT);
    expect(worn.ok && deed(rich, worn.state)).toBe('wear');
    const built = build(rich, 'hearth', CONTENT);
    expect(built.ok && deed(rich, built.state)).toBe('build');
  });
});

describe('a place', () => {
  const at = (page: Whereabouts['page'], extra: Partial<Whereabouts> = {}): Whereabouts => ({
    page,
    dusk: false,
    ...extra,
  });
  it('follows the player, the hour and the fire', () => {
    expect(placeOf(at('title'), null, CONTENT)).toBe('harbour-dusk');
    expect(placeOf(at('town'), fresh, CONTENT)).toBe('harbour-day');
    expect(placeOf(at('town', { dusk: true }), fresh, CONTENT)).toBe('harbour-dusk');
    expect(placeOf(at('house'), fresh, CONTENT)).toBe('indoors');
    const warm = { ...fresh, house: { ...fresh.house, built: ['hearth'] } };
    expect(placeOf(at('house'), warm, CONTENT)).toBe('hearth');
    expect(placeOf(at('menus'), fresh, CONTENT)).toBe('far');
  });

  it('is a workplace only while the work is being done', () => {
    const action = Object.values(CONTENT.actions).find(
      ({ skill, level }) => skill === 'woodcutting' && level === 1,
    )!;
    const page = at('skill', { skill: 'woodcutting' });
    expect(placeOf(page, fresh, CONTENT)).toBe('far');
    expect(placeOf(page, started(fresh, action.id), CONTENT)).toBe('woods');
    expect(placeOf(at('skill', { skill: 'fishing' }), started(fresh, action.id), CONTENT)).toBe(
      'far',
    );
  });

  it('goes with the boat, and has a sound of its own for every dungeon', () => {
    const sent = startIdleRun(characterAt(20), 'tidepool_cave', CONTENT, 0, 0);
    if (!sent.ok) throw new Error(sent.reason);
    expect(placeOf(at('dungeons'), sent.state, CONTENT)).toBe('boat');
    const heard = Object.values(CONTENT.dungeons!)
      .filter(({ idle }) => idle)
      .map(({ id: dungeon }) =>
        placeOf(
          at('dungeons'),
          { ...sent.state, idleRun: { ...sent.state.idleRun!, dungeon, room: 2 } },
          CONTENT,
        ),
      );
    expect(new Set(heard).size).toBe(heard.length);
  });
});
