/**
 * What a scene is handed to draw: a picture of a size, with its lights. The
 * drawing itself is a print (`src/ink/ink.ts`, `asInk`).
 */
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

/** A drawing's size, in art pixels, and the lights in it. */
export interface Picture {
  readonly grid: { readonly w: number; readonly h: number };
  readonly glows: readonly Glow[];
}

/** Whether a glow is lit in this palette. */
export function shines(glow: Glow, palette: { readonly lightsOn: boolean }): boolean {
  return glow.byDay ? !palette.lightsOn : glow.always === true || palette.lightsOn;
}
