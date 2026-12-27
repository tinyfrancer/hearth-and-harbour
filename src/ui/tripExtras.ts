import type { Content, DungeonDef } from '../core/content';
import { afford, packDef, packWords } from '../core/packing';
import { bankCount, type GameState } from '../core/state';
import { goalMet, goalProgress } from '../core/tripGoals';
import { h, setText } from './dom';
import { formatNumber } from './format';
import { gridIcon, spoken } from './grid';
import type { View } from './view';

/** "500 coins and 2 bounty points": what a trip goal pays. */
export function rewardWords({ coins, bountyPoints }: { coins: number; bountyPoints: number }) {
  return `${formatNumber(coins)} coins and ${formatNumber(bountyPoints)} bounty points`;
}

/** How many of a dungeon's goals are met: "Goals 1 of 3", or nothing if it has none. */
export function goalsLine(state: GameState, dungeon: DungeonDef): string {
  const goals = dungeon.goals ?? [];
  const met = goals.filter(({ id }) => goalMet(state, dungeon.id, id)).length;
  return goals.length > 0 ? `Goals ${met} of ${goals.length}` : '';
}

/** A dungeon's goals: each with what to do, how far along it is and what it pays. Moves in place. */
export function goalList(state: GameState, dungeon: DungeonDef): View | null {
  const goals = dungeon.goals ?? [];
  if (goals.length === 0) return null;
  const updates = goals.map((goal) => {
    const count = h('span', { class: 'qty' });
    const pays = h('span', { class: 'muted' });
    const el = h('li', { class: 'trip-goal stack tight', attrs: { 'data-goal': goal.id } }, [
      h('div', { class: 'card-head' }, [h('h4', { text: goal.name }), count]),
      h('p', { class: 'small' }, [`${goal.text} `, pays]),
    ]);
    return {
      el,
      update: (now: GameState): void => {
        const met = goalMet(now, dungeon.id, goal.id);
        const { have, need } = goalProgress(now, dungeon, goal);
        el.setAttribute('data-met', String(met));
        setText(count, met ? 'Done' : `${formatNumber(have)} of ${formatNumber(need)}`);
        setText(pays, `${met ? 'Paid' : 'Pays'} ${rewardWords(goal.reward)}.`);
      },
    };
  });
  const update = (now: GameState): void => updates.forEach((row) => row.update(now));
  update(state);
  return {
    el: h('div', { class: 'stack tight', attrs: { 'data-goals': dungeon.id } }, [
      h('h4', { class: 'trip-heading', text: 'Trip goals' }),
      h(
        'ul',
        { class: 'trip-goals' },
        updates.map(({ el }) => el),
      ),
    ]),
    update,
  };
}

/**
 * What to pack for trips: a cell each, and what the one chosen does at this
 * dungeon. One choice for every dungeon, kept until it is changed.
 */
export function packPicker(
  state: GameState,
  dungeon: DungeonDef,
  content: Content,
  choose: (id: string | null) => void,
): View | null {
  const packs = Object.values(content.packs ?? {});
  if (packs.length === 0) return null;
  const chosen = packDef(content, state.tripPack);
  const counts = packs.map((pack) => {
    const name = content.items[pack.id]?.name ?? pack.id;
    const held = h('span', { class: 'cell-qty', attrs: { 'aria-hidden': 'true' } });
    const cell = h(
      'button',
      {
        class: 'bank-cell',
        attrs: {
          type: 'button',
          'data-pack': pack.id,
          title: name,
          'aria-pressed': String(chosen === pack),
        },
        on: { click: () => choose(chosen === pack ? null : pack.id) },
      },
      [gridIcon(pack.id, name), spoken(name), held],
    );
    return {
      cell,
      update: (now: GameState): void => {
        setText(held, formatNumber(bankCount(now, pack.id)));
        cell.classList.toggle('gone', !afford(now.bank, pack));
      },
    };
  });
  const nothing = h(
    'button',
    {
      class: 'bank-cell unfilled',
      attrs: { type: 'button', 'data-pack': '', 'aria-pressed': String(!chosen) },
      on: { click: () => choose(null) },
    },
    [h('span', { class: 'place-word', text: 'Nothing' })],
  );
  const stock = h('p', { class: 'small muted', attrs: { 'data-pack-stock': '' } });
  const update = (now: GameState): void => {
    counts.forEach((cell) => cell.update(now));
    if (!chosen) return;
    const held = bankCount(now, chosen.id);
    const trips = Math.floor(held / chosen.qty);
    setText(
      stock,
      trips > 0
        ? `Uses ${chosen.qty} a trip: enough for ${formatNumber(trips)} more.`
        : `Uses ${chosen.qty} a trip, and you have ${formatNumber(held)}. Trips go without until there are more.`,
    );
  };
  update(state);
  return {
    el: h('div', { class: 'stack tight', attrs: { 'data-packing': dungeon.id } }, [
      h('h4', { class: 'trip-heading', text: 'Pack for the trip' }),
      h('div', { class: 'bank-grid pack-grid' }, [nothing, ...counts.map(({ cell }) => cell)]),
      chosen
        ? h('p', { class: 'small', attrs: { 'data-pack-effect': '' } }, [
            h('span', {
              class: 'perk-name',
              text: `${content.items[chosen.id]?.name ?? chosen.id}: `,
            }),
            `${packWords(chosen, dungeon, content)}.`,
          ])
        : h('p', {
            class: 'small muted',
            text: 'Bring one thing along, and it changes what comes home.',
          }),
      chosen && h('p', { class: 'small muted', text: chosen.text }),
      chosen ? stock : null,
    ]),
    update,
  };
}
