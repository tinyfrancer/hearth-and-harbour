import type { BoatFind } from '../core/content';

// What turns up in the bottom of the boat (src/core/boat.ts), and after how many trips home from
// anywhere. For the shelf: neither is worth much to anyone but whoever lost it.
export const BOAT: readonly BoatFind[] = [
  { item: 'red_rag', trips: 3 },
  { item: 'lamp_stone', trips: 8 },
];
