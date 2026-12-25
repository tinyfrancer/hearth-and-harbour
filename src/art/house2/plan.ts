/**
 * Your house cut open (S18), as numbers: where its floors, rooms and every
 * furnishing are, in art pixels at the C scale, on a picture as wide as a
 * phone (360). Data, never measured from the drawing, so taps and the hero's
 * feet stay put when a piece is redrawn. The drawing (rooms.ts, pieces.ts)
 * keeps to it, and a test holds it to that.
 */

export interface Box2 {
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
}

export const HOUSE2_W = 360;
export const HOUSE2_H = 418;

/** The walls' thickness where they are cut through, each side. */
export const WALL = 12;

/** A room: its back wall, the floor in front of it, and the row a person's soles stand on. */
export interface Room2 {
  readonly wall: Box2;
  /** The floor's first row and the row under its last. */
  readonly floor: readonly [number, number];
  readonly feet: number;
}

const IN = HOUSE2_W - 2 * WALL;
export const ROOMS2 = {
  loft: { wall: { x: WALL, y: 30, w: IN, h: 98 }, floor: [128, 141], feet: 138 },
  hall: { wall: { x: WALL, y: 157, w: IN, h: 119 }, floor: [276, 291], feet: 287 },
  cellar: { wall: { x: WALL, y: 302, w: IN, h: 88 }, floor: [390, 404], feet: 401 },
} as const satisfies Record<string, Room2>;
export type RoomArtId = keyof typeof ROOMS2;

/** The ladder that climbs through all three rooms: its left edge and width. */
export const LADDER = { x: 64, w: 22 } as const;
/** Where someone stands who has just come up or down it: the middle of his soles. */
export const LADDER_AT = LADDER.x + LADDER.w / 2;

/** Where each furnishing stands, for a tap: the whole of it, outline included. */
export const FURNISHING2: Readonly<Record<string, Box2 & { readonly room: RoomArtId }>> = {
  // The hall, from the door to the hearth.
  kitchen: { room: 'hall', x: 92, y: 200, w: 70, h: 78 },
  chandelier: { room: 'hall', x: 94, y: 157, w: 66, h: 42 },
  trophy_wall: { room: 'hall', x: 168, y: 161, w: 84, h: 32 },
  weapon_rack: { room: 'hall', x: 168, y: 196, w: 84, h: 34 },
  table: { room: 'hall', x: 170, y: 240, w: 80, h: 42 },
  star_chart: { room: 'hall', x: 266, y: 158, w: 72, h: 33 },
  hearth: { room: 'hall', x: 258, y: 204, w: 88, h: 74 },
  fireback: { room: 'hall', x: 284, y: 236, w: 36, h: 30 },
  rug: { room: 'hall', x: 176, y: 278, w: 150, h: 12 },
  // The loft, from the ladder to the bed under the eaves.
  loft: { room: 'loft', x: 24, y: 96, w: 38, h: 34 },
  cabinet: { room: 'loft', x: 92, y: 38, w: 106, h: 92 },
  armour_stand: { room: 'loft', x: 201, y: 62, w: 52, h: 76 },
  bed: { room: 'loft', x: 256, y: 90, w: 86, h: 44 },
  hide_rug: { room: 'loft', x: 196, y: 128, w: 78, h: 13 },
  // The cellar.
  cellar: { room: 'cellar', x: 18, y: 344, w: 44, h: 56 },
  workbench: { room: 'cellar', x: 98, y: 312, w: 104, h: 86 },
  still: { room: 'cellar', x: 220, y: 310, w: 116, h: 88 },
};

/** The bearskin and the rag rug lie on a floor; everything else stands against a wall. */
export const FLOOR_PIECES: readonly string[] = ['rug', 'hide_rug'];

/** Where the middle of what is shown in each place is drawn: an icon 24 across, or the stand. */
export const SPOT2: Readonly<Record<string, { readonly x: number; readonly y: number }>> = {
  'weapon_rack.1': { x: 183, y: 212 },
  'weapon_rack.2': { x: 210, y: 212 },
  'weapon_rack.3': { x: 237, y: 212 },
  ...Object.fromEntries(
    Array.from({ length: 8 }, (_, at) => [
      `cabinet.${at + 1}`,
      { x: 108 + (at % 4) * 25, y: 60 + Math.floor(at / 4) * 28 },
    ]),
  ),
};
/** The armour stand's places: drawn as one dressed figure, whose soles stand here. */
export const STAND_AT = { x: 227, y: 134 } as const;
export const STAND_PREFIX = 'armour_stand.';

/** Where each trophy hangs, by the dungeon it came from: the plaque's middle. */
export const TROPHY2: Readonly<Record<string, { readonly x: number; readonly y: number }>> = {
  tidepool_cave: { x: 183, y: 177 },
  brinebeards_grotto: { x: 210, y: 177 },
  thistlewood_burrow: { x: 237, y: 177 },
};
export const TROPHY2_IDS: readonly string[] = Object.keys(TROPHY2);

/** The stars on the chart: so many across and down, and how far apart, from this corner. */
export const STARS2 = { x: 272, y: 164, across: 12, down: 5, step: 5.4, rowStep: 5 } as const;
export const STARS2_MOST = STARS2.across * STARS2.down;

/** The fire's own picture in the hearth: its box, and how it moves. */
export const FIRE2 = { x: 286, y: 238, w: 32, h: 34 } as const;
export const FIRE2_FRAMES = 4;
export const FIRE2_FRAME_MS = 140;

/** How far along each floor a person may walk (the middle of his soles). */
export const WALK2_FROM = 32;
export const WALK2_TO = 328;
