/**
 * Prints an icon-scale picture: palette steps become labels and the press
 * (print/press.ts) lays their ink at `detail` dots an art pixel, then its
 * lights are shed over it. Pure, so it can be tested without a canvas;
 * `canvas.ts` only copies the result onto one.
 */
import type { Grid } from './grid';
import { GLOW_RGB, SHADES, rgbOf, type Palette, type Shade } from './palette';
import { shed } from './print/light';
import { KEY_LABEL, press, type Inks, type Pull } from './print/press';

/**
 * A warm light: (x, y) and radius in art pixels, strength the opacity at its
 * centre. Most only shine when the palette has its lights on (dusk); a fire
 * that is always burning shines by day too.
 */
export interface Glow {
  readonly x: number;
  readonly y: number;
  readonly radius: number;
  readonly strength: number;
  readonly always?: boolean;
  /**
   * Shines only by daylight, when the lights are off: a forge's daytime
   * glow, which its larger evening glow replaces at dusk.
   */
  readonly byDay?: boolean;
  /** Its colour (B16), for a light that is not a flame: daylight in a sea cave. A lamp's if left out. */
  readonly rgb?: readonly [number, number, number];
}

/** A drawing and the lights in it. */
export interface Picture {
  readonly grid: Grid;
  readonly glows: readonly Glow[];
}

export interface RgbaImage {
  readonly width: number;
  readonly height: number;
  /** Row by row, four bytes per pixel, as ImageData wants it. */
  readonly data: Uint8ClampedArray;
}

export function picture(g: Grid, glows: readonly Glow[] = []): Picture {
  return { grid: g, glows };
}

/** Whether a glow is lit in this palette. */
export function shines(glow: Glow, palette: Pick<Palette, 'lightsOn'>): boolean {
  return glow.byDay ? !palette.lightsOn : glow.always === true || palette.lightsOn;
}

/** Sheds every light that shines in this palette over a pull. */
export function shedOn(
  pull: Pull,
  detail: number,
  glows: readonly Glow[],
  palette: Pick<Palette, 'lightsOn'>,
  halo = true,
): void {
  for (const g of glows)
    if (shines(g, palette))
      shed(
        pull,
        detail,
        { x: g.x, y: g.y, radius: g.radius, strength: g.strength, rgb: g.rgb ?? GLOW_RGB },
        halo,
      );
}

/** Every step's label: the outline's ink is the key line's, the rest count from 2. */
const LABEL = Object.fromEntries(
  SHADES.map((shade, i) => [shade, shade === 'ink1' ? KEY_LABEL : i + 2]),
) as Record<Shade, number>;

const sets = new WeakMap<Palette, Inks>();
function inksOf(palette: Palette): Inks {
  let inks = sets.get(palette);
  if (!inks) {
    const rgb = new Uint8Array((SHADES.length + 2) * 3);
    for (const shade of SHADES) rgb.set(rgbOf(palette.colours[shade]), LABEL[shade] * 3);
    inks = { rgb, stroke: rgb, mark: new Uint8Array(SHADES.length + 2) };
    sets.set(palette, inks);
  }
  return inks;
}

/** The picture printed at `detail` dots an art pixel, a whole number; light past its edge unless `halo` is off. */
export function rasterize(pic: Picture, palette: Palette, detail = 1, halo = true): RgbaImage {
  const { w, h, d } = pic.grid;
  const plate = Uint16Array.from(d, (shade) => (shade ? LABEL[shade] : 0));
  const pull = press({ w, h, d: plate }, inksOf(palette), detail);
  shedOn(pull, detail, pic.glows, palette, halo);
  return pull;
}
