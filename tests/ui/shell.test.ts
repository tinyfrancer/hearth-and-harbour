import { beforeEach, describe, expect, it, vi } from 'vitest';
import { modifierOn } from '../../src/core/progress';
import { newGame } from '../../src/core/state';
import { xpForLevel } from '../../src/core/xp';
import { CONTENT } from '../../src/data';
import { LocalStorageSaveService } from '../../src/persistence/LocalStorageSaveService';
import { mountApp } from '../../src/ui/app';
import type { Shell } from '../../src/ui/view';

// What the shell promises a scene. The town itself is swapped for a stand-in
// that only keeps hold of the Shell it was given.
let shell: Shell | undefined;
vi.mock('../../src/scene/townView', () => ({
  townView: (_state: unknown, _content: unknown, given: Shell) => {
    shell = given;
    return { el: document.createElement('div') };
  },
}));

let root: HTMLElement;
let clock: number;
const saved = () => new LocalStorageSaveService().load();
const click = (selector: string): void => root.querySelector<HTMLElement>(selector)!.click();

/** A character chopping pine, standing on the Town tab. */
function inTown() {
  const app = mountApp(root, {
    saves: new LocalStorageSaveService(),
    content: CONTENT,
    now: () => clock,
  });
  root.querySelector<HTMLInputElement>('input[name="character-name"]')!.value = 'Cody';
  root.querySelector<HTMLFormElement>('form')!.requestSubmit();
  click('[data-skill="woodcutting"]');
  click('[data-action="chop_pine"]');
  click('.tab[data-tab="town"]');
  return app;
}

beforeEach(() => {
  localStorage.clear();
  root = document.createElement('div');
  document.body.replaceChildren(root);
  clock = 1000;
  shell = undefined;
});

describe('the shell a scene is given', () => {
  it('leaves the idle clock running while the town is on screen', () => {
    const app = inTown();
    clock += 3000;
    app.tick();
    clock += 3000;
    app.tick();
    app.save();
    expect(saved()?.bank).toEqual({ pine_logs: 2 });
  });

  it('sends the hero out and calls them home, without rebuilding the town', () => {
    const app = inTown();
    const screen = root.querySelector('#screen')!.firstElementChild;
    expect(shell!.sendIdle!('tidepool_cave')).toBe(true);
    expect(saved()).toMatchObject({ action: null, idleRun: { dungeon: 'tidepool_cave' } });
    expect(root.querySelector('.toast')!.textContent).toBe(
      'Your hero rows out to Tidepool Cave, and keeps going back until called home.',
    );
    clock += 5000;
    app.tick();
    shell!.callHome!();
    expect(saved()!.idleRun).toBeNull();
    expect(root.querySelector('#screen')!.firstElementChild).toBe(screen);
  });

  it('will not send the hero where the boat does not go, and says why', () => {
    inTown();
    expect(shell!.sendIdle!('thistlewood_burrow')).toBe(false);
    expect(root.querySelector('.toast')!.textContent).toBe(
      CONTENT.dungeons!.thistlewood_burrow!.unlockText,
    );
    // What was under way goes on.
    expect(saved()!.action?.id).toBe('chop_pine');
  });

  it('opens the notice board from town', () => {
    inTown();
    expect(shell!.openBounties).toBeDefined();
    shell!.openBounties!();
    expect(root.querySelector('.tab[aria-current="page"]')?.getAttribute('data-tab')).toBe(
      'skills',
    );
    expect(root.querySelector('[data-bounty]')).not.toBeNull();
    expect(root.textContent).toContain('Bounty points');
  });
});

describe('a save from when dungeons were played by hand', () => {
  const run = {
    dungeon: 'brinebeards_grotto',
    scene: 1,
    spoils: { loot: { doubloon: 4 }, coins: 30, xp: { melee: 50 }, kills: { deckhand: 2 } },
    data: { room: 'tide_pools', battle: { seed: 9, clock: 1200 } },
  };

  it('brings home what a run left part way had picked up, once, and ends it', () => {
    const app = inTown();
    app.save();
    new LocalStorageSaveService().save({ ...saved()!, run });
    const open = (after: number): void => {
      root.replaceChildren();
      clock += after;
      const again = mountApp(root, {
        saves: new LocalStorageSaveService(),
        content: CONTENT,
        now: () => clock,
      });
      again.save();
    };
    open(20_000);
    expect(saved()).toMatchObject({
      run: null,
      bank: { doubloon: 4 },
      coins: 30,
      skills: { melee: 50 },
      bestiary: { deckhand: { kills: 2 } },
      // It was never finished: no clear.
      dungeons: {},
    });
    expect(root.textContent).toContain('What you carried came home with you.');
    open(20_000);
    expect(saved()).toMatchObject({ bank: { doubloon: 4 }, coins: 30 });
  });
});

describe('the harbour chart, asked for from the menus', () => {
  it('opens the Town tab with the chart asked for, taken once', () => {
    inTown();
    click('.tab[data-tab="skills"]');
    // Twice: the first comes back to the woodcutting page, the second to the list.
    click('.tab[data-tab="skills"]');
    click('[data-combat]');
    click('[data-dungeons] > button.primary');
    expect(root.querySelector('.tab[data-tab="town"]')!.getAttribute('aria-current')).toBe('page');
    expect(shell!.takeRequest!()).toBe('chart');
    expect(shell!.takeRequest!()).toBeNull();
  });

  it('asks nothing of a town opened by its tab', () => {
    inTown();
    expect(shell!.takeRequest!()).toBeNull();
  });

  it('drops a request the town did not take before the tab was left', () => {
    inTown();
    click('.tab[data-tab="skills"]');
    // Twice: the first comes back to the woodcutting page, the second to the list.
    click('.tab[data-tab="skills"]');
    click('[data-combat]');
    click('[data-dungeons] > button.primary');
    const asked = shell!;
    click('.tab[data-tab="bank"]');
    click('.tab[data-tab="town"]');
    expect(asked.takeRequest!()).toBeNull();
    expect(shell!.takeRequest!()).toBeNull();
  });

  it("pays a dungeon's first clear once, as its first trip comes home, and says so", () => {
    const xp = xpForLevel(10);
    new LocalStorageSaveService().save({
      ...newGame('Cody', clock),
      skills: { melee: xp, defence: xp, vitality: xp },
      seen: ['town.pan'],
    });
    const app = mountApp(root, {
      saves: new LocalStorageSaveService(),
      content: CONTENT,
      now: () => clock,
    });
    click('.tab[data-tab="town"]');
    expect(shell!.sendIdle!('tidepool_cave')).toBe(true);
    const said: string[] = [];
    const clears = (): number => saved()!.dungeons.tidepool_cave?.clears ?? 0;
    const until = (n: number): void => {
      for (let i = 0; i < 400 && clears() < n; i += 1) {
        clock += 5000;
        app.tick();
        app.save();
        for (const el of root.querySelectorAll('.toast')) said.push(el.textContent!);
      }
      expect(clears()).toBe(n);
    };
    until(1);
    const words =
      'First clear of Tidepool Cave! In your hand: a Bronze sword. In your food slot: 5 Cooked shrimp.';
    expect(said.some((line) => line.includes(words))).toBe(true);
    expect(saved()!.equipment.main_hand).toEqual({ item: 'bronze_sword', qty: 1 });
    expect(saved()!.food?.item).toBe('cooked_shrimp');
    root.querySelectorAll('.toast').forEach((el) => el.remove());
    said.length = 0;
    until(2);
    expect(said.some((line) => line.includes('First clear'))).toBe(false);
    expect(saved()!.bank.bronze_sword).toBeUndefined();
  });
});

describe('the day’s modifier, for a scene (S16)', () => {
  it('names today’s modifier by the app’s clock and the phone’s time zone, turning at local midnight', () => {
    // 23:30 UTC: still the 11th in London's winter, already the 12th an hour ahead.
    clock = Date.UTC(2026, 9, 11, 23, 30);
    const at = (utcOffset: number): (string | null)[] => {
      root.replaceChildren();
      shell = undefined;
      mountApp(root, {
        saves: new LocalStorageSaveService(),
        content: CONTENT,
        now: () => clock,
        utcOffset: () => utcOffset,
      });
      if (!saved()) {
        root.querySelector<HTMLInputElement>('input[name="character-name"]')!.value = 'Cody';
        root.querySelector<HTMLFormElement>('form')!.requestSubmit();
      }
      click('.tab[data-tab="town"]');
      return [
        shell!.todaysModifier!('brinebeards_grotto'),
        shell!.todaysModifier!('tidepool_cave'),
      ];
    };
    const day = (d: number): (string | null)[] => [
      modifierOn(d, 'brinebeards_grotto', CONTENT),
      modifierOn(d, 'tidepool_cave', CONTENT),
    ];
    const eleventh = Math.floor(Date.UTC(2026, 9, 11) / 86_400_000);
    expect(at(0)).toEqual(day(eleventh));
    expect(at(60)).toEqual(day(eleventh + 1));
    expect(shell!.todaysModifier!('unknown_2')).toBeNull();
  });
});

describe('things remembered for a scene (wave 16)', () => {
  const reopen = (after: number): void => {
    root.replaceChildren();
    clock += after;
    shell = undefined;
    mountApp(root, { saves: new LocalStorageSaveService(), content: CONTENT, now: () => clock });
    click('.tab[data-tab="town"]');
  };

  it('remembers a key at once, in the save, through a reload', () => {
    inTown();
    expect(shell!.remembered!('town.pan')).toBe(false);
    shell!.remember!('town.pan');
    expect(shell!.remembered!('town.pan')).toBe(true);
    // Saved there and then, without waiting for the next save.
    expect(saved()!.seen).toEqual(['town.pan']);
    reopen(5_000);
    expect(shell!.remembered!('town.pan')).toBe(true);
    expect(shell!.remembered!('cave.lesson.attack')).toBe(false);
  });

  it('keeps each key once, in the order remembered, and ignores keys of the wrong shape', () => {
    inTown();
    for (const key of ['cave.lesson.attack', 'town.pan', 'cave.lesson.attack']) {
      shell!.remember!(key);
    }
    shell!.remember!('not a key');
    shell!.remember!('x'.repeat(49));
    expect(saved()!.seen).toEqual(['cave.lesson.attack', 'town.pan']);
    expect(shell!.remembered!('not a key')).toBe(false);
  });

  it('does not rebuild the screen under the scene, nor disturb the idle task', () => {
    const app = inTown();
    const screen = root.querySelector('#screen')!.firstElementChild;
    clock += 3000;
    app.tick();
    shell!.remember!('town.pan');
    expect(root.querySelector('#screen')!.firstElementChild).toBe(screen);
    expect(saved()!.bank).toEqual({ pine_logs: 1 });
  });
});
