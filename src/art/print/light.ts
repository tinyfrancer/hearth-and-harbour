/**
 * Lamplight on a print: not a soft gradient, which ink cannot do, but three
 * flat rings of warm ink, each laid over the last, their edges a little uneven
 * as a hand would cut them.
 */
import type { Pull } from './press';

/** A light on a sheet, in cells; its colour as three bytes. */
export interface Lamp {
  readonly x: number;
  readonly y: number;
  readonly radius: number;
  /** How much warm ink its brightest ring lays, 0 to 1. */
  readonly strength: number;
  readonly rgb: readonly [number, number, number];
}

/** As bright as light can make a dot: the paper, a breath warmer than white. */
const WHITEST = [255, 247, 226] as const;

/** Where each ring ends, from the light out, and how much of its ink it holds. */
const RINGS = [
  [0.36, 0.78],
  [0.66, 0.46],
  [0.94, 0.2],
] as const;

/** How much light falls `d` (0 the light, 1 its reach) away, at `angle`; `soft` is one dot, as a share of the reach. */
export function ringAt(d: number, angle: number, soft: number): number {
  const w = d * (1 + 0.022 * Math.sin(angle * 7 + 1) + 0.014 * Math.sin(angle * 17));
  let sum = 0;
  for (let i = 0; i < RINGS.length; i++) {
    const [edge, ink] = RINGS[i]!;
    const past = RINGS[i + 1]?.[1] ?? 0;
    const in01 = Math.min(1, Math.max(0, (edge - w) / soft + 0.5));
    sum += (ink - past) * in01;
  }
  return sum;
}

/**
 * Sheds a lamp's light over a pull made at `detail` dots a cell. With `halo`
 * off, bare paper stays bare: a standing thing's sprite is lit, and the ground
 * behind it, lit already, is not lit twice.
 */
export function shed(pull: Pull, detail: number, lamp: Lamp, halo = true): void {
  const { width, height, data } = pull;
  const cx = lamp.x * detail;
  const cy = lamp.y * detail;
  const r = lamp.radius * detail;
  const x0 = Math.max(0, Math.floor(cx - r));
  const x1 = Math.min(width - 1, Math.ceil(cx + r));
  const y0 = Math.max(0, Math.floor(cy - r));
  const y1 = Math.min(height - 1, Math.ceil(cy + r));
  const soft = Math.max(1 / r, 0.012);
  for (let y = y0; y <= y1; y++)
    for (let x = x0; x <= x1; x++) {
      const i = (y * width + x) * 4;
      const a = (data[i + 3] as number) / 255;
      if (!a && !halo) continue;
      const dx = x + 0.5 - cx;
      const dy = y + 0.5 - cy;
      const d = Math.sqrt(dx * dx + dy * dy) / r;
      if (d >= 1) continue;
      const ink = lamp.strength * ringAt(d, Math.atan2(dy, dx), soft);
      if (ink <= 0) continue;
      const outA = halo ? Math.min(1, a + ink * (1 - a)) : a;
      for (let c = 0; c < 3; c++) {
        // Light lifts the dark and leaves the bright alone: nothing on a print is whiter than its paper.
        const was = (data[i + c] as number) * a;
        const lit = was + (lamp.rgb[c] as number) * ink * Math.max(0, 1 - (was / WHITEST[c]!) ** 2);
        data[i + c] = halo ? lit / outA : Math.min(255, lit / a);
      }
      data[i + 3] = outA * 255;
    }
}

/** A lamp's light alone, on a bare sheet `w` by `h` cells: laid over ground already printed, to add to it. */
export function lightAlone(w: number, h: number, detail: number, lamp: Lamp): Pull {
  const pull = {
    width: w * detail,
    height: h * detail,
    data: new Uint8ClampedArray(w * h * detail * detail * 4),
  };
  shed(pull, detail, lamp);
  return pull;
}
