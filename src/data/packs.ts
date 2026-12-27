import type { PackDef } from '../core/content';

// What can be packed for a trip (src/core/packing.ts), in the order it is offered, by the item it
// is. Priced beside a trip of its own (tests/data/pacing.test.ts): worth making for the Grotto and
// the Burrow, and never enough to make trips out-earn the best fight.
export const PACKS = {
  linen: {
    id: 'linen',
    qty: 2,
    text: 'Sewn into a sack, so less is left behind.',
    loot: 1.15,
  },
  glowcap: {
    id: 'glowcap',
    qty: 2,
    text: 'A light for the corners nobody looks in.',
    rare: 1.5,
  },
  feathers: {
    id: 'feathers',
    qty: 5,
    text: 'Tied into lures. Fish that never see daylight will bite at anything.',
    gather: 'fish',
  },
  shell_vial: {
    id: 'shell_vial',
    qty: 1,
    text: 'Keeps whatever grows there fresh until it is home.',
    gather: 'herbs',
  },
} satisfies Record<string, PackDef>;
