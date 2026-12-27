import type { Voice } from './cues';

/**
 * What a place sounds like with nothing happening in it: a layer or two that
 * never stops, and the small things heard over it now and then. It is kept
 * well under everything else, the room the game is in and not something to
 * listen to.
 */
export type PlaceId =
  /** The rest of the menus: the sea, a long way off. */
  | 'far'
  | 'harbour-day'
  | 'harbour-dusk'
  /** In the house, before and after there is a fire in it. */
  | 'indoors'
  | 'hearth'
  | 'woods'
  | 'marsh'
  | 'forge'
  | 'still'
  /** On the way out in the boat, and the dungeons it goes to. */
  | 'boat'
  | 'cave'
  | 'grotto'
  | 'burrow';

/** Something that goes on: noise through a filter, coming and going slowly like the sea or the wind. */
export interface Layer {
  readonly filter: 'lowpass' | 'bandpass';
  readonly hz: number;
  readonly gain: number;
  /** How much of it comes and goes, 0 to 1, and how long one coming and going takes, in seconds. */
  readonly swell?: readonly [depth: number, seconds: number];
}

/** Something heard now and then: one of these, with this long between them, in seconds. */
export interface Now {
  readonly voices: readonly Voice[];
  readonly every: readonly [least: number, most: number];
  readonly stray?: number;
}

export interface Place {
  readonly layers: readonly Layer[];
  readonly over: readonly Now[];
  /** How much of every sound comes back off the walls, 0 to 1. */
  readonly echo?: number;
}

const GULL: Now = {
  voices: [
    { wave: 'triangle', from: 1250, to: 1750, ms: 130, gain: 0.018, attackMs: 40 },
    { wave: 'triangle', from: 1750, to: 1150, ms: 260, gain: 0.018, attackMs: 40, delayMs: 120 },
    { wave: 'triangle', from: 1650, to: 1100, ms: 240, gain: 0.013, attackMs: 40, delayMs: 460 },
  ],
  every: [9, 26],
  stray: 0.12,
};
/** A rope against a mast. */
const HALYARD: Now = {
  voices: [
    { wave: 'sine', from: 2350, ms: 110, gain: 0.007 },
    { wave: 'sine', from: 2350, ms: 110, gain: 0.005, delayMs: 260 },
  ],
  every: [5, 14],
  stray: 0.05,
};
const CRICKET: Now = {
  voices: [0, 70, 140, 210].map((delayMs) => ({
    wave: 'sine',
    from: 4300,
    ms: 45,
    gain: 0.007,
    attackMs: 12,
    delayMs,
  })),
  every: [1.4, 4],
  stray: 0.04,
};
const BIRD: Now = {
  voices: [
    { wave: 'sine', from: 2900, to: 3700, ms: 80, gain: 0.014, attackMs: 15 },
    { wave: 'sine', from: 3300, to: 2700, ms: 90, gain: 0.012, attackMs: 15, delayMs: 130 },
    { wave: 'sine', from: 3000, to: 3900, ms: 80, gain: 0.011, attackMs: 15, delayMs: 270 },
  ],
  every: [4, 12],
  stray: 0.15,
};
const DRIP: Now = {
  voices: [{ wave: 'sine', from: 1300, to: 720, ms: 90, gain: 0.03 }],
  every: [2, 7],
  stray: 0.25,
};
/** A fire's small cracks, close together, and a log settling once in a while. */
const CRACKLE: Now = {
  voices: [
    { wave: 'noise', from: 2600, ms: 16, gain: 0.05 },
    { wave: 'noise', from: 3400, ms: 12, gain: 0.03, delayMs: 60 },
  ],
  every: [0.25, 1.6],
  stray: 0.4,
};
const EMBERS: Now = {
  voices: [
    { wave: 'noise', from: 700, ms: 90, gain: 0.045, filter: 'lowpass' },
    { wave: 'noise', from: 2200, ms: 40, gain: 0.03, delayMs: 50 },
  ],
  every: [9, 25],
  stray: 0.2,
};
const FROG: Now = {
  voices: [
    { wave: 'triangle', from: 330, to: 270, ms: 90, gain: 0.03, attackMs: 15 },
    { wave: 'triangle', from: 320, to: 260, ms: 90, gain: 0.026, attackMs: 15, delayMs: 170 },
  ],
  every: [3, 8],
  stray: 0.12,
};
const BUBBLE: Now = {
  voices: [
    { wave: 'sine', from: 340, to: 620, ms: 80, gain: 0.02 },
    { wave: 'sine', from: 460, to: 820, ms: 70, gain: 0.015, delayMs: 120 },
  ],
  every: [0.6, 2.2],
  stray: 0.25,
};
/** The boat's own timbers. */
const CREAK: Now = {
  voices: [{ wave: 'triangle', from: 320, to: 390, ms: 200, gain: 0.014, attackMs: 80 }],
  every: [3, 6],
  stray: 0.1,
};

/** Waves, near or far: two seas of different lengths, so they never fall into step. */
const sea = (gain: number, hz = 700): Layer[] => [
  { filter: 'lowpass', hz, gain, swell: [0.65, 9] },
  { filter: 'lowpass', hz: hz * 1.8, gain: gain * 0.35, swell: [0.85, 13.7] },
];

export const PLACES: Readonly<Record<PlaceId, Place>> = {
  far: { layers: sea(0.012, 480), over: [] },
  'harbour-day': { layers: sea(0.035), over: [GULL, HALYARD] },
  'harbour-dusk': { layers: sea(0.032, 600), over: [CRICKET, HALYARD] },
  indoors: { layers: sea(0.01, 380), over: [], echo: 0.06 },
  hearth: {
    layers: [{ filter: 'lowpass', hz: 420, gain: 0.026, swell: [0.3, 5] }],
    over: [CRACKLE, EMBERS],
    echo: 0.06,
  },
  woods: {
    layers: [{ filter: 'bandpass', hz: 620, gain: 0.022, swell: [0.7, 11] }],
    over: [BIRD],
  },
  marsh: {
    layers: [{ filter: 'bandpass', hz: 480, gain: 0.018, swell: [0.6, 12] }],
    over: [FROG, CRICKET],
  },
  forge: {
    layers: [{ filter: 'lowpass', hz: 520, gain: 0.034, swell: [0.45, 3.4] }],
    over: [CRACKLE],
    echo: 0.05,
  },
  still: { layers: [{ filter: 'lowpass', hz: 420, gain: 0.016 }], over: [BUBBLE], echo: 0.05 },
  boat: { layers: sea(0.034, 800), over: [CREAK] },
  cave: { layers: [{ filter: 'lowpass', hz: 360, gain: 0.02 }], over: [DRIP], echo: 0.3 },
  grotto: { layers: sea(0.028, 420), over: [DRIP, CREAK], echo: 0.28 },
  burrow: {
    layers: [{ filter: 'bandpass', hz: 340, gain: 0.024, swell: [0.6, 14] }],
    over: [DRIP],
    echo: 0.18,
  },
};
