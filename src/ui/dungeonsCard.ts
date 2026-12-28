import { modifierIcon } from '../art/dungeonIcons';
import { sealIcon } from '../ink/signs';
import { maxHp } from '../core/combat';
import type { Content, DungeonDef } from '../core/content';
import {
  dungeonStatus,
  dungeonsInOrder,
  GOLD_SEAL_TRIPS,
  type DungeonState,
} from '../core/dungeons';
import { packDef } from '../core/packing';
import { effectWords, mayIdle, modifierDef } from '../core/progress';
import type { GameState } from '../core/state';
import { tierOf } from '../core/tiers';
import { bar } from './bar';
import { button, h, setText } from './dom';
import { tripStage } from './tripStage';
import { goalList, goalsLine, packPicker } from './tripExtras';
import { counted, formatClock, formatNumber, listed } from './format';

/** What the Dungeons card can ask of the app. */
export interface DungeonsCardActions {
  /** To the Town tab with the harbour chart open: the way into a dungeon. */
  harbour(): void;
  /** Send the hero on trips to a dungeon. */
  sendIdle(dungeonId: string): void;
  /** Call the hero home. */
  stopIdle(): void;
  /** Choose what is packed for trips (a PackDef id), or null for nothing. */
  setPack(id: string | null): void;
  /** Today's modifier on a dungeon, by the app's clock and the phone's time zone. */
  today(dungeonId: string): string | null;
  /** Whether the player left a dungeon's row open on this phone; folded if not said. */
  rowOpen?(dungeonId: string): boolean;
  /** Keep a dungeon's row open or folded on this phone. */
  setRowOpen?(dungeonId: string, open: boolean): void;
}

/** The word for where the character stands with a dungeon, as its row shows it. */
const STANDING: Readonly<Record<DungeonState, string>> = {
  open: 'Open',
  cleared: 'Cleared',
  locked: 'Locked',
  soon: 'Not yet charted',
};

/** A dungeon's facts in a line: the level, and its trips. */
function factsOf(state: GameState, dungeon: DungeonDef, content: Content): string {
  const status = dungeonStatus(state, dungeon.id, content)!;
  const facts = [`Recommended combat level ${status.recommended}`];
  if (status.clears > 0) facts.push(`${counted(status.clears, 'trip')} home`);
  return facts.join(' · ');
}

/**
 * Today's modifier on a dungeon: its icon (lane B's, chosen by its id),
 * its name and what it does, plainly. Moves in place at local midnight.
 */
function todayLine(dungeon: DungeonDef, content: Content, actions: DungeonsCardActions) {
  const icon = h('span', { class: 'day-icon', attrs: { 'aria-hidden': 'true' } });
  const name = h('span', { class: 'day-name' });
  const words = h('span', { class: 'small muted day-words' });
  const el = h('div', { class: 'dungeon-day', attrs: { 'data-modifier': '' } }, [
    icon,
    h('div', { class: 'stack tight' }, [name, words]),
  ]);
  let shown: string | null | undefined;
  const update = (): void => {
    const id = actions.today(dungeon.id);
    if (id === shown) return;
    shown = id;
    const modifier = id ? modifierDef(content, id) : undefined;
    el.hidden = !modifier;
    el.setAttribute('data-modifier', id ?? '');
    if (!modifier) return;
    // By its id, whose words were chosen for lane B's pictures: a slack tide is
    // a tide, where its effects alone (foes slower) would draw it as haste.
    icon.replaceChildren(modifierIcon(modifier.id));
    setText(name, `Today: ${modifier.name}`);
    setText(words, `${effectWords(modifier.effects).join('. ')}.`);
  };
  update();
  return { el, update };
}

/** A dungeon's seal (lane B's), at about a tap target's size: bronze once cleared, gold after `GOLD_SEAL_TRIPS`. */
function sealOf(dungeon: DungeonDef, gold: boolean): HTMLElement {
  const tier = gold ? 'gold' : 'cleared';
  const seal = sealIcon(dungeon.id, gold);
  return h('span', { class: 'dungeon-seal', attrs: { 'data-seal': tier } }, [seal]);
}

/**
 * What a dungeon's first clear opens, honestly: a tier with rows in the
 * tables (tier 2, S22) is real and says where to find it; one not built yet
 * says so.
 */
function tierLine(state: GameState, dungeon: DungeonDef, content: Content): HTMLElement | null {
  if (!dungeon.opens || dungeon.comingSoon) return null;
  const cleared = (state.dungeons[dungeon.id]?.clears ?? 0) > 0;
  const { tier, brings } = dungeon.opens;
  const built = Object.values(content.actions).some((action) => tierOf(action) === tier);
  // The landing it opens too (the grotto's clear opens the burrow), once charted.
  const next = dungeonsInOrder(content)
    .filter(
      (other) =>
        !other.comingSoon && other.unlock.kind === 'cleared' && other.unlock.dungeon === dungeon.id,
    )
    .map((other) => other.name);
  const levels = Object.values(content.actions)
    .filter((action) => tierOf(action) === tier)
    .map((action) => action.level);
  const from = levels.length > 0 ? Math.min(...levels) : 0;
  const text = built
    ? cleared
      ? `Tier ${tier} unlocked, from level ${from}: ${brings}.${next.length > 0 ? ` ${listed(next)} ${next.length === 1 ? 'is' : 'are'} open.` : ''}`
      : `Its first clear unlocks tier ${tier}, from level ${from}: ${brings}.${next.length > 0 ? ` It opens ${listed(next)} too.` : ''}`
    : cleared
      ? `Tier ${tier} unlocked. It is still being built; when it comes, it brings ${brings}.`
      : `Its first clear unlocks tier ${tier}, still being built: ${brings}.`;
  return h('p', {
    class: `small tier${cleared ? ' unlocked' : ''}`,
    attrs: { 'data-tier': String(tier), 'data-unlocked': String(cleared) },
    text,
  });
}

export interface DungeonsCard {
  readonly el: HTMLElement;
  update(state: GameState, time?: number): void;
}

/**
 * Every dungeon on the harbour chart, in its order: whether it is open,
 * cleared or locked (and what unlocks it), the combat level it is meant for,
 * its trips, today's modifier, what its first clear opens, and the way to send
 * the hero there. Landings to come show as a "?" with what will open them.
 *
 * Built once for a state (a first clear, or setting out, rebuilds the page);
 * the day's modifier and the counts move in place.
 */
export function dungeonsCard(
  state: GameState,
  content: Content,
  actions: DungeonsCardActions,
): DungeonsCard | null {
  const updates: ((state: GameState) => void)[] = [];
  const rows = dungeonsInOrder(content).flatMap((dungeon) => {
    const status = dungeonStatus(state, dungeon.id, content);
    if (!status) return [];
    const soon = status.state === 'soon';
    if (soon) {
      return [
        h(
          'div',
          {
            class: 'dungeon-row stack tight soon',
            attrs: { 'data-dungeon-row': dungeon.id, 'data-status': status.state },
          },
          [
            h('div', { class: 'card-head' }, [
              h('h3', { text: '?' }),
              h('span', { class: 'standing soon', text: STANDING.soon }),
            ]),
            h('p', { class: 'small muted', text: status.unlock }),
          ],
        ),
      ];
    }
    const facts = h('p', { class: 'small muted', attrs: { 'data-facts': '' } });
    updates.push((now) => setText(facts, factsOf(now, dungeon, content)));
    const day = todayLine(dungeon, content, actions);
    updates.push(day.update);
    const running = state.idleRun?.dungeon === dungeon.id;
    const goals = goalList(state, dungeon);
    if (goals) updates.push(goals.update!);
    const packing = mayIdle(state, dungeon.id, content)
      ? packPicker(state, dungeon, content, actions.setPack)
      : null;
    if (packing) updates.push(packing.update!);
    const idleButton = !mayIdle(state, dungeon.id, content)
      ? null
      : running
        ? button('Call the hero home', actions.stopIdle, 'stop')
        : button('Send the hero out', () => actions.sendIdle(dungeon.id), 'primary');
    idleButton?.setAttribute(running ? 'data-idle-stop' : 'data-idle-start', dungeon.id);
    const body = h(
      'div',
      { class: 'stack tight dungeon-body', attrs: { 'data-dungeon-body': dungeon.id } },
      [
        h('p', { class: 'small muted', text: dungeon.description }),
        status.state === 'locked' &&
          h('p', { class: 'small', attrs: { 'data-unlock': '' }, text: status.unlock }),
        facts,
        day.el,
        tierLine(state, dungeon, content),
        goals?.el,
        packing?.el,
        idleButton,
        idleButton &&
          !running &&
          h('p', {
            class: 'small muted',
            text: 'The hero keeps going back until called home, out of arrows or knocked out. What they find comes home either way.',
          }),
      ],
    );
    // Folded, the row is one line to tap: the seal once cleared, the name, where things stand.
    const summary = h('span', { class: 'small muted summary-line', attrs: { 'data-summary': '' } });
    const cleared = status.clears > 0;
    updates.push((now) => {
      const today = actions.today(dungeon.id);
      const modifier = today ? modifierDef(content, today) : undefined;
      const parts = [
        running ? 'Away there now' : STANDING[status.state],
        modifier ? `Today: ${modifier.name}` : '',
        cleared ? goalsLine(now, dungeon) : '',
      ];
      setText(summary, parts.filter(Boolean).join(' · '));
    });
    const toggle = h(
      'button',
      {
        class: 'dungeon-toggle',
        attrs: { type: 'button', 'data-dungeon-toggle': dungeon.id },
        on: {
          click: () => {
            const open = row.getAttribute('data-open') !== 'true';
            actions.setRowOpen?.(dungeon.id, open);
            show(open);
          },
        },
      },
      [
        cleared
          ? sealOf(dungeon, status.clears >= GOLD_SEAL_TRIPS)
          : h('span', { class: 'dungeon-seal none' }),
        h('span', { class: 'stack tight dungeon-heading' }, [
          h('h3', { text: dungeon.name }),
          summary,
        ]),
      ],
    );
    const row = h(
      'div',
      {
        class: 'dungeon-row stack tight',
        attrs: { 'data-dungeon-row': dungeon.id, 'data-status': status.state },
      },
      [toggle, body],
    );
    const show = (open: boolean): void => {
      body.hidden = !open;
      toggle.setAttribute('aria-expanded', String(open));
      row.setAttribute('data-open', String(open));
    };
    show(actions.rowOpen?.(dungeon.id) ?? running);
    return [row];
  });
  if (rows.length === 0) return null;
  const el = h('section', { class: 'panel stack dungeons', attrs: { 'data-dungeons': '' } }, [
    h('div', { class: 'card-head' }, [
      h('h2', { text: 'Dungeons' }),
      h('span', { class: 'hint', text: 'By boat from the quay' }),
    ]),
    ...rows,
    button('To the harbour', actions.harbour, 'primary'),
  ]);
  const update = (now: GameState): void => updates.forEach((apply) => apply(now));
  update(state);
  return { el, update };
}

/**
 * The trip under way, at the top of the Combat page: where the hero
 * is in it, his health, the runs and what they have come to, and the way to
 * call him home. Moves in place.
 */
export function idleRunPanel(
  state: GameState,
  content: Content,
  stopIdle: () => void,
): DungeonsCard | null {
  const run = state.idleRun;
  const dungeon = run && content.dungeons?.[run.dungeon];
  if (!run || !dungeon?.idle) return null;
  const rooms = dungeon.idle.rooms.length;
  const picture = tripStage(content);
  const where = h('p', { attrs: { 'data-idle-where': '' } });
  const health = bar('health', 'Hit points');
  const hp = h('span', { class: 'small muted' });
  const packed = h('p', { class: 'small muted', attrs: { 'data-idle-packed': '' } });
  const tally = h('p', { class: 'small', attrs: { 'data-idle-tally': '' } });
  const loot = h('p', { class: 'small muted' });
  const update = (now: GameState, ms?: number): void => {
    const idle = now.idleRun;
    if (!idle) return;
    if (ms !== undefined) picture.show(now, ms);
    const modifier = idle.modifier ? modifierDef(content, idle.modifier) : undefined;
    setText(
      where,
      `${idle.foes.length > 0 ? 'Fighting in' : idle.room === 0 ? 'Rowing out to' : 'Walking to'} room ${idle.room + 1} of ${rooms}${idle.foes.length === 0 && idle.room === 0 ? `, ${formatClock(idle.walkMs)}` : ''}${modifier ? ` · ${modifier.name}` : ''}`,
    );
    const most = maxHp(now);
    health.set(idle.hp / most);
    setText(hp, `${idle.hp} / ${most} hit points`);
    setText(
      tally,
      `${counted(idle.runs, 'trip')} home · ${formatNumber(idle.kills)} ${idle.kills === 1 ? 'foe' : 'foes'} felled · ${formatNumber(idle.eaten)} eaten`,
    );
    // Rowing out, it is still in the bank: what shows is what will go.
    const between = idle.room === 0 && idle.foes.length === 0;
    const pack = packDef(content, between ? now.tripPack : idle.packed);
    const name = pack ? (content.items[pack.id]?.name ?? pack.id) : '';
    setText(packed, pack ? `Packed: ${name}` : '');
    packed.hidden = !pack;
    const found = Object.entries(idle.loot)
      .map(([item, qty]) => `${content.items[item]?.name ?? item} ×${formatNumber(qty)}`)
      .join(', ');
    setText(loot, found || 'Nothing found yet');
  };
  const el = h(
    'section',
    { class: 'panel stack tight active idle-run', attrs: { 'data-idle-run': run.dungeon } },
    [
      h('div', { class: 'card-head' }, [
        h('h2', { text: dungeon.name }),
        h('span', { class: 'doing', text: 'On a trip' }),
      ]),
      picture.el,
      where,
      packed,
      h('div', { class: 'stack tight' }, [health.el, hp]),
      tally,
      loot,
      button('Call the hero home', stopIdle, 'stop'),
    ],
  );
  update(state);
  picture.show(state, 0);
  return { el, update };
}
