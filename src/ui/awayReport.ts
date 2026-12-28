import { OFFLINE_CAP_MS, type AwayReport } from '../core/away';
import { COINS_PER_POINT } from '../core/bounty';
import type { Content } from '../core/content';
import { button, h } from './dom';
import { firstClearWords } from './firstClear';
import { counted, formatDuration, formatNumber, listed } from './format';

/**
 * The away report: what the character got done while the game was shut, and
 * the achievements (by id) that time earned, and how rested it left them, in a
 * line (S18), and what else came of it (`news`: trip goals, the trophy wall).
 */
export function awayReportOverlay(
  report: AwayReport,
  content: Content,
  dismiss: () => void,
  earned: readonly string[] = [],
  rested = '',
  news: readonly string[] = [],
): HTMLElement {
  const action = report.actionId ? content.actions[report.actionId] : undefined;
  const skill = action && content.skills[action.skill];
  const monster = report.fight ? content.monsters?.[report.fight.monster] : undefined;
  const dungeon = report.dungeon ? content.dungeons?.[report.dungeon.dungeon] : undefined;
  const itemName = (id: string): string => content.items[id]?.name ?? id;
  const doing =
    action && skill
      ? `, ${skill.verb.toLowerCase()} ${action.name}`
      : monster
        ? `, fighting the ${monster.name}`
        : dungeon
          ? `, on trips to ${dungeon.name}`
          : '';

  const gains = [
    ...Object.entries(report.items).map(([item, qty]) =>
      h('li', { class: qty < 0 ? 'loss' : '' }, [
        h('span', { text: itemName(item) }),
        h('span', { class: 'qty', text: `${qty > 0 ? '+' : '−'}${formatNumber(Math.abs(qty))}` }),
      ]),
    ),
    ...(report.coins > 0
      ? [
          h('li', {}, [
            h('span', { text: 'Coins' }),
            h('span', { class: 'qty', text: `+${formatNumber(report.coins)}` }),
          ]),
        ]
      : []),
    ...Object.entries(report.xp).map(([id, xp]) =>
      h('li', {}, [
        h('span', { text: `${content.skills[id]?.name ?? id} XP` }),
        h('span', { class: 'qty', text: `+${formatNumber(xp)}` }),
      ]),
    ),
  ];
  const levels = Object.entries(report.levels).map(([id, { from, to }]) =>
    h('p', { class: 'level-up', text: `${content.skills[id]?.name ?? id} level ${from} → ${to}` }),
  );

  // What the new levels opened up: the reason to go and look at the skill.
  const unlocked = Object.entries(report.levels).flatMap(([id, { from, to }]) =>
    Object.values(content.actions)
      .filter((entry) => entry.skill === id && entry.level > from && entry.level <= to)
      .sort((a, b) => a.level - b.level)
      .map((entry) => h('p', { class: 'unlock', text: `New: ${entry.name}` })),
  );
  const mastery = Object.entries(report.mastery).map(([id, { from, to }]) =>
    h('p', {
      class: 'mastery-level',
      text: `${content.actions[id]?.name ?? id} mastery ${from} → ${to}`,
    }),
  );

  // A potion's charges are spent by completions, so this is what it did.
  let potion = '';
  if (report.potion) {
    const { used, ranOut } = report.potion;
    potion = `${itemName(report.potion.item)}: ${formatNumber(used)} ${
      used === 1 ? 'charge' : 'charges'
    } used${ranOut ? ', and it has worn off.' : '.'}`;
  }

  // A fight's own account: how many fell, and what it cost to keep going.
  const fight: string[] = [];
  if (report.fight) {
    const { kills, eaten, arrows, food } = report.fight;
    const name = monster?.name ?? 'monster';
    fight.push(`${formatNumber(kills)} ${name} ${kills === 1 ? 'kill' : 'kills'}.`);
    if (eaten > 0) fight.push(`${formatNumber(eaten)} ${food ? itemName(food) : 'food'} eaten.`);
    if (arrows > 0)
      fight.push(`${formatNumber(arrows)} ${arrows === 1 ? 'arrow' : 'arrows'} shot.`);
  }

  // Trips' own account: how many came home, foes felled, and the cost.
  if (report.dungeon) {
    const { runs, kills, eaten, arrows, food, first, opened } = report.dungeon;
    fight.push(
      `${runs === 0 ? 'No trip' : counted(runs, 'trip')} home from ${dungeon?.name ?? 'the dungeon'}, ${formatNumber(kills)} ${kills === 1 ? 'foe' : 'foes'} felled.`,
    );
    if (first && dungeon)
      fight.push(
        `First clear of ${dungeon.name}!${firstClearWords(dungeon, report.dungeon.took, content)}`,
      );
    if (opened.length > 0) {
      const names = listed(opened.map((id) => content.dungeons?.[id]?.name ?? id));
      fight.push(
        `${names} ${opened.length === 1 ? 'is' : 'are'} open: the boat at the quay will take you.`,
      );
    }
    if (eaten > 0) fight.push(`${formatNumber(eaten)} ${food ? itemName(food) : 'food'} eaten.`);
    if (arrows > 0)
      fight.push(`${formatNumber(arrows)} ${arrows === 1 ? 'arrow' : 'arrows'} shot.`);
    if (report.dungeon.packOut)
      fight.push(
        `The ${itemName(report.dungeon.packOut).toLowerCase()} ran out, so the later trips went without.`,
      );
  }

  // A theft's own account: how often it worked, and how often it did not.
  const theft: string[] = [];
  if (report.theft) {
    const { attempts, picked, caught } = report.theft;
    const times = (n: number): string => `${formatNumber(n)} ${n === 1 ? 'time' : 'times'}`;
    theft.push(
      `${formatNumber(attempts)} ${attempts === 1 ? 'attempt' : 'attempts'}: got away with it ${times(picked)}, caught ${times(caught)}.`,
    );
  }

  // The bounty held: what the time away did for it.
  let bounty = '';
  if (report.bounty) {
    const { monster: id, gained, done, count, ready } = report.bounty;
    const name = content.monsters?.[id]?.name ?? 'monster';
    const progress = `Bounty on the ${name}: ${formatNumber(done)} of ${formatNumber(count)}`;
    bounty = ready
      ? `${progress}. Ready to hand in.`
      : `${progress} (${formatNumber(gained)} while you were away).`;
  }
  // What auto bounty handed in on its own.
  const on = report.claimed
    ? listed(report.claimed.monsters.map((id) => content.monsters?.[id]?.name ?? id))
    : '';
  const claimed = report.claimed
    ? `Auto bounty handed in ${report.claimed.bounties === 1 ? 'a bounty' : `${formatNumber(report.claimed.bounties)} bounties`}${on ? ` (on the ${on})` : ''} for ${formatNumber(report.claimed.points)} ${report.claimed.points === 1 ? 'point' : 'points'} and ${formatNumber(report.claimed.points * COINS_PER_POINT)} coins, and took the next.`
    : '';

  let stopped = '';
  if (report.stopped?.reason === 'ran_out') {
    stopped = `Stopped: you ran out of ${itemName(report.stopped.item)}.`;
  } else if (report.stopped?.reason === 'died' && dungeon) {
    stopped = `Knocked out in ${dungeon.name}. No harm done: you came round on the quay, sore, and have been healing since.`;
  } else if (report.stopped?.reason === 'died') {
    stopped = `Knocked out by the ${monster?.name ?? 'monster'}. No harm done: you came round sore, and have been healing since.`;
  } else if (report.stopped?.reason === 'no_arrows') {
    stopped = dungeon
      ? 'Stopped: your last arrow is gone, and the hero came home.'
      : 'Stopped: your last arrow is gone, and the fight with it.';
  } else if (report.stopped) {
    stopped = 'Stopped: that is no longer something you can do.';
  }

  return h(
    'div',
    { class: 'overlay', attrs: { role: 'dialog', 'aria-label': 'While you were away' } },
    [
      h('section', { class: 'panel stack' }, [
        h('h2', { text: 'While you were away' }),
        h('p', {
          class: 'muted',
          text: `${formatDuration(report.awayMs)}${doing}`,
        }),
        report.awayMs > report.countedMs &&
          h('p', {
            class: 'muted small',
            text: `Only the first ${formatDuration(OFFLINE_CAP_MS)} count.`,
          }),
        gains.length > 0
          ? h('ul', { class: 'gains' }, gains)
          : h('p', { class: 'muted', text: 'Nothing finished in that time.' }),
        ...fight.map((text) => h('p', { class: 'fight-text', text })),
        ...theft.map((text) => h('p', { class: 'theft-text', text })),
        claimed && h('p', { class: 'bounty-text', attrs: { 'data-claimed': '' }, text: claimed }),
        bounty &&
          h('p', { class: `bounty-text${report.bounty?.ready ? ' ready' : ''}`, text: bounty }),
        ...levels,
        ...unlocked,
        ...mastery,
        potion && h('p', { class: 'potion-text', text: potion }),
        rested && h('p', { class: 'rest-text', attrs: { 'data-away-rested': '' }, text: rested }),
        ...news.map((text) =>
          h('p', { class: 'award-name', attrs: { 'data-away-news': '' }, text }),
        ),
        ...earned.map((id) =>
          h('p', {
            class: 'award-name',
            attrs: { 'data-away-award': id },
            text: `Achievement: ${content.achievements?.[id]?.name ?? id}`,
          }),
        ),
        stopped && h('p', { class: 'problem', text: stopped }),
        button('Carry on', dismiss, 'primary'),
      ]),
    ],
  );
}
