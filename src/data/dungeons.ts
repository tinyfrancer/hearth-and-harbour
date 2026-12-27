import type { DungeonDef, ModifierDef } from '../core/content';

// What a day can do to a dungeon (S16). A dungeon draws its days from a pool
// of these (`DungeonDef.modifiers`), every one in turn, shuffled each time
// round (`dailyModifier`, src/core/progress.ts). Every one is kind: easier, or
// more found, never harder, as a hero away on trips cannot answer a hard day.
export const DUNGEON_MODIFIERS = {
  slack_tide: {
    id: 'slack_tide',
    name: 'Slack Tide',
    text: 'Not a ripple. Everything in the pools is half asleep.',
    effects: { foeSpeed: 0.8 },
  },
  rich_pickings: {
    id: 'rich_pickings',
    name: 'Rich Pickings',
    text: 'The night tide left more than usual lying about.',
    effects: { loot: 1.5, coins: 1.5 },
  },
} satisfies Record<string, ModifierDef>;

// The dungeons: where each sits on the harbour chart, what opens it, its loot,
// its cast with their numbers, and the rooms a trip goes through. The hero
// goes there and back unattended (src/core/idleRun.ts). Status for the chart
// and the menus comes from `dungeonStatus` (src/core/dungeons.ts).
export const DUNGEONS = {
  // The first landing: for a brand-new character with no armour and no food,
  // who comes home from the first trip there. Its numbers are the cave's own:
  // its dock rats and sand crabs are the creatures of the same ids on the
  // tables (one bestiary entry each), but weaker here.
  tidepool_cave: {
    id: 'tidepool_cave',
    name: 'Tidepool Cave',
    description: 'A shallow cave under the quay: somewhere to find your feet before the open sea.',
    order: 1,
    recommended: 1,
    unlock: { kind: 'none' },
    unlockText: 'Open from the start.',
    // Once: a first blade, and a few fish to learn eating with next time.
    firstClear: [
      { item: 'bronze_sword', qty: 1 },
      { item: 'cooked_shrimp', qty: 5 },
    ],
    loot: ['seashells', 'hide', 'pearl', 'bronze_sword', 'cooked_shrimp'],
    // Weakest first and the boss last, as the bestiary lists them. Drops are
    // among the table rows' own (`DungeonDef.cast`), so what is seen is kept.
    cast: [
      {
        id: 'dock_rat',
        name: 'Dock rat',
        description: 'Bold as brass and twice as greasy.',
        level: 1,
        hp: 6,
        attack: 4,
        defence: 1,
        maxHit: 1,
        speedMs: 3000,
        coins: [1, 2],
        always: [],
        rare: [{ item: 'hide', min: 1, max: 1, oneIn: 4 }],
      },
      {
        id: 'sand_crab',
        name: 'Sand crab',
        description: 'Sideways, stubborn, and always somewhere underfoot.',
        level: 1,
        hp: 6,
        attack: 5,
        defence: 2,
        maxHit: 1,
        speedMs: 3600,
        coins: [1, 2],
        always: [{ item: 'seashells', min: 1, max: 1 }],
        rare: [],
      },
      {
        id: 'old_snapper',
        name: 'Old Snapper',
        description:
          'Older than the quay, slower than the tide, and in no mood to move for either.',
        level: 2,
        hp: 18,
        attack: 5,
        defence: 2,
        maxHit: 2,
        speedMs: 3600,
        coins: [4, 8],
        always: [{ item: 'seashells', min: 1, max: 2 }],
        rare: [{ item: 'pearl', min: 1, max: 1, oneIn: 40 }],
      },
    ],
    // The rooms in order (a rat; three rats under the pool, then two crabs by
    // the far door; the snapper), at a stroll, and the row home and back
    // between trips. It pays less by the hour than the rats at level 1.
    idle: {
      rooms: [
        { look: 'landing', foes: ['dock_rat'], walkMs: 8000 },
        { look: 'pools', foes: ['dock_rat', 'dock_rat', 'dock_rat'], walkMs: 8000 },
        { look: 'pools', foes: ['sand_crab', 'sand_crab'], walkMs: 4000 },
        { look: 'snapper', foes: ['old_snapper'], walkMs: 8000 },
      ],
      tripMs: 60_000,
    },
    modifiers: ['slack_tide', 'rich_pickings'],
    goals: [
      {
        id: 'tidepool_cave.trips',
        name: 'Regular Passenger',
        text: 'Come home from ten trips.',
        rule: { kind: 'trips', count: 10 },
        reward: { coins: 500, bountyPoints: 2 },
      },
      {
        id: 'tidepool_cave.finds',
        name: 'Beachcomber',
        text: 'Find one of everything the cave’s creatures carry.',
        rule: { kind: 'finds' },
        reward: { coins: 1_000, bountyPoints: 3 },
      },
      {
        id: 'tidepool_cave.packed',
        name: 'Never Empty-Handed',
        text: 'Come home from three trips that had something packed for them.',
        rule: { kind: 'packed', count: 3 },
        reward: { coins: 500, bountyPoints: 2 },
      },
    ],
    gather: {
      fish: { item: 'raw_herring', min: 2, max: 4 },
      herbs: { item: 'sageleaf', min: 2, max: 3 },
    },
  },
  // The first real landing. Nothing gates it but advice: combat 20 and a stack of fish.
  brinebeards_grotto: {
    id: 'brinebeards_grotto',
    name: 'Brinebeard’s Grotto',
    description: 'A pirate crew’s sea cave, where the tide decides where you can stand.',
    order: 2,
    recommended: 20,
    unlock: { kind: 'none' },
    unlockText: 'Open from the start, for those ready for it.',
    loot: [
      'doubloon',
      'pirate_cutlass',
      'boarding_axe',
      'tricorn',
      'captains_coat',
      'spyglass',
      'brinebeards_anchor',
      'ships_figurehead',
    ],
    // Weakest first and the captain last, as the bestiary lists them.
    cast: [
      {
        id: 'powder_monkey',
        name: 'Powder monkey',
        description: 'Small, quick and far too pleased about the fuses.',
        level: 14,
        hp: 22,
        attack: 44,
        defence: 34,
        maxHit: 6,
        speedMs: 2000,
        coins: [0, 0],
        always: [{ item: 'doubloon', min: 1, max: 2 }],
        rare: [{ item: 'tricorn', min: 1, max: 1, oneIn: 20 }],
      },
      {
        id: 'ships_parrot',
        name: 'Ship’s parrot',
        description: 'Knows every word the crew knows, and shouts them at you.',
        level: 15,
        hp: 18,
        attack: 58,
        defence: 56,
        maxHit: 3,
        speedMs: 2000,
        coins: [0, 0],
        always: [
          { item: 'feathers', min: 2, max: 4 },
          { item: 'doubloon', min: 1, max: 3 },
        ],
        rare: [],
      },
      {
        id: 'deckhand',
        name: 'Deckhand',
        description: 'A boathook, a grudge and very little else.',
        level: 16,
        hp: 30,
        attack: 54,
        defence: 36,
        maxHit: 8,
        speedMs: 2400,
        coins: [0, 0],
        always: [{ item: 'doubloon', min: 1, max: 2 }],
        rare: [
          { item: 'pirate_cutlass', min: 1, max: 1, oneIn: 30 },
          { item: 'boarding_axe', min: 1, max: 1, oneIn: 45 },
        ],
      },
      {
        id: 'giant_crab',
        name: 'Giant crab',
        description: 'The size of a rowing boat, and about as easy to argue with.',
        level: 18,
        hp: 52,
        attack: 50,
        defence: 50,
        maxHit: 8,
        speedMs: 3000,
        coins: [0, 0],
        always: [{ item: 'doubloon', min: 1, max: 3 }],
        rare: [{ item: 'pearl', min: 1, max: 2, oneIn: 5 }],
      },
      {
        id: 'brinebeard',
        name: 'Captain Brinebeard',
        description: 'Terror of the coast, by his own account.',
        level: 22,
        hp: 180,
        attack: 64,
        defence: 50,
        maxHit: 12,
        speedMs: 2800,
        coins: [0, 0],
        always: [{ item: 'doubloon', min: 8, max: 14 }],
        rare: [
          { item: 'brinebeards_anchor', min: 1, max: 1, oneIn: 30 },
          { item: 'ships_figurehead', min: 1, max: 1, oneIn: 20 },
        ],
        pick: { items: ['captains_coat', 'spyglass'], oneIn: 2 },
      },
    ],
    goals: [
      {
        id: 'brinebeards_grotto.trips',
        name: 'Season Ticket',
        text: 'Come home from twenty-five trips.',
        rule: { kind: 'trips', count: 25 },
        reward: { coins: 10_000, bountyPoints: 10 },
      },
      {
        id: 'brinebeards_grotto.finds',
        name: 'Nothing Left to Plunder',
        text: 'Find one of everything the crew carries, the captain included.',
        rule: { kind: 'finds' },
        reward: { coins: 25_000, bountyPoints: 20 },
      },
      {
        id: 'brinebeards_grotto.close',
        name: 'Ship’s Cat',
        text: 'Come home from three trips that each left you with a tenth of your hit points or less. Eating later makes it likelier.',
        rule: { kind: 'closeCalls', count: 3 },
        reward: { coins: 8_000, bountyPoints: 8 },
      },
    ],
    gather: {
      fish: { item: 'raw_mackerel', min: 6, max: 10 },
      herbs: { item: 'sea_holly', min: 6, max: 10 },
    },
    // Its first clear opens tier 2 (plan S22) and Thistlewood Burrow (by its `unlock`).
    opens: {
      tier: 2,
      brings:
        'deep-water fishing, driftwood, salt-iron to mine and smith, richer pockets to pick and somewhere new to fight',
    },
    // The rooms in order: the two crabs; the store's three, met one by one;
    // the parrot on its perch before the three deckhands by the far door; the
    // brig's two waves; and in the cove the two who come ashore with the
    // captain, dealt with first. It pays less by the hour than the best fight
    // at level 20: what it has that nothing else has is what it drops.
    idle: {
      rooms: [
        { look: 'pools', foes: ['giant_crab', 'giant_crab'], walkMs: 15_000 },
        { look: 'store', foes: ['deckhand'], walkMs: 10_000 },
        { look: 'store', foes: ['deckhand'], walkMs: 6000 },
        { look: 'store', foes: ['powder_monkey'], walkMs: 5000 },
        { look: 'bridge', foes: ['ships_parrot'], walkMs: 10_000 },
        { look: 'bridge', foes: ['deckhand', 'deckhand', 'deckhand'], walkMs: 8000 },
        { look: 'brig', foes: ['deckhand', 'deckhand'], walkMs: 10_000 },
        { look: 'brig', foes: ['deckhand', 'powder_monkey'], walkMs: 3000 },
        { look: 'cove', foes: ['deckhand', 'deckhand', 'brinebeard'], walkMs: 15_000 },
      ],
      tripMs: 120_000,
    },
  },
  // The second (plan S23), opened by the first clear of the grotto, and the gate to tier 3.
  thistlewood_burrow: {
    id: 'thistlewood_burrow',
    name: 'Thistlewood Burrow',
    description:
      'A warren under the old forest, overgrown and lamplit, where something takes visitors very personally.',
    order: 3,
    recommended: 40,
    unlock: { kind: 'cleared', dungeon: 'brinebeards_grotto' },
    unlockText: 'Clear Brinebeard’s Grotto.',
    firstClear: [
      { item: 'amber', qty: 10 },
      { item: 'cooked_swordfish', qty: 10 },
    ],
    loot: [
      'amber',
      'duskbloom',
      'thick_hide',
      'cooked_swordfish',
      'thornwood_bow',
      'capguard_helm',
      'badger_crown',
    ],
    // Weakest first and the king last, as the bestiary lists them. Each pays tier 2's rate of
    // XP (`xpPercent`, as tier 2's monsters do).
    cast: [
      {
        id: 'spore_puff',
        name: 'Spore puff',
        description: 'Knee-high, round and cheerful, right up until it bursts.',
        level: 34,
        hp: 25,
        attack: 65,
        defence: 50,
        maxHit: 10,
        speedMs: 2600,
        xpPercent: 270,
        coins: [0, 0],
        always: [{ item: 'amber', min: 2, max: 3 }],
        rare: [{ item: 'duskbloom', min: 1, max: 2, oneIn: 6 }],
      },
      {
        id: 'lantern_moth',
        name: 'Lantern moth',
        description: 'Drawn to every light in the warren, and determined to put it out.',
        level: 35,
        hp: 18,
        attack: 66,
        defence: 58,
        maxHit: 8,
        speedMs: 2000,
        xpPercent: 270,
        coins: [0, 0],
        always: [{ item: 'amber', min: 2, max: 3 }],
        rare: [],
      },
      {
        id: 'cap_guard',
        name: 'Cap guard',
        description: 'Stands behind its own hat, which is wider than it is, and means business.',
        level: 37,
        hp: 43,
        attack: 71,
        defence: 66,
        maxHit: 15,
        speedMs: 2800,
        xpPercent: 270,
        coins: [0, 0],
        always: [{ item: 'amber', min: 2, max: 3 }],
        rare: [{ item: 'capguard_helm', min: 1, max: 1, oneIn: 25 }],
      },
      {
        id: 'bramble_hound',
        name: 'Bramble hound',
        description: 'A dog-shaped tangle of thorns that has never once fetched anything back.',
        level: 38,
        hp: 38,
        attack: 77,
        defence: 55,
        maxHit: 15,
        speedMs: 2200,
        xpPercent: 270,
        coins: [0, 0],
        always: [
          { item: 'amber', min: 2, max: 3 },
          { item: 'thick_hide', min: 1, max: 2 },
        ],
        rare: [{ item: 'thornwood_bow', min: 1, max: 1, oneIn: 40 }],
      },
      {
        id: 'badger_king',
        name: 'The Badger King',
        description: 'Lord of the burrow, by his own decree, and deeply offended by yours.',
        level: 44,
        hp: 225,
        attack: 88,
        defence: 72,
        maxHit: 26,
        speedMs: 2800,
        xpPercent: 270,
        coins: [0, 0],
        always: [{ item: 'amber', min: 10, max: 16 }],
        rare: [{ item: 'badger_crown', min: 1, max: 1, oneIn: 20 }],
        pick: { items: ['thornwood_bow', 'capguard_helm'], oneIn: 2 },
      },
    ],
    goals: [
      {
        id: 'thistlewood_burrow.trips',
        name: 'A Path Worn In',
        text: 'Come home from twenty-five trips.',
        rule: { kind: 'trips', count: 25 },
        reward: { coins: 20_000, bountyPoints: 10 },
      },
      {
        id: 'thistlewood_burrow.finds',
        name: 'Everything Not Rooted Down',
        text: 'Find one of everything carried under the wood.',
        rule: { kind: 'finds' },
        reward: { coins: 40_000, bountyPoints: 20 },
      },
      {
        id: 'thistlewood_burrow.close',
        name: 'Nearly Compost',
        text: 'Come home from three trips that each left you with a tenth of your hit points or less. Eating later makes it likelier.',
        rule: { kind: 'closeCalls', count: 3 },
        reward: { coins: 15_000, bountyPoints: 8 },
      },
    ],
    gather: {
      fish: { item: 'raw_halibut', min: 8, max: 12 },
      herbs: { item: 'duskbloom', min: 4, max: 7 },
    },
    opens: { tier: 3, brings: 'levels 40 to 60 in every skill' },
    // Five rooms in order, each met as one group, and in the sett the king with
    // those he calls (two puffs, a moth, a hound), dealt with first. Each walk
    // is slow, as lanterns are lit on the way (half a minute a room), and the
    // row up the river and back is three minutes.
    idle: {
      rooms: [
        { look: 'hollow', foes: ['spore_puff', 'spore_puff', 'spore_puff'], walkMs: 30_000 },
        {
          look: 'watch',
          foes: ['cap_guard', 'cap_guard', 'spore_puff', 'spore_puff'],
          walkMs: 30_000,
        },
        {
          look: 'gallery',
          foes: ['lantern_moth', 'lantern_moth', 'spore_puff', 'spore_puff', 'cap_guard'],
          walkMs: 30_000,
        },
        {
          look: 'run',
          foes: ['bramble_hound', 'bramble_hound', 'lantern_moth', 'spore_puff'],
          walkMs: 30_000,
        },
        {
          look: 'sett',
          foes: ['spore_puff', 'spore_puff', 'lantern_moth', 'bramble_hound', 'badger_king'],
          walkMs: 30_000,
        },
      ],
      tripMs: 180_000,
    },
  },
  // Landings to come: silhouettes on the chart with what will open them, by
  // the ids lane B's chart has landings for (`harbourChart2`). Their ids are
  // placeholders, renamed when each is designed (no save can hold a
  // clear of one, so nothing needs migrating).
  unknown_2: {
    id: 'unknown_2',
    name: 'Uncharted',
    description: 'Not yet charted.',
    order: 4,
    recommended: 60,
    unlock: { kind: 'cleared', dungeon: 'thistlewood_burrow' },
    unlockText: 'Clear the landing before it.',
    comingSoon: true,
    opens: { tier: 4, brings: 'the fourth tier' },
    loot: [],
  },
  unknown_3: {
    id: 'unknown_3',
    name: 'Uncharted',
    description: 'Not yet charted.',
    order: 5,
    recommended: 80,
    unlock: { kind: 'cleared', dungeon: 'unknown_2' },
    unlockText: 'Clear the landing before it.',
    comingSoon: true,
    loot: [],
  },
} satisfies Record<string, DungeonDef>;
