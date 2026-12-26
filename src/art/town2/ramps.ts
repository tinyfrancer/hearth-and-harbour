/**
 * The inks. Every colour a drawing at the C scale can be printed in, named
 * once (`src/art/print/press.ts` does the printing).
 *
 * A drawing is made of materials at a step of light: 0 a glint, 1-2 the lit
 * side, 3-4 the shadow side, 5 the deepest shadow, 6 the line drawn round the
 * thing. The game is printed, though, not painted, so those steps are pulled in
 * four flat inks a material (`BAND`): the paper showing through, the light,
 * the shade, and the deep. The line is one ink for everything, the key block's
 * (`KEY`), the way a woodcut's is: it is what makes a crab, a crate and a
 * captain look like pages of one book.
 *
 * The inks lean the way old printing inks do: nothing is whiter than the paper
 * (`PAPER`), blues go to teal and slate, and the hottest colours are kept for
 * fire, lamps and roofs, so that warmth always means a hearth.
 */
import { rgbOf } from '../palette';
import { KEY, NIGHT_KEY, overprint } from '../print/inks';
import { MARK, type Mark } from '../print/press';

/**
 * Four inks a material: paper, light, shade, deep. The few that are not one
 * stuff in one light name all seven steps (an eye's whites, iris and lashes;
 * yew's orange heart under its pale sapwood).
 */
const INKS = {
  plaster: ['#fbf1d8', '#f6e6c4', '#e3cba0', '#9c8a7c'],
  limewash: ['#fbf1d8', '#f7e2b0', '#e6c587', '#b08a5e'],
  stone: ['#eef0e6', '#c9d0cc', '#9fabb0', '#5d6d80'],
  tile: ['#f59a6a', '#dd5a3a', '#b83f33', '#7a2a33'],
  slate: ['#b9c8d2', '#7f98ac', '#56718c', '#33476a'],
  thatch: ['#fbe7a8', '#ecc56a', '#d39c45', '#94652f'],
  moss: ['#dfe09a', '#b3bd63', '#93a557', '#68864f'],
  wood: ['#f1c98c', '#cf8f52', '#a2623a', '#6a3d2e'],
  tar: ['#a08672', '#6f5a50', '#4c4046', '#2f2d40'],
  teal: ['#a6d6bd', '#4fa08c', '#2a7672', '#1c4c5c'],
  blue: ['#cfe0ea', '#6f9fc4', '#3f74a6', '#274a7c'],
  crimson: ['#f59a6a', '#d64f38', '#a8332f', '#6b2434'],
  gold: ['#fff3c2', '#f7ce62', '#dd9a34', '#96602c'],
  iron: ['#e6e3dc', '#aba6a8', '#746c7e', '#4c4257'],
  linen: ['#fbf1d8', '#eedfbc', '#d2bd93', '#8d7a68'],
  sail: ['#fdf5e0', '#f3e6c8', '#d9c5a0', '#92806e'],
  glass: ['#e8f2ee', '#8fb9c4', '#5b8ca6', '#33597e'],
  pane: ['#e8f2ee', '#8fb9c4', '#5b8ca6', '#33597e'],
  lamp: ['#fff8dc', '#fbe29a', '#e9b862', '#a5763f'],
  fire: ['#fff8dc', '#ffd057', '#f58a2c', '#cf4327'],
  smoke: ['#fbf6ea', '#ece6da', '#cfccc9', '#9c9dab'],
  grass: ['#e0e2a0', '#bcc97e', '#a3b96f', '#5f9069'],
  dirt: ['#f6e3b4', '#e6c98e', '#cfa766', '#9a7650'],
  cobble: ['#efe4cb', '#e0d2b5', '#cbbb9e', '#918779'],
  sand: ['#fbf0cc', '#f2dda4', '#dfbd78', '#ab8154'],
  rock: ['#e6e2d6', '#b7b3ae', '#87868e', '#4c4e64'],
  sea: ['#f4f6e6', '#83c1c0', '#3f8f9e', '#226585'],
  pine: ['#8fc09a', '#3f8a72', '#2a6b63', '#1a4552'],
  leaf: ['#d3de8e', '#93b567', '#5c8f58', '#2f6350'],
  bark: ['#c8b09a', '#8f7466', '#65525a', '#3a3448'],
  flower: ['#fdf5e0', '#f7ce62', '#e8674a', '#a83c50'],
  shade: ['#3a3450', '#2b2a44', '#26263e', '#20223a'],
  skin: ['#ffeaca', '#f3bd8e', '#e09d72', '#9f584d'],
  skinpale: ['#fff3e0', '#fbd5b6', '#eeaf90', '#a9605b'],
  skingolden: ['#f0c28a', '#d09057', '#b0693b', '#743a28'],
  skinbrown: ['#c88e62', '#a36742', '#83472a', '#58291f'],
  skindeep: ['#a26b4b', '#76452f', '#5a2f1d', '#3b1a14'],
  hair: ['#a07755', '#6d4c3b', '#462f2a', '#2c1b22'],
  hairblack: ['#8a889b', '#5c596b', '#3a3642', '#201d25'],
  hairblonde: ['#fff4ce', '#fbe19b', '#e6bf70', '#b88944'],
  auburn: ['#f49c67', '#ca5f3d', '#9a3c2c', '#6a2720'],
  hairgrey: ['#fff8eb', '#ebdfce', '#c8bbab', '#93877a'],
  chestnut: ['#d88c62', '#ab613b', '#844225', '#5b2819'],
  brow: ['#a07755', '#6d4c3b', '#462f2a', '#2c1b22'],
  eye: ['#fdf6e6', '#efe6d6', '#4a8fb0', '#2a5a80', '#20223a', '#20223a', '#20223a'],
  plate: ['#fff8eb', '#dbdbd3', '#979eac', '#595f78'],
  leather: ['#c8905e', '#905e3b', '#5e3828', '#3b2222'],
  cloth: ['#a29fa9', '#717081', '#4c4a5e', '#323144'],
  bronze: ['#f6e2a2', '#b19340', '#6a612c', '#3e3920'],
  hide: ['#b89f88', '#8a725f', '#645044', '#493931'],
  tan: ['#e4bf7f', '#bc8f53', '#946535', '#674623'],
  mossdye: ['#c4c270', '#91954c', '#626d39', '#3e472b'],
  madder: ['#f09c84', '#c26857', '#904242', '#5c2935'],
  ochre: ['#ffe993', '#e5b752', '#b88234', '#7a5127'],
  umber: ['#c0946e', '#8e6549', '#624232', '#3e2926'],
  indigo: ['#a8b3ca', '#6c7ea5', '#46567d', '#2e3756'],
  cream: ['#fbedd2', '#e5d1ae', '#c4ad88', '#8a7669'],
  violet: ['#d4bfd0', '#9f83ac', '#765b86', '#4e395d'],
  plum: ['#e8a3b8', '#b5688e', '#84406d', '#56274b'],
  midnight: ['#ac9fc7', '#7869a5', '#54467d', '#362c56'],
  felt: ['#8a828c', '#534d57', '#342f37', '#201b23'],
  shell: ['#fff8eb', '#f1e0d2', '#d89da6', '#986873'],
  pinewood: ['#ffe9a2', '#e6bc72', '#c49248', '#835b2f'],
  willow: ['#fbf1db', '#d7caae', '#ac9e84', '#766c58'],
  parchment: ['#fff3d7', '#f4deb4', '#dcbf8a', '#a48056'],
  ink: ['#a08a70', '#6a5340', '#48342c', '#30211e'],
  chartsea: ['#f2f1d9', '#cfdfc7', '#9ec2b2', '#6c918e'],
  saltiron: ['#f3f7ec', '#a9d0c6', '#5f97a0', '#26485f'],
  ranger: ['#a8af7f', '#717b4f', '#4a5434', '#303723'],
  drift: ['#fbf3df', '#cfc5b0', '#9c927f', '#696054'],
  elm: ['#f0bb7d', '#c6874e', '#945930', '#60331e'],
  yew: ['#fbd488', '#f0a24a', '#de8434', '#ecdcb8', '#d2bc90', '#8a4e2a', '#20223a'],
  thorn: ['#8c7763', '#5f4e42', '#3e312c', '#271d1c'],
  silver: ['#fffaf0', '#d9dcda', '#a3abb4', '#5d667c'],
} as const satisfies Record<string, readonly string[]>;

/** Which of a material's four inks each step of light is pulled in. */
const BAND = [0, 1, 1, 2, 3, 3] as const;

/** A material's seven steps, the line last. */
export function stepsOf(inks: readonly string[], key: string): string[] {
  return inks.length === 7 ? [...inks.slice(0, 6), key] : [...BAND.map((b) => inks[b]!), key];
}

export type Mat = keyof typeof INKS;
export const MATS = Object.keys(INKS) as Mat[];

/** Steps in every ramp: six and the line. */
export const STEPS = 7;

/** What the land and its buildings are made of: evening sinks these, and leaves the rest standing out. */
const LAND: ReadonlySet<Mat> = new Set<Mat>([
  ...(['plaster', 'limewash', 'stone', 'tile', 'slate', 'thatch', 'moss', 'wood', 'tar'] as const),
  ...(['grass', 'dirt', 'cobble', 'sand', 'rock', 'sea', 'pine', 'leaf', 'bark'] as const),
  ...(['flower', 'shade', 'linen', 'smoke', 'pinewood', 'willow', 'elm'] as const),
]);

/** Lights, printed in their own inks at any hour. */
const LIT: readonly Mat[] = ['fire'];

/**
 * Evening is the day's sheet put through the press again with a blue block
 * (`overprint`). A few inks are set by hand: windows and lamps are lights now,
 * so they are lit instead, and the brightest things (gold, polish, sails,
 * shells, the whites of eyes) keep a little of the last light.
 */
const NIGHT_INKS: Partial<Record<Mat, readonly string[]>> = {
  wood: ['#b0907a', '#826052', '#5e4549', '#3b2d3e'],
  glass: ['#fff8dc', '#ffdc7c', '#f7a94a', '#c8622f'],
  lamp: ['#fff8dc', '#ffe596', '#f7b64f', '#a9592f'],
  gold: ['#ffe9a6', '#e8ae4c', '#a8703c', '#5c4350'],
  sail: ['#d8cfd0', '#b3aebd', '#8a8aa6', '#535a80'],
  sea: ['#d9c3b0', '#467e9c', '#26587f', '#183960'],
  eye: ['#efe6e2', '#d6ccd2', '#4c82a4', '#28486c', '#14152b', '#14152b', '#14152b'],
  plate: ['#f1ebe6', '#b9bccb', '#7b83a2', '#454c72'],
  silver: ['#f1ebe6', '#b4b7c6', '#767e9c', '#434a6e'],
  shell: ['#efe6e2', '#cfc0c8', '#a08598', '#5c4a6a'],
  saltiron: ['#dfe8e0', '#83b0b0', '#4a7a8c', '#284664'],
};

export interface Palette2 {
  readonly name: 'day' | 'dusk';
  /** Whether evening lights (lit windows, lamps, the forge's full glow) shine. */
  readonly lightsOn: boolean;
  /** Each material's seven steps as colours. */
  readonly colours: Readonly<Record<Mat, readonly string[]>>;
  /** The same as RGB, indexed by cell (material id * 8 + step); see cells.ts. */
  readonly rgb: Uint8Array;
  /** How each material's shade is cut, by material id (`MARK` in ../print/press.ts). */
  readonly mark: Uint8Array;
}

/** The big plain stuffs, whose shade is cut in strokes; everything else is printed flat. */
const CUT: Partial<Record<Mat, Mark>> = {
  plaster: MARK.hatch,
  limewash: MARK.hatch,
  stone: MARK.hatch,
  grass: MARK.hatch,
  dirt: MARK.hatch,
  sand: MARK.hatch,
  rock: MARK.hatch,
  sea: MARK.ripple,
};

function makePalette(name: Palette2['name']): Palette2 {
  const day = name === 'day';
  const key = day ? KEY : NIGHT_KEY;
  const colours = {} as Record<Mat, readonly string[]>;
  const rgb = new Uint8Array((MATS.length + 1) * 8 * 3);
  const mark = new Uint8Array(MATS.length + 1);
  MATS.forEach((m, i) => {
    const inks = INKS[m] as readonly string[];
    const set =
      day || LIT.includes(m)
        ? inks
        : (NIGHT_INKS[m] ?? inks.map((ink) => overprint(ink, !LAND.has(m))));
    const steps = stepsOf(set, key);
    colours[m] = steps;
    mark[i + 1] = CUT[m] ?? MARK.none;
    steps.forEach((hex, t) => rgb.set(rgbOf(hex), ((i + 1) * 8 + t) * 3));
  });
  return { name, lightsOn: !day, colours, rgb, mark };
}

export const DAY2: Palette2 = makePalette('day');
export const DUSK2: Palette2 = makePalette('dusk');
export const PALETTES2: readonly Palette2[] = [DAY2, DUSK2];

/** The time of day a town is composed for: dusk's shadows are longer. */
export type TimeOfDay = Palette2['name'];
export const paletteFor = (time: TimeOfDay): Palette2 => (time === 'day' ? DAY2 : DUSK2);
