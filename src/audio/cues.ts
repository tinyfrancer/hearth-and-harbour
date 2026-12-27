/**
 * Every sound the game makes, written down as a recipe rather than recorded:
 * a cue is a handful of voices, each a tone or a breath of noise swept from
 * one pitch to another under a short envelope, and `soundBoard.ts` makes it
 * when it is played. So there is nothing to download, and nothing to wait for.
 *
 * Hearth is left running on a table, so its sounds are small, round and
 * short, and the ones heard most are the quietest. A phone's speaker has next
 * to nothing under 250 Hz: anything that must be heard says something above it.
 */
export type CueId =
  // The menus.
  | 'tap'
  | 'turn'
  // Work, one for each skill, as a completion lands in the bank.
  | 'chop'
  | 'plop'
  | 'pick'
  | 'rustle'
  | 'sizzle'
  | 'anvil'
  | 'stitch'
  | 'whittle'
  | 'bubble'
  | 'lift'
  | 'caught'
  | 'stopped'
  // Fights, and trips.
  | 'strike'
  | 'shot'
  | 'miss'
  | 'hurt'
  | 'felled'
  | 'eat'
  | 'row'
  | 'home'
  | 'out'
  // What the player does.
  | 'coins'
  | 'paper'
  | 'wear'
  | 'drink'
  | 'set'
  | 'build'
  // Good news.
  | 'notice'
  | 'level'
  | 'award'
  | 'triumph';

export type Wave = 'sine' | 'triangle' | 'square' | 'noise';

export interface Voice {
  readonly wave: Wave;
  /** The pitch it starts at, in hertz; for noise, the middle of the filter it is heard through. */
  readonly from: number;
  /** Where the pitch has got to by the end; left out, it holds. */
  readonly to?: number;
  readonly ms: number;
  /** How loud it is at its loudest, 0 to 1, before the player's own volume. */
  readonly gain: number;
  /** How long after the cue starts this voice does. */
  readonly delayMs?: number;
  /** How long it takes to come up. A few milliseconds is a knock; a tenth of a second is a breath. */
  readonly attackMs?: number;
  /** For noise, how it is filtered: a band around the pitch unless said. A tone is not filtered unless said. */
  readonly filter?: 'lowpass' | 'highpass' | 'bandpass';
}

export interface Cue {
  readonly voices: readonly Voice[];
  /** The least time between two of the same cue. */
  readonly spacingMs: number;
  /** How far its pitch may stray each time, up or down, as a part of it: work heard for an hour is never quite the same twice. */
  readonly stray?: number;
}

/** A note of a small bell or a plucked string, with a little of the octave above it. */
const note = (hz: number, ms: number, gain: number, delayMs = 0): Voice[] => [
  { wave: 'triangle', from: hz, ms, gain, delayMs },
  { wave: 'sine', from: hz * 2, ms: ms * 0.6, gain: gain * 0.35, delayMs },
];

/** One knock of a hammer or a mallet on wood. */
const knock = (delayMs: number, gain: number): Voice[] => [
  { wave: 'triangle', from: 560, to: 330, ms: 80, gain, delayMs },
  { wave: 'noise', from: 1500, ms: 30, gain: gain * 0.7, delayMs, filter: 'lowpass' },
];

export const CUES: Readonly<Record<CueId, Cue>> = {
  tap: {
    voices: [
      { wave: 'triangle', from: 880, to: 620, ms: 35, gain: 0.073 },
      { wave: 'noise', from: 2400, ms: 14, gain: 0.049 },
    ],
    spacingMs: 40,
  },
  // A page turned over.
  turn: {
    voices: [{ wave: 'noise', from: 1500, to: 3200, ms: 110, gain: 0.14, attackMs: 30 }],
    spacingMs: 60,
  },

  chop: {
    voices: [
      { wave: 'triangle', from: 480, to: 210, ms: 100, gain: 0.14 },
      { wave: 'noise', from: 1400, ms: 50, gain: 0.12, filter: 'lowpass' },
      { wave: 'noise', from: 2400, ms: 45, gain: 0.043, delayMs: 55 },
    ],
    spacingMs: 500,
    stray: 0.07,
  },
  plop: {
    voices: [
      { wave: 'noise', from: 1100, to: 500, ms: 190, gain: 0.1, attackMs: 15 },
      { wave: 'sine', from: 380, to: 900, ms: 75, gain: 0.09, delayMs: 40 },
      { wave: 'sine', from: 520, to: 1150, ms: 60, gain: 0.055, delayMs: 160 },
    ],
    spacingMs: 500,
    stray: 0.1,
  },
  pick: {
    voices: [
      { wave: 'triangle', from: 2100, to: 2060, ms: 170, gain: 0.064 },
      { wave: 'sine', from: 3170, ms: 110, gain: 0.038 },
      { wave: 'noise', from: 1200, ms: 45, gain: 0.17, filter: 'lowpass' },
    ],
    spacingMs: 500,
    stray: 0.06,
  },
  rustle: {
    voices: [
      { wave: 'noise', from: 2800, ms: 130, gain: 0.17, attackMs: 40 },
      { wave: 'noise', from: 3600, ms: 150, gain: 0.15, attackMs: 40, delayMs: 130 },
    ],
    spacingMs: 500,
    stray: 0.12,
  },
  sizzle: {
    voices: [
      { wave: 'noise', from: 4200, to: 3400, ms: 650, gain: 0.057, attackMs: 50 },
      { wave: 'triangle', from: 620, to: 470, ms: 50, gain: 0.08 },
    ],
    spacingMs: 700,
    stray: 0.08,
  },
  anvil: {
    voices: [
      { wave: 'triangle', from: 1180, ms: 420, gain: 0.042 },
      { wave: 'sine', from: 2790, ms: 320, gain: 0.021 },
      { wave: 'sine', from: 4120, ms: 180, gain: 0.01 },
      { wave: 'noise', from: 1500, ms: 30, gain: 0.084, filter: 'lowpass' },
    ],
    spacingMs: 500,
    stray: 0.04,
  },
  stitch: {
    voices: [
      { wave: 'noise', from: 2600, to: 4600, ms: 130, gain: 0.12, attackMs: 60 },
      { wave: 'triangle', from: 740, to: 640, ms: 40, gain: 0.12, delayMs: 140 },
    ],
    spacingMs: 500,
    stray: 0.08,
  },
  whittle: {
    voices: [
      { wave: 'noise', from: 1500, to: 2500, ms: 140, gain: 0.19, attackMs: 45 },
      { wave: 'noise', from: 1600, to: 2800, ms: 150, gain: 0.17, attackMs: 45, delayMs: 200 },
    ],
    spacingMs: 500,
    stray: 0.1,
  },
  bubble: {
    voices: [
      { wave: 'sine', from: 330, to: 640, ms: 80, gain: 0.1 },
      { wave: 'sine', from: 440, to: 880, ms: 70, gain: 0.081, delayMs: 110 },
      { wave: 'sine', from: 290, to: 560, ms: 90, gain: 0.081, delayMs: 230 },
    ],
    spacingMs: 500,
    stray: 0.14,
  },
  // A hand in a pocket, and out again with something in it.
  lift: {
    voices: [
      { wave: 'noise', from: 2200, ms: 80, gain: 0.077, attackMs: 30 },
      { wave: 'triangle', from: 2350, ms: 70, gain: 0.062, delayMs: 90 },
      { wave: 'triangle', from: 3140, ms: 100, gain: 0.054, delayMs: 145 },
    ],
    spacingMs: 500,
    stray: 0.05,
  },
  caught: {
    voices: [...note(392, 170, 0.1), ...note(311, 300, 0.1, 150)],
    spacingMs: 500,
  },
  stopped: {
    voices: [...note(523, 160, 0.062), ...note(392, 280, 0.062, 140)],
    spacingMs: 1000,
  },

  strike: {
    voices: [
      { wave: 'triangle', from: 380, to: 160, ms: 120, gain: 0.23 },
      { wave: 'noise', from: 1200, ms: 65, gain: 0.18, filter: 'lowpass' },
    ],
    spacingMs: 120,
    stray: 0.09,
  },
  shot: {
    voices: [
      { wave: 'triangle', from: 440, to: 250, ms: 130, gain: 0.15 },
      { wave: 'noise', from: 2600, to: 1500, ms: 100, gain: 0.098 },
    ],
    spacingMs: 120,
    stray: 0.06,
  },
  miss: {
    voices: [{ wave: 'noise', from: 1500, to: 700, ms: 140, gain: 0.2, attackMs: 35 }],
    spacingMs: 120,
    stray: 0.1,
  },
  hurt: {
    voices: [
      { wave: 'triangle', from: 300, to: 190, ms: 150, gain: 0.21 },
      { wave: 'noise', from: 800, ms: 80, gain: 0.18, filter: 'lowpass' },
    ],
    spacingMs: 200,
    stray: 0.06,
  },
  felled: {
    voices: [
      { wave: 'triangle', from: 420, to: 150, ms: 260, gain: 0.12 },
      { wave: 'noise', from: 700, ms: 150, gain: 0.11, filter: 'lowpass', delayMs: 130 },
    ],
    spacingMs: 200,
    stray: 0.06,
  },
  eat: {
    voices: [0, 140, 290].map((delayMs) => ({
      wave: 'noise',
      from: 1700 - delayMs,
      ms: 55,
      gain: 0.31,
      delayMs,
    })),
    spacingMs: 600,
    stray: 0.08,
  },
  // Two pulls on the oars, with the creak of the first.
  row: {
    voices: [
      { wave: 'noise', from: 900, to: 450, ms: 420, gain: 0.25, attackMs: 140 },
      { wave: 'triangle', from: 330, to: 400, ms: 110, gain: 0.048, attackMs: 40 },
      { wave: 'noise', from: 950, to: 450, ms: 460, gain: 0.21, attackMs: 150, delayMs: 760 },
    ],
    spacingMs: 1500,
  },
  // The bell on the quay, rung twice.
  home: {
    voices: [
      ...[0, 340].flatMap((delayMs): Voice[] => [
        { wave: 'sine', from: 1047, ms: 1100, gain: 0.05, delayMs },
        { wave: 'sine', from: 2512, ms: 600, gain: 0.018, delayMs },
        { wave: 'triangle', from: 2093, ms: 240, gain: 0.014, delayMs },
      ]),
    ],
    spacingMs: 2000,
  },
  out: {
    voices: [...note(440, 260, 0.11), ...note(349, 260, 0.11, 220), ...note(294, 620, 0.11, 440)],
    spacingMs: 2000,
  },

  coins: {
    voices: [
      { wave: 'triangle', from: 2093, ms: 80, gain: 0.074 },
      { wave: 'triangle', from: 2637, ms: 90, gain: 0.074, delayMs: 60 },
      { wave: 'triangle', from: 3136, ms: 160, gain: 0.064, delayMs: 130 },
    ],
    spacingMs: 200,
    stray: 0.03,
  },
  paper: {
    voices: [
      { wave: 'noise', from: 2600, ms: 90, gain: 0.18, attackMs: 25 },
      { wave: 'noise', from: 3300, to: 1900, ms: 130, gain: 0.16, attackMs: 25, delayMs: 100 },
    ],
    spacingMs: 200,
  },
  wear: {
    voices: [
      { wave: 'noise', from: 1200, to: 2300, ms: 150, gain: 0.21, attackMs: 50 },
      { wave: 'triangle', from: 1480, ms: 80, gain: 0.069, delayMs: 130 },
    ],
    spacingMs: 200,
    stray: 0.05,
  },
  drink: {
    voices: [0, 170, 340].map((delayMs) => ({
      wave: 'sine',
      from: 330 + delayMs / 5,
      to: 560 + delayMs / 5,
      ms: 95,
      gain: 0.11,
      delayMs,
    })),
    spacingMs: 600,
  },
  set: {
    voices: [
      { wave: 'triangle', from: 560, to: 400, ms: 70, gain: 0.14 },
      { wave: 'noise', from: 1300, ms: 30, gain: 0.11, filter: 'lowpass' },
    ],
    spacingMs: 150,
    stray: 0.05,
  },
  build: {
    voices: [...knock(0, 0.17), ...knock(190, 0.18), ...knock(380, 0.21)],
    spacingMs: 600,
  },

  notice: {
    voices: [...note(784, 200, 0.06), ...note(1047, 420, 0.06, 150)],
    spacingMs: 1000,
  },
  level: {
    voices: [
      ...note(523, 260, 0.07),
      ...note(659, 260, 0.07, 110),
      ...note(784, 260, 0.07, 220),
      ...note(1047, 700, 0.08, 330),
    ],
    spacingMs: 1200,
  },
  award: {
    voices: [...note(784, 240, 0.06), ...note(988, 240, 0.06, 120), ...note(1175, 640, 0.065, 240)],
    spacingMs: 1200,
  },
  triumph: {
    voices: [
      ...note(523, 240, 0.07),
      ...note(659, 240, 0.07, 130),
      ...note(784, 240, 0.07, 260),
      ...note(659, 240, 0.06, 390),
      ...note(784, 260, 0.07, 520),
      ...note(1047, 1100, 0.08, 660),
      ...note(784, 1000, 0.045, 660),
    ],
    spacingMs: 2500,
  },
};
