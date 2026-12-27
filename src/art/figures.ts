/*
 * What a scene counts by when it moves a printed figure: how many frames a
 * walk and a blow have, how far the ground goes by under a frame, and the
 * choices a character is made from. The pictures are the ink lane's
 * (`src/ink/hero.ts`, `src/ink/folk.ts`).
 */
export { BEARD_CHOICES as BEARD_CHOICES2, LOOK_CHOICES as LOOK_CHOICES2 } from './character';

/** Which way a figure is seen from: toward us, its two sides, away. */
export type Facing2 = 'down' | 'right' | 'left' | 'up';

/** A walk's frames, and how many art pixels the ground moves under each: the hero's, the townsfolk's. */
export const WALK2_FRAMES = 8;
export const WALK2_STRIDE = 7;
export const TOWNSFOLK2_STRIDE = 4;

/** A blow's frames, and which of them lands. */
export const STRIKE2_FRAMES = 4;
export const STRIKE2_HIT_FRAME = 2;
