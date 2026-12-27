import { beforeEach, describe, expect, it, vi } from 'vitest';
import { newGame, type GameState } from '../../src/core/state';
import { CONTENT } from '../../src/data';
import { LocalStorageSaveService } from '../../src/persistence/LocalStorageSaveService';
import { mountApp, type App } from '../../src/ui/app';

// Faces in the menus, driven the way a thumb would. Lane B redraws the faces
// behind the same doors, so nothing here looks at a face's pixels: the doors
// are wrapped to write on each element whose face it is.
// A test may also make the door draw a face it does not have yet, or none.
const door = vi.hoisted(() => ({ drawn: new Set<string>(), blank: new Set<string>() }));
vi.mock('../../src/art/portraits2', async (original) => {
  const real = await original<typeof import('../../src/art/portraits2')>();
  return {
    ...real,
    portrait2: (id: string) => {
      if (door.blank.has(id)) return null;
      let el = real.portrait2(id);
      if (!el && door.drawn.has(id)) {
        el = document.createElement('div');
        el.className = 'portrait2-art';
      }
      if (el instanceof HTMLElement) el.dataset.door = id;
      return el;
    },
    heroPortrait2: (look: { hair?: string }, worn: readonly string[], css?: number) => {
      const el = real.heroPortrait2(look, worn, css) as HTMLElement;
      el.dataset.door = 'hero';
      el.dataset.hair = look.hair ?? '';
      el.dataset.worn = [...worn].sort().join(' ');
      return el;
    },
  };
});

let root: HTMLElement;
let clock: number;
const saves = () => new LocalStorageSaveService();
const q = <T extends HTMLElement>(selector: string): T => {
  const found = root.querySelector<T>(selector);
  if (!found) throw new Error(`nothing matches ${selector}`);
  return found;
};
const tab = (id: string): void => q<HTMLButtonElement>(`.tab[data-tab="${id}"]`).click();

function playing(extra: Partial<GameState> = {}): App {
  saves().save({
    ...newGame('Cody', clock),
    equipment: {
      main_hand: { item: 'bronze_sword', qty: 1 },
      head: { item: 'iron_helmet', qty: 1 },
    },
    ...extra,
  });
  return mountApp(root, { saves: saves(), content: CONTENT, now: () => clock });
}

beforeEach(() => {
  door.drawn.clear();
  door.blank.clear();
  localStorage.clear();
  root = document.createElement('div');
  document.body.replaceChildren(root);
  clock = 1000;
});

describe('faces in the menus', () => {
  it('come from the C-scale door, in frames the sizes the art draws them at', () => {
    playing({ bounty: { monster: 'goblin_poacher', count: 20, done: 3 } });
    q<HTMLButtonElement>('[data-combat]').click();
    // Every monster in the lists, the bounty-only goblin and wyrm included.
    for (const id of Object.keys(CONTENT.monsters!)) {
      const frame = q(`[data-monster="${id}"] .portrait`);
      expect(frame.classList, id).toContain('small');
      expect(frame.querySelector<HTMLElement>('.portrait2-art')!.dataset.door).toBe(id);
    }
    // The bounty held, on the notice board's page.
    q<HTMLButtonElement>('[data-bounties]').click();
    expect(q('[data-bounty="goblin_poacher"] .portrait2-art').dataset.door).toBe('goblin_poacher');
  });

  it('put the foe and the hero face to face on the fight screen', () => {
    playing();
    q<HTMLButtonElement>('[data-combat]').click();
    q<HTMLButtonElement>('[data-monster="dock_rat"]').click();
    // Wave 14: the hero striking on the left of the duel, the foe's portrait opposite.
    const duel = q('[data-duel="dock_rat"]');
    expect(
      duel.firstElementChild!.querySelector<HTMLElement>('.work-stage')!.dataset.activity,
    ).toBe('melee');
    expect(duel.lastElementChild!.matches('.portrait.large')).toBe(true);
    expect(q('[data-duel] .portrait.large .portrait2-art').dataset.door).toBe('dock_rat');
  });

  it('show the store keeper behind the counter', () => {
    playing();
    tab('bank');
    [...root.querySelectorAll('button')]
      .find((b) => /general store/i.test(b.textContent!))!
      .click();
    expect(q('[data-store] .portrait .portrait2-art').dataset.door).toBe('trader');
  });

  it('show the hero beside their name in the header, a tap from the sheet', () => {
    const app = playing();
    const header = (): HTMLElement => q('.topbar .who-face');
    expect(header().querySelector<HTMLElement>('.portrait.mini .portrait2-art')!.dataset.door).toBe(
      'hero',
    );
    expect(header().getAttribute('aria-label')).toBe('Cody: the character sheet');
    // Kept, not drawn again, while nothing about the look changes.
    const face = header().querySelector('.portrait2-art');
    clock += 1000;
    app.tick();
    tab('bank');
    expect(header().querySelector('.portrait2-art')).toBe(face);
    header().click();
    expect(q('#screen').dataset.tab).toBe('character');
    // Taking the helmet off draws the face again without it.
    q<HTMLButtonElement>('[data-slot="head"]').click();
    [...root.querySelectorAll('button')].find((b) => b.textContent === 'Take off')!.click();
    expect(header().querySelector<HTMLElement>('.portrait2-art')!.dataset.worn).toBe(
      'bronze_sword',
    );
    // In town too, the same face, though the hero walks on screen beneath it.
    const kept = header().querySelector('.portrait2-art');
    tab('town');
    expect(header().querySelector('.portrait2-art')).toBe(kept);
  });

  it('print the header’s face as sharp as the screen, three dots a pixel at most', () => {
    playing();
    const sharp = Math.min(3, window.devicePixelRatio || 1);
    const mini = q<HTMLCanvasElement>('.topbar .who-face .portrait.mini canvas');
    expect([mini.width, mini.height]).toEqual([Math.round(56 * sharp), Math.round(56 * sharp)]);
  });

  it('show nothing beside a thieving mark while art has no face for it', () => {
    // Tier 1's marks (tier 2's are closed to a save that has not cleared the grotto, S22).
    const marks = Object.values(CONTENT.actions).filter((action) => action.steal && !action.tier);
    expect(marks.map((mark) => mark.id)).toEqual([
      'steal_fisherman',
      'steal_fish_stall',
      'steal_sailor',
      'steal_pedlar',
      'steal_strongbox',
    ]);
    for (const mark of marks) door.blank.add(mark.id);
    playing({ skills: { thieving: 400_000 } });
    q<HTMLButtonElement>('[data-skill="thieving"]').click();
    for (const mark of marks) {
      const card = q(`.mark[data-action="${mark.id}"]`);
      // The card stands whole without one: no frame, no blank initial, its name still there.
      expect(card.querySelector('.portrait'), mark.id).toBeNull();
      expect(card.querySelector('h2')!.textContent).toBe(mark.name);
    }
  });

  it('show a thieving mark’s face from the door the moment art draws one', () => {
    // Tier 1's marks (tier 2's are closed to a save that has not cleared the grotto, S22).
    const marks = Object.values(CONTENT.actions).filter((action) => action.steal && !action.tier);
    for (const mark of marks) door.drawn.add(mark.id);
    playing({ skills: { thieving: 400_000 } });
    q<HTMLButtonElement>('[data-skill="thieving"]').click();
    for (const mark of marks) {
      const card = q(`.mark[data-action="${mark.id}"]`);
      const frame = card.querySelector<HTMLElement>('.portrait.small');
      expect(frame, mark.id).not.toBeNull();
      expect(frame!.classList).not.toContain('blank');
      expect(frame!.querySelector<HTMLElement>('.portrait2-art')!.dataset.door).toBe(mark.id);
      // Beside who they are, as a foe's face sits beside its name.
      expect(card.querySelector('.foe-head h2')!.textContent).toBe(mark.name);
    }
  });
});
