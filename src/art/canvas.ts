/**
 * How large an art pixel is on a screen: whole device pixels, never a fraction,
 * and canvases whose size is whole in CSS pixels too.
 */

/** The width of one phone screen, portrait, in art pixels. */
export const SCREEN_ART_WIDTH = 270;

/**
 * Device pixels per art pixel when `artWidth` art pixels must fit across
 * `cssWidth` CSS pixels: the largest whole number that fits, never a fraction,
 * and never less than one. A 390-pixel-wide phone at 3x gives 4 for a screen.
 */
export function wholeScale(cssWidth: number, dpr: number, artWidth = SCREEN_ART_WIDTH): number {
  // The small allowance stops 3 * 90 / 270 landing a hair under 1.
  return Math.max(1, Math.floor((cssWidth * dpr) / artWidth + 1e-9));
}

/** The scale the game itself draws at on this screen: a 270-pixel-wide world across the app. */
export function gameScale(cssWidth: number, dpr: number): number {
  return wholeScale(cssWidth, dpr);
}

/**
 * The smallest whole number of CSS pixels that is also a whole number of
 * device pixels: 1 at 2x or 3x, 2 at 1.5x, 8 at 2.625x (21 device pixels).
 */
export function cssStep(dpr: number): number {
  for (let q = 1; q <= 64; q++) if (Math.abs(q * dpr - Math.round(q * dpr)) < 1e-6) return q;
  return 1;
}

/**
 * How many device pixels a canvas spans for `artPixels` at `scale`. Browsers
 * lay out in fractions of a CSS pixel (Chrome in 64ths), so a canvas whose
 * CSS size is not whole, like 464 device pixels at 3x (154.67px), gets
 * stretched a hair and resampled, and its pixels blur. So the canvas is
 * padded with empty space on the right and bottom up to the next size that
 * is whole in both: under one CSS pixel on most phones.
 */
export function deviceSize(artPixels: number, scale: number, dpr: number): number {
  const exact = artPixels * scale;
  const step = Math.round(cssStep(dpr) * dpr);
  return Math.ceil(exact / step) * step;
}
