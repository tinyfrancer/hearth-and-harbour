/*
 * A canvas that only counts the art pixels filled through it, by colour: a
 * pixel is filled when its middle is inside the shape. Enough of a 2D context
 * for the fight's marks (`src/scene/inkShapes.ts`): rectangles, and paths of
 * lines and arcs, clipped or not. Strokes, text and pictures are let go by.
 */
type Line = [number, number][];
type Inside = (x: number, y: number) => boolean;

/** Whether a point is inside closed outlines, by how many times they wind round it (canvas's own rule). */
const within =
  (lines: readonly Line[]): Inside =>
  (x, y) => {
    let wind = 0;
    for (const line of lines)
      for (let i = 0; i < line.length; i++) {
        const [ax, ay] = line[i]!;
        const [bx, by] = line[(i + 1) % line.length]!;
        if (ay <= y === by <= y) continue;
        if (((bx - ax) * (y - ay)) / (by - ay) + ax > x) wind += by > ay ? 1 : -1;
      }
    return wind !== 0;
  };

/** A canvas that lets everything go by: for drawing every frame of a run, where nothing is counted. */
export const blank = (): CanvasRenderingContext2D =>
  new Proxy(
    {},
    {
      get: (_t, k) => (k === 'measureText' ? () => ({ width: 10 }) : () => {}),
      set: () => true,
    },
  ) as unknown as CanvasRenderingContext2D;

export function counting(): {
  ctx: CanvasRenderingContext2D;
  filled: Map<string, Set<string>>;
} {
  const filled = new Map<string, Set<string>>();
  let colour = '';
  let lines: Line[] = [];
  let clip: Inside | null = null;
  const saved: { colour: string; clip: Inside | null }[] = [];

  const point = (x: number, y: number): void => {
    const last = lines.at(-1);
    if (last) last.push([x, y]);
    else lines.push([[x, y]]);
  };
  const ellipse = (
    cx: number,
    cy: number,
    rx: number,
    ry: number,
    _turn: number,
    from: number,
    to: number,
    back = false,
  ): void => {
    let sweep = to - from;
    if (back) sweep = sweep >= 2 * Math.PI || sweep <= -2 * Math.PI ? -2 * Math.PI : sweep;
    if (back && sweep > 0) sweep -= 2 * Math.PI;
    if (!back && sweep < 0) sweep += 2 * Math.PI;
    for (let i = 0; i <= 96; i++) {
      const a = from + (sweep * i) / 96;
      point(cx + rx * Math.cos(a), cy + ry * Math.sin(a));
    }
  };
  const lay = (inside: Inside, x0: number, y0: number, x1: number, y1: number): void => {
    const set = filled.get(colour) ?? new Set<string>();
    for (let y = Math.floor(y0); y < y1; y++)
      for (let x = Math.floor(x0); x < x1; x++)
        if (inside(x + 0.5, y + 0.5) && (!clip || clip(x + 0.5, y + 0.5))) set.add(`${x} ${y}`);
    filled.set(colour, set);
  };

  const draws: Record<string, (...a: never[]) => unknown> = {
    save: () => saved.push({ colour, clip }),
    restore: () => {
      const s = saved.pop();
      if (s) ({ colour, clip } = s);
    },
    beginPath: () => (lines = []),
    moveTo: (x: number, y: number) => lines.push([[x, y]]),
    lineTo: point,
    // Its corner's rounding is under a pixel or two: near enough square for counting.
    arcTo: (x: number, y: number) => point(x, y),
    ellipse,
    arc: (cx: number, cy: number, r: number, from: number, to: number, back?: boolean) =>
      ellipse(cx, cy, r, r, 0, from, to, back),
    rect: (x: number, y: number, w: number, h: number) =>
      lines.push([
        [x, y],
        [x + w, y],
        [x + w, y + h],
        [x, y + h],
      ]),
    clip: () => {
      const inside = within(lines);
      const was = clip;
      clip = was ? (x, y) => was(x, y) && inside(x, y) : inside;
    },
    fill: () => {
      const all = lines.flat();
      if (!all.length) return;
      const xs = all.map((p) => p[0]);
      const ys = all.map((p) => p[1]);
      lay(within(lines), Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys));
    },
    fillRect: (x: number, y: number, w: number, h: number) =>
      lay((px, py) => px > x && px < x + w && py > y && py < y + h, x, y, x + w, y + h),
    measureText: () => ({ width: 10 }),
  };
  const ctx = new Proxy(
    {},
    {
      get: (_t, k) => draws[String(k)] ?? (() => {}),
      set(_t, k, v) {
        if (k === 'fillStyle') colour = String(v);
        return true;
      },
    },
  ) as unknown as CanvasRenderingContext2D;
  return { ctx, filled };
}
