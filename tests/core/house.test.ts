import { describe, expect, it } from 'vitest';
import { actionDuration, advance, startAction } from '../../src/core/actions';
import { meets } from '../../src/core/achievements';
import type { Content } from '../../src/core/content';
import {
  REST_BASE,
  build,
  buildProblem,
  comfortOf,
  dressAsWorn,
  furnishingLock,
  houseRank,
  mayShow,
  quickerAtHome,
  restCap,
  restPerHour,
  restUp,
  restXp,
  show,
  trophyNews,
  type HouseResult,
} from '../../src/core/house';
import { newGame, type GameState } from '../../src/core/state';

const item = (id: string, more: object = {}) => ({
  id,
  name: id,
  description: '',
  value: 1,
  ...more,
});
const content: Content = {
  skills: {
    digging: { id: 'digging', name: 'Digging', verb: 'Digging', group: 'Gathering' },
    thieving: { id: 'thieving', name: 'Thieving', verb: 'Thieving', group: 'Roguery' },
  },
  items: {
    mud: item('mud'),
    hat: item('hat', { equip: { slot: 'head' } }),
    crown: item('crown', { equip: { slot: 'head' } }),
    spade: item('spade', { equip: { slot: 'main_hand' } }),
    tonic: item('tonic', {
      potion: { charges: 7, skills: ['digging'], effect: { kind: 'speed', percent: 10 } },
    }),
  },
  actions: {
    dig: {
      id: 'dig',
      skill: 'digging',
      name: 'Dig',
      level: 1,
      durationMs: 1000,
      xp: 10,
      gives: [{ item: 'mud', qty: 1 }],
    },
    make_hat: {
      id: 'make_hat',
      skill: 'digging',
      name: 'Hat',
      level: 1,
      durationMs: 1000,
      xp: 10,
      gives: [{ item: 'hat', qty: 1 }],
      uses: [{ item: 'mud', qty: 2 }],
    },
    pinch: {
      id: 'pinch',
      skill: 'thieving',
      name: 'Pinch',
      level: 1,
      durationMs: 1000,
      xp: 10,
      gives: [],
      steal: { baseChance: 50, damage: 1, stunMs: 1000, coins: [1, 2], loot: [] },
    } as unknown as Content['actions'][string],
  },
  house: {
    hearth: {
      id: 'hearth',
      name: 'Hearth',
      description: '',
      room: 'hall',
      coins: 100,
      uses: [{ item: 'mud', qty: 5 }],
      comfort: 4,
    },
    bench: {
      id: 'bench',
      name: 'Bench',
      description: '',
      room: 'hall',
      coins: 0,
      uses: [],
      needs: ['hearth'],
      comfort: 1,
      effect: { kind: 'speed', skills: ['digging'], percent: 5 },
    },
    bed: {
      id: 'bed',
      name: 'Bed',
      description: '',
      room: 'loft',
      coins: 0,
      uses: [],
      comfort: 2,
      effect: { kind: 'rest', hours: 16 },
    },
    fireback: {
      id: 'fireback',
      name: 'Fireback',
      description: '',
      room: 'hall',
      coins: 0,
      uses: [],
      comfort: 0,
      effect: { kind: 'restXp', percent: 25 },
    },
    stand: {
      id: 'stand',
      name: 'Stand',
      description: '',
      room: 'hall',
      coins: 0,
      uses: [],
      comfort: 1,
      spots: [
        { id: 'stand.head', name: 'Head', takes: ['head'] },
        { id: 'stand.hand', name: 'Hand', takes: ['main_hand'] },
      ],
    },
    shelf: {
      id: 'shelf',
      name: 'Shelf',
      description: '',
      room: 'hall',
      coins: 0,
      uses: [],
      comfort: 1,
      spots: [{ id: 'shelf.1', name: 'Shelf 1', takes: 'any' }],
    },
    wall: {
      id: 'wall',
      name: 'Wall',
      description: '',
      room: 'hall',
      coins: 0,
      uses: [],
      comfort: 0,
      trophies: true,
      stars: true,
    },
  },
  trophies: {
    cave: {
      id: 'cave',
      name: 'A claw',
      description: '',
      more: [
        { trips: 5, name: 'Another', description: '' },
        { trips: 9, name: 'Gilt', description: '' },
      ],
    },
  },
  achievements: Object.fromEntries(
    ['a', 'b', 'c', 'd', 'e'].map((id) => [
      id,
      { id, name: id, text: '', rule: { kind: 'furnished' as const, id: 'never' } },
    ]),
  ),
};
const HOUR = 3_600_000;
const fresh = newGame('Cody', 0);
const ok = (result: HouseResult): GameState => {
  if (!result.ok) throw new Error(result.reason);
  return result.state;
};
/** A character whose house holds these already. */
const with_ = (built: string[], more: Partial<GameState> = {}): GameState => ({
  ...fresh,
  ...more,
  house: { built, shown: {}, rested: 0, ...more.house },
});

describe('building', () => {
  it('takes the coins and the things, once, and says what is short', () => {
    const hearth = content.house!.hearth!;
    expect(buildProblem(fresh, hearth, content)).toBe('Needs 100 coins; you have 0.');
    const some = { ...fresh, coins: 150, bank: { mud: 4 } };
    expect(buildProblem(some, hearth, content)).toBe('Needs 5 mud; you have 4.');
    expect(build(some, 'hearth', content)).toEqual({
      ok: false,
      reason: 'Needs 5 mud; you have 4.',
    });
    const rich = { ...fresh, coins: 150, bank: { mud: 5, hat: 1 } };
    const done = ok(build(rich, 'hearth', content));
    expect(done).toMatchObject({ coins: 50, bank: { hat: 1 }, house: { built: ['hearth'] } });
    expect(done.bank).not.toHaveProperty('mud');
    expect(rich.house.built).toEqual([]);
    expect(build({ ...done, coins: 900, bank: { mud: 9 } }, 'hearth', content).ok).toBe(false);
  });

  it('wants what it stands on built first, and refuses what is not in the tables', () => {
    expect(furnishingLock(fresh, content.house!.bench!, content)).toBe('Needs this first: Hearth.');
    expect(build(fresh, 'bench', content).ok).toBe(false);
    expect(build(with_(['hearth']), 'bench', content).ok).toBe(true);
    for (const id of ['moat', 'constructor', '__proto__']) {
      expect(build(fresh, id, content).ok, id).toBe(false);
    }
  });

  it('rests you an hour when the hearth is first lit', () => {
    const lit = ok(build({ ...fresh, coins: 100, bank: { mud: 5 } }, 'hearth', content));
    expect(lit.house.rested).toBe(restPerHour(lit, content));
    expect(lit.house.rested).toBe(REST_BASE + 4);
  });
});

describe('showing things', () => {
  const home = with_(['stand', 'shelf'], { collection: ['hat', 'spade', 'crown'] });

  it('offers only what has been found and fits, and uses nothing up', () => {
    const [head] = content.house!.stand!.spots!;
    expect(mayShow(home, head!, content)).toEqual(['hat', 'crown']);
    expect(show(home, 'stand.head', 'spade', content).ok).toBe(false);
    expect(show(home, 'shelf.1', 'mud', content).ok).toBe(false);
    expect(show(home, 'nowhere.1', 'hat', content).ok).toBe(false);
    expect(show(with_([], { collection: ['hat'] }), 'shelf.1', 'hat', content).ok).toBe(false);
    const up = ok(show(home, 'stand.head', 'hat', content));
    expect(up.house.shown).toEqual({ 'stand.head': 'hat' });
    expect(up.bank).toBe(home.bank);
  });

  it('keeps a thing in one place: shown again, it moves', () => {
    const up = ok(show(home, 'stand.head', 'hat', content));
    const moved = ok(show(up, 'shelf.1', 'hat', content));
    expect(moved.house.shown).toEqual({ 'shelf.1': 'hat' });
    expect(ok(show(moved, 'shelf.1', null, content)).house.shown).toEqual({});
  });

  it('dresses a stand in what is worn, clearing what is bare', () => {
    const up = ok(show(home, 'stand.head', 'hat', content));
    const armed = { ...up, equipment: { main_hand: { item: 'spade', qty: 1 } } };
    expect(ok(dressAsWorn(armed, 'stand', content)).house.shown).toEqual({ 'stand.hand': 'spade' });
    expect(dressAsWorn(armed, 'bench', content).ok).toBe(false);
  });
});

describe('comfort', () => {
  it('adds what is built, what is shown (a find twice over), trophies and stars', () => {
    const state = with_(['hearth', 'stand', 'shelf', 'wall'], {
      collection: ['hat', 'crown'],
      dungeons: { cave: { clears: 1 } },
      achievements: ['a', 'b', 'c', 'd', 'e', 'gone'],
      house: {
        built: ['hearth', 'stand', 'shelf', 'wall'],
        // The crown is made by nothing, so it is a find; a hat is a hat.
        shown: { 'stand.head': 'hat', 'shelf.1': 'crown', 'lost.1': 'spade' },
        rested: 0,
      },
    });
    expect(comfortOf(state, content)).toEqual({
      total: 13,
      furnishings: 6,
      shown: 3,
      trophies: 3,
      stars: 1,
    });
    // Going back adds to a trophy, and to what it is worth.
    const often = (clears: number): GameState => ({ ...state, dungeons: { cave: { clears } } });
    expect([4, 5, 8, 9, 50].map((n) => comfortOf(often(n), content).trophies)).toEqual([
      3, 5, 5, 7, 7,
    ]);
    expect(trophyNews(often(4), often(20), content)).toEqual(['Another', 'Gilt']);
    expect(trophyNews(often(5), often(8), content)).toEqual([]);
    // Trophies and stars wait for a wall to go on.
    const bare = { ...state, house: { ...state.house, built: ['hearth'] } };
    expect(comfortOf(bare, content).total).toBe(4);
  });

  it('names the house, better as it goes, to the last', () => {
    expect(houseRank(0)).toEqual({ name: 'Four walls and an echo', next: 4 });
    expect(houseRank(25)).toEqual({ name: 'Snug', next: 42 });
    expect(houseRank(500).next).toBeNull();
  });

  it('counts for achievements: this one, so many, all, or so comfortable', () => {
    const state = with_(['hearth', 'bed']);
    expect(meets(state, { kind: 'furnished', id: 'hearth' }, content)).toBe(true);
    expect(meets(state, { kind: 'furnished', id: 'shelf' }, content)).toBe(false);
    expect(meets(state, { kind: 'furnished', count: 2 }, content)).toBe(true);
    expect(meets(state, { kind: 'furnished' }, content)).toBe(false);
    expect(meets(with_(Object.keys(content.house!)), { kind: 'furnished' }, content)).toBe(true);
    expect(meets(state, { kind: 'comfort', amount: 6 }, content)).toBe(true);
    expect(meets(state, { kind: 'comfort', amount: 7 }, content)).toBe(false);
    // A game whose tables hold no house has none finished.
    expect(meets(state, { kind: 'furnished' }, { ...content, house: {} })).toBe(false);
  });
});

describe('rest', () => {
  it('needs a hearth, and is banked by the hour up to a cap', () => {
    expect(restUp(with_(['bed']), HOUR, content).house.rested).toBe(0);
    const lit = with_(['hearth']);
    expect(restPerHour(lit, content)).toBe(24);
    expect(restUp(lit, HOUR, content).house.rested).toBe(24);
    expect(restUp(lit, HOUR / 2, content).house.rested).toBe(12);
    expect(restUp(lit, 100 * HOUR, content).house.rested).toBe(24 * 8);
    expect(restCap(with_(['hearth', 'bed']), content)).toBe(26 * 16);
    expect(restXp(lit, content)).toBe(50);
    expect(restXp(with_(['hearth', 'fireback']), content)).toBe(75);
    for (const nothing of [0, -5, Number.NaN, Infinity, 1000]) {
      expect(restUp(lit, nothing, content), String(nothing)).toBe(lit);
    }
  });

  it('never takes away rest already held', () => {
    const full = with_(['hearth'], { house: { built: ['hearth'], shown: {}, rested: 500 } });
    expect(restUp(full, HOUR, content)).toBe(full);
  });

  const at = (state: GameState, id: string): GameState => {
    const started = startAction(state, id, content);
    if (!started.ok) throw new Error(started.reason);
    return started.state;
  };
  const rested = (count: number, built = ['hearth']): GameState => ({
    ...fresh,
    house: { built, shown: {}, rested: count },
  });

  it('pays half as much XP again for so many completions, then stops', () => {
    const after = advance(at(rested(3), 'dig'), 5000, content);
    expect(after.house.rested).toBe(0);
    expect(after.skills.digging).toBe(3 * 15 + 2 * 10);
    expect(after.bank.mud).toBe(5);
  });

  it('is not spent on a theft', () => {
    const after = advance(at(rested(3), 'pinch'), 30_000, content);
    expect(after.house.rested).toBe(3);
  });

  it('comes out the same however the time is cut, with a potion and a bench at home', () => {
    const start = at(
      {
        ...rested(23, ['hearth', 'bench', 'fireback']),
        potion: { item: 'tonic', charges: 7 },
        bank: { mud: 30 },
      },
      'make_hat',
    );
    const whole = advance(start, 61_234, content);
    expect(whole.house.rested).toBeLessThan(23);
    for (const step of [1, 16, 333, 949, 7001]) {
      let state = start;
      for (let gone = 0; gone < 61_234; gone += step) {
        state = advance(state, Math.min(step, 61_234 - gone), content);
      }
      expect(state, `cut every ${step} ms`).toEqual(whole);
    }
  });
});

describe('a bench at home', () => {
  it('makes its trade quicker, added to a potion, and nothing else', () => {
    const { dig, pinch } = content.actions;
    const home = with_(['bench']);
    expect(quickerAtHome(home, dig!, content)).toBe(5);
    expect(quickerAtHome(home, pinch!, content)).toBe(0);
    expect(actionDuration(fresh, dig!, content)).toBe(1000);
    expect(actionDuration(home, dig!, content)).toBe(950);
    const drunk = { ...home, potion: { item: 'tonic', charges: 5 } };
    expect(actionDuration(drunk, dig!, content)).toBe(850);
  });
});
