import { itemIcon } from '../art/icons';
import { listed as listedAchievements } from '../core/achievements';
import type { Content, FurnishingDef, SpotDef } from '../core/content';
import { wornItemIds } from '../core/equipment';
import {
  HEARTH,
  REST_HOURS,
  REST_XP,
  build,
  buildProblem,
  comfortOf,
  findIds,
  furnishingLock,
  houseRank,
  isBuilt,
  mayShow,
  restHours,
  restPerHour,
  restXp,
  showComfort,
  shownAt,
  starsEarned,
  trophiesWon,
  trophyExtras,
  trophyNews,
} from '../core/house';
import { remembered } from '../core/remembered';
import { bankCount, type GameState } from '../core/state';
import { tierOf } from '../core/tiers';
import { bar } from './bar';
import { button, h, setText, titled } from './dom';
import { formatNumber, listed } from './format';
import { gridIcon, spoken } from './grid';
import { houseStage, revealSpot, type AtHome, type Hotspot, type TimeOfDay } from './houseScene';
import { fullLook } from './look';
import { coinsText } from './storeScreen';
import { tierChip } from './tierMarks';
import type { View } from './view';

export interface HouseActions {
  back(): void;
  build(id: string): void;
  /** Put something found in a place, or clear it. */
  show(spotId: string, itemId: string | null): void;
  /** Dress a furnishing's places in what is worn. */
  dress(id: string): void;
  /** Keeps which card is open, and which of its places, for a redraw. */
  open(id: string | null, spot: string | null): void;
}

const itemName = (id: string, content: Content): string => content.items[id]?.name ?? id;

/** What a furnishing does, plainly and in numbers, or null if it is only comfortable. */
export function furnishingEffect(def: FurnishingDef, content: Content): string | null {
  if (def.id === HEARTH) {
    return `Time away leaves you rested: ${REST_XP}% more XP on the next things you gather or make.`;
  }
  const { effect } = def;
  if (effect?.kind === 'speed') {
    const skills = effect.skills.map((id) => content.skills[id]?.name ?? id);
    return `${listed(skills)} ${effect.percent}% quicker, for good.`;
  }
  if (effect?.kind === 'rest') {
    return `Up to ${effect.hours} hours away rest you, not ${REST_HOURS}.`;
  }
  if (effect?.kind === 'restXp') {
    return `Rested work pays ${REST_XP + effect.percent}% more XP, not ${REST_XP}%.`;
  }
  if (def.spots) return `Shows ${def.spots.length} things you have found.`;
  if (def.trophies) return 'Shows a trophy from each dungeon you clear, and more for going back.';
  if (def.stars) return 'Shows a star for each achievement you earn.';
  return null;
}

const comfortWords = (def: FurnishingDef): string => `Comfort +${def.comfort}`;

/** "Rested: the next 88 things you gather or make pay 50% more XP." */
export const restedLine = (count: number, percent: number): string =>
  count === 1
    ? `Rested: the next thing you gather or make pays ${percent}% more XP.`
    : `Rested: the next ${formatNumber(count)} things you gather or make pay ${percent}% more XP.`;

/** How the house stands: its name for itself, its comfort, and what rest it gives. */
function standing(content: Content, updates: ((state: GameState) => void)[]): HTMLElement {
  const name = h('h2');
  const amount = h('span', { class: 'level', attrs: { 'data-comfort': '' } });
  const track = bar('xp', 'Comfort towards the next name for it');
  const next = h('p', { class: 'small muted' });
  const rest = h('p', { class: 'small rest-text', attrs: { 'data-rested': '' } });
  const rate = h('p', { class: 'small muted' });
  updates.push((now) => {
    const { total } = comfortOf(now, content);
    const rank = houseRank(total);
    setText(name, rank.name);
    setText(amount, `Comfort ${formatNumber(total)}`);
    track.set(rank.next === null ? 1 : total / rank.next);
    setText(next, rank.next === null ? 'As comfortable as houses come.' : `Next at ${rank.next}.`);
    const { rested } = now.house;
    setText(rest, rested > 0 ? restedLine(rested, restXp(now, content)) : '');
    rest.hidden = rested === 0;
    const hourly = restPerHour(now, content);
    setText(
      rate,
      hourly > 0
        ? `Each hour away rests you for ${hourly} more, up to ${restHours(now, content)} hours. A cosier house rests you faster.`
        : 'Light the hearth, and time away will leave you rested.',
    );
  });
  return h('section', { class: 'panel stack tight', attrs: { 'data-standing': '' } }, [
    h('div', { class: 'card-head' }, [name, amount]),
    track.el,
    next,
    rest,
    rate,
  ]);
}

/** What building something takes, each with what is held, kept current; and the button. */
function price(
  def: FurnishingDef,
  content: Content,
  actions: HouseActions,
  updates: ((state: GameState) => void)[],
): HTMLElement[] {
  const line = (
    icon: Element | null,
    name: string,
    need: number,
    id: string,
    have: (now: GameState) => number,
  ) => {
    const held = h('span', { class: 'qty' });
    const el = h('li', { attrs: { 'data-need': id } }, [
      h('span', { class: 'titled' }, [icon, `${name} × ${formatNumber(need)}`]),
      held,
    ]);
    updates.push((now) => {
      const count = have(now);
      setText(held, formatNumber(count));
      el.classList.toggle('short', count < need);
    });
    return el;
  };
  const go = button(`Build for ${coinsText(def.coins)}`, () => actions.build(def.id));
  go.setAttribute('data-build', def.id);
  const why = h('p', { class: 'small muted' });
  updates.push((now) => {
    const problem = buildProblem(now, def, content);
    go.disabled = problem !== null;
    go.classList.toggle('primary', problem === null);
    setText(why, problem ?? '');
  });
  return [
    go,
    why,
    h('ul', { class: 'inputs small' }, [
      h('li', { class: 'muted' }, [h('span', { text: 'Takes' }), h('span', { text: 'Held' })]),
      line(null, 'Coins', def.coins, 'coins', (now) => now.coins),
      ...def.uses.map(({ item, qty }) =>
        line(itemIcon(item), itemName(item, content), qty, item, (now) => bankCount(now, item)),
      ),
    ]),
  ];
}

/** The things found that could go in a place, finds first, with a way to clear it. */
function picker(
  state: GameState,
  spot: SpotDef,
  content: Content,
  actions: HouseActions,
): HTMLElement {
  const finds = findIds(content);
  const here = state.house.shown[spot.id];
  const could = mayShow(state, spot, content);
  const inOrder = [...could.filter((id) => finds.has(id)), ...could.filter((id) => !finds.has(id))];
  return h('div', { class: 'stack tight', attrs: { 'data-house-picker': spot.id } }, [
    h('p', {
      class: 'small muted',
      text:
        inOrder.length > 0
          ? `${spot.name}: pick anything you have ever found. It stays in the bank; a rare find (★) is worth 2 comfort.`
          : `${spot.name}: nothing you have found goes here yet.`,
    }),
    here !== undefined && button('Leave it empty', () => actions.show(spot.id, null), 'small-btn'),
    h(
      'div',
      { class: 'bank-grid' },
      inOrder.map((id) => {
        const name = itemName(id, content);
        const at = shownAt(state, id);
        return h(
          'button',
          {
            class: `bank-cell${at && at !== spot.id ? ' gone' : ''}`,
            attrs: {
              type: 'button',
              'data-show': id,
              title: name,
              'aria-pressed': String(at === spot.id),
            },
            on: { click: () => actions.show(spot.id, id) },
          },
          [
            gridIcon(id, name),
            spoken(at && at !== spot.id ? `${name}, on show elsewhere` : name),
            finds.has(id) &&
              h('span', { class: 'cell-star', text: '★', attrs: { 'aria-hidden': 'true' } }),
          ],
        );
      }),
    ),
  ]);
}

/** A built thing's places to show finds: a cell each, a tap opening what could go there. */
function places(
  state: GameState,
  def: FurnishingDef,
  content: Content,
  actions: HouseActions,
  openSpot: string | null,
  choose: (spot: string | null) => void,
): HTMLElement[] {
  const spots = def.spots ?? [];
  const open = spots.find(({ id }) => id === openSpot);
  const worn = spots.every(({ takes }) => takes !== 'any' && takes.length === 1);
  return [
    h(
      'div',
      { class: 'bank-grid house-places' },
      spots.map((spot) => {
        const item = state.house.shown[spot.id];
        const name = item ? itemName(item, content) : null;
        return h(
          'button',
          {
            class: `bank-cell${item ? '' : ' unfilled'}`,
            attrs: {
              type: 'button',
              'data-place': spot.id,
              'aria-pressed': String(spot === open),
            },
            on: { click: () => choose(spot === open ? null : spot.id) },
          },
          [
            item
              ? gridIcon(item, name!)
              : h('span', {
                  class: 'place-word',
                  text: spot.name,
                  attrs: { 'aria-hidden': 'true' },
                }),
            spoken(
              `${spot.name}: ${name ? `${name}, comfort ${showComfort(item!, content)}` : 'empty'}`,
            ),
          ],
        );
      }),
    ),
    ...(worn ? [button('Dress it as you are now', () => actions.dress(def.id))] : []),
    ...(open ? [picker(state, open, content, actions)] : []),
  ];
}

/** What a built thing has to say for itself beyond what it does. */
function account(state: GameState, def: FurnishingDef, content: Content): HTMLElement[] {
  if (def.trophies) {
    const won = new Set(trophiesWon(state, content).map(({ id }) => id));
    return Object.values(content.trophies ?? {}).flatMap((trophy) => {
      const dungeon = content.dungeons?.[trophy.id];
      const extras = trophy.more ?? [];
      const has = won.has(trophy.id) ? trophyExtras(state, trophy) : 0;
      const next = won.has(trophy.id) ? extras[has] : undefined;
      const line = h('p', { class: 'small', attrs: { 'data-trophy': trophy.id } }, [
        h('span', {
          class: won.has(trophy.id) ? 'perk-name' : 'muted',
          text: won.has(trophy.id) ? `${trophy.name}: ` : 'A bare plaque: ',
        }),
        won.has(trophy.id) ? trophy.description : `clear ${dungeon?.name ?? 'a dungeon'}.`,
      ]);
      return [
        line,
        ...extras
          .slice(0, has)
          .map(({ name, description }) =>
            h('p', { class: 'small', attrs: { 'data-trophy-more': trophy.id } }, [
              h('span', { class: 'perk-name', text: `${name}: ` }),
              description,
            ]),
          ),
        ...(next
          ? [
              h('p', {
                class: 'small muted',
                attrs: { 'data-trophy-next': trophy.id },
                text: `Something joins it at ${formatNumber(next.trips)} trips home. You have made ${formatNumber(state.dungeons[trophy.id]?.clears ?? 0)}.`,
              }),
            ]
          : []),
      ];
    });
  }
  if (def.stars) {
    const of = listedAchievements(state, content).length;
    return [
      h('p', {
        class: 'small',
        text: `${formatNumber(starsEarned(state, content))} of ${formatNumber(of)} stars up. Every five make the house a little cosier.`,
      }),
    ];
  }
  return [];
}

/** The order the picture's taps lie in, back to front: a small thing over the large one behind it. */
const OVER: readonly string[] = ['hide_rug', 'rug', 'fireback'];
/** Not marked in the picture until it is built: its mark would sit on the fire. The list has it. */
const UNMARKED: readonly string[] = ['fireback'];

/**
 * Your house: the picture of it, how comfortable it is, what is left to do,
 * and at the foot of the screen the card of whatever was tapped. Tapping
 * something in the picture sends the hero over to it.
 */
export function houseView(
  state: GameState,
  content: Content,
  actions: HouseActions,
  from: {
    name: string;
    me: AtHome;
    light: TimeOfDay;
    openId: string | null;
    openSpot: string | null;
  },
): View {
  const updates: ((state: GameState) => void)[] = [];
  let cardUpdates: ((state: GameState) => void)[] = [];
  let latest = state;
  const defs = Object.values(content.house ?? {});
  /** Whether something could be built next: what it needs is there, whatever it costs. */
  const next = (def: FurnishingDef): boolean =>
    !isBuilt(state, def.id) && furnishingLock(state, def, content) === null;

  const spots: Hotspot[] = defs
    .filter((def) => isBuilt(state, def.id) || (next(def) && !UNMARKED.includes(def.id)))
    .sort((a, b) => OVER.indexOf(a.id) - OVER.indexOf(b.id))
    .map((def) => ({
      id: def.id,
      label: isBuilt(state, def.id) ? def.name : `Not built yet: ${def.name}`,
      ghost: isBuilt(state, def.id)
        ? null
        : buildProblem(state, def, content) === null
          ? 'ready'
          : 'dear',
    }));
  const stage = houseStage(
    {
      built: state.house.built,
      shown: state.house.shown,
      trophies: Object.fromEntries(
        trophiesWon(state, content).map((trophy) => [trophy.id, trophyExtras(state, trophy)]),
      ),
      stars: starsEarned(state, content),
    },
    from.light,
    { look: fullLook(state.look), worn: wornItemIds(state) },
    spots,
    from.me,
    (id) => {
      open(id);
      if (openId) revealSpot(stage.el.closest<HTMLElement>('[data-house]')!, openId);
    },
  );
  for (const def of defs.filter(next)) {
    updates.push((now) => stage.ready(def.id, buildProblem(now, def, content) === null));
  }

  const sheet = h('div', { class: 'bank-sheet house-sheet', attrs: { 'data-house-sheet': '' } });
  sheet.hidden = true;
  let openId: string | null = null;
  let openSpot: string | null = null;

  const showCard = (): void => {
    cardUpdates = [];
    const def = openId ? content.house?.[openId] : undefined;
    stage.mark(def ? def.id : null);
    actions.open(openId, openSpot);
    if (!def) {
      sheet.replaceChildren();
      sheet.hidden = true;
      return;
    }
    const built = isBuilt(latest, def.id);
    const locked = built ? null : furnishingLock(latest, def, content);
    const effect = furnishingEffect(def, content);
    const body = h('div', { class: 'sheet-body stack tight' }, [
      ...(built
        ? def.spots
          ? places(latest, def, content, actions, openSpot, (spot) => {
              openSpot = spot;
              showCard();
            })
          : []
        : locked
          ? [h('p', { class: 'small tier-lock', text: `Not yet. ${locked}` })]
          : price(def, content, actions, cardUpdates)),
      effect && h('p', { class: 'small perk-effect', text: effect }),
      ...(built ? account(latest, def, content) : []),
      h('p', { class: 'small muted', text: def.description }),
    ]);
    sheet.replaceChildren(
      h('section', { class: 'item-card', attrs: { 'data-furnishing': def.id } }, [
        h('div', { class: 'card-head sheet-head' }, [
          h('div', { class: 'sheet-title' }, [
            h('h2', { text: def.name }),
            h('p', { class: 'small muted', text: comfortWords(def) }),
          ]),
          button('Close', () => open(null), 'sheet-close'),
        ]),
        body,
      ]),
    );
    sheet.hidden = false;
    cardUpdates.forEach((apply) => apply(latest));
  };
  const open = (id: string | null): void => {
    openId = id === openId ? null : id;
    openSpot = null;
    if (openId) stage.visit(openId);
    showCard();
  };

  const row = (def: FurnishingDef): HTMLElement => {
    const locked = furnishingLock(state, def, content);
    const effect = furnishingEffect(def, content);
    const hint = h('span', { class: 'small hint' });
    const el = h(
      'button',
      {
        class: `panel card house-row${locked ? ' locked' : ''}`,
        attrs: { type: 'button', 'data-todo': def.id },
        on: { click: () => (openId === def.id ? showCard() : open(def.id)) },
      },
      [
        h('div', { class: 'card-head' }, [
          h('h2', { text: def.name }),
          tierOf(def) > 1 ? tierChip(tierOf(def), !locked) : hint,
        ]),
        h('p', { class: 'small muted', text: effect ?? comfortWords(def) }),
        locked && h('p', { class: 'small tier-lock', text: `Not yet. ${locked}` }),
      ],
    );
    if (!locked) {
      updates.push((now) => {
        const can = buildProblem(now, def, content) === null;
        el.classList.toggle('affordable', can);
        setText(hint, can ? 'Can build' : coinsText(def.coins));
      });
    }
    return el;
  };
  const todo = defs.filter((def) => !isBuilt(state, def.id));
  const soon = todo.filter(next);
  const later = todo.filter((def) => !next(def));

  const summary = standing(content, updates);
  const update = (now: GameState, time?: number): void => {
    latest = now;
    updates.forEach((apply) => apply(now));
    cardUpdates.forEach((apply) => apply(now));
    if (time !== undefined) stage.frame(time);
  };
  // Opened again as it was before whatever was just built or put up.
  if (from.openId && content.house?.[from.openId]) {
    openId = from.openId;
    openSpot = from.openSpot;
    showCard();
  }
  update(state);
  return {
    el: h('div', { class: 'stack groups house', attrs: { 'data-house': '' } }, [
      button(`‹ ${from.name}`, actions.back, 'back'),
      h('div', { class: 'house-frame' }, [stage.el]),
      summary,
      soon.length > 0 && h('h2', { class: 'group-heading', text: 'To build' }),
      ...soon.map(row),
      later.length > 0 && h('h2', { class: 'group-heading', text: 'Later' }),
      ...later.map(row),
      todo.length === 0 &&
        h('p', { class: 'muted small', text: 'Everything there is to build is built. Sit down.' }),
      sheet,
    ]),
    update,
    // A star earned while the page is open goes up on the chart, and so does a trophy. What is built or on show changes
    // only by the player's own hand, which redraws the page anyway.
    stale: (before, after) =>
      before.achievements.length !== after.achievements.length ||
      trophyNews(before, after, content).length > 0,
  };
}

/** The way to the house from the character sheet: what it is called, and whether something can be built. */
export function houseEntry(state: GameState, content: Content, open: () => void): View {
  const amount = h('span', { class: 'level' });
  const line = h('p', { class: 'small muted' });
  const el = h(
    'button',
    { class: 'panel card', attrs: { type: 'button', 'data-house-door': '' }, on: { click: open } },
    [h('div', { class: 'card-head' }, [h('h2', { text: 'Your house' }), amount]), line],
  );
  const update = (now: GameState): void => {
    const { total } = comfortOf(now, content);
    const can = Object.values(content.house ?? {}).filter(
      (def) => buildProblem(now, def, content) === null,
    ).length;
    setText(amount, `Comfort ${formatNumber(total)}`);
    setText(
      line,
      `${houseRank(total).name}.${can > 0 ? ` You could build ${can === 1 ? 'something' : `${can} things`} now.` : ''}`,
    );
  };
  update(state);
  return { el, update };
}

/**
 * Being rested, wherever the potion working is shown: how much is left and
 * what it pays, falling as things are done. Null when not rested, or for a
 * skill rest does not help.
 */
export function restedPanel(state: GameState, content: Content, skillId?: string): View | null {
  if (state.house.rested <= 0) return null;
  if (
    skillId &&
    !Object.values(content.actions).some((action) => action.skill === skillId && !action.steal)
  ) {
    return null;
  }
  const left = h('span', { class: 'qty' });
  const update = (now: GameState): void => setText(left, `${formatNumber(now.house.rested)} left`);
  update(state);
  return {
    el: h('section', { class: 'panel stack tight rested', attrs: { 'data-rested-panel': '' } }, [
      h('div', { class: 'card-head' }, [titled(null, 'Well rested'), left]),
      h('p', {
        class: 'small',
        text: `${restXp(state, content)}% more XP · Gathering and Artisan skills`,
      }),
    ]),
    update,
  };
}

/** The `seen` key that remembers the house card was put away. */
export const HOUSE_SEEN = 'house.key';

/**
 * Whether to point a character at their house: once the hearth could be lit
 * with what they hold, and never again once gone to, put away, or lit.
 */
export function houseCardDue(state: GameState, content: Content): boolean {
  const hearth = content.house?.[HEARTH];
  return (
    hearth !== undefined && !remembered(state, HOUSE_SEEN) && build(state, hearth.id, content).ok
  );
}

export function houseCard(go: () => void, dismiss: () => void): HTMLElement {
  return h(
    'section',
    { class: 'panel stack tight first-steps', attrs: { 'data-house-card': '' } },
    [
      h('div', { class: 'card-head' }, [h('h2', { text: 'A house of your own' })]),
      h('p', {
        class: 'small',
        text: 'The one with the blue door, up the road from the square. It is empty, but you have the logs, the shells and the coins to light the hearth, and a fire is how a house starts.',
      }),
      h('div', { class: 'row' }, [button('Go home', go, 'primary'), button('Not now', dismiss)]),
    ],
  );
}
