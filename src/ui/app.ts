import { tabIcon } from '../art/icons';
import { GameSound, type Speaker } from '../audio/gameSound';
import type { Whereabouts } from '../audio/heard';
import { takeStock } from '../core/achievements';
import { advance, missingInput, startAction, stopAction } from '../core/actions';
import { catchUp, type AwayReport } from '../core/away';
import { sell } from '../core/bank';
import { boatNews } from '../core/boat';
import {
  bountyReady,
  bountyReward,
  combatLevel,
  buyFromShop,
  giveUpBounty,
  handInBounty,
  readBoard,
  rerollBoard,
  setAutoBounty,
  takeBounty,
} from '../core/bounty';
import {
  DEFENCE,
  MELEE,
  RANGED,
  VITALITY,
  busy,
  loadFood,
  setEatAt,
  startFight,
  stopFight,
  unloadFood,
} from '../core/combat';
import { equip, unequip, wornItemIds } from '../core/equipment';
import { fightEnded } from '../core/fight';
import { drinkPotion } from '../core/potions';
import { dungeonDef, newlyOpened } from '../core/dungeons';
import { dailyModifier } from '../core/progress';
import {
  build,
  dressAsWorn,
  furnishingDef,
  isBuilt,
  restUp,
  restXp,
  show,
  trophyNews,
} from '../core/house';
import { alignIdleClock, idleRunEnded, startIdleRun, stopIdleRun, takenUp } from '../core/idleRun';
import { choosePack } from '../core/packing';
import { goalsMetSince } from '../core/tripGoals';
import { remember, remembered } from '../core/remembered';
import { settleRun } from '../core/run';
import { buyFromStore } from '../core/store';
import { SLOTS, type Content } from '../core/content';
import { newGame, skillLevel, stat, type Fight, type GameState } from '../core/state';
import type { SaveService } from '../persistence/SaveService';
import { memoryPrefs, type Prefs } from '../persistence/Prefs';
import { awayReportOverlay } from './awayReport';
import { townTime } from '../scene/daylight';
import { townView } from '../scene/townView';
import { bankView } from './bankScreen';
import { isBankSort, type BankView } from './bankOrder';
import { bountiesView, type BountyActions } from './bountyScreen';
import { characterView, type SheetPanel } from './characterScreen';
import { areasView, fightView, type CombatActions, type FightOver } from './combatScreen';
import { createScreen, type CreateScreen } from './createScreen';
import { achievementsView, collectionView } from './logScreen';
import { button, h } from './dom';
import { heroFace } from './face';
import {
  chartSeen,
  firstStepsCard,
  firstStepsDue,
  firstStepsDungeon,
  newLanding,
  putFirstStepsAway,
} from './hints';
import { tierCardDue, tierOpenedCard, tierSeenKey } from './tierCard';
import { comeHome, houseLight, revealSpot, type AtHome } from './houseScene';
import {
  HOUSE_SEEN,
  houseCard,
  houseCardDue,
  houseEntry,
  houseView,
  restedLine,
} from './houseScreen';
import { fullLook } from './look';
import { firstClearWords } from './firstClear';
import { counted, listed } from './format';
import { menuScreen } from './menuScreen';
import { titleScreen, type TitleScreen } from './titleScreen';
import { rewardWords } from './tripExtras';
import { nowDoing, type NowTarget } from './nowDoing';
import { skillListView, skillPageView } from './skillsScreen';
import { soundControls } from './sound';
import { entryName, storeView } from './storeScreen';
import { TABS, type TabId } from './tabs';
import type { ShellRequest, View } from './view';

export interface AppDeps {
  saves: SaveService;
  content: Content;
  now(): number;
  /** How the menus are arranged on this device; kept for the page's life alone if left out. */
  prefs?: Prefs;
  /**
   * Open on the title screen, as every cold start of the real game does
   * (src/main.ts). Left out (the tests), the app opens straight on the game.
   */
  title?: boolean;
  /** What the game is heard through (src/main.ts makes it); left out, it is silent. */
  speaker?: Speaker;
  /**
   * The phone's offset from UTC at a moment, in minutes ahead (London in
   * summer is 60): the day's dungeon modifiers change at local midnight. The
   * real game reads the phone's time zone; tests pass a fixed one.
   */
  utcOffset?(now: number): number;
}

/** The phone's own offset from UTC at a moment, in minutes ahead of it. */
export function phoneUtcOffset(now: number): number {
  return -new Date(now).getTimezoneOffset();
}

/** The bank's sort, kept on this device across sessions (a preference, never the save). */
const BANK_SORT_PREF = 'bank-sort';
/** The Dungeons card's open rows, by dungeon id, comma-separated. */
const OPEN_ROWS_PREF = 'dungeons-open';

export interface App {
  /** Write the game to storage, stamped with the time. False if it failed or there is no game. */
  save(): boolean;
  /** Let the time since the last tick pass in the game, and show it. Called every frame. */
  tick(): void;
}

/** While something is under way, the game is written this often as well as on closing. */
const AUTOSAVE_MS = 10_000;
/**
 * A gap this long between ticks is time away, not a slow frame: the page was
 * in the background or the phone asleep. It is paid by the same rule as a
 * closed game, and reported.
 */
const AWAY_MS = 60_000;
const TOAST_MS = 3000;
/** An achievement's note stays a little longer than a toast: it is worth reading. */
const AWARD_MS = 4500;
/** At most this many achievement notes at once; more are summed up in the last. */
const AWARDS_SHOWN = 2;
/** The skills trained by fighting, which have a Combat page instead of actions. */
const COMBAT_SKILLS: readonly string[] = [MELEE, RANGED, DEFENCE, VITALITY];

/**
 * A fight's tally as it stood at the end of `after`, when the fight is over
 * there: the last tally kept, plus what the final stretch of time changed.
 * Only the fight changes these between the two, so the differences are its.
 */
function finalTally(before: GameState, after: GameState): Fight {
  const fight = before.fight!;
  const loot = { ...fight.loot };
  for (const [item, qty] of Object.entries(after.bank)) {
    const gained = qty - (before.bank[item] ?? 0);
    if (gained > 0) loot[item] = (loot[item] ?? 0) + gained;
  }
  const left = (worn: { qty: number } | null | undefined): number => worn?.qty ?? 0;
  const monster = fight.monster;
  return {
    ...fight,
    kills:
      fight.kills + (after.bestiary[monster]?.kills ?? 0) - (before.bestiary[monster]?.kills ?? 0),
    coins: fight.coins + after.coins - before.coins,
    loot,
    eaten: fight.eaten + left(before.food) - left(after.food),
    arrows: fight.arrows + left(before.equipment.ammo) - left(after.equipment.ammo),
  };
}

/** Room kept between something brought into view and the screen's edge, in CSS pixels. */
const VIEW_MARGIN = 8;

/**
 * How far to scroll `screen` down so `el` can be seen: its foot inside the
 * screen if it fits, else its top at the screen's top; never up, and never
 * further than that, so what the thumb tapped moves no more than it must.
 */
export function scrollToShow(screen: DOMRect, el: DOMRect): number {
  const below = el.bottom + VIEW_MARGIN - screen.bottom;
  if (below <= 0) return 0;
  return Math.max(0, Math.min(below, el.top - VIEW_MARGIN - screen.top));
}

/**
 * How far to scroll for a slot's choices under a doll that sticks to the
 * screen's top while they are open: as `scrollToShow` would, but never past
 * the doll's top reaching the screen's top. From there the doll stays put
 * and the choices scroll beneath it, so they are never hidden behind it.
 */
export function scrollToChoose(screen: DOMRect, doll: DOMRect, choices: DOMRect): number {
  return Math.min(scrollToShow(screen, choices), Math.max(0, doll.top - screen.top));
}

/**
 * Scrolls the screen to show `el`, gliding unless the player asked for less
 * motion; with `under`, a doll that sticks above it (`scrollToChoose`).
 */
function bringIntoView(screen: HTMLElement, el: HTMLElement, under?: HTMLElement | null): void {
  const box = screen.getBoundingClientRect();
  const by = under
    ? scrollToChoose(box, under.getBoundingClientRect(), el.getBoundingClientRect())
    : scrollToShow(box, el.getBoundingClientRect());
  if (by <= 0) return;
  const top = screen.scrollTop + by;
  const still =
    typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  // jsdom has no scrollTo; there it is set outright, as it is with less motion.
  if (!still && typeof screen.scrollTo === 'function') {
    screen.scrollTo({ top, behavior: 'smooth' });
  } else {
    screen.scrollTop = top;
  }
}

/** Builds the whole app inside `root`: character creation, or the tabbed shell. */
export function mountApp(
  root: HTMLElement,
  {
    saves,
    content,
    now,
    prefs = memoryPrefs(),
    title = false,
    speaker,
    utcOffset = phoneUtcOffset,
  }: AppDeps,
): App {
  let state: GameState | null = saves.load();
  const sound = new GameSound(prefs, content, speaker);
  const soundAt = soundControls(sound);
  /** The Dungeons card's rows the player left open on this phone (a preference, not the save). */
  const openRows = (): Set<string> =>
    new Set((prefs.get(OPEN_ROWS_PREF) ?? '').split(',').filter(Boolean));
  let tab: TabId = 'skills';
  /** The skill whose page is open on the Skills tab, or null for the list. */
  let openSkill: string | null = null;
  /** Which of the Combat pages is open on the Skills tab, if one is. */
  let combatPage: 'areas' | 'fight' | 'bounties' | null = null;
  /** How the last fight ended, until the player moves on from it. */
  let fightOver: FightOver | null = null;
  /** The item whose card is open on the Bank tab, if any. */
  let openItem: string | null = null;
  /** Whether the Bank tab is showing the general store. */
  let storeOpen = false;
  /** How the bank is sorted and filtered: the sort from the last session, the rest from this one. */
  const savedSort = prefs.get(BANK_SORT_PREF);
  let bankArranged: BankView = {
    sort: isBankSort(savedSort) ? savedSort : 'type',
    filter: 'all',
    search: '',
  };
  /** Which of the records is open on the Character tab, if one is. */
  let records: 'log' | 'achievements' | null = null;
  /**
   * The house (S18), when its page is open: the tab it was come to from, where
   * the hero is in it, and whose card is open, with which of its places.
   */
  let house: { from: TabId; me: AtHome; openId: string | null; openSpot: string | null } | null =
    null;
  /**
   * What a menu has asked the town to open (`Shell.takeRequest`): taken once
   * by the scene, and dropped if the Town tab is left first.
   */
  let request: ShellRequest | null = null;
  /** Whether Menu is showing the art gallery. */
  let galleryOpen = false;
  /** What is open under the character sheet: a slot's choices, the look, or nothing. */
  let sheetPanel: SheetPanel = null;
  /** Which action headings are open on each skill's page, for as long as the app runs. */
  const openGroups = new Map<string, Set<string>>();
  let view: View | null = null;
  /** The character creator, while there is no character. */
  let creator: CreateScreen | null = null;
  /** The header's face, kept while the look and what is worn stay the same. */
  let face: { key: string; el: HTMLElement } | null = null;
  const headerFace = (game: GameState): HTMLElement => {
    const look = fullLook(game.look);
    const worn = wornItemIds(game);
    const key = JSON.stringify([look, worn]);
    if (face?.key !== key) face = { key, el: heroFace(look, worn, 'mini') };
    return face.el;
  };
  let lastTick = now();
  let lastSave = now();
  /** The away report on screen, until it is dismissed, and the achievements it earned. */
  let away: AwayReport | null = null;
  let awayEarned: string[] = [];
  /** The trip goals it met and what it added to the trophy wall, in words. */
  let awayNews: string[] = [];
  /** The rest that time away banked, for the report on screen. */
  let awayRested = 0;
  /** The away report's overlay while it is up: laid over the screen, which is left alone. */
  let awayEl: HTMLElement | null = null;
  const toasts = h('div', { class: 'toasts', attrs: { role: 'status' } });
  /** The "now doing" strip above the tabs: made once, kept across every screen. */
  const doing = nowDoing(
    content,
    (target: NowTarget) => {
      tab = 'skills';
      combatPage = null;
      fightOver = null;
      openSkill = null;
      if (target.kind === 'skill') openSkill = content.skills[target.skill] ? target.skill : null;
      if (target.kind === 'fight') combatPage = 'fight';
      if (target.kind === 'dungeons') combatPage = 'areas';
      turnTo();
    },
    prefs,
  );
  // Achievements have notes of their own, above the toasts, so an achievement
  // earned by the same moment as a level or the end of a fight hides neither.
  const awards = h('div', { class: 'awards', attrs: { role: 'status' } });
  /** Say what was just earned or met: a note each, stacked, gone after a while. */
  const announce = (notes: readonly { id: string; title: string; text: string }[]): void => {
    if (notes.length > 0) sound.news('award');
    const shown = notes.slice(0, AWARDS_SHOWN);
    const more = notes.length - shown.length;
    shown.forEach((def, index) => {
      const extra = index === shown.length - 1 && more > 0 ? ` And ${more} more.` : '';
      const note = h('div', { class: 'award', attrs: { 'data-award': def.id } }, [
        h('p', { class: 'award-name', text: def.title }),
        h('p', { class: 'small', text: `${def.text}${extra}` }),
      ]);
      awards.append(note);
      setTimeout(() => note.remove(), AWARD_MS);
    });
    // Old notes give way to new ones rather than pile up the screen.
    while (awards.childElementCount > AWARDS_SHOWN) awards.firstElementChild!.remove();
  };

  /**
   * Bring the collection log, trip goals and achievements up to date with whatever
   * just happened, live or away, and say what was earned.
   */
  const takeStockOf = (next: GameState): GameState => {
    const stocked = takeStock(next, content);
    const notes = [
      ...stocked.met.map(({ goal }) => ({
        id: goal.id,
        title: `Trip goal: ${goal.name}`,
        text: `${goal.text} It paid ${rewardWords(goal.reward)}.`,
      })),
      ...stocked.earned.map(({ id, name, text }) => ({ id, title: `Achievement: ${name}`, text })),
    ];
    if (notes.length > 0) announce(notes);
    return stocked.state;
  };

  /** What the first ever trip home from a dungeon brought, and where the boat goes now because of it. */
  const sayOpened = (before: GameState, after: GameState): void => {
    if (before.dungeons === after.dungeons) return;
    const said: string[] = [];
    for (const dungeon of Object.values(content.dungeons ?? {})) {
      if ((before.dungeons[dungeon.id]?.clears ?? 0) > 0 || !after.dungeons[dungeon.id]?.clears)
        continue;
      const taken = takenUp(before, after, dungeon, content);
      said.push(`First clear of ${dungeon.name}!${firstClearWords(dungeon, taken, content)}`);
    }
    const opened = newlyOpened(before, after, content).map((next) => next.name);
    if (opened.length > 0)
      said.push(
        `${listed(opened)} ${opened.length === 1 ? 'is' : 'are'} open: the boat at the quay will take you.`,
      );
    if (said.length === 0) return;
    toast(said.join(' '), AWARD_MS);
    save();
  };

  /** What going back to a dungeon has just added to the trophy wall, a line each. */
  const wallNews = (before: GameState, after: GameState): string[] =>
    before.dungeons === after.dungeons
      ? []
      : trophyNews(before, after, content).map((name) =>
          isBuilt(after, 'trophy_wall')
            ? `New on your trophy wall: ${name}`
            : `Won for a trophy wall, once you build one: ${name}`,
        );

  /** What turned up in the bottom of the boat, in words. */
  const boatWords = (before: GameState, after: GameState): string[] =>
    boatNews(before, after, content).map(
      (id) => `In the bottom of the boat: a ${content.items[id]?.name.toLowerCase() ?? id}`,
    );

  /** The title screen while it is up: the game waits behind it, unpaid and unsaved. */
  let titleUp: TitleScreen | null = null;

  const save = (): boolean => {
    // `savedAt` means "paid up to here"; on the title nothing has been paid
    // since it was last written, so nothing is written (a phone hiding the
    // page now must not turn the time away into time already paid).
    if (!state || titleUp) return false;
    state = takeStockOf(state);
    lastSave = now();
    state = { ...state, savedAt: lastSave };
    return saves.save(state);
  };

  /**
   * Pay for `ms` away and keep the report to show. Used for a game that was
   * closed (measured from its last save) and for a page that was only hidden.
   */
  const returnFrom = (ms: number): void => {
    if (!state) return;
    const result = catchUp(state, ms, content);
    const had = state.achievements.length;
    const left = state;
    // Paid up to now, but for anything past the 24-hour cap: a dungeon run
    // idle reads its days from the clock as it is.
    const time = now();
    state = alignIdleClock(result.state, time, utcOffset(time));
    // Time away is also rest (S18): banked after the time is paid for, so it is
    // spent on what is done next and never on the night that earned it.
    const before = state.house.rested;
    state = restUp(state, ms, content);
    const rested = state.house.rested - before;
    save();
    // A quick reload is paid like any other gap but is not worth a report.
    // Coming back twice before reading the first report keeps the newer one,
    // and everything both earned.
    if (ms >= AWAY_MS && result.report) {
      awayEarned = [...(away ? awayEarned : []), ...state.achievements.slice(had)];
      awayNews = [
        ...(away ? awayNews : []),
        ...goalsMetSince(left, state, content).map(
          ({ goal }) => `Trip goal: ${goal.name}, for ${rewardWords(goal.reward)}`,
        ),
        ...wallNews(left, state),
        ...boatWords(left, state),
      ];
      awayRested = state.house.rested;
      away = result.report;
      sound.welcome();
    } else if (rested > 0 && ms >= AWAY_MS) {
      // Nothing was left running, so there is no report to say it in.
      toast(restedLine(state.house.rested, restXp(state, content)), AWARD_MS);
    }
  };

  // A loaded or imported file is not paid for the time since it was written:
  // the same file can be loaded any number of times.
  const adopt = (next: GameState): void => {
    state = next;
    away = null;
    openItem = null;
    storeOpen = false;
    records = null;
    house = null;
    sheetPanel = null;
    tab = 'skills';
    openSkill = null;
    combatPage = null;
    fightOver = null;
    lastTick = now();
    save();
    render();
  };

  /** Puts the character here by, before another takes their place; says so if the device won't. */
  const puttingBy = (): boolean => {
    save();
    if (saves.putBy()) return true;
    toast('This device would not keep a copy, so nothing has changed.');
    return false;
  };

  /** The one put by comes back, and whoever was here is put by instead. */
  const bringBack = (): void => {
    if (state) save();
    const back = saves.bringBack();
    if (back) adopt(back);
    else toast('That one could not be brought back, so nothing has changed.');
  };

  const toast = (text: string, ms = TOAST_MS): void => {
    const note = h('p', { class: 'toast', text });
    // Toasts sit in one spot, so a new one replaces the last rather than printing over it.
    toasts.replaceChildren(note);
    setTimeout(() => note.remove(), ms);
  };

  /**
   * A change the player made: take it, keep it, and redraw the screen. The
   * screen is the same one, so it stays scrolled where the thumb left it: a
   * card tapped low on a long page should still be under the thumb after.
   */
  const act = (next: GameState): void => {
    sound.did(state, next);
    state = next;
    save();
    redrawInPlace();
  };

  /**
   * A change that may be made from the town, which draws itself from the state
   * each frame: it is not built anew under the player's feet. Any other tab is.
   */
  const actFromTown = (next: GameState): void => {
    if (tab !== 'town') return act(next);
    sound.did(state, next);
    state = next;
    save();
  };

  /** Redraws the screen, kept scrolled where it was. */
  const redrawInPlace = (): void => {
    const top = root.querySelector('#screen')?.scrollTop ?? 0;
    render();
    const screen = root.querySelector('#screen');
    if (screen) screen.scrollTop = top;
  };

  /**
   * Wear something from the bank, saying what went on and what came off to
   * make room for it: a bow's second hand is easy to forget.
   */
  const wear = (itemId: string): void => {
    const before = state;
    if (!before) return;
    const result = equip(before, itemId, content);
    if (!result.ok) {
      toast(result.reason);
      return;
    }
    const after = result.state;
    const name = (id: string): string => content.items[id]?.name ?? id;
    const off = SLOTS.flatMap((slot) => {
      const was = before.equipment[slot];
      return was && was.item !== after.equipment[slot]?.item ? [name(was.item)] : [];
    });
    const slot = content.items[itemId]!.equip!.slot;
    const worn = after.equipment[slot]!;
    const on =
      slot === 'ammo'
        ? `You ready ${worn.qty} ${name(itemId)}.`
        : slot === 'main_hand' || slot === 'off_hand'
          ? `You take up the ${name(itemId)}.`
          : `You put on the ${name(itemId)}.`;
    toast(
      off.length
        ? `${on} ${listed(off)} ${off.length === 1 ? 'goes' : 'go'} back to the bank.`
        : on,
    );
    // A card for a stack that is gone would reopen by itself the next time one is made.
    if (openItem && !after.bank[openItem]) openItem = null;
    act(after);
  };

  /** Show a different page of the same tab, from its top. */
  const turnTo = (): void => {
    render();
    const screen = root.querySelector('#screen');
    if (screen) screen.scrollTop = 0;
  };

  /**
   * Send the hero on trips to a dungeon, from now on the app's clock;
   * it replaces whatever was running. False (and said why) if it may not.
   */
  const sendIdle = (dungeonId: string): boolean => {
    if (!state) return false;
    const time = now();
    const result = startIdleRun(state, dungeonId, content, time, utcOffset(time));
    if (!result.ok) {
      toast(result.reason);
      return false;
    }
    fightOver = null;
    const name = dungeonDef(content, dungeonId)?.name ?? 'the dungeon';
    toast(`Your hero rows out to ${name}, and keeps going back until called home.`);
    // Rowing out there is as good as having seen it on the chart.
    chartSeen(state, content, prefs, dungeonId);
    actFromTown(result.state);
    syncTownDot();
    return true;
  };

  /** Home: the house's page, which lives on the Character tab, remembering the way back. */
  const goHome = (from: TabId): void => {
    // Found by whichever way in: nothing more to point out.
    if (state) state = remember(state, HOUSE_SEEN);
    save();
    house = { from, me: comeHome(), openId: null, openSpot: null };
    tab = 'character';
    records = null;
    sheetPanel = null;
    turnTo();
  };

  /** Take what was done in the house: keep it and redraw, or say why not. */
  const houseAct = (
    result: { ok: true; state: GameState } | { ok: false; reason: string },
    said?: string,
  ): void => {
    if (!result.ok) {
      toast(result.reason);
      return;
    }
    if (said) toast(said);
    act(result.state);
  };

  /** "To the harbour": the Town tab, with the harbour chart asked for. */
  const toHarbour = (): void => {
    request = 'chart';
    tab = 'town';
    render();
  };

  const combatActions = (game: GameState): CombatActions => ({
    back: () => {
      combatPage = null;
      render();
    },
    areas: () => {
      combatPage = 'areas';
      fightOver = null;
      turnTo();
    },
    showFight: () => {
      combatPage = 'fight';
      turnTo();
    },
    bounties: () => {
      combatPage = 'bounties';
      turnTo();
    },
    harbour: toHarbour,
    sendIdle: (dungeonId) => {
      sendIdle(dungeonId);
    },
    stopIdle: () => act(stopIdleRun(state ?? game)),
    setPack: (id) => act(choosePack(state ?? game, id, content)),
    today: (dungeonId) => {
      const time = now();
      return dailyModifier(time, dungeonId, content, utcOffset(time));
    },
    rowOpen: (dungeonId) => openRows().has(dungeonId),
    setRowOpen: (dungeonId, open) => {
      const rows = openRows();
      if (open) rows.add(dungeonId);
      else rows.delete(dungeonId);
      prefs.set(OPEN_ROWS_PREF, [...rows].join(','));
    },
    fight: (monsterId) => {
      const result = startFight(state ?? game, monsterId, content);
      if (!result.ok) {
        toast(result.reason);
        return;
      }
      fightOver = null;
      combatPage = 'fight';
      state = result.state;
      save();
      turnTo();
    },
    stop: () => {
      const current = state ?? game;
      if (current.fight) {
        fightOver = { monster: current.fight.monster, reason: 'stopped', tally: current.fight };
      }
      act(stopFight(current));
    },
    loadFood: (itemId) => {
      const result = loadFood(state ?? game, itemId, content);
      if (result.ok) act(result.state);
      else toast(result.reason);
    },
    unloadFood: () => act(unloadFood(state ?? game)),
    setEatAt: (percent) => act(setEatAt(state ?? game, percent)),
  });

  /** Take a bounty rule's result: keep it and redraw, or say why not. */
  const bountyAct = (
    result: { ok: true; state: GameState } | { ok: false; reason: string },
    said?: (next: GameState) => string,
  ): void => {
    if (!result.ok) {
      toast(result.reason);
      return;
    }
    if (said) toast(said(result.state));
    act(result.state);
  };

  const monsterName = (id: string | undefined): string =>
    (id && content.monsters?.[id]?.name) ?? 'monster';

  const bountyActions = (game: GameState): BountyActions => ({
    back: () => {
      combatPage = null;
      turnTo();
    },
    read: () => bountyAct(readBoard(state ?? game, content)),
    take: (index) =>
      bountyAct(
        takeBounty(state ?? game, content, index),
        (next) => `Wanted: ${counted(next.bounty!.count, monsterName(next.bounty!.monster))}.`,
      ),
    reroll: () =>
      bountyAct(rerollBoard(state ?? game, content), () => 'Fresh notices on the board.'),
    handIn: () => {
      const before = state ?? game;
      const { points, coins } = bountyReward(before, content);
      bountyAct(handInBounty(before, content), (next) => {
        const stopped = before.fight && !next.fight ? ' The hunt is over.' : '';
        return `Bounty paid: ${points} points and ${coins} coins.${stopped} Pick the next from the board.`;
      });
    },
    giveUp: () =>
      bountyAct(
        giveUpBounty(state ?? game, content),
        () => 'Given up. Pick another from the board.',
      ),
    auto: (on) => {
      const before = state ?? game;
      const next = setAutoBounty(before, on, content);
      toast(
        on
          ? stat(next, 'bounties') > stat(before, 'bounties')
            ? `Auto bounty on. Paid, and next: ${counted(next.bounty?.count ?? 0, monsterName(next.bounty?.monster))}.`
            : 'Auto bounty on: a finished bounty hands itself in.'
          : 'Auto bounty off.',
      );
      act(next);
    },
    hunt: (monsterId) => {
      const current = state ?? game;
      if (current.fight?.monster === monsterId) {
        combatPage = 'fight';
        turnTo();
        return;
      }
      combatActions(game).fight(monsterId);
    },
    buy: (entryId) => {
      const entry = content.shop?.[entryId];
      const name = entry ? (content.items[entry.item]?.name ?? entry.item) : '';
      bountyAct(
        buyFromShop(state ?? game, entryId, content),
        () =>
          `Bought: ${entry && entry.qty > 1 ? `${entry.qty} ${name}` : `the ${name}`}. It is in the bank.`,
      );
    },
  });

  const buildView = (game: GameState): View => {
    if (tab === 'menu' && galleryOpen) {
      // Loaded when opened: it holds every picture art has, the title's among
      // them, which would otherwise ride in with the game's first load.
      const holder = h('div', { class: 'stack' }, [
        h('p', { class: 'muted', text: 'Fetching the pictures…' }),
      ]);
      void import('../art/gallery').then(({ artGallery }) => holder.replaceChildren(artGallery()));
      return {
        el: h('div', { class: 'stack' }, [
          button(
            '‹ Menu',
            () => {
              galleryOpen = false;
              render();
            },
            'back',
          ),
          holder,
        ]),
      };
    }
    if (tab === 'menu') {
      return {
        el: menuScreen(() => state ?? game, {
          saveNow: save,
          importSave: (next) => {
            if (puttingBy()) adopt(next);
          },
          putBy: saves.before(),
          bringBack,
          showGallery: () => {
            galleryOpen = true;
            render();
          },
          startOver: () => {
            if (!puttingBy()) return;
            state = null;
            render();
          },
          showTitle: () => {
            // Paid and saved up to now; from here the title is time away like a closed game.
            save();
            showTitle();
          },
          sound: soundAt.panel,
        }),
      };
    }
    if (tab === 'skills') {
      if (combatPage === 'fight') return fightView(game, content, fightOver, combatActions(game));
      if (combatPage === 'areas') return areasView(game, content, combatActions(game));
      if (combatPage === 'bounties') return bountiesView(game, content, bountyActions(game));
      const skill = openSkill ? content.skills[openSkill] : undefined;
      if (!skill) {
        const openCombat = (): void => {
          // Into the fight if there is one, otherwise to choose one.
          combatPage = game.fight ? 'fight' : 'areas';
          turnTo();
        };
        const list = skillListView(
          game,
          content,
          (id) => {
            // A combat skill has nothing to do on a page of its own: it is trained by fighting.
            if (COMBAT_SKILLS.includes(id)) {
              openCombat();
              return;
            }
            openSkill = id;
            render();
          },
          openCombat,
          () => {
            combatPage = 'bounties';
            turnTo();
          },
        );
        // A tier just opened (S22): what it brings, at the very top, until put away for good.
        const opened = tierCardDue(game, content);
        if (opened !== null) {
          list.el.prepend(
            tierOpenedCard(opened, content, () => {
              if (state) state = remember(state, tierSeenKey(opened));
              save();
              redrawInPlace();
            }),
          );
        }
        // A new character's pointer to the learning dungeon, at the top, until put away.
        const learning = firstStepsDungeon(game, content);
        if (learning && firstStepsDue(game, content, prefs)) {
          list.el.prepend(
            firstStepsCard(
              learning,
              () => {
                putFirstStepsAway(game, prefs);
                toHarbour();
              },
              () => {
                putFirstStepsAway(game, prefs);
                redrawInPlace();
              },
            ),
          );
        } else if (houseCardDue(game, content)) {
          // The house, once there is what it takes to light a fire in it (S18): one pointer at a time.
          list.el.prepend(
            houseCard(
              () => goHome('skills'),
              () => {
                if (state) state = remember(state, HOUSE_SEEN);
                save();
                redrawInPlace();
              },
            ),
          );
        }
        return list;
      }
      return skillPageView(
        game,
        content,
        skill,
        {
          back: () => {
            openSkill = null;
            render();
          },
          start: (actionId) => {
            const result = startAction(state ?? game, actionId, content);
            if (result.ok) act(result.state);
            else toast(result.reason);
          },
          stop: () => act(stopAction(state ?? game)),
        },
        openGroups,
      );
    }
    if (tab === 'bank' && storeOpen) {
      return storeView(game, content, {
        back: () => {
          storeOpen = false;
          turnTo();
        },
        buy: (entryId) => {
          const entry = content.store?.[entryId];
          const result = buyFromStore(state ?? game, entryId, content);
          if (!result.ok) {
            toast(result.reason);
            return;
          }
          toast(
            entry?.perk
              ? `Bought: the ${entry.perk.name}. Yours for good.`
              : `Bought: ${entry ? entryName(entry, content) : entryId}. It is in the bank.`,
          );
          act(result.state);
        },
      });
    }
    if (tab === 'bank') {
      return bankView(
        game,
        content,
        openItem,
        {
          store: () => {
            storeOpen = true;
            openItem = null;
            turnTo();
          },
          // The bank opens and closes a card in place, where the thumb is: only
          // which one is open is kept here, for coming back to the tab.
          open: (itemId) => {
            openItem = itemId;
          },
          sell: (itemId, qty) => {
            const sold = sell(state ?? game, itemId, qty, content);
            // A card for a stack that is gone would reopen by itself the next time one is gathered.
            if (!sold.bank[itemId]) openItem = null;
            act(sold);
          },
          drink: (itemId) => {
            const result = drinkPotion(state ?? game, itemId, content);
            if (!result.ok) {
              toast(result.reason);
              return;
            }
            if (!result.state.bank[itemId]) openItem = null;
            toast(`You drink the ${content.items[itemId]?.name ?? itemId}.`);
            act(result.state);
          },
          equip: wear,
          feed: (itemId) => {
            const result = loadFood(state ?? game, itemId, content);
            if (!result.ok) {
              toast(result.reason);
              return;
            }
            openItem = null;
            toast(
              `Your food slot holds ${result.state.food!.qty} ${content.items[itemId]?.name ?? itemId}.`,
            );
            act(result.state);
          },
          arrange: (next) => {
            if (next.sort !== bankArranged.sort) prefs.set(BANK_SORT_PREF, next.sort);
            bankArranged = next;
          },
        },
        bankArranged,
      );
    }
    if (tab === 'character' && house) {
      const home = house;
      return houseView(
        game,
        content,
        {
          back: () => {
            house = null;
            tab = home.from;
            turnTo();
          },
          build: (id) => {
            const name = furnishingDef(content, id)?.name ?? id;
            houseAct(build(state ?? game, id, content), `Done: ${name}.`);
            // Whether it was asked for from the picture or the list, it is seen to be there.
            const page = root.querySelector<HTMLElement>('[data-house]');
            if (page) revealSpot(page, id);
          },
          show: (spotId, itemId) => houseAct(show(state ?? game, spotId, itemId, content)),
          dress: (id) => houseAct(dressAsWorn(state ?? game, id, content)),
          open: (id, spot) => {
            home.openId = id;
            home.openSpot = spot;
          },
        },
        {
          name: TABS.find((entry) => entry.id === home.from)!.label,
          me: home.me,
          light: houseLight(new Date(now()).getHours()),
          openId: home.openId,
          openSpot: home.openSpot,
        },
      );
    }
    if (tab === 'character' && records) {
      const back = (): void => {
        records = null;
        turnTo();
      };
      return records === 'log'
        ? collectionView(game, content, back)
        : achievementsView(game, content, back);
    }
    if (tab === 'character') {
      const door = houseEntry(game, content, () => goHome('character'));
      return characterView(game, content, sheetPanel, door, {
        records: (page) => {
          records = page;
          sheetPanel = null;
          turnTo();
        },
        open: (panel) => {
          sheetPanel = panel;
          // Opened where it was tapped: the sheet stays put, then moves just far
          // enough for what opened to be seen.
          redrawInPlace();
          const opened = root.querySelector<HTMLElement>(
            panel === 'look' ? '[data-look-picker]' : '[data-picker]',
          );
          const screen = root.querySelector<HTMLElement>('#screen');
          const doll = panel === 'look' ? null : root.querySelector<HTMLElement>('.doll');
          if (opened && screen) bringIntoView(screen, opened, doll);
        },
        equip: (itemId) => {
          sheetPanel = null;
          wear(itemId);
        },
        unequip: (slot) => {
          sheetPanel = null;
          act(unequip(state ?? game, slot));
        },
        setLook: (look) => {
          if (!state) return;
          state = { ...state, look };
          save();
        },
      });
    }
    return townView(game, content, {
      openTab: (id) => {
        tab = id;
        render();
      },
      openSkill: (skillId) => {
        tab = 'skills';
        openSkill = content.skills[skillId] ? skillId : null;
        render();
      },
      openHouse: () => goHome('town'),
      openBounties: () => {
        tab = 'skills';
        openSkill = null;
        combatPage = 'bounties';
        fightOver = null;
        turnTo();
      },
      takeRequest: () => {
        const asked = request;
        request = null;
        if (asked === 'chart' && state) {
          chartSeen(state, content, prefs);
          syncTownDot();
        }
        return asked;
      },
      chartOpened: () => {
        if (!state) return;
        chartSeen(state, content, prefs);
        syncTownDot();
      },
      sendIdle: (dungeon) => sendIdle(dungeon),
      callHome: () => state && actFromTown(stopIdleRun(state)),
      todaysModifier: (dungeon) => {
        const time = now();
        return dailyModifier(time, dungeon, content, utcOffset(time));
      },
      remembered: (key) => (state ? remembered(state, key) : false),
      remember: (key) => {
        if (!state) return;
        const next = remember(state, key);
        if (next === state) return;
        // Saved at once, so a reload straight after does not show it again;
        // nothing else changes, so nothing is redrawn under the scene.
        state = next;
        save();
      },
    });
  };

  /** The away report, laid over whatever screen is showing; gone with a tap, screen untouched. */
  const awayOverlay = (): HTMLElement => {
    awayEl = awayReportOverlay(
      away!,
      content,
      () => {
        away = null;
        awayEarned = [];
        awayNews = [];
        awayEl?.remove();
        awayEl = null;
      },
      awayEarned,
      awayRested > 0 ? restedLine(awayRested, state ? restXp(state, content) : 0) : '',
      awayNews,
    );
    return awayEl;
  };

  /**
   * Builds the screen's view again in place, kept scrolled where it was, with
   * the header, tabs, notes and any report around it left as they are.
   */
  const rebuildView = (): void => {
    const screen = root.querySelector<HTMLElement>('#screen');
    if (!screen || !state) {
      render();
      return;
    }
    const top = screen.scrollTop;
    view = buildView(state);
    screen.replaceChildren(view.el);
    screen.scrollTop = top;
  };

  /**
   * The Town tab's dot: a landing on the harbour chart open and not yet seen
   * there (`newLanding`). A dot, never a number; put right in place.
   */
  const syncTownDot = (): void => {
    const town = root.querySelector('.tab[data-tab="town"]');
    if (!town || !state) return;
    const due = newLanding(state, content, prefs);
    const dot = town.querySelector('.tab-dot');
    if (due && !dot) {
      town.append(h('span', { class: 'tab-dot', attrs: { 'data-tab-dot': '' } }));
      town.setAttribute('aria-label', 'Town: somewhere new to sail to');
    } else if (!due && dot) {
      dot.remove();
      town.removeAttribute('aria-label');
    }
  };

  /** The header's face follows the outfit (the last arrow shot changes it) without a rebuild. */
  const syncHeader = (game: GameState): void => {
    const holder = root.querySelector('.who-face');
    const el = headerFace(game);
    if (holder && holder.firstElementChild !== el) holder.replaceChildren(el);
  };

  /**
   * Shows what time alone changed: in place, unless the screen says what it
   * is built of changed (`View.stale`), and then rebuilt in place.
   */
  const refresh = (before: GameState, time: number): void => {
    if (!state) return;
    syncHeader(state);
    // A dungeon opened by combat level alone opens on a level gained by time:
    // the Town tab says so at once, not at the next full render.
    if (combatLevel(state) !== combatLevel(before) || state.dungeons !== before.dungeons)
      syncTownDot();
    if (view?.stale?.(before, state)) rebuildView();
    view?.update?.(state, time);
  };

  const render = (): void => {
    // The title stays until it is left by its own button.
    if (titleUp) return;
    if (tab !== 'town' || !state) {
      // A request of the town not taken there is dropped.
      request = null;
    }
    if (!state) {
      view = null;
      creator = createScreen({
        onCreate: (name, look) => adopt(newGame(name, now(), look)),
        onImport: adopt,
        putBy: saves.before(),
        bringBack,
      });
      root.replaceChildren(creator.el);
      return;
    }
    creator = null;
    const current = TABS.find((entry) => entry.id === tab)!;
    view = buildView(state);
    root.replaceChildren(
      h('header', { class: 'topbar' }, [
        h('h1', { text: tab === 'character' && house ? 'Your house' : current.label }),
        h('span', { class: 'who', text: state.name }),
        soundAt.corner,
        // Their own face beside their name, in what they wear, on every tab: a tap
        // opens the sheet. (The scene's tests tap the scene's own canvas, so a
        // canvas in the header is no trouble to them.)
        h(
          'button',
          {
            class: 'who-face',
            attrs: { type: 'button', 'aria-label': `${state.name}: the character sheet` },
            on: {
              click: () => {
                tab = 'character';
                records = null;
                house = null;
                render();
              },
            },
          },
          [headerFace(state)],
        ),
      ]),
      h('main', { class: 'screen', attrs: { id: 'screen', 'data-tab': tab } }, [view.el]),
      awards,
      toasts,
      ...(away ? [awayOverlay()] : []),
      doing.el,
      h(
        'nav',
        { class: 'tabbar', attrs: { 'aria-label': 'Sections' } },
        TABS.map(({ id, label }) =>
          h(
            'button',
            {
              class: 'tab',
              attrs: {
                type: 'button',
                'data-tab': id,
                ...(id === tab ? { 'aria-current': 'page' } : {}),
              },
              on: {
                click: () => {
                  // Tapping the tab you are on goes back to its front page.
                  if (id === tab) {
                    openSkill = null;
                    combatPage = null;
                    fightOver = null;
                    openItem = null;
                    storeOpen = false;
                    records = null;
                    house = null;
                    galleryOpen = false;
                    sheetPanel = null;
                  }
                  tab = id;
                  render();
                },
              },
            },
            // Art's own picture for the tab; an empty place of the same kind if it ever has none.
            [
              tabIcon(id) ?? h('span', { class: 'tab-icon', attrs: { 'aria-hidden': 'true' } }),
              h('span', { text: label }),
            ],
          ),
        ),
      ),
    );
    doing.update(state, now());
    syncTownDot();
  };

  /** Where the player is, as far as the ear goes. */
  const whereabouts = (): Whereabouts => {
    const at = (page: Whereabouts['page'], skill: string | null = null): Whereabouts => ({
      page,
      skill,
      dusk: townTime() === 'dusk',
    });
    if (titleUp || !state) return at('title');
    if (tab === 'town') return at('town');
    if (tab === 'character' && house) return at('house');
    if (tab !== 'skills') return at('menus');
    if (combatPage === 'fight') return at('fight');
    if (combatPage === 'areas') return at('dungeons');
    return openSkill && !combatPage ? at('skill', openSkill) : at('menus');
  };

  /** Every frame: the game's step, then the strip, which shows wherever the game is, and its sound. */
  const tick = (): void => {
    const time = now();
    step(time);
    if (state && doing.el.isConnected) doing.update(state, time);
    sound.frame(whereabouts(), state);
  };

  const step = (time: number): void => {
    if (titleUp) {
      // Nothing passes in the game while the title is up; it is paid on Continue.
      titleUp.tick(time);
      lastTick = time;
      return;
    }
    const elapsed = Math.max(time - lastTick, 0);
    lastTick = time;
    if (!state) {
      // Nothing to play yet, but the figure being dressed breathes.
      creator?.breathe(time);
      return;
    }
    // Before the quiet case below: a page left hidden with nothing running is time away too, and rest.
    if (elapsed >= AWAY_MS) {
      const was = state;
      const reported = away;
      returnFrom(elapsed);
      // The report goes over the screen; the screen itself changes only as a
      // frame would change it, so a page left open is as it was left.
      if (away && away !== reported) {
        awayEl?.remove();
        root.querySelector('nav.tabbar')?.before(awayOverlay());
      }
      if (was.fight && !state.fight) {
        const reason = fightEnded(was, state, content) ?? 'gone';
        fightOver = { monster: was.fight.monster, reason, tally: finalTally(was, state) };
      }
      refresh(was, time);
      return;
    }
    if (!busy(state) && !state.health) {
      // Nothing is passing in the game, but a screen may still be moving (a
      // scene's walker): every view hears every frame.
      view?.update?.(state, time);
      return;
    }
    const before = state;
    state = takeStockOf(advance(state, elapsed, content));
    sound.time(before, state, whereabouts());
    // What changed is said in a toast; which screens it changes is theirs to
    // say (`View.stale`), so a kill or a level never rebuilds a screen it
    // does not touch.
    for (const skill of Object.values(content.skills)) {
      const level = skillLevel(state, skill.id);
      if (level > skillLevel(before, skill.id)) {
        toast(`${skill.name} level ${level}!`);
      }
    }
    if (before.potion && !state.potion) {
      const name = content.items[before.potion.item]?.name ?? 'potion';
      toast(`Your ${name} has worn off.`);
    }
    if (before.action && !state.action) {
      const short = missingInput(state, content.actions[before.action.id]!);
      toast(short ? `Out of ${content.items[short.item]?.name ?? short.item}.` : 'Stopped.');
      save();
    }
    sayOpened(before, state);
    const news = [...wallNews(before, state), ...boatWords(before, state)];
    if (news.length > 0) {
      toast(`${news.join('. ')}.`, AWARD_MS);
      save();
    }
    if (before.idleRun && !state.idleRun) {
      const reason = idleRunEnded(before, state, content) ?? 'gone';
      const name = dungeonDef(content, before.idleRun.dungeon)?.name ?? 'the dungeon';
      toast(
        reason === 'died'
          ? `Knocked out in ${name}. You come round on the quay, sore, and heal as you rest.`
          : reason === 'no_arrows'
            ? `Out of arrows in ${name}. The hero comes home.`
            : 'Those trips are over.',
      );
      save();
    }
    if (before.fight && !state.fight) {
      const reason = fightEnded(before, state, content) ?? 'gone';
      const name = content.monsters?.[before.fight.monster]?.name ?? 'monster';
      fightOver = { monster: before.fight.monster, reason, tally: finalTally(before, state) };
      toast(
        reason === 'died'
          ? `Knocked out by the ${name}. You come round sore, and heal as you rest.`
          : reason === 'no_arrows'
            ? 'Out of arrows. The fight is over.'
            : 'That fight is over.',
      );
      save();
    } else if (before.food && !state.food) {
      toast(
        `Out of ${content.items[before.food.item]?.name ?? 'food'}. Fighting on without eating.`,
      );
    }
    const handed = stat(state, 'bounties') - stat(before, 'bounties');
    if (handed > 0) {
      // Auto bounty handed it in and took the next, mid-fight.
      const paid = state.bountyPoints - before.bountyPoints;
      toast(
        `Bounty paid: ${counted(paid, 'point')}. Next: ${counted(state.bounty?.count ?? 0, monsterName(state.bounty?.monster))}.`,
      );
      save();
    } else if (bountyReady(state) && !bountyReady(before)) {
      toast(
        `Bounty done: ${counted(state.bounty!.count, monsterName(state.bounty!.monster))}. Hand it in.`,
      );
    }
    if (time - lastSave >= AUTOSAVE_MS) save();
    refresh(before, time);
  };

  // A game that was closed: everything since its last save is time away. A
  // save from when dungeons were played by hand may hold a run left part way:
  // what was picked up in it comes home.
  const welcomeBack = (): void => {
    if (!state) return;
    if (state.run) {
      state = settleRun(state, state.run.spoils, content);
      toast('Your dungeon run is over. What you carried came home with you.');
    }
    returnFrom(now() - state.savedAt);
    lastTick = now();
  };

  /** The title screen over everything: Continue (or begin) takes the player in. */
  function showTitle(): void {
    titleUp?.dispose();
    view = null;
    creator = null;
    root.classList.remove('fullscreen');
    titleUp = titleScreen({
      name: state?.name ?? null,
      awayMs: state ? Math.max(0, now() - state.savedAt) : null,
      hero: state && { look: fullLook(state.look), worn: wornItemIds(state) },
      now: now(),
      corner: soundAt.corner,
      go: () => {
        titleUp?.dispose();
        titleUp = null;
        welcomeBack();
        render();
      },
    });
    root.replaceChildren(titleUp.el);
  }

  // After whatever the button does, so that a deed's own sound comes first and is the only one.
  root.addEventListener('click', (event) => {
    const pressed = event.target instanceof Element && event.target.closest('button, summary');
    if (pressed) sound.pressed(pressed.matches('.tab, .back'));
  });

  if (title) {
    showTitle();
  } else {
    welcomeBack();
    render();
  }
  return { save, tick };
}
