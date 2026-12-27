import { heroArt, isBow, POSE, type PoseSet } from '../ink/hero';
import { INK_DOTS, ready, sheet, whenIn, type InkArt } from '../ink/ink';
import jobs from '../ink/job.json';
import { actionDuration } from '../core/actions';
import { PLAYER_ATTACK_MS, monsterDef, playerCombat } from '../core/combat';
import type { Content } from '../core/content';
import { wornItemIds } from '../core/equipment';
import type { GameState } from '../core/state';
import { breathAt, deviceScale } from './figure';
import { fullLook } from './look';

/**
 * The hero at work in the menus (Cody: "idle animation: maybe something in
 * the afk menu showing our character mining/fletching/fighting/etc"): lane
 * B's loops of the hero at work (`characterActivity2`) beside what the work
 * is done on (`activityProp2`), on one canvas, in the player's own look and
 * gear. The loop is tied to the action itself: each completion starts the
 * loop again on its blow, so the axe bites as the log lands in the bank.
 */

/** What the hero is doing now, as far as the drawing needs to know. */
export interface Doing {
  /** The art's loop, or null to stand and breathe. */
  activity: string | null;
  /** How far through the current completion (or the wait for the next blow), 0 to 1, if known. */
  fraction: number | null;
  /** How long one completion takes, if known. */
  durationMs: number | null;
}

const RESTING: Doing = { activity: null, fraction: null, durationMs: null };

/** Every loop there is, how long each of its frames shows, and the frame where the work lands. */
const LOOPS: Readonly<Record<string, readonly [frameMs: number, lands: number | null]>> = {
  woodcutting: [190, 2],
  fishing: [420, 0],
  mining: [190, 2],
  foraging: [260, 2],
  cooking: [240, 1],
  smithing: [170, 2],
  crafting: [240, 1],
  fletching: [210, 2],
  alchemy: [300, 2],
  thieving: [280, 2],
  dungeon: [320, 2],
  melee: [120, 2],
  ranged: [140, 2],
  defence: [120, 2],
  vitality: [420, null],
};
const FRAMES = 4;
export const ACTIVITY2_IDS: readonly string[] = Object.keys(LOOPS);
export const activityFrames2 = (activity: string): number =>
  Object.hasOwn(LOOPS, activity) ? FRAMES : 0;
export const activityHitFrame2 = (activity: string): number | null => LOOPS[activity]?.[1] ?? null;
export const activityFrameMs2 = (activity: string): number => LOOPS[activity]?.[0] ?? 200;

/** Lane B's loop for a dungeon run idle (the boat rowed out and back), used when the art has it. */
export const IDLE_DUNGEON_ACTIVITY = 'dungeon';

/**
 * What is being done, read off the state and the tables: an action's skill
 * names its loop (`SkillDef.activity`); a fight uses the loop of the skill
 * its style trains, timed by the wait for the next blow, and so does a
 * dungeon run idle while its foes are met (rowing out to it, lane B's
 * `dungeon` loop). Caught mid-theft, between foes, or with nothing running,
 * the hero stands and breathes.
 */
export function doingNow(state: GameState, content: Content): Doing {
  const idle = state.idleRun;
  if (idle) {
    if (idle.foes.length === 0) {
      // Rowing out (the trip home and back ends in the first room's walk): lane
      // B's rowing loop when there is one; walking between rooms, a breath.
      const rowing = idle.room === 0 && ACTIVITY2_IDS.includes(IDLE_DUNGEON_ACTIVITY);
      return rowing
        ? { activity: IDLE_DUNGEON_ACTIVITY, fraction: null, durationMs: null }
        : RESTING;
    }
    const skill = content.skills[playerCombat(state, content).skill];
    return {
      activity: skill?.activity ?? null,
      fraction: 1 - idle.playerMs / PLAYER_ATTACK_MS,
      durationMs: PLAYER_ATTACK_MS,
    };
  }
  if (state.fight) {
    if (!monsterDef(content, state.fight.monster) || state.fight.foeHp === 0) return RESTING;
    const skill = content.skills[playerCombat(state, content).skill];
    return {
      activity: skill?.activity ?? null,
      fraction: 1 - state.fight.playerMs / PLAYER_ATTACK_MS,
      durationMs: PLAYER_ATTACK_MS,
    };
  }
  const action = state.action && content.actions[state.action.id];
  if (!action || !state.action) return RESTING;
  if (action.steal && state.action.stunMs) return RESTING;
  const durationMs = actionDuration(state, action, content);
  return {
    activity: content.skills[action.skill]?.activity ?? null,
    fraction: durationMs > 0 ? state.action.progressMs / durationMs : null,
    durationMs,
  };
}

/**
 * A completion this much shorter than one turn of the loop is too quick to
 * tie the loop to: it would flicker. Then the loop runs at the art's own pace.
 */
const TIE_FROM = 0.6;

/**
 * Which frame of a loop is due. Tied to the action where its length allows:
 * a whole number of turns of the loop to each completion (as near the art's
 * own pace as can be), each turn starting on the frame where the work lands,
 * so the moment a completion lands is the moment it shows. Otherwise, or with
 * no progress to go by, by the clock at the art's pace. With less motion
 * asked for, the landing frame alone, still.
 */
export function workFrame(doing: Doing, ms: number, still = false): number {
  const { activity, fraction, durationMs } = doing;
  if (!activity) return still ? 0 : breathAt(ms);
  const n = activityFrames2(activity);
  if (n <= 0) return 0;
  // Lane B's frame where the work lands (the axe in the log, the blow); a loop
  // with none (the breath) lands on its first.
  const lands = (activityHitFrame2(activity) ?? 0) % n;
  if (still) return lands;
  const frameMs = activityFrameMs2(activity);
  const turn = n * frameMs;
  if (fraction !== null && durationMs !== null && durationMs >= turn * TIE_FROM) {
    const turns = Math.max(1, Math.round(durationMs / turn));
    const at = Math.floor(Math.min(Math.max(fraction, 0), 0.999999) * turns * n) % n;
    return (at + lands) % n;
  }
  return Math.floor(Math.max(ms, 0) / frameMs) % n;
}

/** Which set of poses a loop is printed as. */
function posesOf(activity: string | null): PoseSet {
  if (!activity || activity === 'vitality') return 'menuIdle';
  if (activity === 'ranged') return 'menuShoot';
  if (activity === 'melee' || activity === 'defence') return 'menuStrike';
  return activity in POSE ? (activity as PoseSet) : 'menuIdle';
}

/** What the work is done on: its print's size and the middle of his soles on it, in dots. */
type Job = readonly [number, number, number, number];
const JOBS = jobs as unknown as Readonly<Record<string, Job>>;
/** What a kind of work is done on, the hero's soles at `at`, in art pixels: nothing for work with none. */
export function jobArt(id: string, at: { ax: number; ay: number }): InkArt[] {
  const job = JOBS[id];
  if (!job) return [];
  const s = sheet(`job/${id}.day.webp`);
  return [
    {
      needs: [s],
      draw(c, k) {
        const d = k / INK_DOTS;
        c.drawImage(s.now!, at.ax * k - job[2] * d, at.ay * k - job[3] * d, job[0] * d, job[1] * d);
      },
    },
  ];
}
/** Those he reaches down into, drawn over him. */
const IN_FRONT = new Set(['cooking', 'thieving']);

/** How far a loop reaches from the middle of his soles, left and right, in art pixels. */
const REACH: Readonly<Record<string, readonly [number, number]>> = {
  resting: [28, 40],
  woodcutting: [44, 74],
  fishing: [27, 92],
  mining: [43, 82],
  foraging: [27, 74],
  cooking: [27, 54],
  smithing: [33, 66],
  crafting: [27, 58],
  fletching: [27, 62],
  alchemy: [27, 58],
  thieving: [28, 66],
  dungeon: [74, 84],
  melee: [44, 62],
  defence: [44, 62],
  ranged: [38, 50],
  vitality: [28, 40],
};
/** Every stage is this tall, in art pixels, his soles this far down it, so he stands on one line whatever he does. */
export const STAGE_H = 92;
const SOLES = 74;
/** One stage's width where it does not change with the work: the widest but the boat, whose ends are cut. */
const WIDE: readonly [number, number] = [48, 86];

const ratio = (): number =>
  typeof devicePixelRatio === 'number' && devicePixelRatio > 0 ? devicePixelRatio : 1;

const lessMotion = (): boolean =>
  typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

/** The hero at work on one canvas, made once and redrawn in place. */
export interface WorkStage {
  readonly el: HTMLCanvasElement;
  /** Shows what `state` is doing at `ms` on the app's clock; draws only when the picture changes. */
  show(state: GameState, ms: number): void;
}

/** Art pixels trimmed off a stage's left and top. */
export interface Trim {
  left?: number;
  top?: number;
}

/**
 * The hero at work, `cssScale` CSS pixels to an art pixel, with what the work
 * is done on (`withProp`) or alone (the fight, where the foe is the other
 * side). With `fit`, as wide as the work needs and no wider.
 */
export function workStage(
  content: Content,
  cssScale: number,
  withProp = true,
  trim: Trim = {},
  fit = false,
): WorkStage {
  const dpr = ratio();
  const scale = deviceScale(cssScale, dpr);
  const top = trim.top ?? 0;
  let reach: readonly [number, number] = withProp ? WIDE : REACH.melee!;
  const canvas = document.createElement('canvas');
  canvas.className = 'work-stage';
  canvas.setAttribute('role', 'img');
  const size = (): void => {
    canvas.width = Math.round((reach[0] + reach[1]) * scale);
    canvas.height = Math.round((STAGE_H - top) * scale);
    canvas.style.width = `${canvas.width / dpr}px`;
    canvas.style.height = `${canvas.height / dpr}px`;
  };
  size();
  // jsdom has no pixels; what is shown is written on the canvas for the tests.
  const ctx = typeof ImageData === 'undefined' ? null : canvas.getContext('2d');
  let shownKey = '';
  let draws = 0;

  const draw = (state: GameState, doing: Doing, frame: number): void => {
    draws += 1;
    const mine = draws;
    canvas.dataset.activity = doing.activity ?? 'resting';
    canvas.dataset.frame = String(frame);
    canvas.dataset.draws = String(draws);
    canvas.setAttribute('aria-label', doing.activity ? 'Your character at work' : 'Your character');
    const wants = fit ? (REACH[doing.activity ?? 'resting'] ?? WIDE) : reach;
    if (wants !== reach) {
      reach = wants;
      size();
    }
    if (!ctx) return;
    const poses = posesOf(doing.activity);
    const worn = wornItemIds(state);
    // Shooting with no bow of his own, he borrows one.
    const wears =
      poses === 'menuShoot' && !worn.some(isBow)
        ? ['pine_shortbow', ...worn]
        : poses === 'menuStrike'
          ? worn.filter((id) => !isBow(id))
          : worn;
    const at = { ax: reach[0], ay: SOLES - top };
    const layers: InkArt[] = [];
    const prop = (id: string): void => void layers.push(...jobArt(id, at));
    const work = withProp ? doing.activity : null;
    if (work && !IN_FRONT.has(work)) prop(work);
    layers.push(
      heroArt(fullLook(state.look), wears, poses, 9, frame, { ...at, shade: work !== 'dungeon' }),
    );
    if (work && IN_FRONT.has(work)) prop(work);
    if (work === 'dungeon') prop('dungeon_front');
    const needs = layers.flatMap((l) => l.needs);
    const show = (): void => {
      if (mine !== draws) return;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      for (const l of layers) l.draw(ctx, scale, 'day');
    };
    if (ready(needs)) show();
    else
      whenIn(needs, () => {
        // Drawn again at whatever frame it is on by then.
        shownKey = '';
      });
  };

  return {
    el: canvas,
    show(state, ms) {
      // A hidden page gets no frames anyway; this keeps a stray one from drawing.
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
      const doing = doingNow(state, content);
      const frame = workFrame(doing, ms, lessMotion());
      const key = JSON.stringify([doing.activity, frame, state.look, wornItemIds(state)]);
      if (key === shownKey) return;
      shownKey = key;
      draw(state, doing, frame);
    },
  };
}
