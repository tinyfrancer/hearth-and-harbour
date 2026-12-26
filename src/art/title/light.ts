/** A light on the title, before it is shed over the print (../print/light.ts). */
export interface Halo {
  readonly x: number;
  readonly y: number;
  readonly r: number;
  readonly strength: number;
  /** The light's colour; a lamp's warm amber when left out. */
  readonly rgb?: readonly [number, number, number];
  /** Squash vertically (a pool of light on water or ground). */
  readonly squash?: number;
  /** How many rings (3 when left out). */
  readonly bands?: number;
}
