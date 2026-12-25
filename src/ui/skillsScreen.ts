import type { ActionDef, Content, SkillDef } from '../core/content';
import {
  MASTERY_SPEED_PER_LEVEL,
  actionDuration,
  affordable,
  restedFor,
  xpPerCompletion,
} from '../core/actions';
import { DEFENCE, VITALITY, monsterDef, playerCombat } from '../core/combat';
import { potionFor } from '../core/potions';
import {
  bankCount,
  masteryLevel,
  masteryXp,
  skillLevel,
  skillXp,
  type GameState,
} from '../core/state';
import { MAX_LEVEL, levelProgress, xpForLevel } from '../core/xp';
import { itemIcon, skillIcon } from '../art/icons';
import { bar } from './bar';
import { button, h, setText, titled } from './dom';
import { formatNumber, formatSeconds } from './format';
import { bountyEntry } from './bountyScreen';
import { markCard } from './markCard';
import { restedPanel } from './houseScreen';
import { potionPanel } from './potionPanel';
import { totalLevel } from '../core/achievements';
import { combatLevel } from '../core/bounty';
import type { View } from './view';
import { workStage, type WorkStage } from './atWork';
import { actionLock, tierLock, tierOf, tierUnlocked, tiersIn } from '../core/tiers';
import { lockedTitle, tierChip, tierLockLine } from './tierMarks';

/** CSS pixels to an art pixel for the hero at work on the running action's card. */
const CARD_STAGE_SCALE = 1.34;

const isRested = (state: GameState): boolean => state.house.rested > 0;

/** What the character is doing in this skill right now, or nothing. */
function doing(state: GameState, skill: SkillDef, content: Content): string {
  if (state.fight) {
    const monster = monsterDef(content, state.fight.monster);
    const trains = [playerCombat(state, content).skill, DEFENCE, VITALITY];
    return monster && trains.includes(skill.id) ? `${skill.verb} the ${monster.name}` : '';
  }
  const action = state.action && content.actions[state.action.id];
  if (!action || action.skill !== skill.id) return '';
  if (action.steal && state.action?.stunMs) return 'Caught! Lying low';
  return `${skill.verb} ${action.name}`;
}

/**
 * The way into combat, at the head of the Combat skills: what is being
 * fought, if anything, kept current in place (a fight ends, or a bounty
 * hunted by itself moves on to the next monster).
 */
function combatEntry(
  content: Content,
  open: () => void,
  updates: ((state: GameState) => void)[],
): HTMLElement {
  const hint = h('span', { class: 'hint' });
  const line = h('span');
  const el = h(
    'button',
    { class: 'panel card', attrs: { type: 'button', 'data-combat': '' }, on: { click: open } },
    [h('div', { class: 'card-head' }, [h('h2', { text: 'Fight' }), hint]), line],
  );
  updates.push((now) => {
    const fighting = now.fight && monsterDef(content, now.fight.monster);
    el.classList.toggle('active', Boolean(fighting));
    setText(hint, fighting ? 'Watch' : 'Choose');
    line.className = fighting ? 'doing' : 'muted small';
    setText(line, fighting ? `Fighting the ${fighting.name}` : 'Pick an area and a monster.');
  });
  return el;
}

/** The Skills tab: every skill with its level, to tap into, under its group's heading. */
export function skillListView(
  state: GameState,
  content: Content,
  open: (skillId: string) => void,
  openCombat: () => void = () => {},
  openBounties: () => void = () => {},
): View {
  const updates: ((state: GameState) => void)[] = [];
  const row = (skill: SkillDef): HTMLElement => {
    const xp = bar('xp', `${skill.name} experience`);
    const status = h('span', { class: 'doing' });
    const level = h('span', { class: 'level' });
    updates.push((now) => {
      xp.set(levelProgress(skillXp(now, skill.id)));
      setText(status, doing(now, skill, content));
      // A level gained (a kill can bring three) changes the words, never the list.
      setText(level, `Level ${skillLevel(now, skill.id)}`);
    });
    return h(
      'button',
      {
        class: 'panel card',
        attrs: { type: 'button', 'data-skill': skill.id },
        on: { click: () => open(skill.id) },
      },
      [
        h('div', { class: 'card-head' }, [titled(skillIcon(skill.id), skill.name), level]),
        xp.el,
        status,
      ],
    );
  };
  const groups = new Map<string, SkillDef[]>();
  for (const skill of Object.values(content.skills)) {
    groups.set(skill.group, [...(groups.get(skill.group) ?? []), skill]);
  }
  const bounties = bountyEntry(state, content, openBounties);
  if (bounties.update) updates.push(bounties.update);
  const sections = [...groups].map(([group, skills]) =>
    h('section', { class: 'stack', attrs: { 'data-group': group } }, [
      h('h2', { class: 'group-heading', text: group }),
      group === 'Combat' && combatEntry(content, openCombat, updates),
      group === 'Combat' && bounties.el,
      ...skills.map(row),
    ]),
  );
  // Every skill's level added up, at the head of the list (Cody asked for it).
  const total = h('span', { class: 'level', attrs: { 'data-total-level': '' } });
  const combat = h('span', { class: 'small muted', attrs: { 'data-combat-level': '' } });
  updates.push((now) => {
    setText(total, formatNumber(totalLevel(now, content)));
    setText(combat, `Combat level ${combatLevel(now)}`);
  });
  const head = h('section', { class: 'panel card-head total-level' }, [
    h('div', { class: 'stack tight' }, [h('h2', { text: 'Total level' }), combat]),
    total,
  ]);
  const potion = potionPanel(state, content);
  if (potion?.update) updates.push(potion.update);
  const rested = restedPanel(state, content);
  if (rested?.update) updates.push(rested.update);
  const update = (now: GameState): void => updates.forEach((apply) => apply(now));
  update(state);
  return {
    el: h('div', { class: 'stack groups' }, [head, potion?.el, rested?.el, ...sections]),
    update,
    // Only a potion or a rest coming or going changes what the list is built of.
    stale: (before, after) =>
      before.potion?.item !== after.potion?.item || isRested(before) !== isRested(after),
  };
}

/**
 * What a recipe takes, how many of each the bank holds, and how many times
 * over it can be made. Updated in place, since the counts move as it runs.
 */
function recipeNeeds(
  action: ActionDef,
  content: Content,
  updates: ((state: GameState) => void)[],
): { el: HTMLElement; short(state: GameState): boolean } {
  const uses = action.uses ?? [];
  const name = (item: string): string => content.items[item]?.name ?? item;
  const shortOf = (now: GameState): string[] =>
    uses.filter(({ item, qty }) => bankCount(now, item) < qty).map(({ item }) => name(item));
  const rows = uses.map(({ item, qty }) => {
    const held = h('span', { class: 'qty' });
    const el = h('li', { attrs: { 'data-input': item } }, [
      h('span', { class: 'titled' }, [itemIcon(item), `${name(item)} × ${qty}`]),
      held,
    ]);
    updates.push((now) => {
      const have = bankCount(now, item);
      setText(held, formatNumber(have));
      el.classList.toggle('short', have < qty);
    });
    return el;
  });
  const verdict = h('p', { class: 'small afford' });
  updates.push((now) => {
    const short = shortOf(now);
    verdict.classList.toggle('problem', short.length > 0);
    verdict.textContent =
      short.length > 0
        ? `Not enough ${short.join(' or ')}`
        : `Enough for ${formatNumber(affordable(now, action))}`;
  });
  return {
    el: h('div', { class: 'needs small' }, [
      h('ul', { class: 'inputs' }, [
        h('li', { class: 'muted' }, [h('span', { text: 'Uses' }), h('span', { text: 'Held' })]),
        ...rows,
      ]),
      verdict,
    ]),
    short: (now) => shortOf(now).length > 0,
  };
}

/** A card's title: the thing made, and how many at once when it is more than one. */
function makes(action: ActionDef): string {
  const qty = action.gives[0]?.qty ?? 1;
  return qty > 1 ? `${action.name} ×${qty}` : action.name;
}

interface SkillPageActions {
  back(): void;
  start(actionId: string): void;
  stop(): void;
}

/** A skill with more actions than this lists them under collapsible headings, if its rows say which. */
const GROUP_OVER = 8;

/**
 * The groups open when a skill's page is first shown: the first, where the
 * skill starts (Smithing's bars feed everything after), and the one doing
 * something, or else the one holding the newest thing unlocked.
 */
function firstOpen(
  state: GameState,
  table: ActionDef[],
  byLevel: ActionDef[],
  content: Content,
): Set<string> {
  const running = byLevel.find((action) => action.id === state.action?.id);
  // The newest thing that can be started: its level reached and its tier open (S22).
  const newest = byLevel.filter((action) => actionLock(state, action, content) === null).at(-1);
  return new Set([table[0]?.group ?? '', (running ?? newest)?.group ?? '']);
}

/**
 * The cards under one heading each, which a tap folds away. Only the heading
 * and the cards' visibility change, in place, so nothing is rebuilt.
 */
function groupedCards(
  actions: ActionDef[],
  card: (action: ActionDef) => HTMLElement,
  open: Set<string>,
  running: string | undefined,
): HTMLElement[] {
  // Headings in the order the tables first name them; cards under each by level.
  const groups = new Map<string, ActionDef[]>();
  for (const action of actions) {
    const group = action.group ?? '';
    groups.set(group, [...(groups.get(group) ?? []), action]);
  }
  for (const rows of groups.values()) rows.sort((a, b) => a.level - b.level);
  // The running action is never folded out of sight.
  if (running !== undefined) open.add(running);
  return [...groups].map(([group, rows]) => {
    const body = h('div', { class: 'stack' }, rows.map(card));
    const toggle = h(
      'button',
      {
        class: 'group-toggle',
        attrs: { type: 'button', 'data-group-toggle': group },
        on: {
          click: () => {
            if (open.has(group)) open.delete(group);
            else open.add(group);
            show();
          },
        },
      },
      [
        h('span', { class: 'group-heading', text: group }),
        h('span', { class: 'muted small', text: String(rows.length) }),
      ],
    );
    const show = (): void => {
      toggle.setAttribute('aria-expanded', String(open.has(group)));
      body.hidden = !open.has(group);
    };
    show();
    return h('section', { class: 'stack action-group', attrs: { 'data-group': group } }, [
      toggle,
      body,
    ]);
  });
}

/**
 * One skill: its level and XP, and everything it can do. `openGroups` keeps,
 * by skill id, which headings the player left open, for as long as the app
 * keeps the map.
 */
export function skillPageView(
  state: GameState,
  content: Content,
  skill: SkillDef,
  actions: SkillPageActions,
  openGroups: Map<string, Set<string>> = new Map(),
): View {
  const level = skillLevel(state, skill.id);
  const updates: ((state: GameState) => void)[] = [];
  /** The hero at work on the running action's card, if this page has it. */
  let atWork = null as WorkStage | null;

  const xp = bar('xp', `${skill.name} experience`);
  const xpText = h('p', { class: 'muted small' });
  updates.push((now) => {
    const have = skillXp(now, skill.id);
    xp.set(levelProgress(have));
    xpText.textContent =
      level >= MAX_LEVEL
        ? `${formatNumber(have)} XP`
        : `${formatNumber(have)} / ${formatNumber(xpForLevel(level + 1))} XP`;
  });

  const card = (action: ActionDef): HTMLElement => {
    // Closed for want of its tier (S22) or its level: shown, with why.
    const lock = actionLock(state, action, content);
    if (!lock && action.steal) {
      const mark = markCard(state, action, content, updates, actions);
      if (state.action?.id === action.id) {
        atWork = workStage(content, CARD_STAGE_SCALE, true, { left: 8 });
        mark.prepend(h('div', { class: 'work-row', attrs: { 'data-at-work': '' } }, [atWork.el]));
      }
      return mark;
    }
    if (lock) {
      const tierClosed = tierLock(state, tierOf(action), content);
      return h('div', { class: 'panel card locked', attrs: { 'data-action': action.id } }, [
        h('div', { class: 'card-head' }, [
          lockedTitle(action.name),
          h('span', { class: 'muted', text: `Level ${action.level}` }),
        ]),
        tierClosed && tierLockLine(tierClosed),
      ]);
    }
    const active = state.action?.id === action.id;
    const needs = action.uses?.length ? recipeNeeds(action, content, updates) : null;
    const hint = h('span', { class: 'small hint' });
    const progress = bar('action', `${action.name} progress`);
    const mastery = bar('mastery', `${action.name} mastery`);
    const time = h('span', { attrs: { 'data-rate': 'time' } });
    const xpEach = h('span', { attrs: { 'data-rate': 'xp' } });
    const rate = h('span', { class: 'muted rate' }, [time, ' · ', xpEach]);
    const owned = h('p', { class: 'muted small' });
    const masteryText = h('span', { class: 'small mastery-level' });
    // The running action's card shows the hero doing it, his blow landing as each one does.
    if (active) atWork = workStage(content, CARD_STAGE_SCALE, true, { left: 8 });
    updates.push((now) => {
      const duration = actionDuration(now, action, content);
      const potion = potionFor(now, action, content);
      progress.set(now.action?.id === action.id ? now.action.progressMs / duration : 0);
      mastery.set(levelProgress(masteryXp(now, action.id)));
      // A number a potion changes is shown changed, in the potion's colour.
      setText(time, formatSeconds(duration));
      time.classList.toggle('potion-helped', potion?.effect.kind === 'speed');
      const rested = restedFor(now, action, content);
      setText(xpEach, `${xpPerCompletion(action, potion, rested)} XP`);
      xpEach.classList.toggle('potion-helped', potion?.effect.kind === 'xp');
      xpEach.classList.toggle('rest-helped', rested > 0);
      const level = masteryLevel(now, action.id);
      const quicker = Number(((level - 1) * MASTERY_SPEED_PER_LEVEL * 100).toFixed(1));
      // Written only when changed: a long page (S22's tiers) has many cards updated each frame.
      setText(
        masteryText,
        level > 1 ? `Mastery ${level} · ${quicker}% quicker` : `Mastery ${level}`,
      );
      setText(
        owned,
        action.gives
          .map(
            ({ item }) =>
              `${content.items[item]?.name ?? item}: ${formatNumber(bankCount(now, item))}`,
          )
          .join(' · '),
      );
    });
    const el = h(
      'button',
      {
        class: `panel card${active ? ' active' : ''}`,
        attrs: { type: 'button', 'data-action': action.id, 'aria-pressed': String(active) },
        // A recipe that cannot be paid for still answers a tap, with what is short.
        on: { click: () => (active ? actions.stop() : actions.start(action.id)) },
      },
      [
        active &&
          atWork &&
          h('div', { class: 'work-row', attrs: { 'data-at-work': '' } }, [atWork.el]),
        h('div', { class: 'card-head' }, [
          titled(itemIcon(action.gives[0]?.item ?? ''), makes(action)),
          rate,
        ]),
        progress.el,
        needs?.el,
        h('div', { class: 'card-head' }, [owned, hint]),
        h('div', { class: 'mastery-row' }, [masteryText, mastery.el]),
      ],
    );
    updates.push((now) => {
      const short = !active && (needs?.short(now) ?? false);
      el.classList.toggle('short', short);
      el.setAttribute('aria-disabled', String(short));
      setText(hint, active ? 'Tap to stop' : short ? '' : 'Tap to start');
    });
    return el;
  };

  const table = Object.values(content.actions).filter((action) => action.skill === skill.id);
  /** One tier's cards (or all of them): under group headings if many and grouped, else by level. */
  const cardsOf = (actionsHere: ActionDef[]): HTMLElement[] => {
    const rows = [...actionsHere].sort((a, b) => a.level - b.level);
    if (rows.length > GROUP_OVER && rows.some((action) => action.group)) {
      let open = openGroups.get(skill.id);
      if (!open) {
        open = firstOpen(
          state,
          table,
          [...table].sort((a, b) => a.level - b.level),
          content,
        );
        openGroups.set(skill.id, open);
      }
      const running = rows.find((action) => action.id === state.action?.id);
      return groupedCards(actionsHere, card, open, running && (running.group ?? ''));
    }
    return rows.map(card);
  };
  const tiers = tiersIn(table);
  const cards =
    tiers.length > 1
      ? tierSections(state, content, skill, table, tiers, cardsOf, openGroups)
      : cardsOf(table);

  const potion = potionPanel(state, content, skill.id);
  if (potion?.update) updates.push(potion.update);
  const rested = restedPanel(state, content, skill.id);
  if (rested?.update) updates.push(rested.update);
  const helps = (now: GameState): string | null => {
    const item = now.potion && content.items[now.potion.item];
    return item?.potion?.skills.includes(skill.id) ? item.id : null;
  };
  const update = (now: GameState, time?: number): void => {
    updates.forEach((apply) => apply(now));
    if (time !== undefined) atWork?.show(now, time);
  };
  update(state);
  atWork?.show(state, 0);
  return {
    el: h('div', { class: 'stack' }, [
      button('‹ All skills', actions.back, 'back'),
      h('section', { class: 'panel stack tight' }, [
        h('div', { class: 'card-head' }, [
          titled(skillIcon(skill.id), skill.name),
          h('span', { class: 'level', text: `Level ${level}` }),
        ]),
        xp.el,
        xpText,
      ]),
      potion?.el,
      rested?.el,
      ...cards,
    ]),
    update,
    // This skill's level unlocks cards, the running action is the card lit,
    // and a potion for it has a panel: those are what the page is built of.
    // A kill, a level in another skill or a find changes none of them.
    stale: (before, after) =>
      skillLevel(before, skill.id) !== skillLevel(after, skill.id) ||
      before.action?.id !== after.action?.id ||
      helps(before) !== helps(after) ||
      isRested(before) !== isRested(after) ||
      tiers.some(
        (tier) => tierUnlocked(before, tier, content) !== tierUnlocked(after, tier, content),
      ),
  };
}

/**
 * A skill page with rows of more than one tier (S22) lists each tier under a
 * heading that folds: its chip, how many rows, and, while closed, why. First
 * shown, the tier with the running action is open, or else the highest with
 * something to start; the others are folded, a closed one still saying why.
 * Taps are remembered with the page's other headings.
 */
function tierSections(
  state: GameState,
  content: Content,
  skill: SkillDef,
  table: ActionDef[],
  tiers: number[],
  cardsOf: (actions: ActionDef[]) => HTMLElement[],
  openGroups: Map<string, Set<string>>,
): HTMLElement[] {
  const key = `${skill.id}:tiers`;
  let open = openGroups.get(key);
  const running = table.find((action) => action.id === state.action?.id);
  if (!open) {
    const startable = table.filter((action) => actionLock(state, action, content) === null);
    const newest = Math.max(1, ...startable.map(tierOf));
    open = new Set([String(running ? tierOf(running) : newest)]);
    openGroups.set(key, open);
  }
  // The running action's tier is never folded out of sight.
  if (running) open.add(String(tierOf(running)));
  const shut = open;
  return tiers.map((tier) => {
    const rows = table.filter((action) => tierOf(action) === tier);
    const closed = tierLock(state, tier, content);
    const levels = rows.map((action) => action.level);
    const id = String(tier);
    const body = h('div', { class: 'stack' }, cardsOf(rows));
    const toggle = h(
      'button',
      {
        class: 'group-toggle tier-toggle',
        attrs: { type: 'button', 'data-tier-toggle': id },
        on: {
          click: () => {
            if (shut.has(id)) shut.delete(id);
            else shut.add(id);
            show();
          },
        },
      },
      [
        h('span', { class: 'tier-head' }, [
          tierChip(tier, !closed),
          h('span', {
            class: 'group-heading',
            text: closed ? 'Locked' : `Levels ${Math.min(...levels)}–${Math.max(...levels)}`,
          }),
        ]),
        h('span', { class: 'muted small', text: String(rows.length) }),
      ],
    );
    const show = (): void => {
      toggle.setAttribute('aria-expanded', String(shut.has(id)));
      body.hidden = !shut.has(id);
    };
    show();
    return h('section', { class: 'stack action-group tier-section', attrs: { 'data-tier': id } }, [
      toggle,
      closed && tierLockLine(closed),
      body,
    ]);
  });
}
