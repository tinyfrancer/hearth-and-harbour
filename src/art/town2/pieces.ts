/**
 * The pieces the town is laid out from, as facts: how large each is, the line
 * it stands on, where a person stands to use it and what ground it covers.
 * Their pictures are printed into the town whole (`scene/town2Art.ts`).
 */
import { FACTS_TABLE } from './facts';
import { m } from './scale';

export const TOWN2_IDS = [
  'tavern',
  'smithy',
  'house',
  'stall',
  'pier',
  'ship',
  'well',
  'notice_board',
  'signpost',
  'anvil',
  'lamp',
  'barrel',
  'crate',
  'net',
  'bucket',
  'pine',
  'pine_2',
  'pine_3',
  'oak',
  'fence',
  'bench',
  'planter',
  'bush',
  'boulder',
  'rowboat',
  'buoy',
  'wreck_rock',
  'crab',
  'gull',
  'tavern_smoke',
  'smithy_smoke',
  // B15: the ferry's sign by the mooring and the lantern for the rowing boat's bow.
  'boat_sign',
  'boat_lantern',
] as const;

export type Town2Id = (typeof TOWN2_IDS)[number];

/** How a piece is drawn among others, as in the current town (src/art/town.ts). */
export type Town2Layer = 'ground' | 'stand' | 'above';

export interface Point {
  readonly x: number;
  readonly y: number;
}

/**
 * The shadow a piece throws on the ground, laid by the town: `wall` for a
 * building (contact shadow along its foot from x0 to x1, and a wedge thrown
 * to the right, longer at dusk), `oval` for anything round-footed (centre and
 * radii, stretched to the right at dusk), `water` for things afloat (a dark
 * band under the waterline from x0 to x1).
 */
export type Shadow2 =
  | { readonly kind: 'wall'; readonly x0: number; readonly x1: number; readonly height: number }
  | { readonly kind: 'oval'; readonly cx: number; readonly rx: number; readonly ry: number }
  | { readonly kind: 'water'; readonly x0: number; readonly x1: number };

export interface Attached2 {
  readonly id: Town2Id;
  readonly x: number;
  readonly y: number;
}

/** Everything about a piece but its drawing: what a scene needs to lay out the town. */
export interface Town2Facts {
  readonly id: Town2Id;
  readonly w: number;
  readonly h: number;
  /** The row from the top where it meets the ground or the water: sort standing pieces by `y + base`. */
  readonly base: number;
  readonly layer: Town2Layer;
  /** The middle of its foot on the base line, from its top-left: where it is placed by. */
  readonly foot: number;
  /** Where a person's feet stand to use it, from its top-left. */
  readonly spots: Readonly<Record<string, Point>>;
  readonly shadow?: Shadow2;
  /** How wide and deep (in art pixels) the ground it stands on is, for its footprint. */
  readonly ground: { readonly w: number; readonly d: number };
  /** Pieces drawn with it, at (x, y) from its top-left. */
  readonly attached: readonly Attached2[];
}

/** Pier deck width in art pixels (the walkable boards), and how far it runs out. */
export const PIER_DECK = m(2.6);
export const PIER_LENGTH = m(12);

/**
 * Every piece's facts, written down (lane C's need, B9): so the layout, the
 * walking map and the scene's data can be had without drawing anything.
 */
export const TOWN2_FACTS: Readonly<Record<Town2Id, Town2Facts>> = FACTS_TABLE;

/** One piece's facts by id, without drawing it. */
export const town2Facts = (id: Town2Id): Town2Facts => TOWN2_FACTS[id];
