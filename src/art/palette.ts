/**
 * Every colour the art uses, named once. Harvested from the approved mock-up
 * (docs/art-reference/town-mockup.html): its base colours, its colour shift
 * and its day and dusk palettes, regrouped as ramps of named steps.
 *
 * Drawings never hold colours. They hold steps ('wood2'), and a palette turns
 * steps into colours when the picture is shown, which is how dusk is the same
 * drawing as day. Nothing outside this file names a colour.
 */
import { KEY, NIGHT_KEY, overprint } from './print/inks';

/**
 * The icons' inks, lightest first: the same book's colours as the C scale's
 * (town2/ramps.ts), kept as the shorter ramps the icons were drawn in. The
 * first block is the style guide's list; the rest are grouped by what they
 * are for.
 */
export const RAMPS = {
  grass: ['#93d05f', '#74bd4f', '#58a042'],
  sand: ['#f6dc9b', '#e7c177', '#c99c5a'],
  sea: ['#6fd0db', '#3fadd0', '#2a82b9'],
  wood: ['#d59653', '#b06d39', '#7a4828', '#522f1c'],
  red: ['#d8574a', '#b83137', '#8a232e'],
  plaster: ['#f3e0b8', '#d9bf90'],
  stone: ['#b9bbbc', '#8b8f99', '#626776'],
  slate: ['#8490a9', '#5f6c88', '#414b65'],
  cobble: ['#c2b499', '#9d9079', '#7a6f60'],
  pine: ['#4a965a', '#2f7148', '#1e5037'],
  skin: ['#f8c797', '#e09d72'],
  metal: ['#eeece4', '#b9c0c5', '#7f8896'],
  gold: ['#ffcd47', '#d99628'],
  navy: ['#384062', '#23293f'],
  fire: ['#ffdc70', '#ff862c', '#d84227'],
  ink: ['#331f35'],
  shade: ['#2a1b1f'],
  white: ['#fff8eb'],
  foam: ['#f2f6eb'],
  glass: ['#7f9fb8', '#3d5c7b'],
  lamp: ['#cfc097'],
  smoke: ['#c9c6c3'],
  sail: ['#ead9b4', '#c4af88'],
  flag: ['#1a131d'],
  hair: ['#5a3e34', '#3a2923', '#241714'],
  auburn: ['#e08644', '#b8542a', '#86361c'],
  beard: ['#4e3a32', '#2a1d1a'],
  lips: ['#d07762', '#a84e42'],
  flush: ['#e89676', '#d8967d'],
  eyes: ['#3a75b8', '#4a9653'],
  teal: ['#2f7762', '#1f574a'],
  crimson: ['#b83137', '#7c1f2c'],
  cloth: ['#4a4853'],
  leather: ['#3a2516'],
  blue: ['#7fa4d7', '#4c7bbf'],
  apron: ['#8a6744', '#6a4c32'],
  dress: ['#7a5793', '#5a3e72'],
  skinpale: ['#ffe0c1', '#eeaf90', '#b4574f'],
  skingolden: ['#d99c63', '#b0693b', '#7a3828'],
  skinbrown: ['#ac714a', '#83472a', '#5a2921'],
  skindeep: ['#7e4c34', '#5a2f1d', '#3a1916'],
  hairblack: ['#4a4858', '#2a2730', '#16131a'],
  hairblonde: ['#f6d68a', '#d4a556', '#9c6d32'],
  hairchestnut: ['#9a5230', '#6e331d', '#481d14'],
  hairgrey: ['#e2d6c5', '#ada091', '#786d63'],
  bronze: ['#efe0a6', '#bb9c48', '#7a622e', '#47381f', '#fbf3d4'],
  hide: ['#957c67', '#645044', '#40332a'],
  linen: ['#d8c499', '#ad9970', '#7e6d53'],
  shell: ['#f6ebd9', '#d89da6'],
  pinewood: ['#f0ca7f', '#c49248'],
  tan: ['#b88c51', '#836130', '#58421d'],
  willow: ['#e4d7bc', '#ac9e84'],
  oakbark: ['#a0886e', '#735f49', '#4c3d32'],
  willowbark: ['#c2bf8e', '#8e8f63', '#5e6142'],
  scales: ['#f2efe2', '#bcc7c1', '#7d9397', '#4e626d'],
  herring: ['#6f9ca6', '#3f677b'],
  cod: ['#cdb87f', '#9a8655', '#655737'],
  shrimpraw: ['#dfe2d2', '#a2b3a7', '#647c74'],
  shrimp: ['#ffc29b', '#f47e56', '#c44e39'],
  cooked: ['#f8ca7f', '#e09344', '#ab5a2b', '#6e3520'],
  verdigris: ['#8edaa9', '#46a379'],
  copper: ['#f8a360', '#c86535'],
  rust: ['#c87a51', '#9a5034', '#683123'],
  sage: ['#c8d0a2', '#93a679', '#607455'],
  glowcap: ['#f2f8e2', '#b4e5c5', '#70af9e'],
  shelldark: ['#c4a9a2', '#8a696b'],
  tonic: ['#a8e967', '#58b342', '#2e7735'],
  draught: ['#ffd27f', '#e09635', '#a85b23'],
  tincture: ['#e4f8e6', '#88e2ce', '#3aa3a9'],
  midnight: ['#8a77c7', '#4a3a8c', '#271e51'],
  cavesand: ['#eedcb4', '#d4bf93', '#ae9874', '#85735c'],
  shoal: ['#a6e3ca', '#62bfad', '#3a9495'],
  velvet: ['#e8a3b8', '#b86790', '#84406d', '#552746'],
  saltiron: ['#f3f7ec', '#a9d0c6', '#84b4b3', '#5f97a0', '#26485f'],
  drift: ['#f2e9d5', '#cac0ab', '#9c927f', '#6c6356'],
  elmbark: ['#8c7c69', '#5e5244', '#3c332a'],
  elmwood: ['#d4965a', '#a46939', '#784425'],
  yewbark: ['#b46944', '#80422c', '#54291c'],
  yewheart: ['#f8ab42', '#d87327', '#a8501a'],
  mackerel: ['#86caa9', '#3c7c84', '#1e3e4d'],
  halibut: ['#b09d69', '#807146', '#564a30'],
  swordfish: ['#a8bfd0', '#627ea4', '#384a76'],
  silver: ['#fff8eb', '#dfddd7', '#aeafb2', '#7c7e88'],
  ingot: ['#ffeda2', '#ffcd47', '#d99628', '#9a5b1c'],
  holly: ['#d8e2e4', '#98afc3', '#627c91', '#3e5467'],
  nettle: ['#86b75e', '#54823b', '#2e4e2c'],
  seaglass: ['#d4edca', '#94ca9c', '#d8e5e6', '#98b9ca'],
  duskbloom: ['#f0ceeb', '#b67cd2', '#74469e', '#422765'],
  nettlecloth: ['#bebf9b', '#929874', '#686d53'],
  thickhide: ['#946d48', '#66442c', '#402718'],
  holtonic: ['#e4ebeb', '#a2c6df', '#5e8cbc'],
  forge: ['#ffc686', '#f28837', '#b44e1c'],
  dusklight: ['#f8deeb', '#c88ce0', '#804eb4'],
  twilight: ['#7480ca', '#303e90', '#161d55'],
  ranger: ['#849062', '#5c6740', '#3a422a'],
  amber: ['#ffde83', '#f2a535', '#ba691c'],
  thorn: ['#5c483b', '#3a2b25', '#221718'],
} as const satisfies Record<string, readonly string[]>;

export type RampName = keyof typeof RAMPS;

/** The ramps the style guide lists by name; the others came from the mock-up. */
export const GUIDE_RAMPS: readonly RampName[] = [
  'grass',
  'sand',
  'sea',
  'wood',
  'red',
  'plaster',
  'stone',
  'slate',
  'cobble',
  'pine',
  'skin',
  'metal',
  'gold',
  'navy',
  'fire',
];
type StepNumber = [1, 2, 3, 4, 5];
type StepsOf<R extends string, T extends readonly string[]> = {
  [K in keyof T]: K extends `${infer N extends 0 | 1 | 2 | 3 | 4}` ? `${R}${StepNumber[N]}` : never;
}[number];
/** One step of one ramp, named like 'wood2' (steps count from 1, lightest first). */
export type Shade = { [R in RampName]: StepsOf<R, (typeof RAMPS)[R]> }[RampName];

/** Every step, ramp by ramp, lightest first. */
export const SHADES: readonly Shade[] = (Object.keys(RAMPS) as RampName[]).flatMap((ramp) =>
  RAMPS[ramp].map((_, i) => `${ramp}${i + 1}` as Shade),
);

export function isShade(name: string): name is Shade {
  return (SHADES as readonly string[]).includes(name);
}

/** A step's colour by day. */
export function baseColour(shade: Shade): string {
  const match = /^([a-z]+)(\d)$/.exec(shade);
  const ramp = RAMPS[match?.[1] as RampName] as readonly string[];
  return ramp[Number(match?.[2]) - 1] as string;
}

const hexToRgb = (hex: string): [number, number, number] => [
  parseInt(hex.slice(1, 3), 16),
  parseInt(hex.slice(3, 5), 16),
  parseInt(hex.slice(5, 7), 16),
];

export function rgbOf(hex: string): [number, number, number] {
  return hexToRgb(hex);
}

/** Lights, printed in their own inks at any hour. */
const LIT: readonly RampName[] = ['fire'];

export interface Palette {
  readonly name: 'day' | 'dusk';
  /** Whether evening lights (lit windows, lamps, lanterns) glow. */
  readonly lightsOn: boolean;
  readonly colours: Readonly<Record<Shade, string>>;
}

function makePalette(
  name: Palette['name'],
  ink: (hex: string) => string,
  set: Partial<Record<Shade, string>>,
): Palette {
  const colours = {} as Record<Shade, string>;
  for (const shade of SHADES) {
    const ramp = shade.replace(/\d$/, '') as RampName;
    colours[shade] = LIT.includes(ramp) ? baseColour(shade) : ink(baseColour(shade));
  }
  return { name, lightsOn: name === 'dusk', colours: { ...colours, ...set } };
}

export const DAY: Palette = makePalette('day', (hex) => hex, { ink1: KEY });

/** Evening: the day's sheet with the blue block over it, its lights lit and its brightest things kept. */
export const DUSK: Palette = makePalette('dusk', overprint, {
  ink1: NIGHT_KEY,
  glass1: '#ffdc7c',
  glass2: '#f7a94a',
  lamp1: '#ffe08a',
  foam1: '#d9c3b0',
  gold1: '#e8ae4c',
  gold2: '#a8703c',
  metal1: '#e6dfe2',
  bronze1: '#dccb92',
  bronze5: '#e8ddb8',
  shell1: '#efe6e2',
  white1: '#efe6e2',
  sail1: '#d8cfd0',
  saltiron1: '#dfe8e0',
});

export const PALETTES: readonly Palette[] = [DAY, DUSK];

/** The warm ink of an evening light, laid on top of the picture. */
export const GLOW_RGB: readonly [number, number, number] = [255, 170, 70];
