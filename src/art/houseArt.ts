/**
 * The door to the house's inside (S18, src/art/house2/): the menus say, by
 * the game's own ids, what is built, what stands where, what is won, and get
 * back a picture of the whole house cut open, one pixel to an art pixel, to
 * draw at a whole scale. Unknown ids are left out, never thrown on.
 *
 * Nothing is lit or laid out here for the game to measure: where things are
 * is in house2/plan.ts, as numbers, and re-exported.
 */
import { WARDROBE2, stackFigure } from './figure2/dress';
import { outlineIn } from './figure2/engine';
import { FIGURE2_ANCHOR_X, FIGURE2_SOLE_Y, ITEM_LAYERS2, characterBody2 } from './character2';
import { itemIconPicture } from './icons';
import { DAY, DUSK } from './palette';
import { addGlow, colourPixels, shines, type Glow, type RgbaImage } from './raster';
import { cell, matOf, stepOf, tgrid, type TGrid } from './town2/cells';
import { colourCells } from './town2/raster';
import { paletteFor, type Mat, type TimeOfDay } from './town2/ramps';
import { cabinetShine, fire, furnish, trophy } from './house2/pieces';
import {
  FIRE2,
  FIRE2_FRAMES,
  HOUSE2_H,
  HOUSE2_W,
  ROOMS2,
  SPOT2,
  STAND_AT,
  STAND_PREFIX,
  STARS2_MOST,
  TROPHY2,
  WALL,
} from './house2/plan';
import { shell } from './house2/rooms';

export * from './house2/plan';

/** What to draw, in the game's ids. */
export interface HouseScene {
  readonly built: readonly string[];
  /** Item ids by the place they stand in. */
  readonly shown: Readonly<Record<string, string>>;
  /** Dungeon ids whose trophies are won. */
  readonly trophies: readonly string[];
  /** Stars earned, for the chart. */
  readonly stars: number;
}

/** A wearer of nothing but wood: the body in pale pine, with no face to speak of. */
const DUMMY: Partial<Record<Mat, Mat>> = {
  skin: 'pinewood',
  hair: 'pinewood',
  brow: 'pinewood',
  eye: 'pinewood',
};

/** The armour stand's figure in these items: a wooden body, dressed; outlined, 56 x 72. */
export function standFigure(items: readonly string[]): TGrid {
  const gear = items.flatMap((id) => {
    const layer = ITEM_LAYERS2[id];
    return layer ? [layer] : [];
  });
  const slots = new Set<string>();
  const parts = gear.flatMap((id) => {
    const def = WARDROBE2.gear.find((g) => g.id === id);
    if (!def || slots.has(def.slot)) return [];
    slots.add(def.slot);
    return [...def.parts];
  });
  const body = WARDROBE2.bodies.find((b) => b.id === characterBody2(gear))!;
  // The body is turned to wood before the gear goes on, so a bare arm is wood and a sleeve is not.
  const wooden = stackFigure(body.parts);
  const g = tgrid(wooden.w, wooden.h);
  wooden.d.forEach((c, i) => {
    const mat = matOf(c);
    if (!mat) return;
    const step = mat === 'eye' ? 3 : Math.min(4, stepOf(c));
    g.d[i] = cell(DUMMY[mat] ?? mat, step);
  });
  const dressed = stackFigure([...body.parts, ...parts]);
  const bare = stackFigure(body.parts);
  dressed.d.forEach((c, i) => {
    if (c !== bare.d[i]) {
      // A cast shadow on bare skin is still the body's, a step darker.
      const mat = matOf(c);
      g.d[i] = mat && DUMMY[mat] && matOf(bare.d[i]!) === mat ? cell(DUMMY[mat]!, stepOf(c)) : c;
    }
  });
  return outlineIn(g);
}

/** Lays one picture's pixels over another's at (x, y): whatever is drawn covers what was there. */
function over(
  out: Float64Array,
  px: Float64Array,
  w: number,
  h: number,
  x: number,
  y: number,
): void {
  for (let j = 0; j < h; j++)
    for (let i = 0; i < w; i++) {
      const from = (j * w + i) * 4;
      const to = (y + j) * HOUSE2_W + x + i;
      if (!px[from + 3] || x + i < 0 || x + i >= HOUSE2_W || y + j < 0 || y + j >= HOUSE2_H)
        continue;
      for (let c = 0; c < 4; c++) out[to * 4 + c] = px[from + c]!;
    }
}

/** Adds a light to the room it is in and no other: a fire in the hall does not shine through the floor. */
function lightRoom(out: Float64Array, glow: Glow): void {
  const { loft, hall, cellar } = ROOMS2;
  const [y0, y1] =
    glow.y < loft.floor[1]
      ? [loft.wall.y, loft.floor[1]]
      : glow.y < hall.floor[1]
        ? [hall.wall.y, hall.floor[1]]
        : [cellar.wall.y, cellar.floor[1]];
  const w = HOUSE2_W - 2 * WALL;
  const h = y1 - y0;
  const row = (y: number): number => ((y0 + y) * HOUSE2_W + WALL) * 4;
  const room = new Float64Array(w * h * 4);
  for (let y = 0; y < h; y++) room.set(out.subarray(row(y), row(y) + w * 4), y * w * 4);
  addGlow(room, w, h, { ...glow, x: glow.x - WALL, y: glow.y - y0 });
  for (let y = 0; y < h; y++) out.set(room.subarray(y * w * 4, (y + 1) * w * 4), row(y));
}

/** The whole house as pixels, 360 x 418, one to an art pixel. Pure: no canvas, no clock. */
export function housePixels(scene: HouseScene, time: TimeOfDay): RgbaImage {
  const palette = paletteFor(time);
  const built = new Set(scene.built);
  const g = tgrid(HOUSE2_W, HOUSE2_H);
  shell(g, { loft: built.has('loft'), cellar: built.has('cellar'), night: palette.lightsOn });
  const glows = furnish(g, built, Math.min(scene.stars, STARS2_MOST));
  if (built.has('trophy_wall'))
    for (const id of scene.trophies) {
      const spot = TROPHY2[id];
      const pic = spot && trophy(id);
      if (!pic) continue;
      const l = tgrid(pic.w, pic.h);
      l.d.set(pic.d);
      stampAt(g, l, spot.x - pic.w / 2, spot.y - pic.h / 2);
    }
  if (built.has('armour_stand') && built.has('loft')) {
    const worn = Object.entries(scene.shown)
      .filter(([spot]) => spot.startsWith(STAND_PREFIX))
      .map(([, item]) => item);
    stampAt(g, standFigure(worn), STAND_AT.x - FIGURE2_ANCHOR_X, STAND_AT.y - FIGURE2_SOLE_Y);
  }
  const out = colourCells({ grid: g, glows: [] }, palette);

  // Icons are the first scale's drawings, in the menus' own palette at this hour.
  for (const [id, spot] of Object.entries(SPOT2)) {
    const item = scene.shown[id];
    if (!item || !built.has(id.split('.')[0]!)) continue;
    const pic = itemIconPicture(item);
    if (!pic) continue;
    const { w, h } = pic.grid;
    over(
      out,
      colourPixels(pic, time === 'day' ? DAY : DUSK),
      w,
      h,
      Math.round(spot.x - w / 2),
      Math.round(spot.y - h / 2),
    );
  }
  if (built.has('cabinet')) {
    const shine = tgrid(HOUSE2_W, HOUSE2_H);
    cabinetShine(shine);
    over(out, colourCells({ grid: shine, glows: [] }, palette), HOUSE2_W, HOUSE2_H, 0, 0);
  }
  // Light falls on everything together, what is shown included.
  for (const glow of glows) if (shines(glow, palette)) lightRoom(out, glow);
  return { width: HOUSE2_W, height: HOUSE2_H, data: Uint8ClampedArray.from(out) };
}

/** One frame of the fire, as pixels, for the box `FIRE2`. */
export function firePixels(frame: number, time: TimeOfDay): RgbaImage {
  const f = ((Math.floor(frame) % FIRE2_FRAMES) + FIRE2_FRAMES) % FIRE2_FRAMES;
  const px = colourCells({ grid: fire(f), glows: [] }, paletteFor(time));
  return { width: FIRE2.w, height: FIRE2.h, data: Uint8ClampedArray.from(px) };
}

function stampAt(g: TGrid, s: TGrid, x: number, y: number): void {
  for (let j = 0; j < s.h; j++)
    for (let i = 0; i < s.w; i++) {
      const c = s.d[j * s.w + i]!;
      const px = Math.round(x) + i;
      const py = Math.round(y) + j;
      if (c && px >= 0 && py >= 0 && px < g.w && py < g.h) g.d[py * g.w + px] = c;
    }
}

/** An image on an offscreen canvas of its own size. Without pixels (jsdom) it is only sized. */
export function onCanvas(image: RgbaImage): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = image.width;
  canvas.height = image.height;
  if (typeof ImageData === 'undefined') return canvas;
  canvas
    .getContext('2d')
    ?.putImageData(new ImageData(image.data as Uint8ClampedArray<ArrayBuffer>, image.width), 0, 0);
  return canvas;
}
