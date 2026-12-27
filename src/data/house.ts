import type { FurnishingDef, Slot, SpotDef, TrophyDef } from '../core/content';

/** Everything held in a hand: what the weapon rack takes. */
const HELD: readonly Slot[] = ['main_hand', 'off_hand'];

/** `count` places alike on one furnishing: "Peg 1", "Peg 2". */
const places = (of: string, name: string, count: number, takes: SpotDef['takes']): SpotDef[] =>
  Array.from({ length: count }, (_, at) => ({
    id: `${of}.${at + 1}`,
    name: `${name} ${at + 1}`,
    takes,
  }));

// What can be built in your house (S18), in the order the page lists it: the hall first, then the
// loft and the cellar once they are opened up, and tier 2's fineries last.
//
// Prices are set beside what an hour earns (tests/data/pacing.test.ts holds them): the hearth is
// within a new player's first evening; the rest of tier 1 comes to a few hours' coins at level 20,
// a little of nearly everything the skills make, and the first real use for feathers and pearls;
// tier 2's three are what a level 40 purse is for. What they do is small on purpose: 5% for a trade
// that has a bench at home, never more than a cheap potion, and rest (src/core/house.ts).
export const HOUSE = {
  hearth: {
    id: 'hearth',
    name: 'The hearth',
    description: 'Swept, mended and lit. The chimney coughed up two nests and a boot.',
    room: 'hall',
    coins: 250,
    uses: [
      { item: 'pine_logs', qty: 25 },
      { item: 'seashells', qty: 10 },
    ],
    comfort: 4,
  },
  rug: {
    id: 'rug',
    name: 'Rag rug',
    description: 'Every colour of old shirt. Warm underfoot, and hides the stain.',
    room: 'hall',
    coins: 1_000,
    uses: [{ item: 'linen', qty: 6 }],
    needs: ['hearth'],
    comfort: 2,
  },
  table: {
    id: 'table',
    name: 'Table and stools',
    description: 'Solid oak. Two stools, in case of company, or feet.',
    room: 'hall',
    coins: 2_500,
    uses: [{ item: 'oak_logs', qty: 40 }],
    comfort: 2,
  },
  weapon_rack: {
    id: 'weapon_rack',
    name: 'Weapon rack',
    description: 'Three good pegs, for the things you would rather visitors noticed.',
    room: 'hall',
    coins: 4_000,
    uses: [
      { item: 'oak_logs', qty: 30 },
      { item: 'bronze_bar', qty: 10 },
    ],
    comfort: 1,
    spots: places('weapon_rack', 'Peg', 3, HELD),
  },
  trophy_wall: {
    id: 'trophy_wall',
    name: 'Trophy wall',
    description:
      'A row of plaques. Clear a dungeon and something from it goes up here, and more if you keep going back.',
    room: 'hall',
    coins: 6_000,
    uses: [
      { item: 'willow_logs', qty: 30 },
      { item: 'leather', qty: 10 },
    ],
    comfort: 1,
    trophies: true,
  },
  star_chart: {
    id: 'star_chart',
    name: 'Chart of stars',
    description: 'A night sky on dark cloth. Pin up a star for everything you have achieved.',
    room: 'hall',
    coins: 8_000,
    uses: [
      { item: 'linen', qty: 8 },
      { item: 'pearl', qty: 1 },
    ],
    needs: ['hearth'],
    comfort: 1,
    stars: true,
  },
  kitchen: {
    id: 'kitchen',
    name: 'Kitchen dresser',
    description: 'Pots, pans, plates and a sharp knife, each within reach of the others at last.',
    room: 'hall',
    coins: 12_000,
    uses: [
      { item: 'willow_logs', qty: 40 },
      { item: 'iron_bar', qty: 15 },
    ],
    needs: ['hearth'],
    comfort: 2,
    effect: { kind: 'speed', skills: ['cooking'], percent: 5 },
  },
  loft: {
    id: 'loft',
    name: 'The loft',
    description: 'New boards, a ladder, and a frank talk with the owl.',
    room: 'loft',
    coins: 20_000,
    uses: [
      { item: 'oak_logs', qty: 60 },
      { item: 'iron_bar', qty: 15 },
    ],
    needs: ['hearth'],
    comfort: 1,
  },
  bed: {
    id: 'bed',
    name: 'Feather bed',
    description: 'You have been sleeping on a floor all this time. You need not tell anyone.',
    room: 'loft',
    coins: 15_000,
    uses: [
      { item: 'willow_logs', qty: 20 },
      { item: 'feathers', qty: 80 },
      { item: 'linen', qty: 10 },
    ],
    needs: ['loft'],
    comfort: 4,
    effect: { kind: 'rest', hours: 16 },
  },
  armour_stand: {
    id: 'armour_stand',
    name: 'Armour stand',
    description: 'A wooden fellow about your size. Wears whatever he is given and never complains.',
    room: 'loft',
    coins: 10_000,
    uses: [
      { item: 'oak_logs', qty: 40 },
      { item: 'leather', qty: 6 },
    ],
    needs: ['loft'],
    comfort: 1,
    spots: [
      { id: 'armour_stand.head', name: 'Head', takes: ['head'] },
      { id: 'armour_stand.body', name: 'Body', takes: ['body'] },
      { id: 'armour_stand.legs', name: 'Legs', takes: ['legs'] },
      { id: 'armour_stand.back', name: 'Back', takes: ['back'] },
      { id: 'armour_stand.main_hand', name: 'Main hand', takes: ['main_hand'] },
      { id: 'armour_stand.off_hand', name: 'Off hand', takes: ['off_hand'] },
    ],
  },
  cabinet: {
    id: 'cabinet',
    name: 'Cabinet of curiosities',
    description: 'Eight shelves behind glass, for anything at all with a story to it.',
    room: 'loft',
    coins: 30_000,
    uses: [
      { item: 'willow_logs', qty: 60 },
      { item: 'pearl', qty: 4 },
    ],
    needs: ['loft'],
    comfort: 2,
    spots: places('cabinet', 'Shelf', 8, 'any'),
  },
  cellar: {
    id: 'cellar',
    name: 'The cellar',
    description: 'Somebody bricked up the door from this side. Somebody sensible, by the smell.',
    room: 'cellar',
    coins: 40_000,
    uses: [
      { item: 'iron_bar', qty: 30 },
      { item: 'willow_logs', qty: 40 },
    ],
    needs: ['hearth'],
    comfort: 1,
  },
  workbench: {
    id: 'workbench',
    name: 'Workbench',
    description: 'A vice, a rack of tools and a lamp to swear by.',
    room: 'cellar',
    coins: 35_000,
    uses: [
      { item: 'oak_logs', qty: 60 },
      { item: 'iron_bar', qty: 25 },
    ],
    needs: ['cellar'],
    comfort: 1,
    effect: { kind: 'speed', skills: ['smithing', 'crafting', 'fletching'], percent: 5 },
  },
  still: {
    id: 'still',
    name: 'Herb still',
    description: 'Copper, glass and a slow drip. Do not drink from the third bottle.',
    room: 'cellar',
    coins: 35_000,
    uses: [
      { item: 'bronze_bar', qty: 30 },
      { item: 'shell_vial', qty: 20 },
      { item: 'sageleaf', qty: 30 },
    ],
    needs: ['cellar'],
    comfort: 1,
    effect: { kind: 'speed', skills: ['alchemy'], percent: 5 },
  },
  hide_rug: {
    id: 'hide_rug',
    name: 'Bearskin',
    description: 'Laid by the bed, teeth and all. Step round the front end in the dark.',
    room: 'loft',
    tier: 2,
    coins: 120_000,
    uses: [
      { item: 'thick_hide', qty: 30 },
      { item: 'nettle_cloth', qty: 10 },
    ],
    needs: ['bed'],
    comfort: 4,
  },
  fireback: {
    id: 'fireback',
    name: 'Salt-iron fireback',
    description: 'Cast with a ship in full sail. Throws the heat back into the room till morning.',
    room: 'hall',
    tier: 2,
    coins: 180_000,
    uses: [
      { item: 'salt_iron_bar', qty: 30 },
      { item: 'silver_bar', qty: 6 },
    ],
    needs: ['hearth'],
    comfort: 3,
    effect: { kind: 'restXp', percent: 25 },
  },
  chandelier: {
    id: 'chandelier',
    name: 'Sea-glass chandelier',
    description: 'Gold, amber and what the tide brought in. Entirely too grand, and worth it.',
    room: 'hall',
    tier: 2,
    coins: 250_000,
    uses: [
      { item: 'gold_bar', qty: 12 },
      { item: 'sea_glass', qty: 20 },
      { item: 'amber', qty: 6 },
    ],
    needs: ['trophy_wall'],
    comfort: 6,
  },
} satisfies Record<string, FurnishingDef>;

/** What a dungeon's first clear hangs on the trophy wall, and what going back adds to it, by dungeon id. */
export const TROPHIES = {
  tidepool_cave: {
    id: 'tidepool_cave',
    name: 'Old Snapper’s claw',
    description: 'Mounted at a height that makes it look as if you fought the rest of him fairly.',
    more: [
      {
        trips: 25,
        name: 'His other claw',
        description: 'He grows them back. You have stopped feeling bad about it.',
      },
      {
        trips: 100,
        name: 'A gilded plaque',
        description: 'A hundred trips under the quay. Someone at the harbour chipped in.',
      },
    ],
  },
  brinebeards_grotto: {
    id: 'brinebeards_grotto',
    name: 'The Grotto’s wheel',
    description: 'A ship’s wheel, missing one spoke and one ship.',
    more: [
      {
        trips: 25,
        name: 'Crossed cutlasses',
        description: 'The crew keep dropping them. It seemed rude to keep handing them back.',
      },
      {
        trips: 100,
        name: 'A gilded plaque',
        description: 'A hundred trips to the Grotto. The gold is mostly doubloon.',
      },
    ],
  },
  thistlewood_burrow: {
    id: 'thistlewood_burrow',
    name: 'The King’s lantern',
    description: 'Still lit. Nobody has worked out how, and nobody has liked to ask.',
    more: [
      {
        trips: 25,
        name: 'A ring of glowcaps',
        description: 'They came up round the plaque by themselves. Dusted on Sundays.',
      },
      {
        trips: 100,
        name: 'A gilded plaque',
        description: 'A hundred trips under the wood. The amber in the corners is real.',
      },
    ],
  },
} satisfies Record<string, TrophyDef>;
