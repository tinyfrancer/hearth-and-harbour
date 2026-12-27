import { playerCombat } from '../core/combat';
import type { Content } from '../core/content';
import { fightEnded } from '../core/fight';
import { idleRunEnded } from '../core/idleRun';
import { skillLevel, stat, type GameState } from '../core/state';
import type { CueId } from './cues';
import type { PlaceId } from './places';

/*
 * What there is to hear, read off the game: the rules know nothing of sound.
 * `passed` is what time alone did, `deed` what the player just did; both look
 * only at the state before and after, so nothing has to remember to make a
 * noise.
 */

/** What each skill's work sounds like as a completion lands. */
const WORK: Readonly<Record<string, CueId>> = {
  woodcutting: 'chop',
  fishing: 'plop',
  mining: 'pick',
  foraging: 'rustle',
  cooking: 'sizzle',
  smithing: 'anvil',
  crafting: 'stitch',
  fletching: 'whittle',
  alchemy: 'bubble',
};

export interface Heard {
  readonly cue: CueId;
  /**
   * What kind of thing it is, which says how near it has to be: `work` is
   * heard quietly from other pages, a `blow` only on its own, and `news`
   * everywhere.
   */
  readonly kind: 'work' | 'blow' | 'news';
}

const work = (cue: CueId): Heard => ({ cue, kind: 'work' });
const blow = (cue: CueId): Heard => ({ cue, kind: 'blow' });
const news = (cue: CueId): Heard => ({ cue, kind: 'news' });

/** What is to be heard of the time between two states, a frame or so apart. */
export function passed(before: GameState, after: GameState, content: Content): Heard[] {
  if (before === after) return [];
  return [
    ...workDone(before, after, content),
    ...fought(before, after, content),
    ...tripped(before, after, content),
    ...told(before, after, content),
  ];
}

function workDone(before: GameState, after: GameState, content: Content): Heard[] {
  const action = before.action && content.actions[before.action.id];
  if (!action) return [];
  if (action.steal) {
    const [was, is] = [before.marks[action.id], after.marks[action.id]];
    if ((is?.caught ?? 0) > (was?.caught ?? 0)) return [work('caught')];
    return (is?.picked ?? 0) > (was?.picked ?? 0) ? [work('lift')] : [];
  }
  const heard: Heard[] = [];
  const landed = (after.mastery[action.id] ?? 0) > (before.mastery[action.id] ?? 0);
  const cue = WORK[action.skill];
  if (landed && cue) heard.push(work(cue));
  if (!after.action) heard.push(news('stopped'));
  return heard;
}

/** One frame of blows, whoever they were between. */
function blows(
  struck: boolean,
  dealt: boolean,
  fell: boolean,
  taken: boolean,
  ate: boolean,
  ranged: boolean,
): Heard[] {
  const heard: Heard[] = [];
  if (struck) heard.push(blow(dealt || fell ? (ranged ? 'shot' : 'strike') : 'miss'));
  if (fell) heard.push(work('felled'));
  if (taken) heard.push(blow('hurt'));
  if (ate) heard.push(blow('eat'));
  return heard;
}

function fought(before: GameState, after: GameState, content: Content): Heard[] {
  const [was, is] = [before.fight, after.fight];
  if (!was) return [];
  if (!is) return [news(fightEnded(before, after, content) === 'died' ? 'out' : 'stopped')];
  const fell = is.kills > was.kills;
  return blows(
    // His wait starts again as his blow is struck.
    is.playerMs > was.playerMs,
    is.foeHp < was.foeHp,
    fell,
    is.hp < was.hp,
    is.eaten > was.eaten,
    playerCombat(before, content).style === 'ranged',
  );
}

const standing = (foes: readonly { hp: number }[]): number =>
  foes.reduce((sum, foe) => sum + foe.hp, 0);

function tripped(before: GameState, after: GameState, content: Content): Heard[] {
  const [was, is] = [before.idleRun, after.idleRun];
  if (!was) return [];
  if (!is) return [news(idleRunEnded(before, after, content) === 'died' ? 'out' : 'stopped')];
  const heard = blows(
    was.foes.length > 0 && (is.playerMs > was.playerMs || is.foes.length < was.foes.length),
    standing(is.foes) < standing(was.foes),
    is.kills > was.kills,
    is.runs === was.runs && is.hp < was.hp,
    is.eaten > was.eaten,
    playerCombat(before, content).style === 'ranged',
  );
  // Home, and straight out again.
  if (is.runs > was.runs) heard.push(work('home'));
  return heard;
}

/**
 * The good news a moment brought. Achievements and trip goals are not here:
 * they are counted at other moments too, so whoever announces them says so.
 */
function told(before: GameState, after: GameState, content: Content): Heard[] {
  if (before.dungeons !== after.dungeons) {
    const first = Object.keys(after.dungeons).some(
      (id) => after.dungeons[id]!.clears > 0 && !before.dungeons[id]?.clears,
    );
    if (first) return [news('triumph')];
  }
  if (
    before.skills !== after.skills &&
    Object.keys(after.skills).some(
      (id) => content.skills[id] && skillLevel(after, id) > skillLevel(before, id),
    )
  )
    return [news('level')];
  if (stat(after, 'bounties') > stat(before, 'bounties')) return [news('coins')];
  const ready = ({ bounty }: GameState): boolean => !!bounty && bounty.done >= bounty.count;
  return ready(after) && !ready(before) ? [news('notice')] : [];
}

/** What the player just did, if it is something to hear. */
export function deed(before: GameState, after: GameState): CueId | null {
  if (before === after) return null;
  if (after.house.built.length > before.house.built.length) return 'build';
  if (after.idleRun && before.idleRun?.dungeon !== after.idleRun.dungeon) return 'row';
  if (stat(after, 'potions') > stat(before, 'potions')) return 'drink';
  if (after.coins !== before.coins || after.bountyPoints !== before.bountyPoints) return 'coins';
  if (after.bounty !== before.bounty || after.bountyBoard !== before.bountyBoard) return 'paper';
  if (after.equipment !== before.equipment) return 'wear';
  if (after.house.shown !== before.house.shown || after.food !== before.food) return 'set';
  return null;
}

/** Where a page of the app is, as far as the ear goes. */
export interface Whereabouts {
  readonly page:
    | 'title'
    | 'town'
    | 'house'
    /** A skill's own page. */
    | 'skill'
    /** The Combat page and the fight's own. */
    | 'fight'
    | 'dungeons'
    | 'menus';
  readonly dusk: boolean;
  /** On a skill's page, the skill. */
  readonly skill?: string | null;
}

/** Where each skill's work is done. */
const WORKPLACE: Readonly<Record<string, PlaceId>> = {
  woodcutting: 'woods',
  foraging: 'woods',
  fletching: 'woods',
  fishing: 'harbour-day',
  mining: 'cave',
  cooking: 'hearth',
  smithing: 'forge',
  alchemy: 'still',
};

const DUNGEONS: Readonly<Record<string, PlaceId>> = {
  tidepool_cave: 'cave',
  brinebeards_grotto: 'grotto',
  thistlewood_burrow: 'burrow',
};

const AREAS: Readonly<Record<string, PlaceId>> = {
  docks: 'harbour-day',
  saltmarsh: 'marsh',
};

export function placeOf(where: Whereabouts, state: GameState | null, content: Content): PlaceId {
  if (where.page === 'title' || !state) return 'harbour-dusk';
  const outside = (place: PlaceId): PlaceId =>
    place === 'harbour-day' && where.dusk ? 'harbour-dusk' : place;
  if (where.page === 'town') return outside('harbour-day');
  if (where.page === 'house') return state.house.built.includes('hearth') ? 'hearth' : 'indoors';
  if (where.page === 'skill') {
    // Only while it is being done: a page that is only being read is a page.
    const doing = state.action && content.actions[state.action.id];
    if (!doing || doing.skill !== where.skill) return 'far';
    return outside(WORKPLACE[doing.skill] ?? 'far');
  }
  if (where.page === 'dungeons' && state.idleRun) {
    const { room, foes, dungeon } = state.idleRun;
    return room === 0 && foes.length === 0 ? 'boat' : (DUNGEONS[dungeon] ?? 'cave');
  }
  if (where.page === 'fight' && state.fight) {
    const area = content.monsters?.[state.fight.monster]?.area;
    return outside((area && AREAS[area]) || 'woods');
  }
  return 'far';
}
