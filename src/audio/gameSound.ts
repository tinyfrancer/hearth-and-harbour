import type { Content } from '../core/content';
import type { GameState } from '../core/state';
import type { Prefs } from '../persistence/Prefs';
import type { CueId } from './cues';
import { deed, passed, placeOf, type Whereabouts } from './heard';
import type { PlaceId } from './places';
import type { SoundSettings } from './soundBoard';

/** What the app plays through: the real one is `SoundBoard`, and the tests' only listens. */
export interface Speaker {
  wake(): void;
  configure(settings: SoundSettings): void;
  play(cue: CueId, level?: number): void;
  enter(place: PlaceId | null): void;
}

const QUIET: Speaker = {
  wake: () => undefined,
  configure: () => undefined,
  play: () => undefined,
  enter: () => undefined,
};

const ON_PREF = 'sound';
const VOLUME_PREF = 'sound-volume';
const PLACES_PREF = 'sound-places';
const FIRST_VOLUME = 0.7;

/** Work going on somewhere other than the page being looked at. */
const ELSEWHERE = 0.35;

/** Which of two pieces of good news is the one to play, best last. Anything not here gives way to all of them. */
const RANK: readonly CueId[] = ['notice', 'coins', 'home', 'award', 'level', 'out', 'triumph'];

/** The player's choices, as they were left on this device; on, until they say otherwise. */
export function soundSettings(prefs: Prefs): SoundSettings {
  const volume = Number(prefs.get(VOLUME_PREF) ?? NaN);
  return {
    on: prefs.get(ON_PREF) !== 'off',
    volume: volume >= 0 && volume <= 1 ? volume : FIRST_VOLUME,
    places: prefs.get(PLACES_PREF) !== 'off',
  };
}

/**
 * The game's side of its sound: what the player chose, and which of the
 * things that just happened is worth hearing from where they are standing.
 */
export class GameSound {
  private readonly prefs: Prefs;
  private readonly speaker: Speaker;
  private readonly content: Content;
  private chosen: SoundSettings;
  /** Good news waiting for the end of the frame, when only the best of it is played. */
  private waiting: CueId | null = null;
  /** Whether anything was played since the last tap landed. */
  private answered = false;

  constructor(prefs: Prefs, content: Content, speaker: Speaker = QUIET) {
    this.prefs = prefs;
    this.content = content;
    this.speaker = speaker;
    this.chosen = soundSettings(prefs);
  }

  get settings(): SoundSettings {
    return this.chosen;
  }

  /** Change what the player chose, and remember it. Called from their own tap, so it may start the sound. */
  choose(change: Partial<SoundSettings>): void {
    this.chosen = { ...this.chosen, ...change };
    this.prefs.set(ON_PREF, this.chosen.on ? 'on' : 'off');
    this.prefs.set(VOLUME_PREF, String(this.chosen.volume));
    this.prefs.set(PLACES_PREF, this.chosen.places ? 'on' : 'off');
    this.speaker.configure(this.chosen);
    if (this.chosen.on) this.speaker.wake();
  }

  play(cue: CueId, level = 1): void {
    this.answered = true;
    this.speaker.play(cue, level);
  }

  /** Good news, played at the end of the frame unless there is better. */
  news(cue: CueId): void {
    if (this.waiting === null || RANK.indexOf(cue) > RANK.indexOf(this.waiting)) this.waiting = cue;
  }

  /** What the player just did. */
  did(before: GameState | null, after: GameState): void {
    const cue = before && deed(before, after);
    if (cue) this.play(cue);
  }

  /** A button was pressed: a small knock, unless what it did had a sound of its own. */
  pressed(turning: boolean): void {
    if (!this.answered) this.speaker.play(turning ? 'turn' : 'tap');
    this.answered = false;
  }

  /** What time did while the player looked on from `where`. */
  time(before: GameState, after: GameState, where: Whereabouts): void {
    for (const { cue, kind } of passed(before, after, this.content)) {
      if (kind === 'news') this.news(cue);
      else if (isAt(where, before, this.content)) this.speaker.play(cue);
      else if (kind === 'work') this.speaker.play(cue, ELSEWHERE);
    }
  }

  /** The player has come back to a report of what went on without them: one bell for the whole of it. */
  welcome(): void {
    this.waiting = 'home';
  }

  /** The end of a frame: where they are now, and the best of its news. */
  frame(where: Whereabouts, state: GameState | null): void {
    this.speaker.enter(placeOf(where, state, this.content));
    if (this.waiting) this.speaker.play(this.waiting);
    this.waiting = null;
    this.answered = false;
  }
}

/** Whether the page is the one that shows what is going on. */
function isAt(where: Whereabouts, state: GameState, content: Content): boolean {
  if (state.idleRun) return where.page === 'dungeons';
  if (state.fight) return where.page === 'fight';
  const action = state.action && content.actions[state.action.id];
  return !!action && where.page === 'skill' && where.skill === action.skill;
}
