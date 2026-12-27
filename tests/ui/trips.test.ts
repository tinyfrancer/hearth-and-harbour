import { beforeEach, describe, expect, it, vi } from 'vitest';
import { GOLD_SEAL_TRIPS } from '../../src/core/dungeons';
import { modifierOn, localDay } from '../../src/core/progress';
import { newGame, type GameState } from '../../src/core/state';
import { xpForLevel } from '../../src/core/xp';
import { CONTENT } from '../../src/data';
import { LocalStorageSaveService } from '../../src/persistence/LocalStorageSaveService';
import { mountApp, type App } from '../../src/ui/app';
import type { Shell } from '../../src/ui/view';
import { IDLE_DUNGEON_ACTIVITY, doingNow } from '../../src/ui/atWork';

// Trips in the menus: the Dungeons card's day and what a first clear opens;
// sending the hero out, the strip and the Combat page showing it, the away
// report after a night of it. The town is a stand-in that keeps the Shell it
// was given.
let shell: Shell | undefined;
vi.mock('../../src/scene/townView', () => ({
  townView: (_state: unknown, _content: unknown, given: Shell) => {
    shell = given;
    return { el: document.createElement('div') };
  },
}));

const CAVE = 'tidepool_cave';
const GROTTO = 'brinebeards_grotto';
const HOUR = 60 * 60 * 1000;
let root: HTMLElement;
let clock: number;
const saves = () => new LocalStorageSaveService();
const saved = (): GameState => saves().load()!;
const q = <T extends HTMLElement>(selector: string): T => {
  const found = root.querySelector<T>(selector);
  if (!found) throw new Error(`nothing matches ${selector}`);
  return found;
};
const tab = (id: string): void => q<HTMLButtonElement>(`.tab[data-tab="${id}"]`).click();
/** Away to the bank and back to the Combat page: the page built afresh. */
const backToCombat = (): void => {
  tab('bank');
  tab('skills');
  if (!root.querySelector('[data-dungeons]')) {
    if (!root.querySelector('[data-combat]')) tab('skills');
    q<HTMLButtonElement>('[data-combat]').click();
  }
};

/** A character of some standing, with fish, on the Combat page. */
function onCombat(extra: Partial<GameState> = {}): App {
  const xp = xpForLevel(5);
  saves().save({
    ...newGame('Cody', clock),
    skills: { melee: xp, defence: xp, vitality: xp },
    equipment: { main_hand: { item: 'bronze_sword', qty: 1 } },
    food: { item: 'cooked_shrimp', qty: 40 },
    ...extra,
  });
  const app = mountApp(root, {
    saves: saves(),
    content: CONTENT,
    now: () => clock,
    utcOffset: () => 0,
  });
  q<HTMLButtonElement>('[data-combat]').click();
  return app;
}

beforeEach(() => {
  localStorage.clear();
  root = document.createElement('div');
  document.body.replaceChildren(root);
  clock = Date.UTC(2026, 9, 11, 12);
  shell = undefined;
});

describe('the Dungeons card', () => {
  it('shows each dungeon’s day, what the grotto will open, and the way to send the hero', () => {
    onCombat();
    const cave = q(`[data-dungeon-row="${CAVE}"]`);
    const day = modifierOn(localDay(clock), CAVE, CONTENT)!;
    expect(cave.querySelector('[data-modifier]')!.getAttribute('data-modifier')).toBe(day);
    expect(cave.querySelector('.day-name')!.textContent).toBe(
      `Today: ${CONTENT.modifiers![day]!.name}`,
    );
    // The grotto has no days of its own.
    expect(q(`[data-dungeon-row="${GROTTO}"] .dungeon-day`).hidden).toBe(true);
    const tier = q(`[data-dungeon-row="${GROTTO}"] [data-tier]`);
    expect(tier.getAttribute('data-unlocked')).toBe('false');
    expect(tier.textContent).toBe(
      'Its first clear unlocks tier 2, from level 20: deep-water fishing, driftwood, salt-iron to mine and smith, richer pockets to pick and somewhere new to fight. ' +
        'It opens Thistlewood Burrow too.',
    );
    // From the first day, wherever the boat goes.
    const sends = [...root.querySelectorAll('[data-idle-start]')];
    expect(sends.map((b) => b.getAttribute('data-idle-start'))).toEqual([CAVE, GROTTO]);
  });

  it('counts the trips home, and states tier 2 unlocked and what it brings', () => {
    onCombat({ dungeons: { [CAVE]: { clears: 3, bestMs: 81_000 }, [GROTTO]: { clears: 1 } } });
    expect(q(`[data-dungeon-row="${CAVE}"] [data-facts]`).textContent).toBe(
      'Recommended combat level 1 · 3 trips home',
    );
    const tier = q(`[data-dungeon-row="${GROTTO}"] [data-tier]`);
    expect(tier.getAttribute('data-unlocked')).toBe('true');
    expect(tier.textContent).toBe(
      'Tier 2 unlocked, from level 20: deep-water fishing, driftwood, salt-iron to mine and smith, richer pockets to pick and somewhere new to fight. ' +
        'Thistlewood Burrow is open.',
    );
    expect(root.querySelectorAll('[data-idle-start]')).toHaveLength(3);
  });

  it('folds each dungeon to one line to tap, and remembers which the player left open (wave 18)', () => {
    onCombat();
    const row = q(`[data-dungeon-row="${CAVE}"]`);
    const toggle = q<HTMLButtonElement>(`[data-dungeon-toggle="${CAVE}"]`);
    const body = q(`[data-dungeon-body="${CAVE}"]`);
    // Folded to begin with: the name and a line of where things stand.
    expect(body.hidden).toBe(true);
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    const day = CONTENT.modifiers![modifierOn(localDay(clock), CAVE, CONTENT)!]!.name;
    expect(row.querySelector('[data-summary]')!.textContent).toBe(`Open · Today: ${day}`);
    // No seal before a clear: a space that keeps the names lined up.
    expect(row.querySelector('[data-seal]')).toBeNull();
    toggle.click();
    expect(body.hidden).toBe(false);
    expect(toggle.getAttribute('aria-expanded')).toBe('true');
    // Kept open across a rebuild of the page.
    backToCombat();
    expect(q(`[data-dungeon-body="${CAVE}"]`).hidden).toBe(false);
    expect(q(`[data-dungeon-body="${GROTTO}"]`).hidden).toBe(true);
  });

  it('seals a cleared dungeon, in gold after enough trips home', () => {
    onCombat({ dungeons: { [CAVE]: { clears: GOLD_SEAL_TRIPS }, [GROTTO]: { clears: 1 } } });
    const seal = (id: string) =>
      q(`[data-dungeon-row="${id}"] [data-seal]`).getAttribute('data-seal');
    expect([seal(CAVE), seal(GROTTO)]).toEqual(['gold', 'cleared']);
  });

  it('turns the day over at local midnight in place, without a rebuild', () => {
    const app = onCombat();
    const card = q('[data-dungeons]');
    const shown = () => q(`[data-dungeon-row="${CAVE}"] [data-modifier]`).dataset.modifier;
    const before = shown();
    clock = Date.UTC(2026, 9, 12, 0, 0, 1);
    app.tick();
    expect(q('[data-dungeons]')).toBe(card);
    expect(shown()).toBe(modifierOn(localDay(clock), CAVE, CONTENT));
    expect(shown()).not.toBe(before);
  });
});

describe('a trip in the menus', () => {
  it('is sent from the card, shown on the Combat page and in the strip, and called home', () => {
    const app = onCombat();
    q(`[data-idle-start="${CAVE}"]`).click();
    expect(saved().idleRun).toMatchObject({ dungeon: CAVE, clock });
    expect(root.querySelector('.toast')!.textContent).toContain('rows out to Tidepool Cave');
    const panel = q(`[data-idle-run="${CAVE}"]`);
    expect(panel.textContent).toContain('Rowing out to room 1 of 4');
    expect(q('[data-now-doing]').textContent).toContain('Away at Tidepool Cave');
    // What the picture shows, written on its canvas: the boat, then the rooms, with who is met.
    const picture = panel.querySelector<HTMLCanvasElement>('.trip-stage')!;
    expect(picture.dataset.trip).toBe('rowing');
    const seen = new Set<string>();
    // Time passes: the panel and the strip move in place.
    for (let i = 0; i < 60; i += 1) {
      clock += 5000;
      app.tick();
      seen.add(`${picture.dataset.trip} ${Number(picture.dataset.foes) > 0}`);
    }
    for (const look of ['landing true', 'pools true', 'snapper true']) expect(seen).toContain(look);
    expect(panel.isConnected || !!root.querySelector('[data-idle-run]')).toBe(true);
    expect(q('[data-idle-tally]').textContent).toMatch(/trips? home · \d+ foes? felled/);
    expect(q('.now-strip').dataset.target).toBe('dungeons');
    expect(saved().idleRun ?? root.querySelector('[data-idle-run]')).toBeTruthy();
    q(`[data-idle-stop="${CAVE}"]`).click();
    expect(root.querySelector('[data-idle-run]')).toBeNull();
    expect(q('[data-now-doing]').textContent).toContain('Resting');
  });

  it('can be sent by the scene through the shell, and the strip takes the thumb to the card', () => {
    const app = onCombat();
    tab('town');
    expect(shell!.sendIdle!('thistlewood_burrow')).toBe(false);
    expect(root.querySelector('.toast')!.textContent).toBe('Clear Brinebeard’s Grotto.');
    expect(shell!.sendIdle!(CAVE)).toBe(true);
    // The strip follows on the next frame.
    app.tick();
    q('[data-now-doing]').click();
    expect(q(`[data-idle-run="${CAVE}"]`)).toBeTruthy();
  });

  it('reports a night of trips on return: trips, foes, food, loot, and a knock-out', () => {
    saves().save({
      ...newGame('Cody', clock),
      dungeons: { [GROTTO]: { clears: 1 } },
      food: { item: 'cooked_shrimp', qty: 30 },
      idleRun: {
        dungeon: GROTTO,
        clock,
        utcOffset: 0,
        modifier: null,
        packed: null,
        close: false,
        room: 0,
        walkMs: 1000,
        hp: 20,
        playerMs: 2400,
        foes: [],
        runs: 0,
        kills: 0,
        coins: 0,
        loot: {},
        eaten: 0,
        arrows: 0,
      },
    });
    clock += 8 * HOUR;
    mountApp(root, { saves: saves(), content: CONTENT, now: () => clock, utcOffset: () => 0 });
    const report = q('[role="dialog"]');
    expect(report.textContent).toContain('on trips to Brinebeard’s Grotto');
    expect(report.textContent).toMatch(
      /(No trip|trips?) home from Brinebeard’s Grotto, \d+ foes? felled/,
    );
    expect(report.textContent).toContain('Knocked out in Brinebeard’s Grotto.');
    expect(saved().idleRun).toBeNull();
  });
});

describe('goals, packing and the wall', () => {
  it('shows each dungeon’s goals and how far along they are, and pays one as it is met', () => {
    const app = onCombat({ dungeons: { [CAVE]: { clears: 9, idleRuns: 9 } } });
    const goal = () => q(`[data-goal="${CAVE}.trips"]`);
    expect(goal().textContent).toContain('9 of 10');
    expect(q(`[data-dungeon-row="${CAVE}"] [data-summary]`).textContent).toContain('Goals 0 of 3');
    q<HTMLButtonElement>(`[data-idle-start="${CAVE}"]`).click();
    for (let minute = 0; minute < 5; minute += 1) {
      clock += 60_000;
      app.tick();
    }
    expect(goal().getAttribute('data-met')).toBe('true');
    expect(goal().textContent).toContain('Done');
    expect(root.querySelector(`[data-award="${CAVE}.trips"]`)!.textContent).toContain(
      '500 coins and 2 bounty points',
    );
  });

  it('pays on load for what an older save had done already', () => {
    onCombat({ dungeons: { [CAVE]: { clears: 30, idleRuns: 30 } }, coins: 7 });
    expect(saved().dungeons[CAVE]!.goals).toEqual([`${CAVE}.trips`]);
    expect(saved().coins).toBe(507);
  });

  it('packs one thing for every trip, says what it does there, and puts it back on a second tap', () => {
    onCombat({ bank: { linen: 7 } });
    const cave = `[data-packing="${CAVE}"]`;
    const cell = (id: string) => q<HTMLButtonElement>(`${cave} [data-pack="${id}"]`);
    expect(cell('').getAttribute('aria-pressed')).toBe('true');
    cell('linen').click();
    expect(saved().tripPack).toBe('linen');
    expect(cell('linen').getAttribute('aria-pressed')).toBe('true');
    expect(q(`${cave} [data-pack-effect]`).textContent).toBe('Linen: 15% more of the usual drops.');
    expect(q(`${cave} [data-pack-stock]`).textContent).toContain('enough for 3 more');
    // One choice for every dungeon; what it brings is said for each.
    cell('feathers').click();
    expect(q(`[data-packing="${GROTTO}"] [data-pack-effect]`).textContent).toContain('mackerel');
    expect(q(`${cave} [data-pack-stock]`).textContent).toContain('go without');
    cell('feathers').click();
    expect(saved().tripPack).toBeNull();
  });

  it('says what the trip has with it, and that it ran out while away', () => {
    onCombat({ bank: { linen: 5 }, tripPack: 'linen' });
    q<HTMLButtonElement>(`[data-idle-start="${CAVE}"]`).click();
    expect(q('[data-idle-packed]').textContent).toBe('Packed: Linen');
    clock += HOUR;
    mountApp(root, { saves: saves(), content: CONTENT, now: () => clock, utcOffset: () => 0 });
    const report = q('[role="dialog"]').textContent!;
    expect(report).toContain('The linen ran out, so the later trips went without.');
    expect(report).toContain('Trip goal: Regular Passenger, for 500 coins and 2 bounty points');
    expect(report).toContain('Won for a trophy wall, once you build one: His other claw');
  });
});

describe('the hero at work on a trip', () => {
  it('rows out on lane B’s dungeon loop, strikes while fighting, and breathes between rooms', () => {
    const run = {
      dungeon: CAVE,
      clock,
      utcOffset: 0,
      modifier: null,
      packed: null,
      close: false,
      room: 0,
      walkMs: 5000,
      hp: 20,
      playerMs: 1200,
      foes: [],
      runs: 0,
      kills: 0,
      coins: 0,
      loot: {},
      eaten: 0,
      arrows: 0,
    };
    const state = { ...newGame('Cody', clock), idleRun: run };
    expect(doingNow(state, CONTENT).activity).toBe(IDLE_DUNGEON_ACTIVITY);
    const walking = { ...state, idleRun: { ...run, room: 2 } };
    expect(doingNow(walking, CONTENT).activity).toBeNull();
    const fighting = {
      ...state,
      idleRun: { ...run, room: 1, walkMs: 0, foes: [{ id: 'dock_rat', hp: 6, ms: 900 }] },
    };
    expect(doingNow(fighting, CONTENT)).toEqual({
      activity: CONTENT.skills.melee!.activity,
      fraction: 0.5,
      durationMs: 2400,
    });
  });
});
