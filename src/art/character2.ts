/**
 * The door to the figures at the C scale (src/art/figure2/), beside the
 * current one (character.ts), shaped like it so switching is a lookup change:
 * the game says how the character looks and which items they wear, by its own
 * ids, and art answers with a picture; the townsfolk answer to the ids the
 * town uses today. Nothing the live game reads changed.
 *
 * Pictures are `Picture2`s (town2/cells.ts), so a figure can be stamped into
 * the C-scale town's own grid. For a scene, take the sprite (`characterSprite2`,
 * `townsfolkSprite2`): an offscreen canvas at `DETAIL` dots an art pixel, drawn
 * once per look, outfit and time of day and kept, to be drawn with `drawImage`
 * at the scene's scale and never rasterized in a frame.
 */
import { BEARD_CHOICES, DEFAULT_LOOK, LOOK_CHOICES, type Look } from './character';
import type { Cell, Picture2, TGrid } from './town2/cells';
import { mirror } from './town2/cells';
import { mirrorLit } from './figure2/relight';
import { turnFigure } from './figure2/turn';
import { pixelCanvas2, spriteCanvas } from './town2/raster';
import { DAY2, paletteFor, type TimeOfDay } from './town2/ramps';
import { town2Scale } from './town2/scale';
import { FIG_H, FIG_W, AXIS, SOLE } from './figure2/body';
import { bonedParts, figure2, slottedParts, WARDROBE2 } from './figure2/dress';
import { backParts, frontWalkParts, taggedParts } from './figure2/views';
import { outlineIn, recolour } from './figure2/engine';
import { FOLK2, FOLK_HALF_STEP, folkBoned, folkGrid, folkRig, folkSwap } from './figure2/folk';
import { HAIRSTYLES2 } from './figure2/hair';
import { beardGear } from './figure2/beard';
import { lookSwap } from './figure2/look';
import { SIDE_SHOULDER, sideWalkGrid } from './figure2/side';
import {
  STRIKE_FRAMES,
  STRIKE_HIT,
  STRIKE_SHOULDER,
  frontStrike,
  heldTip,
  impactStar,
  sideStrikePose,
  strikeSmear,
  strikeKind,
} from './figure2/strike';
import { mirrored } from './figure2/views';
import { sideDress } from './figure2/sideDress';
import { turnsRigid } from './figure2/edges';
import {
  ACTIVITY_IDS,
  COMBAT_ACTIVITIES,
  activityFinish,
  activityFrameCount,
  activityFrameMs,
  activityPose,
  activityPropOf,
  type ActivityId,
} from './figure2/activity';
import { FOLK_SIDE } from './figure2/sideFolk';
import { folkBackParts } from './figure2/folkBack';
import {
  BACK_RIG,
  BACK_SHIELD_RIG,
  FRONT_WALK_RIG,
  HERO_RIG,
  IDLE2,
  IDLE2_FRAMES,
  WALK2_FRAMES,
  WALK2_STRIDE,
  posedFigure,
  posedTagged,
  walkKey,
  type Tagged,
  type Boned,
  type Facing2,
  type Key2,
  type Rig2,
} from './figure2/walk';

/** The figure canvas: 56 x 72 art pixels, outline included. */
export const FIGURE2_W = FIG_W;
export const FIGURE2_H = FIG_H;
/** Where a figure stands: the middle of its soles, from the canvas's top-left. */
export const FIGURE2_ANCHOR_X = AXIS;
export const FIGURE2_SOLE_Y = SOLE;

/** The same choices as the current character: the creator needs no change. */
export const LOOK_CHOICES2 = LOOK_CHOICES;
/** The beards (B13): the same array as `LOOK_CHOICES2.beard`; `none` first, and a missing beard is `none`. */
export const BEARD_CHOICES2 = BEARD_CHOICES;

/**
 * The gear each wearable item is drawn with at the C scale. Every wearable
 * in the item tables has one; several items may share one (both arrows are a
 * quiver).
 */
export const ITEM_LAYERS2: Readonly<Record<string, string>> = {
  bronze_sword: 'bronze_shortsword',
  iron_sword: 'iron_arming_sword',
  bronze_axe: 'bronze_hatchet',
  iron_axe: 'iron_bearded_axe',
  bronze_helmet: 'bronze_cap',
  iron_helmet: 'iron_nasal_helm',
  bronze_shield: 'bronze_buckler',
  iron_shield: 'iron_heater_shield',
  bronze_breastplate: 'bronze_jerkin',
  iron_breastplate: 'iron_mail',
  linen_tunic: 'linen_tunic',
  linen_hood: 'linen_hood',
  linen_trousers: 'linen_trousers',
  shell_necklace: 'shell_necklace',
  shell_bracelet: 'shell_bracelet',
  pine_shortbow: 'pine_shortbow',
  oak_shortbow: 'oak_shortbow',
  willow_shortbow: 'willow_shortbow',
  bronze_arrows: 'arrow_quiver',
  iron_arrows: 'arrow_quiver',
  leather_jerkin: 'leather_jerkin',
  leather_cap: 'leather_cap',
  leather_bracers: 'leather_bracers',
  cudgel: 'cudgel',
  smugglers_cutlass: 'smugglers_cutlass',
  trollstone: 'trollstone',
  poachers_longbow: 'poachers_longbow',
  wyrmscale_shield: 'wyrmscale_shield',
  barbed_arrows: 'barbed_quiver',
  hunters_charm: 'hunters_charm',
  feathered_hat: 'feathered_hat',
  pirate_cutlass: 'pirates_cutlass',
  boarding_axe: 'boarding_axe',
  tricorn: 'tricorn',
  captains_coat: 'captains_coat',
  spyglass: 'spyglass',
  brinebeards_anchor: 'brinebeards_anchor',
  velvet_cap: 'velvet_cap',
  bronze_greaves: 'bronze_greaves',
  iron_greaves: 'iron_greaves',
  // B19, tier 2 (docs/tier2-manifest.md): the salt-iron set is the knight.
  salt_iron_sword: 'knight_sword',
  salt_iron_axe: 'saltiron_axe',
  salt_iron_helm: 'knight_helm',
  salt_iron_plate: 'knight_plate',
  salt_iron_greaves: 'knight_knees',
  salt_iron_shield: 'kite_shield',
  red_cloak: 'red_cloak',
  salt_iron_arrows: 'arrow_quiver',
  broadhead_arrows: 'barbed_quiver',
  // B19 batch 3: the rest of tier 2's wearables, by their own layers.
  ranger_hood: 'ranger_hood',
  ranger_coat: 'ranger_coat',
  ranger_bracers: 'ranger_bracers',
  driftwood_shortbow: 'driftwood_shortbow',
  elm_longbow: 'elm_longbow',
  yew_longbow: 'yew_longbow',
  thornwood_bow: 'thornwood_bow',
  silver_bangle: 'silver_bangle',
  gold_amulet: 'gold_amulet',
  briar_charm: 'briar_charm',
  ogre_maul: 'ogre_maul',
  mossback_shield: 'mossback_shield',
  capguard_helm: 'capguard_helm',
};

/**
 * Tier 2's knight, by gear id: drawn in salt-iron (B19). Each tier 2 item id
 * gets a row in `ITEM_LAYERS2` pointing at one of these. `knight_helm` (B19,
 * appended) is his bascinet; the first five keep their order.
 */
export const KNIGHT_GEAR2: readonly string[] = [
  'knight_plate',
  'knight_knees',
  'red_cloak',
  'kite_shield',
  'knight_sword',
  'knight_helm',
];

/** What everyone has on under their gear: the tunic, trousers, boots and belt, unless replaced. */
const EVERYDAY: readonly string[] = [
  'teal_tunic',
  'grey_trousers',
  'leather_boots',
  'leather_belt',
];

const slotOf = (gearId: string): string | undefined =>
  WARDROBE2.gear.find((g) => g.id === gearId)?.slot;

/**
 * The gear ids for a look and worn items, one per slot, worn items first,
 * then the hair (only what hangs, under head gear), then the everyday clothes.
 * `extra` gear ids (the knight's) are worn as if they were items.
 */
export function characterGear2(
  look: Partial<Look>,
  wornItemIds: readonly string[],
  extra: readonly string[] = [],
): string[] {
  const slots = new Set<string>();
  const gear: string[] = [];
  const wear = (id: string | null | undefined) => {
    if (!id) return;
    const slot = slotOf(id);
    if (!slot || slots.has(slot)) return;
    slots.add(slot);
    gear.push(id);
  };
  for (const id of wornItemIds) wear(ITEM_LAYERS2[id]);
  for (const id of extra) wear(id);
  const style = HAIRSTYLES2[look.hair ?? ''] ?? HAIRSTYLES2[DEFAULT_LOOK.hair]!;
  // Under head gear what shows below its rim; under a hood, what falls out of it (B13).
  const hooded = gear.some((id) => id === 'linen_hood' || id === 'ranger_hood');
  wear(
    !slots.has('head') ? style.gear : hooded && style.hood !== undefined ? style.hood : style.under,
  );
  // A beard is worn under any head gear (it is drawn over a helm's rim and a hood's cape).
  wear(beardGear(look.beard));
  for (const id of EVERYDAY) wear(id);
  return gear;
}

/** The body for an outfit: the hand closed if it holds something, at rest on the belt if not. */
export function characterBody2(gear: readonly string[]): 'standard' | 'standard_at_ease' {
  return gear.some((id) => slotOf(id) === 'weapon') ? 'standard' : 'standard_at_ease';
}

const pictures = new Map<string, Picture2>();
const keyOf = (look: Partial<Look>, worn: readonly string[], extra: readonly string[]) =>
  `${look.skin}|${look.hair}|${look.hairColour}|${beardGear(look.beard) ?? ''}|${worn.join(',')}|${extra.join(',')}`;

/**
 * The character with this look, wearing these items: 56 x 72, outlined,
 * standing with the middle of its soles at (`FIGURE2_ANCHOR_X`,
 * `FIGURE2_SOLE_Y`). Unknown looks fall back to the default and unknown items
 * are left off; it never throws. Kept once drawn.
 */
export function characterPicture2(
  look: Partial<Look>,
  wornItemIds: readonly string[],
  extra: readonly string[] = [],
): Picture2 {
  const key = keyOf(look, wornItemIds, extra);
  let pic = pictures.get(key);
  if (!pic) {
    const safe: Look = { ...DEFAULT_LOOK, ...look };
    let grid: TGrid;
    try {
      const gear = characterGear2(safe, wornItemIds, extra);
      grid = figure2(characterBody2(gear), gear);
    } catch {
      grid = figure2('standard_at_ease', ['short_hair', ...EVERYDAY]);
    }
    pic = { grid: recolour(grid, lookSwap(safe)), glows: [] };
    pictures.set(key, pic);
  }
  return pic;
}

/** The character facing the other way (they face right as drawn). */
export const facingLeft2 = (pic: Picture2): Picture2 => ({
  grid: mirror(pic.grid),
  glows: pic.glows,
});

/**
 * The character as an element for a menu: `sheet` for the character sheet
 * (twice game scale), `thumb` for small places (game scale). Game scale is
 * the C scale's (3 device pixels per art pixel on a 390-wide 3x phone).
 */
export function characterCanvas2(
  look: Partial<Look>,
  wornItemIds: readonly string[],
  size: 'sheet' | 'thumb' = 'sheet',
): HTMLCanvasElement {
  const dpr = typeof devicePixelRatio === 'number' ? devicePixelRatio : 1;
  const width = typeof innerWidth === 'number' ? innerWidth : 390;
  const scale = c2Scale(width, dpr) * (size === 'sheet' ? 2 : 1);
  return pixelCanvas2(characterPicture2(look, wornItemIds), DAY2, scale, dpr, 'Your character');
}

/** Device pixels per art pixel at the C scale on this screen, never a fraction. */
export const c2Scale = (cssWidth: number, dpr: number): number =>
  town2Scale(Math.min(cssWidth, 480), dpr);

/** The character on an offscreen canvas, `DETAIL` dots an art pixel, made once per look, outfit and time of day. */
export function characterSprite2(
  look: Partial<Look>,
  wornItemIds: readonly string[],
  time: TimeOfDay = 'day',
  detail?: number,
): HTMLCanvasElement {
  const key = `hero ${keyOf(look, wornItemIds, [])}`;
  return spriteCanvas(key, characterPicture2(look, wornItemIds), paletteFor(time), detail);
}

/** The townsfolk at the C scale, by the ids the town uses today, and the villagers. */
export const TOWNSFOLK2_IDS: readonly string[] = FOLK2.map((f) => f.id);

/** A townsperson's picture, 56 x 72, anchored like the hero; null for an id with none. */
export function townsfolkPicture2(id: string): Picture2 | null {
  const grid = folkGrid(id);
  return grid ? { grid, glows: [] } : null;
}

/** What a townsperson is called, for a label. */
export const townsfolkName2 = (id: string): string | null =>
  FOLK2.find((f) => f.id === id)?.name ?? null;

/** A townsperson on an offscreen canvas, `DETAIL` dots an art pixel, made once per time of day; null for an unknown id. */
export function townsfolkSprite2(id: string, time: TimeOfDay = 'day'): HTMLCanvasElement | null {
  const pic = townsfolkPicture2(id);
  return pic ? spriteCanvas(`folk ${id}`, pic, paletteFor(time)) : null;
}

// ------------------------------------------------------- walking and breathing

export type { Facing2 } from './figure2/walk';
export { WALK2_FRAMES, WALK2_STRIDE, IDLE2_FRAMES } from './figure2/walk';

/**
 * How long each walk frame is shown, in milliseconds: the planted foot moves
 * back `WALK2_STRIDE` art pixels a frame, so a walker crossing the ground at
 * `WALK2_STRIDE / WALK2_FRAME_MS` (87.5 art pixels a second) never slides.
 * At another speed, show each frame for `WALK2_STRIDE / speed` seconds.
 */
export const WALK2_FRAME_MS = 80;
/** How long each of the two breathing frames is held, standing. */
export const IDLE2_FRAME_MS = 900;
/**
 * Townsfolk stroll with a shorter step: the ground passes `TOWNSFOLK2_STRIDE`
 * art pixels under them a frame, shown for `TOWNSFOLK2_FRAME_MS`, so they
 * walk at 40 art pixels a second without sliding.
 */
export const TOWNSFOLK2_STRIDE = FOLK_HALF_STEP / 2;
export const TOWNSFOLK2_FRAME_MS = 100;

const posedPics = new Map<string, Picture2>();

/**
 * Lets go of every walk and breath picture kept (8 KB of cells each; the
 * canvases made from them are freed by `forgetSprites()`). An outfit the
 * hero no longer wears keeps its frames until this is called.
 */
export function forgetWalks2(): void {
  posedPics.clear();
}

function posedPicture(
  key: string,
  make: () => { boned: readonly Boned[]; rig: Rig2; swap: (c: Cell) => Cell } | null,
  pose: Key2,
  flip: boolean,
): Picture2 | null {
  let pic = posedPics.get(key);
  if (pic) return pic;
  const m = make();
  if (!m) return null;
  let grid = recolour(posedFigure(m.boned, m.rig, pose), m.swap);
  if (flip) grid = mirror(grid);
  pic = { grid, glows: [] };
  posedPics.set(key, pic);
  return pic;
}

function heroParts(
  look: Partial<Look>,
  worn: readonly string[],
  extra: readonly string[],
  facing: Facing2 | 'idle' = 'idle',
) {
  const safe: Look = { ...DEFAULT_LOOK, ...look };
  let gear: string[];
  let body: 'standard' | 'standard_at_ease';
  try {
    gear = characterGear2(safe, worn, extra);
    body = characterBody2(gear);
    bonedParts(body, gear);
  } catch {
    gear = ['short_hair', ...EVERYDAY];
    body = 'standard_at_ease';
  }
  const shield = gear.some((id) => slotOf(id) === 'shield');
  let boned: Boned[] = taggedParts(slottedParts(body, gear));
  let rig: Rig2 = HERO_RIG;
  if (facing === 'down') {
    boned = frontWalkParts(boned, shield);
    if (!shield) rig = FRONT_WALK_RIG;
  } else if (facing === 'up') {
    boned = backParts(slottedParts(body, gear), gear.find((id) => slotOf(id) === 'hair') ?? null);
    rig = shield ? BACK_SHIELD_RIG : BACK_RIG;
  }
  return { boned, rig, swap: lookSwap(safe) };
}

/**
 * For tests and review sheets: a walk (toward or away) or breathing frame
 * before its outline, with what drew each pixel and where each thing's parts
 * lie, seen or covered (walk.ts, `posedTagged`). Across, `sideWalkGrid` gives
 * the same tags.
 */
export function characterFrameTagged2(
  look: Partial<Look>,
  wornItemIds: readonly string[],
  facing: 'down' | 'up' | 'idle',
  frame: number,
  extra: readonly string[] = [],
): Tagged {
  const m = heroParts(look, wornItemIds, extra, facing);
  const key =
    facing === 'idle' ? IDLE2[Math.abs(Math.floor(frame)) % IDLE2_FRAMES]! : walkKey(facing, frame);
  return posedTagged(m.boned, m.rig, key);
}

/** A townsperson's frame with what drew each pixel, as `characterFrameTagged2`; null for an unknown id. */
export function townsfolkFrameTagged2(
  id: string,
  facing: 'down' | 'up',
  frame: number,
): Tagged | null {
  const m = facing === 'up' ? folkBackParts(id) : folkParts(id);
  return m && posedTagged(m.boned, m.rig, walkKey(facing, frame, folkRig(id).half));
}

/** The character walking across in true profile (side.ts), or null if some gear has no side drawing. */
function sidePicture(
  key: string,
  look: Partial<Look>,
  worn: readonly string[],
  extra: readonly string[],
  facing: 'right' | 'left',
  f: number,
): Picture2 | null {
  const kept = posedPics.get(key);
  if (kept) return kept;
  const safe: Look = { ...DEFAULT_LOOK, ...look };
  let dress = null;
  try {
    dress = sideDress(characterGear2(safe, worn, extra));
  } catch {
    dress = null;
  }
  if (!dress) return null;
  const { grid } = sideWalkGrid(dress, f, WALK2_STRIDE, facing === 'left');
  const pic = { grid: recolour(grid, lookSwap(safe)), glows: [] };
  posedPics.set(key, pic);
  return pic;
}

/**
 * The character walking: frame `frame` (any whole number; it wraps at
 * `WALK2_FRAMES`) of the cycle toward the camera (`down`) or across
 * (`right`, and `left`, its exact mirror). The same 56 x 72 picture and
 * anchor as standing; the planted foot is always on the sole row. Kept once
 * drawn.
 */
export function characterWalkPicture2(
  look: Partial<Look>,
  wornItemIds: readonly string[],
  facing: Facing2,
  frame: number,
  extra: readonly string[] = [],
): Picture2 {
  const f = (((Math.floor(frame) % WALK2_FRAMES) + WALK2_FRAMES) % WALK2_FRAMES) | 0;
  const key = `walk ${facing} ${f} ${keyOf(look, wornItemIds, extra)}`;
  if (facing === 'right' || facing === 'left') {
    const side = sidePicture(key, look, wornItemIds, extra, facing, f);
    if (side) return side;
  }
  return posedPicture(
    key,
    () => heroParts(look, wornItemIds, extra, facing),
    walkKey(facing, f),
    facing === 'left',
  )!;
}

/** The character standing and breathing: frame 0 is `characterPicture2`, frame 1 the breath in. */
export function characterIdlePicture2(
  look: Partial<Look>,
  wornItemIds: readonly string[],
  frame: number,
  extra: readonly string[] = [],
): Picture2 {
  const f = Math.abs(Math.floor(frame)) % IDLE2_FRAMES;
  if (f === 0) return characterPicture2(look, wornItemIds, extra);
  const key = `idle ${f} ${keyOf(look, wornItemIds, extra)}`;
  return posedPicture(key, () => heroParts(look, wornItemIds, extra), IDLE2[f]!, false)!;
}

/**
 * The hero standing turned toward his facing (B17): the standing picture (or
 * its breath, `frame` 1) turned three-quarter (`figure2/turn.ts`), the head
 * furthest, the body less, the legs least, for every look and wearable. Same
 * 56 x 72 canvas and anchor (28, 70); `'left'` is the right turned and then
 * mirrored and re-lit from the left, so what he holds changes hands, as the
 * standing picture's does through `facingLeft2` (the walk alone keeps the
 * sword in the right hand). A new door: the standing picture itself is
 * unchanged. Kept once drawn, until `forgetWalks2()`.
 */
export function characterThreeQuarterPicture2(
  look: Partial<Look>,
  wornItemIds: readonly string[],
  frame = 0,
  extra: readonly string[] = [],
  facing: 'right' | 'left' = 'right',
): Picture2 {
  const f = Math.abs(Math.floor(frame)) % IDLE2_FRAMES;
  const key = `turned ${facing} ${f} ${keyOf(look, wornItemIds, extra)}`;
  const kept = posedPics.get(key);
  if (kept) return kept;
  const safe: Look = { ...DEFAULT_LOOK, ...look };
  let pic: Picture2;
  try {
    const t = characterFrameTagged2(look, wornItemIds, 'idle', f, extra);
    const grid = outlineIn(turnFigure(t.grid));
    pic = { grid: recolour(facing === 'left' ? mirrorLit(grid) : grid, lookSwap(safe)), glows: [] };
  } catch {
    pic = characterIdlePicture2(look, wornItemIds, f, extra);
  }
  posedPics.set(key, pic);
  return pic;
}

/** The turned standing hero on an offscreen canvas at `DETAIL` dots an art pixel, kept like `characterWalk2`. */
export function characterThreeQuarter2(
  look: Partial<Look>,
  wornItemIds: readonly string[],
  time: TimeOfDay,
  frame = 0,
  extra: readonly string[] = [],
  facing: 'right' | 'left' = 'right',
): HTMLCanvasElement {
  const f = Math.abs(Math.floor(frame)) % IDLE2_FRAMES;
  return spriteCanvas(
    `hero turned ${facing} ${f} ${keyOf(look, wornItemIds, extra)}`,
    characterThreeQuarterPicture2(look, wornItemIds, f, extra, facing),
    paletteFor(time),
  );
}

/**
 * A walk frame on an offscreen canvas at `DETAIL` dots an art pixel, made the
 * first time it is asked for (per look, outfit, time of day, facing and
 * frame) and kept, like `characterSprite2`; `forgetSprites()` frees them.
 */
export function characterWalk2(
  look: Partial<Look>,
  wornItemIds: readonly string[],
  time: TimeOfDay,
  facing: Facing2,
  frame: number,
  extra: readonly string[] = [],
): HTMLCanvasElement {
  const pic = characterWalkPicture2(look, wornItemIds, facing, frame, extra);
  const f = (((Math.floor(frame) % WALK2_FRAMES) + WALK2_FRAMES) % WALK2_FRAMES) | 0;
  return spriteCanvas(
    `hero walk ${facing} ${f} ${keyOf(look, wornItemIds, extra)}`,
    pic,
    paletteFor(time),
  );
}

/** The breathing frames on offscreen canvases (frame 0 is `characterSprite2`'s picture). */
export function characterIdle2(
  look: Partial<Look>,
  wornItemIds: readonly string[],
  time: TimeOfDay,
  frame: number,
  detail?: number,
): HTMLCanvasElement {
  const f = Math.abs(Math.floor(frame)) % IDLE2_FRAMES;
  if (f === 0) return characterSprite2(look, wornItemIds, time, detail);
  return spriteCanvas(
    `hero idle ${f} ${keyOf(look, wornItemIds, [])}`,
    characterIdlePicture2(look, wornItemIds, f),
    paletteFor(time),
    detail,
  );
}

const folkParts = (id: string) => {
  const b = folkBoned(id);
  return b && { ...b, swap: folkSwap(id) };
};

/** A townsperson walking, as `characterWalkPicture2`; null for an unknown id. */
export function townsfolkWalkPicture2(id: string, facing: Facing2, frame: number): Picture2 | null {
  const f = (((Math.floor(frame) % WALK2_FRAMES) + WALK2_FRAMES) % WALK2_FRAMES) | 0;
  const key = `folk walk ${facing} ${f} ${id}`;
  if (facing === 'right' || facing === 'left') {
    const kept = posedPics.get(key);
    if (kept) return kept;
    const dress = FOLK_SIDE[id]?.();
    if (!dress) return null;
    // Townsfolk carry no weapon, so walking left is the right walk mirrored, re-lit from the left.
    const { grid } = sideWalkGrid(dress, f, TOWNSFOLK2_STRIDE, false);
    const pic = {
      grid: recolour(facing === 'left' ? mirrorLit(grid) : grid, folkSwap(id)),
      glows: [],
    };
    posedPics.set(key, pic);
    return pic;
  }
  return posedPicture(
    key,
    () => (facing === 'up' ? folkBackParts(id) : folkParts(id)),
    walkKey(facing, f, folkRig(id).half),
    false,
  );
}

/** A townsperson breathing, as `characterIdlePicture2`; null for an unknown id. */
export function townsfolkIdlePicture2(id: string, frame: number): Picture2 | null {
  const f = Math.abs(Math.floor(frame)) % IDLE2_FRAMES;
  if (f === 0) return townsfolkPicture2(id);
  return posedPicture(`folk idle ${f} ${id}`, () => folkParts(id), IDLE2[f]!, false);
}

/** A townsperson's walk frame on a kept offscreen canvas; null for an unknown id. */
export function townsfolkWalk2(
  id: string,
  time: TimeOfDay,
  facing: Facing2,
  frame: number,
): HTMLCanvasElement | null {
  const pic = townsfolkWalkPicture2(id, facing, frame);
  const f = (((Math.floor(frame) % WALK2_FRAMES) + WALK2_FRAMES) % WALK2_FRAMES) | 0;
  return pic ? spriteCanvas(`folk walk ${facing} ${f} ${id}`, pic, paletteFor(time)) : null;
}

/** A townsperson's breathing frame on a kept offscreen canvas; null for an unknown id. */
export function townsfolkIdle2(
  id: string,
  time: TimeOfDay,
  frame: number,
): HTMLCanvasElement | null {
  const f = Math.abs(Math.floor(frame)) % IDLE2_FRAMES;
  if (f === 0) return townsfolkSprite2(id, time);
  const pic = townsfolkIdlePicture2(id, f);
  return pic ? spriteCanvas(`folk idle ${f} ${id}`, pic, paletteFor(time)) : null;
}

/** A townsperson as an element at game scale, for a menu or a dialogue. */
export function townsfolkCanvas2(id: string): HTMLCanvasElement | null {
  const pic = townsfolkPicture2(id);
  if (!pic) return null;
  const dpr = typeof devicePixelRatio === 'number' ? devicePixelRatio : 1;
  const width = typeof innerWidth === 'number' ? innerWidth : 390;
  return pixelCanvas2(pic, DAY2, c2Scale(width, dpr), dpr, townsfolkName2(id) ?? id);
}

// ------------------------------------------------------------------ the blow

/** Frames in the hero's blow: the wind-up, the swing, the blow landing, the recovery. */
export const STRIKE2_FRAMES = STRIKE_FRAMES;
/** The frame where the blow lands (count the hit, flash the foe, then). */
export const STRIKE2_HIT_FRAME = STRIKE_HIT;

const strikeFrame = (frame: number) =>
  (((Math.floor(frame) % STRIKE2_FRAMES) + STRIKE2_FRAMES) % STRIKE2_FRAMES) | 0;

/**
 * The hero's blow, frame `frame` (any whole number; it wraps at
 * `STRIKE2_FRAMES`), in any facing: the same 56 x 72 picture and anchor as
 * walking. Swung for a blade, an axe, the cudgel or the anchor; drawn and
 * loosed for a bow; a punch with empty hands. Kept once drawn, until
 * `forgetWalks2()`.
 */
export function characterStrikePicture2(
  look: Partial<Look>,
  wornItemIds: readonly string[],
  facing: Facing2,
  frame: number,
  extra: readonly string[] = [],
): Picture2 {
  const f = strikeFrame(frame);
  const key = `strike ${facing} ${f} ${keyOf(look, wornItemIds, extra)}`;
  const kept = posedPics.get(key);
  if (kept) return kept;
  const safe: Look = { ...DEFAULT_LOOK, ...look };
  let grid: TGrid | null = null;
  try {
    const gear = characterGear2(safe, wornItemIds, extra);
    if (facing === 'right' || facing === 'left') {
      const dress = sideDress(gear);
      if (dress)
        grid = sideWalkGrid(
          dress,
          f,
          WALK2_STRIDE,
          facing === 'left',
          sideStrikePose(dress, f),
        ).grid;
    } else {
      grid = frontStrikeGrid(safe, gear, wornItemIds, extra, facing, f);
    }
  } catch {
    grid = null;
  }
  const pic: Picture2 = grid
    ? {
        grid: smeared(recolour(grid, lookSwap(safe)), safe, wornItemIds, extra, facing, f),
        glows: [],
      }
    : characterWalkPicture2(look, wornItemIds, facing, 0, extra);
  posedPics.set(key, pic);
  return pic;
}

/**
 * B17: a swung weapon's arc on the swing and the landing (`strikeSmear`),
 * from its tip a frame before to its tip now, about the shoulder, the way
 * the blow turns in each facing. Nothing for a bow, a punch, or a frame
 * whose weapon cannot be found.
 */
function smeared(
  grid: TGrid,
  look: Look,
  worn: readonly string[],
  extra: readonly string[],
  facing: Facing2,
  f: number,
): TGrid {
  if (f !== 1 && f !== STRIKE2_HIT_FRAME) return grid;
  const gear = characterGear2(look, worn, extra);
  const kind = strikeKind(gear.find((id) => slotOf(id) === 'weapon') ?? null);
  const across = facing === 'right' || facing === 'left';
  if (kind === 'unarmed' && f === STRIKE2_HIT_FRAME) {
    // The punch's flash about the fist that is thrown: the hand furthest toward the blow.
    const t = characterStrikeTagged2(look, worn, facing, f, extra);
    if (!t) return grid;
    const hands: number[] = [];
    t.tags.forEach((tag, i) => {
      if (tag === 'hand' || tag === 'fist') hands.push(i);
    });
    if (!hands.length) return grid;
    const score = (i: number) => {
      const x = i % FIGURE2_W;
      const y = Math.floor(i / FIGURE2_W);
      return facing === 'right' ? x : facing === 'left' ? -x : facing === 'up' ? -y : -x;
    };
    const best = Math.max(...hands.map(score));
    const lead = hands.filter((i) => score(i) >= best - 6);
    // The burst never covers the fist, nor the arm that throws it.
    const keep = new Set(hands);
    t.tags.forEach((tag, i) => {
      if (tag === 'arm') keep.add(i);
    });
    const cx = lead.reduce((a, i) => a + (i % FIGURE2_W), 0) / lead.length;
    const cy = lead.reduce((a, i) => a + Math.floor(i / FIGURE2_W), 0) / lead.length;
    const at: [number, number] = across
      ? [Math.round(cx + (facing === 'right' ? 3 : -3)), Math.round(cy)]
      : [Math.round(cx), Math.round(cy)];
    return impactStar(grid, at, keep, across ? 4 : 6);
  }
  if (kind !== 'swing') return grid;
  const pivot: readonly [number, number] = across
    ? facing === 'right'
      ? [SIDE_SHOULDER[0], SIDE_SHOULDER[1]]
      : [FIGURE2_W - 1 - SIDE_SHOULDER[0], SIDE_SHOULDER[1]]
    : STRIKE_SHOULDER[facing];
  const tipAt = (k: number) => {
    const t = characterStrikeTagged2(look, worn, facing, k, extra);
    return t ? heldTip(t.tags, FIGURE2_W, pivot) : null;
  };
  const a = tipAt(f - 1);
  const b = tipAt(f);
  if (!a || !b) return grid;
  const dir = facing === 'right' || facing === 'down' ? 1 : -1;
  return strikeSmear(grid, a, b, pivot, dir, f === STRIKE2_HIT_FRAME ? 4 : 3);
}

/** The column a held thing turns about to be seen from behind: the fist's own middle. */
const FIST_AXIS2 = 2 * (FIGURE2_ANCHOR_X - 12);

/** A blow toward the camera or away (strike.ts, `frontStrike`), posed and outlined. */
function frontStrikeGrid(
  look: Look,
  gear: readonly string[],
  worn: readonly string[],
  extra: readonly string[],
  facing: 'down' | 'up',
  f: number,
): TGrid | null {
  const t = frontStrikeTagged(look, gear, worn, extra, facing, f);
  return t && outlineIn(t.grid);
}

function frontStrikeTagged(
  look: Look,
  gear: readonly string[],
  worn: readonly string[],
  extra: readonly string[],
  facing: 'down' | 'up',
  f: number,
): Tagged | null {
  const dress = sideDress(gear);
  if (!dress) return null;
  const weaponGear = gear.find((id) => slotOf(id) === 'weapon') ?? null;
  const shieldGear = gear.find((id) => slotOf(id) === 'shield') ?? null;
  const held = weaponGear ? (WARDROBE2.gear.find((g) => g.id === weaponGear)?.parts ?? []) : [];
  const m = heroParts(look, worn, extra, facing);
  const { boned, key } = frontStrike(
    m.boned,
    {
      // Plate down the whole arm: across, the pauldron hides the upper arm; toward and away it shows.
      arm: dress.shoulderCap
        ? [
            ...dress.arm,
            { mat: dress.capMat ?? 'plate', from: 0, to: 8, pattern: 'plate', bulk: 1 },
          ]
        : dress.arm,
      weaponArm: dress.weaponArm,
      held: facing === 'up' ? held.map((p) => mirrored(p, FIST_AXIS2)) : held,
      kind: strikeKind(weaponGear),
      shield: !!shieldGear,
      rigid: turnsRigid(weaponGear),
      shieldFace: shieldGear
        ? (WARDROBE2.gear.find((g) => g.id === shieldGear)?.parts ?? [])
        : undefined,
    },
    facing,
    f,
  );
  return posedTagged(boned, m.rig, key);
}

/**
 * For tests and review sheets: a frame of the blow with what drew each
 * pixel (toward and away also with where each thing's parts lie, covered or
 * not); null if the outfit has no side drawing.
 */
export function characterStrikeTagged2(
  look: Partial<Look>,
  wornItemIds: readonly string[],
  facing: Facing2,
  frame: number,
  extra: readonly string[] = [],
): { tags: readonly (string | null)[]; cover?: Tagged['cover'] } | null {
  const safe: Look = { ...DEFAULT_LOOK, ...look };
  const gear = characterGear2(safe, wornItemIds, extra);
  const f = strikeFrame(frame);
  if (facing === 'down' || facing === 'up')
    return frontStrikeTagged(safe, gear, wornItemIds, extra, facing, f);
  const dress = sideDress(gear);
  return dress && sideWalkGrid(dress, f, WALK2_STRIDE, facing === 'left', sideStrikePose(dress, f));
}

/** The blow on an offscreen canvas at `DETAIL` dots an art pixel, kept like `characterWalk2`. */
export function characterStrike2(
  look: Partial<Look>,
  wornItemIds: readonly string[],
  time: TimeOfDay,
  facing: Facing2,
  frame: number,
  extra: readonly string[] = [],
): HTMLCanvasElement {
  const f = strikeFrame(frame);
  return spriteCanvas(
    `hero strike ${facing} ${f} ${keyOf(look, wornItemIds, extra)}`,
    characterStrikePicture2(look, wornItemIds, facing, f, extra),
    paletteFor(time),
  );
}

// ------------------------------------------------------------- at work (B13)

export type { ActivityId } from './figure2/activity';

/**
 * The skills with a loop of the hero at work, in the order the player meets
 * them: the gathering and making skills posed here, combat's by the blow
 * (`melee`, `ranged`, `defence`) and the breath (`vitality`), and (B17)
 * `dungeon`, the hero rowing the little boat while he runs a dungeon idle.
 */
export const ACTIVITY2_IDS: readonly string[] = ACTIVITY_IDS;

/** Frames in an activity's loop (4 or 5; the blow's 4; the breath's 2); 0 for an unknown id. */
export function activityFrames2(activity: string): number {
  const combat = COMBAT_ACTIVITIES[activity as ActivityId];
  if (combat === 'strike') return STRIKE2_FRAMES;
  if (combat === 'idle') return IDLE2_FRAMES;
  return activityFrameCount(activity);
}

/**
 * Where each loop's work lands (B15, for lane A's `LANDS`): the frame the
 * axe bites the log, the pick rings on the rock, the hammer meets the iron,
 * the knife draws along the shaft. `tests/art/activity2.test.ts` holds the
 * tool touching its prop on that frame.
 */
const ACTIVITY_HIT: Readonly<Partial<Record<ActivityId, number>>> = {
  // Rowing's stroke bites on the drive (the blade deep, the splash): B17.
  dungeon: 1,
  woodcutting: 2,
  fishing: 0,
  mining: 3,
  foraging: 1,
  cooking: 1,
  smithing: 2,
  crafting: 0,
  fletching: 2,
  alchemy: 3,
  thieving: 1,
};

/**
 * The frame of an activity's loop on which its work lands (count the
 * stroke, flash the prop, play the sound): its tool's contact for the
 * gathering and making skills, `STRIKE2_HIT_FRAME` for the blow (`melee`,
 * `ranged`, `defence`). Null for the breath (`vitality`) and any unknown id.
 */
export function activityHitFrame2(activity: string): number | null {
  const combat = COMBAT_ACTIVITIES[activity as ActivityId];
  if (combat === 'strike') return STRIKE2_HIT_FRAME;
  if (combat === 'idle') return null;
  return Object.hasOwn(ACTIVITY_HIT, activity) ? ACTIVITY_HIT[activity as ActivityId]! : null;
}

/** How long to show each frame of an activity, in milliseconds (a suggestion; the loop has no rest). */
export function activityFrameMs2(activity: string): number {
  const combat = COMBAT_ACTIVITIES[activity as ActivityId];
  if (combat === 'strike') return 120;
  if (combat === 'idle') return IDLE2_FRAME_MS;
  return activityFrameMs(activity);
}

/** The worn items with the weapon and the shield put down (the work's own tool is in the hand). */
function unarmed(worn: readonly string[]): string[] {
  return worn.filter((id) => {
    const slot = slotOf(ITEM_LAYERS2[id] ?? '');
    return slot !== 'weapon' && slot !== 'shield';
  });
}

/** For `ranged`: the bow worn, or a pine shortbow in the hand in place of the weapon. */
function withBow(worn: readonly string[]): string[] {
  if (worn.some((id) => /bow/.test(ITEM_LAYERS2[id] ?? ''))) return [...worn];
  return [...worn.filter((id) => slotOf(ITEM_LAYERS2[id] ?? '') !== 'weapon'), 'pine_shortbow'];
}

/**
 * The hero at work: frame `frame` (any whole number; it wraps at
 * `activityFrames2(activity)`) of an activity's loop, side-on facing right,
 * on the figure's 56 x 72 canvas and anchor (28, 70), in any look and outfit
 * (the weapon and shield put down for the work's tool). Combat's activities
 * are the blow (`characterStrikePicture2`, facing right) and the breath. An
 * unknown activity is the hero standing. Kept once drawn, until `forgetWalks2()`.
 */
export function characterActivityPicture2(
  look: Partial<Look>,
  wornItemIds: readonly string[],
  activity: string,
  frame: number,
  extra: readonly string[] = [],
): Picture2 {
  const n = activityFrames2(activity);
  if (!n) return characterPicture2(look, wornItemIds, extra);
  const f = (((Math.floor(frame) % n) + n) % n) | 0;
  const combat = COMBAT_ACTIVITIES[activity as ActivityId];
  if (combat === 'idle') return characterIdlePicture2(look, wornItemIds, f, extra);
  if (combat === 'strike')
    return characterStrikePicture2(
      look,
      activity === 'ranged' ? withBow(wornItemIds) : wornItemIds,
      'right',
      f,
      extra,
    );
  const key = `work ${activity} ${f} ${keyOf(look, wornItemIds, extra)}`;
  const kept = posedPics.get(key);
  if (kept) return kept;
  const safe: Look = { ...DEFAULT_LOOK, ...look };
  let pic: Picture2;
  try {
    const gear = characterGear2(
      safe,
      unarmed(wornItemIds),
      extra.filter((id) => slotOf(id) !== 'weapon' && slotOf(id) !== 'shield'),
    );
    const dress = sideDress(gear)!;
    const pose = activityPose(dress, activity, f)!;
    const { grid, fist } = sideWalkGrid(dress, f, WALK2_STRIDE, false, pose);
    pic = { grid: activityFinish(activity, f, recolour(grid, lookSwap(safe)), fist), glows: [] };
  } catch {
    pic = characterPicture2(look, wornItemIds, extra);
  }
  posedPics.set(key, pic);
  return pic;
}

/** An activity frame on an offscreen canvas at `DETAIL` dots an art pixel, kept like `characterWalk2`. */
export function characterActivity2(
  look: Partial<Look>,
  wornItemIds: readonly string[],
  time: TimeOfDay,
  activity: string,
  frame: number,
  extra: readonly string[] = [],
  detail?: number,
): HTMLCanvasElement {
  const n = Math.max(1, activityFrames2(activity));
  const f = (((Math.floor(frame) % n) + n) % n) | 0;
  return spriteCanvas(
    `hero work ${activity} ${f} ${keyOf(look, wornItemIds, extra)}`,
    characterActivityPicture2(look, wornItemIds, activity, f, extra),
    paletteFor(time),
    detail,
  );
}

/** What an activity is done on (a log on a block, an ore rock, an anvil...), placed beside the hero. */
export interface ActivityProp2 {
  /** Outlined, in the town's cells: rasterize with the town's palettes, as the figure. */
  readonly picture: Picture2;
  /** The middle of its foot on its base row, in its own pixels. */
  readonly foot: { readonly x: number; readonly y: number };
  /**
   * Where its foot stands from the hero's anchor (the middle of the soles):
   * draw it at (heroX + at.x - foot.x, heroY + at.y - foot.y).
   */
  readonly at: { readonly x: number; readonly y: number };
  /** Draw it over the hero (a pot, a strongbox the hand reaches into) rather than behind. */
  readonly front: boolean;
}

/** The prop for an activity, or null (combat's have none). Kept once made. */
export function activityProp2(activity: string): ActivityProp2 | null {
  const p = activityPropOf(activity);
  return p && { picture: { grid: p.grid, glows: p.glows }, foot: p.foot, at: p.at, front: p.front };
}
