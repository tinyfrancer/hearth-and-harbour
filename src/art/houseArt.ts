/**
 * The door to the house's inside (S18, src/art/house2/): the menus say, by
 * the game's own ids, what is built, what stands where, what is won, and get
 * back a print of the whole house cut open, `DETAIL` dots to an art pixel, to
 * draw at any scale. Unknown ids are left out, never thrown on.
 *
 * Nothing is lit or laid out here for the game to measure: where things are
 * is in house2/plan.ts, as numbers, and re-exported.
 */
import { WARDROBE2, stackFigure } from './figure2/dress';
import { outlineIn } from './figure2/engine';
import { FIGURE2_ANCHOR_X, FIGURE2_SOLE_Y, ITEM_LAYERS2, characterBody2 } from './character2';
import { itemIconPicture } from './icons';
import { DAY, DUSK, GLOW_RGB } from './palette';
import { rasterize, shines, type Glow, type RgbaImage } from './raster';
import { shed } from './print/light';
import { cell, matOf, stepOf, tgrid, type TGrid } from './town2/cells';
import { DETAIL, rasterize2 } from './town2/raster';
import { paletteFor, type Mat, type TimeOfDay } from './town2/ramps';
import { cabinetShine, fire, furnish, trophy } from './house2/pieces';
import {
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

/** Lays one print over another with its corner at (x, y), in art pixels. */
function over(out: RgbaImage, px: RgbaImage, x: number, y: number): void {
  const x0 = x * DETAIL;
  const y0 = y * DETAIL;
  for (let j = 0; j < px.height; j++)
    for (let i = 0; i < px.width; i++) {
      const X = x0 + i;
      const Y = y0 + j;
      if (X < 0 || X >= out.width || Y < 0 || Y >= out.height) continue;
      const from = (j * px.width + i) * 4;
      const a = px.data[from + 3]! / 255;
      if (!a) continue;
      const to = (Y * out.width + X) * 4;
      for (let c = 0; c < 3; c++)
        out.data[to + c] = px.data[from + c]! * a + out.data[to + c]! * (1 - a);
      out.data[to + 3] = Math.max(out.data[to + 3]!, px.data[from + 3]!);
    }
}

/** Sheds a light over the room it is in and no other: a fire in the hall does not shine through the floor. */
function lightRoom(out: RgbaImage, glow: Glow): void {
  const { loft, hall, cellar } = ROOMS2;
  const [y0, y1] =
    glow.y < loft.floor[1]
      ? [loft.wall.y, loft.floor[1]]
      : glow.y < hall.floor[1]
        ? [hall.wall.y, hall.floor[1]]
        : [cellar.wall.y, cellar.floor[1]];
  const w = (HOUSE2_W - 2 * WALL) * DETAIL;
  const h = (y1 - y0) * DETAIL;
  const row = (y: number): number => ((y0 * DETAIL + y) * out.width + WALL * DETAIL) * 4;
  const data = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) data.set(out.data.subarray(row(y), row(y) + w * 4), y * w * 4);
  shed({ width: w, height: h, data }, DETAIL, {
    x: glow.x - WALL,
    y: glow.y - y0,
    radius: glow.radius,
    strength: glow.strength,
    rgb: glow.rgb ?? GLOW_RGB,
  });
  for (let y = 0; y < h; y++) out.data.set(data.subarray(y * w * 4, (y + 1) * w * 4), row(y));
}

/** The whole house printed: 360 x 418 art pixels, `DETAIL` dots each. Pure: no canvas, no clock. */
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
  const out = rasterize2({ grid: g, glows: [] }, palette, DETAIL);

  // Icons are the first scale's drawings, in the menus' own palette at this hour.
  for (const [id, spot] of Object.entries(SPOT2)) {
    const item = scene.shown[id];
    if (!item || !built.has(id.split('.')[0]!)) continue;
    const pic = itemIconPicture(item);
    if (!pic) continue;
    const { w, h } = pic.grid;
    over(
      out,
      rasterize(pic, time === 'day' ? DAY : DUSK, DETAIL, false),
      Math.round(spot.x - w / 2),
      Math.round(spot.y - h / 2),
    );
  }
  if (built.has('cabinet')) {
    const shine = tgrid(HOUSE2_W, HOUSE2_H);
    cabinetShine(shine);
    over(out, rasterize2({ grid: shine, glows: [] }, palette, DETAIL), 0, 0);
  }
  // Light falls on everything together, what is shown included.
  for (const glow of glows) if (shines(glow, palette)) lightRoom(out, glow);
  return out;
}

/** One frame of the fire printed, for the box `FIRE2`. */
export function firePixels(frame: number, time: TimeOfDay): RgbaImage {
  const f = ((Math.floor(frame) % FIRE2_FRAMES) + FIRE2_FRAMES) % FIRE2_FRAMES;
  return rasterize2({ grid: fire(f), glows: [] }, paletteFor(time), DETAIL);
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
