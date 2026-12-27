import { beforeEach, describe, expect, it } from 'vitest';
import { FURNISHING2, LADDER_AT, ROOMS2 } from '../../src/art/houseArt';
import { newGame, type GameState } from '../../src/core/state';
import { CONTENT } from '../../src/data';
import { LocalStorageSaveService } from '../../src/persistence/LocalStorageSaveService';
import { mountApp, type App } from '../../src/ui/app';
import {
  besideIt,
  comeHome,
  hotspotBox,
  houseLight,
  jumpHome,
  scrollToSpot,
  stepHome,
  type AtHome,
} from '../../src/ui/houseScene';

// Your house (S18), driven the way a thumb would, against real storage.
let root: HTMLElement;
let clock: number;
const HOUR = 3_600_000;
const saves = () => new LocalStorageSaveService();
const saved = (): GameState => saves().load()!;
const find = <T extends HTMLElement>(selector: string) => root.querySelector<T>(selector);
const q = <T extends HTMLElement>(selector: string): T => {
  const found = find<T>(selector);
  if (!found) throw new Error(`nothing matches ${selector}`);
  return found;
};
const press = (label: string): void => {
  const found = [...root.querySelectorAll('button')].find((b) => b.textContent === label);
  if (!found) throw new Error(`no button says ${label}`);
  found.click();
};
const tap = (selector: string): void => q<HTMLButtonElement>(selector).click();
const tab = (id: string): void => tap(`.tab[data-tab="${id}"]`);
const toasts = (): string => [...root.querySelectorAll('.toast')].map((t) => t.textContent).join();

const START = { coins: 250, bank: { pine_logs: 30, seashells: 10 } };
function playing(extra: Partial<GameState> = {}): App {
  saves().save({ ...newGame('Cody', clock), ...extra });
  return mountApp(root, { saves: saves(), content: CONTENT, now: () => clock });
}
const goIn = (): void => {
  tab('character');
  tap('[data-house-door]');
};
const house = (built: string[], shown = {}, rested = 0) => ({ house: { built, shown, rested } });

beforeEach(() => {
  localStorage.clear();
  root = document.createElement('div');
  document.body.replaceChildren(root);
  clock = 1000;
});

describe('the house page', () => {
  it('opens from the character sheet and goes back there', () => {
    playing();
    tab('character');
    expect(q('[data-house-door]').textContent).toContain('Comfort 0');
    tap('[data-house-door]');
    expect(q('h1').textContent).toBe('Your house');
    expect(q('[data-standing]').textContent).toContain('Four walls and an echo');
    press('‹ Character');
    expect(find('[data-house]')).toBeNull();
    expect(q('h1').textContent).toBe('Character');
  });

  it('is where it was left after a look at another tab, and a second tap on its own tab leaves it', () => {
    playing();
    goIn();
    tab('bank');
    expect(q('h1').textContent).toBe('Bank');
    tab('character');
    expect(find('[data-house]')).not.toBeNull();
    tab('character');
    expect(find('[data-house]')).toBeNull();
  });

  it('builds the hearth out of the purse and the bank, and rests you by it', () => {
    playing(START);
    goIn();
    expect(q('[data-house-spot="hearth"]').classList.contains('ready')).toBe(true);
    expect(find('[data-house-spot="rug"]')).toBeNull();
    tap('[data-house-spot="hearth"]');
    expect(q('[data-build="hearth"]').textContent).toBe('Build for 250 coins');
    tap('[data-build="hearth"]');
    expect(toasts()).toContain('Done: The hearth.');
    expect(saved()).toMatchObject({
      coins: 0,
      bank: { pine_logs: 5 },
      house: { built: ['hearth'], rested: 24 },
      achievements: expect.arrayContaining(['first_fire']),
    });
    expect(q('[data-standing]').textContent).toContain('Comfort 4');
    expect(q('[data-rested]').textContent).toBe(
      'Rested: the next 24 things you gather or make pay 50% more XP.',
    );
    // What it opens the way to can be seen now, and wants more than there is.
    expect(q('[data-house-spot="rug"]').classList.contains('dear')).toBe(true);
    tap('[data-todo="rug"]');
    expect(q<HTMLButtonElement>('[data-build="rug"]').disabled).toBe(true);
    expect(q('[data-house-sheet]').textContent).toContain('Needs 1,000 coins; you have 0.');
  });

  it('says what has to come first, and what waits on tier 2', () => {
    playing(START);
    goIn();
    expect(q('[data-todo="bed"]').textContent).toContain('Needs this first: The loft.');
    expect(q('[data-todo="chandelier"]').textContent).toContain('Not yet.');
  });

  it('shows finds on a shelf, moves them, and dresses the stand as you are', () => {
    playing({
      ...house(['hearth', 'loft', 'cabinet', 'armour_stand']),
      bank: { pearl: 1 },
      collection: ['pine_logs', 'pearl', 'iron_helmet'],
      equipment: { head: { item: 'iron_helmet', qty: 1 } },
    });
    goIn();
    tap('[data-house-spot="cabinet"]');
    tap('[data-place="cabinet.1"]');
    const offered = [...root.querySelectorAll('[data-show]')].map((b) =>
      b.getAttribute('data-show'),
    );
    // Finds first, then the rest, and nothing not found yet.
    expect(offered).toEqual(['pearl', 'pine_logs', 'iron_helmet']);
    tap('[data-show="pearl"]');
    expect(saved().house.shown).toEqual({ 'cabinet.1': 'pearl' });
    expect(saved().bank).toEqual({ pearl: 1 });
    // The card stays open on the same place, to change your mind.
    expect(q('[data-house-picker]').getAttribute('data-house-picker')).toBe('cabinet.1');
    tap('[data-place="cabinet.2"]');
    tap('[data-show="pearl"]');
    expect(saved().house.shown).toEqual({ 'cabinet.2': 'pearl' });
    press('Leave it empty');
    expect(saved().house.shown).toEqual({});
    press('Close');
    expect(q('[data-house-sheet]').hidden).toBe(true);
    tap('[data-house-spot="armour_stand"]');
    press('Dress it as you are now');
    expect(saved().house.shown).toEqual({ 'armour_stand.head': 'iron_helmet' });
  });

  it('adds to a trophy for going back, and says when something next joins it', () => {
    playing({ ...house(['trophy_wall']), dungeons: { tidepool_cave: { clears: 30 } } });
    goIn();
    tap('[data-house-spot="trophy_wall"]');
    expect(q('[data-trophy-more="tidepool_cave"]').textContent).toContain('His other claw');
    expect(q('[data-trophy-next="tidepool_cave"]').textContent).toBe(
      'Something joins it at 100 trips home. You have made 30.',
    );
  });

  it('hangs a trophy for a dungeon cleared, and says how to win the others', () => {
    playing({ ...house(['trophy_wall']), dungeons: { tidepool_cave: { clears: 1 } } });
    goIn();
    tap('[data-house-spot="trophy_wall"]');
    expect(q('[data-trophy="tidepool_cave"]').textContent).toContain('claw');
    expect(q('[data-trophy="brinebeards_grotto"]').textContent).toContain(
      'A bare plaque: clear Brinebeard’s Grotto.',
    );
  });

  it('gives every hotspot a name and at least 40 art pixels to hit', () => {
    playing(house(Object.keys(CONTENT.house!)));
    goIn();
    const spots = root.querySelectorAll('[data-house-spot]');
    expect(spots).toHaveLength(Object.keys(CONTENT.house!).length);
    for (const spot of spots) expect(spot.getAttribute('aria-label')).toBeTruthy();
    for (const id of Object.keys(FURNISHING2)) {
      for (const built of [new Set<string>(), new Set([id])]) {
        const b = hotspotBox(id, built)!;
        expect(Math.min(b.w, b.h), id).toBeGreaterThanOrEqual(40);
      }
    }
    expect(root.textContent).toContain('Everything there is to build is built.');
  });
});

describe('the way home', () => {
  /** Past the learning dungeon, whose own card comes first. */
  const LEARNT = { dungeons: { tidepool_cave: { clears: 1 } } };

  it('is pointed out once, when the hearth could be lit', () => {
    playing({ ...LEARNT, coins: 250, bank: { pine_logs: 5 } });
    expect(find('[data-house-card]')).toBeNull();
    playing({ ...LEARNT, ...START });
    expect(q('[data-house-card]').textContent).toContain('A house of your own');
    press('Not now');
    expect(find('[data-house-card]')).toBeNull();
    mountApp(root, { saves: saves(), content: CONTENT, now: () => clock });
    expect(find('[data-house-card]')).toBeNull();
  });

  it('waits its turn behind a new character’s first steps, and is not said to one who has been in', () => {
    playing(START);
    expect(find('[data-house-card]')).toBeNull();
    press('Not now');
    expect(find('[data-house-card]')).not.toBeNull();
    goIn();
    tab('skills');
    expect(find('[data-house-card]')).toBeNull();
  });

  it('goes in from the card, and back out to the skills', () => {
    playing({ ...LEARNT, ...START });
    press('Go home');
    expect(find('[data-house]')).not.toBeNull();
    press('‹ Skills');
    expect(find('[data-house-card]')).toBeNull();
    expect(find('[data-skill="woodcutting"]')).not.toBeNull();
  });
});

describe('being rested', () => {
  const back = (state: Partial<GameState>, hours: number): void => {
    playing(state);
    root.replaceChildren();
    clock += hours * HOUR;
    mountApp(root, { saves: saves(), content: CONTENT, now: () => clock });
  };

  it('is banked by time away, said on the report, and spent on what comes next', () => {
    back({ ...house(['hearth']), action: { id: 'chop_pine', progressMs: 0 } }, 2);
    // The night itself is paid as it ever was; the rest is for the morning.
    expect(saved().skills.woodcutting).toBe(24_740);
    expect(saved().house.rested).toBe(48);
    expect(q('[role="dialog"]').textContent).toContain('Rested: the next 48 things');
    press('Carry on');
    expect(q('[data-rested-panel]').textContent).toContain('48 left');
  });

  it('is banked by doing nothing at all, and says so', () => {
    back(house(['hearth']), 3);
    expect(find('[role="dialog"]')).toBeNull();
    expect(saved().house.rested).toBe(72);
    expect(toasts()).toContain('Rested: the next 72 things');
  });

  it('comes to a page left open in the background too', () => {
    const app = playing(house(['hearth']));
    clock += HOUR;
    app.tick();
    app.save();
    expect(saved().house.rested).toBe(24);
  });

  it('is no part of a house with no hearth', () => {
    back({}, 9);
    expect(saved().house.rested).toBe(0);
    expect(toasts()).not.toContain('Rested');
  });
});

describe('the hero at home', () => {
  const walk = (me: AtHome, ms: number, step: number): AtHome => {
    let at = me;
    for (let gone = 0; gone < ms; gone += step) at = stepHome(at, step);
    return at;
  };

  it('comes in at the door, walks to the fire and stops', () => {
    const start = comeHome();
    const there = walk(start, 6000, 16);
    expect(there).toMatchObject({ room: 'hall', y: ROOMS2.hall.feet, to: null, facing: 'right' });
    expect(there.x).toBe(start.to!.x);
    expect(stepHome(there, 16)).toBe(there);
  });

  it('takes the ladder between floors, and gets there from part of the way up', () => {
    const to = besideIt('bed', 100)!;
    expect(to.room).toBe('loft');
    const up = { ...comeHome(), to };
    let climbed = false;
    let me: AtHome = up;
    for (let i = 0; i < 1500 && me.to; i++) {
      me = stepHome(me, 16);
      if (me.y !== ROOMS2.hall.feet && me.y !== ROOMS2.loft.feet) {
        climbed = true;
        expect(me.x).toBe(LADDER_AT);
      }
    }
    expect(climbed).toBe(true);
    expect(me).toMatchObject({ room: 'loft', x: to.x, y: ROOMS2.loft.feet, to: null });
    // A change of mind on the ladder: back down, or on down to the cellar.
    let half: AtHome = up;
    while (half.y === ROOMS2.hall.feet) half = stepHome(half, 100);
    for (const id of ['table', 'still']) {
      const goal = besideIt(id, LADDER_AT)!;
      expect(walk({ ...half, to: goal }, 20_000, 16), id).toMatchObject({ ...goal, to: null });
    }
    expect(jumpHome(up)).toMatchObject({ room: 'loft', x: to.x, y: ROOMS2.loft.feet, to: null });
  });

  it('is scrolled to show what was tapped, clear of its card and no further', () => {
    // A screen from 75, a card from 370: already clear, under the card, off the top, too tall for both.
    expect(scrollToSpot(75, 370, { top: 200, bottom: 300 })).toBe(0);
    expect(scrollToSpot(75, 370, { top: 373, bottom: 443 })).toBe(85);
    expect(scrollToSpot(75, 370, { top: -400, bottom: -330 })).toBe(-487);
    expect(scrollToSpot(75, 370, { top: 100, bottom: 600 })).toBe(13);
  });

  it('knows evening from day by the clock', () => {
    expect([5, 6, 17, 18].map(houseLight)).toEqual(['dusk', 'day', 'day', 'dusk']);
  });
});
