import { beforeEach, describe, expect, it } from 'vitest';
import type { Speaker } from '../../src/audio/gameSound';
import { startAction } from '../../src/core/actions';
import { newGame, type GameState } from '../../src/core/state';
import { CONTENT } from '../../src/data';
import { LocalStorageSaveService } from '../../src/persistence/LocalStorageSaveService';
import { memoryPrefs, type Prefs } from '../../src/persistence/Prefs';
import { mountApp, type App } from '../../src/ui/app';

// The sound, from the player's side: a switch that is always there and is
// remembered, and a game that says what it is doing to whatever plays it.
let root: HTMLElement;
let clock: number;
let prefs: Prefs;
let said: string[];
let place: string | null;
const speaker: Speaker = {
  wake: () => undefined,
  configure: ({ on }) => said.push(on ? 'on' : 'off'),
  play: (cue) => said.push(cue),
  enter: (at) => {
    place = at;
  },
};
const saves = () => new LocalStorageSaveService();
const mount = (title = false): App =>
  mountApp(root, {
    saves: saves(),
    content: CONTENT,
    now: () => clock,
    prefs,
    title,
    speaker,
    utcOffset: () => 0,
  });
const saving = (extra: Partial<GameState> = {}): void => {
  saves().save({ ...newGame('Cody', clock), ...extra });
};
const q = <T extends HTMLElement>(selector: string): T => {
  const found = root.querySelector<T>(selector);
  if (!found) throw new Error(`nothing matches ${selector}`);
  return found;
};
const corner = (): HTMLElement => q('.sound-corner');
const tab = (id: string): void => q(`.tab[data-tab="${id}"]`).click();

beforeEach(() => {
  localStorage.clear();
  root = document.createElement('div');
  document.body.replaceChildren(root);
  clock = 1000;
  prefs = memoryPrefs();
  said = [];
  place = null;
});

describe('the sound switch', () => {
  it('is in the corner of every tab, and what it is set to outlasts the page', () => {
    saving();
    mount();
    for (const id of ['town', 'skills', 'bank', 'character', 'menu']) {
      tab(id);
      expect(corner().getAttribute('aria-checked'), id).toBe('true');
    }
    corner().click();
    expect(corner().getAttribute('aria-checked')).toBe('false');
    expect(said).toContain('off');

    root.replaceChildren();
    mount();
    expect(corner().getAttribute('aria-checked')).toBe('false');
    expect(saves().load()).not.toHaveProperty('sound');
  });

  it('is on the title, where a tap on it is not a tap to begin', () => {
    mount(true);
    corner().click();
    expect(corner().getAttribute('aria-checked')).toBe('false');
    expect(root.querySelector('.title-screen')).not.toBeNull();
  });

  it('agrees with the Menu, which has the volume and the background too', () => {
    saving();
    mount();
    tab('menu');
    const on = q<HTMLButtonElement>('[data-sound="Sound"]');
    const places = q<HTMLButtonElement>('[data-sound="Background sounds"]');
    places.click();
    expect(prefs.get('sound-places')).toBe('off');
    corner().click();
    expect(on.getAttribute('aria-checked')).toBe('false');
    expect(places.disabled).toBe(true);
    on.click();
    expect(corner().getAttribute('aria-checked')).toBe('true');
    const volume = q<HTMLInputElement>('.volume');
    volume.value = '30';
    volume.dispatchEvent(new Event('input'));
    expect(prefs.get('sound-volume')).toBe('0.3');
  });
});

describe('what the game says', () => {
  it('is a page turning, and a knock for any other button', () => {
    saving();
    mount();
    tab('menu');
    q<HTMLButtonElement>('.panel .btn:not(.switch)').click();
    expect(said).toEqual(['turn', 'tap']);
  });

  it('is the work, as it lands', () => {
    const action = Object.values(CONTENT.actions).find(
      ({ skill, level }) => skill === 'woodcutting' && level === 1,
    )!;
    const chopping = startAction(newGame('Cody', clock), action.id, CONTENT);
    if (!chopping.ok) throw new Error(chopping.reason);
    saves().save(chopping.state);
    const app = mount();
    for (let i = 0; i < 200; i += 1) {
      clock += 100;
      app.tick();
    }
    expect(said).toContain('chop');
    expect(place).toBe('far');
  });

  it('is one bell for a long time away, however much was done in it', () => {
    const action = Object.values(CONTENT.actions).find(
      ({ skill, level }) => skill === 'woodcutting' && level === 1,
    )!;
    const chopping = startAction(newGame('Cody', clock), action.id, CONTENT);
    if (!chopping.ok) throw new Error(chopping.reason);
    saves().save(chopping.state);
    clock += 3 * 60 * 60 * 1000;
    const app = mount(true);
    app.tick();
    expect(place).toBe('harbour-dusk');
    q('[data-title-go]').click();
    app.tick();
    expect(said).toEqual(['tap', 'home']);
  });
});
