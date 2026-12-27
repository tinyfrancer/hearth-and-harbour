/*
 * What the page knows about the town beside its prints: the scene to walk
 * in, every light, where the smoke and the gulls are, and every piece that
 * stands. Worked out once from the town's layout when it was printed
 * (`src/ink/town-facts.json`), so nothing is worked out as the page opens.
 */
import type { Glow } from '../art/raster';
import facts from '../ink/town-facts.json';
import type { Scene } from './things';
import { town2Scene } from './town2';

/** A gull's lazy loop: centre, half-width and half-height, a lap's length and where it starts. */
export interface GullLoop {
  readonly x: number;
  readonly y: number;
  readonly rx: number;
  readonly ry: number;
  readonly lapMs: number;
  readonly start: number;
  readonly turn: 1 | -1;
}

export interface TownFacts {
  readonly scene: Scene;
  /** Every lamp, window and fire, in town pixels: what lights the hero at dusk. */
  readonly lights: readonly Glow[];
  /** Where each chimney's smoke rises from. */
  readonly smoke: readonly { readonly x: number; readonly y: number }[];
  /** Each gull's loop. */
  readonly gulls: readonly GullLoop[];
  /** Each kind of piece's print, in dots. */
  readonly pieces: Readonly<Record<string, readonly number[]>>;
  /** Everything that stands: what it is, its print's top-left in dots, and the line it sorts by. */
  readonly standing: readonly (readonly [string, number, number, number])[];
}

export function town2Facts(): TownFacts {
  return { ...(facts as unknown as Omit<TownFacts, 'scene'>), scene: town2Scene() };
}
