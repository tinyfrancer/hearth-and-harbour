import { actionDuration } from '../core/actions';
import { monsterDef, playerCombat } from '../core/combat';
import type { Content } from '../core/content';
import { dungeonDef } from '../core/dungeons';
import { setOutMs } from '../core/idleRun';
import { modifierDef } from '../core/progress';
import { bankCount, type GameState } from '../core/state';
import type { Prefs } from '../persistence/Prefs';
import { STAGE_H, workStage } from './atWork';
import { bar } from './bar';
import { h, setText } from './dom';
import { formatClock, formatNumber } from './format';

/** How tall the picture in the strip is, in CSS pixels. */
export const STRIP_TALLEST = 64;

/** The strip folded to a slim bar, on this device (a preference, never the save). */
export const STRIP_FOLDED_PREF = 'strip-folded';

/** Where the strip takes the thumb: the running action's skill, the fight, or the skills to choose from. */
export type NowTarget =
  { kind: 'skill'; skill: string } | { kind: 'fight' } | { kind: 'dungeons' } | { kind: 'choose' };

export interface NowDoing {
  readonly el: HTMLElement;
  /** Moves the hero, the words and the bar to `state` at `ms`; only what changed is touched. */
  update(state: GameState, ms: number): void;
}

/** What the strip says, and where a tap goes. */
function said(
  state: GameState,
  content: Content,
): { line: string; detail: string; fraction: number | null; target: NowTarget } {
  const idle = state.idleRun;
  if (idle) {
    const dungeon = dungeonDef(content, idle.dungeon);
    const rooms = dungeon?.idle?.rooms.length ?? 0;
    const modifier = idle.modifier ? modifierDef(content, idle.modifier)?.name : undefined;
    const runs = `${formatNumber(idle.runs)} ${idle.runs === 1 ? 'trip' : 'trips'}`;
    const where =
      idle.foes.length > 0
        ? `Fighting, ${idle.room + 1} of ${rooms}`
        : idle.room === 0
          ? `Rowing out, ${formatClock(idle.walkMs)}`
          : `On to ${idle.room + 1} of ${rooms}`;
    // The bar is the room's foes' health gone, as a fight's is its foe's, and the way there until then.
    const room = dungeon?.idle?.rooms[idle.room];
    const way = dungeon?.idle && idle.room === 0 ? setOutMs(dungeon) : (room?.walkMs ?? 0);
    const cast = new Map((dungeon?.cast ?? []).map((foe) => [foe.id, foe.hp]));
    const whole = room ? room.foes.reduce((sum, id) => sum + (cast.get(id) ?? 0), 0) : 0;
    const left = idle.foes.reduce((sum, foe) => sum + foe.hp, 0);
    return {
      line: `Away at ${dungeon?.name ?? 'a dungeon'}`,
      detail: [where, runs, ...(modifier ? [modifier] : [])].join(' · '),
      fraction: Math.max(
        0,
        idle.foes.length > 0
          ? whole > 0
            ? 1 - left / whole
            : 0
          : way > 0
            ? 1 - idle.walkMs / way
            : 0,
      ),
      target: { kind: 'dungeons' },
    };
  }
  if (state.fight) {
    const monster = monsterDef(content, state.fight.monster);
    const skill = content.skills[playerCombat(state, content).skill];
    const kills = state.fight.kills;
    return {
      line: `${skill?.verb ?? 'Fighting'} the ${monster?.name ?? 'monster'}`,
      detail:
        state.fight.foeHp === 0
          ? 'Another on its way'
          : `${formatNumber(kills)} ${kills === 1 ? 'kill' : 'kills'}`,
      fraction: monster && state.fight.foeHp > 0 ? 1 - state.fight.foeHp / monster.hp : 0,
      target: { kind: 'fight' },
    };
  }
  const action = state.action && content.actions[state.action.id];
  if (action && state.action) {
    const skill = content.skills[action.skill];
    if (action.steal && state.action.stunMs) {
      return {
        line: 'Caught! Lying low',
        detail: action.name,
        fraction: 0,
        target: { kind: 'skill', skill: action.skill },
      };
    }
    const made = action.gives[0];
    return {
      line: `${skill?.verb ?? 'Doing'} ${action.name}`,
      detail: made
        ? `${content.items[made.item]?.name ?? made.item}: ${formatNumber(bankCount(state, made.item))}`
        : (skill?.name ?? ''),
      fraction: state.action.progressMs / actionDuration(state, action, content),
      target: { kind: 'skill', skill: action.skill },
    };
  }
  return {
    line: 'Resting',
    detail: 'Tap to find something to do',
    fraction: null,
    target: { kind: 'choose' },
  };
}

/**
 * The "now doing" strip above the tabs, on every tab: the hero at the work
 * under way (or standing and breathing), what it is and how it is going, a
 * tap from its page. Built once and kept across every screen; every frame
 * moves only the picture (when its frame changes), the bar and the words.
 */
export function nowDoing(
  content: Content,
  go: (target: NowTarget) => void,
  prefs?: Prefs,
): NowDoing {
  // Fitted to the work under way: as wide as this loop and its prop, no wider.
  const stage = workStage(content, STRIP_TALLEST / STAGE_H, true, {}, true);
  const line = h('span', { class: 'now-line' });
  const detail = h('span', { class: 'now-detail small muted' });
  const progress = bar('action', 'Progress');
  let target: NowTarget = { kind: 'choose' };
  let folded = prefs?.get(STRIP_FOLDED_PREF) === '1';
  const main = h(
    'button',
    {
      class: 'now-doing',
      attrs: { type: 'button', 'data-now-doing': '' },
      on: { click: () => go(target) },
    },
    [
      h('span', { class: 'now-stage' }, [stage.el]),
      h('span', { class: 'now-text' }, [line, progress.el, detail]),
    ],
  );
  // Folded, the strip is a slim bar: the words and the bar, no hero. Its own
  // button, beside the strip's (a button cannot hold another), remembered.
  const fold = h('button', {
    class: 'now-fold',
    attrs: { type: 'button', 'data-now-fold': '' },
    on: {
      click: () => {
        folded = !folded;
        prefs?.set(STRIP_FOLDED_PREF, folded ? '1' : '0');
        show();
      },
    },
  });
  const el = h('div', { class: 'now-strip' }, [main, fold]);
  const show = (): void => {
    el.classList.toggle('folded', folded);
    fold.textContent = folded ? '▴' : '▾';
    fold.setAttribute('aria-label', folded ? 'Show the hero at work' : 'Fold the strip away');
    fold.setAttribute('aria-expanded', String(!folded));
  };
  show();
  return {
    el,
    update(state, ms) {
      if (!folded) stage.show(state, ms);
      const now = said(state, content);
      target = now.target;
      el.dataset.target = now.target.kind;
      el.classList.toggle('resting', now.target.kind === 'choose');
      setText(line, now.line);
      setText(detail, now.detail);
      progress.el.hidden = now.fraction === null;
      if (now.fraction !== null) progress.set(now.fraction);
    },
  };
}
