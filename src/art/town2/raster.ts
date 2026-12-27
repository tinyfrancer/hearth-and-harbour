/**
 * Dots an art pixel in everything a scene keeps on a canvas: as many as the
 * prints have (`INK_DOTS`), so a print is copied dot for dot.
 */
export const DETAIL = 3;

/** How wide and tall a picture `DETAIL` dots an art pixel is, in art pixels. */
export const artW = (image: { readonly width: number }): number => image.width / DETAIL;
export const artH = (image: { readonly height: number }): number => image.height / DETAIL;
