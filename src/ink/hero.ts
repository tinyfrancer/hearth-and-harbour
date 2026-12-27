/*
 * The hero in ink: everything they can be or wear is printed alone, in every
 * way they stand, with how near each dot is beside it. A dress is those
 * prints laid together, the nearest dot winning, so any gear goes with any
 * other with nothing drawn for the pair.
 */
import items from './hero-items.json';
import { data, INK_DOTS, ready, scratch, sheet, whenIn, type InkArt, type Print } from './ink';

export interface HeroLook {
  readonly skin?: string;
  readonly hair?: string;
  readonly hairColour?: string;
  readonly beard?: string;
}

/** The sets of poses, as printed. */
export const POSE = {
  idle: 0,
  walk: 1,
  strike: 2,
  shoot: 3,
  menuIdle: 4,
  menuStrike: 5,
  menuShoot: 6,
  woodcutting: 7,
  fishing: 8,
  mining: 9,
  foraging: 10,
  cooking: 11,
  smithing: 12,
  crafting: 13,
  fletching: 14,
  alchemy: 15,
  thieving: 16,
  dungeon: 17,
  bust: 20,
  full: 21,
} as const;
export type PoseSet = keyof typeof POSE;
/** Which way they face, as printed: toward us, to the right, away, and turned a little for a menu. */
export type Way = 0 | 2 | 4 | 9;

type Row = readonly [number, number, number, number, number, number, number, number, number];
type Item = readonly [string, string];
const ITEMS = items as unknown as Readonly<Record<string, Item>>;

const SKINS = ['fair', 'pale', 'golden', 'brown', 'deep'];
const HAIRS = [
  'short',
  'long',
  'braid',
  'shaggy',
  'bald',
  'ponytail',
  'topknot',
  'curly',
  'mohawk',
  'bob',
  'twin_braids',
];
const COLOURS = ['brown', 'black', 'chestnut', 'auburn', 'blonde', 'grey'];
const BEARDS = [
  'stubble',
  'moustache',
  'short_beard',
  'full_beard',
  'braided_beard',
  'mutton_chops',
];
/** Head gear no hair shows beneath. */
const COVERS = new Set(['head-helm', 'head-hood', 'head-cowl']);
/** How far each kind of thing is brought forward, so cloth sits on skin and a hat on hair. */
const NEARER: Readonly<Record<string, number>> = {
  skin: 0,
  legs: -3,
  body: 0.5,
  neck: 1.5,
  hair: 1,
  under: 1,
  beard: 1.6,
  wrist: 1,
  head: 3,
  cloak: 1,
  off: 1,
  arm: 0.6,
  tools: 0.6,
};

const slotOf = (geo: string): string => geo.split('-')[0]!;
const known = (list: readonly string[], id: string | undefined, or: string): string =>
  id && list.includes(id) ? id : or;

export const isBow = (item: string): boolean => /bow/.test(item) && item !== 'bowstring';

/** What to lay together for a look and the items worn, each a print and its colour. */
export function layersOf(look: HeroLook, worn: readonly string[], working = false): Item[] {
  const by = new Map<string, Item>();
  for (const id of worn) {
    const it = /arrows$/.test(id)
      ? (['off-quiver', /barbed|broadhead/.test(id) ? 'barbed' : 'plain'] as const)
      : Object.hasOwn(ITEMS, id)
        ? ITEMS[id]!
        : null;
    if (!it) continue;
    const slot = slotOf(it[0]);
    if (working && slot === 'arm') continue;
    // Arrows and something in the other hand: the hand shows.
    const key = it[0] === 'off-quiver' ? 'quiver' : slot;
    if (!by.has(key)) by.set(key, it);
  }
  if (working) by.delete('off');
  const out: Item[] = [['skin', known(SKINS, look.skin, 'fair')]];
  out.push(
    by.get('body') ?? ['body-tunic', 'everyday'],
    by.get('legs') ?? ['legs-plain', 'everyday'],
  );
  const head = by.get('head');
  const hair = known(HAIRS, look.hair, 'short');
  const colour = known(COLOURS, look.hairColour, 'brown');
  if (!head) out.push([`hair-${hair}`, colour]);
  else {
    out.push(head);
    if (!COVERS.has(head[0]) && hair !== 'bald' && hair !== 'mohawk')
      out.push([`under-${hair}`, colour]);
  }
  if (look.beard && BEARDS.includes(look.beard) && head?.[0] !== 'head-helm')
    out.push([`beard-${look.beard}`, colour]);
  for (const k of ['cloak', 'neck', 'wrist', 'off', 'quiver', 'arm']) {
    const it = by.get(k);
    if (it) out.push(it);
  }
  if (working) out.push(['tools', 'tools']);
  return out;
}

const colours = (l: Item): string => `hero/${l[0]}.${l[1]}.webp`;
const depths = (l: Item): string => `hero/${l[0]}.d.webp`;
const rowsOf = new Map<string, ReadonlyMap<string, Row>>();
function rows(geo: string): ReadonlyMap<string, Row> | null {
  const kept = rowsOf.get(geo);
  if (kept) return kept;
  const d = data<Row[]>(`hero/${geo}.json`).now;
  if (!d) return null;
  const m = new Map(d.map((r) => [`${r[0]} ${r[1]} ${r[2]}`, r]));
  rowsOf.set(geo, m);
  return m;
}

export const needsOf = (layers: readonly Item[]): Print<unknown>[] => [
  sheet('hero/shade.webp'),
  data('hero/shade.json'),
  ...layers.flatMap((l) => [sheet(colours(l)), sheet(depths(l)), data(`hero/${l[0]}.json`)]),
];

/** A pose laid together: its dots, and where the middle of the soles is on it. */
export interface Laid {
  readonly canvas: HTMLCanvasElement;
  readonly ax: number;
  readonly ay: number;
}

const KEPT = 160;
const laid = new Map<string, Laid | null>();

const reading: { c: CanvasRenderingContext2D | null } = { c: null };
/** The dots of part of a print. */
function dots(image: ImageBitmap, x: number, y: number, w: number, h: number): Uint8ClampedArray {
  if (!reading.c)
    reading.c = document.createElement('canvas').getContext('2d', { willReadFrequently: true })!;
  const c = reading.c;
  if (c.canvas.width < w || c.canvas.height < h) {
    c.canvas.width = Math.max(c.canvas.width, w);
    c.canvas.height = Math.max(c.canvas.height, h);
  }
  c.clearRect(0, 0, w, h);
  c.drawImage(image, x, y, w, h, 0, 0, w, h);
  return c.getImageData(0, 0, w, h).data;
}

/** Lays a dress together in one pose. Null where nothing of it is printed. Kept, the last few score. */
export function lay(layers: readonly Item[], set: number, way: number, frame: number): Laid | null {
  const key = `${set} ${way} ${frame} ${layers.map((l) => l.join('.')).join(' ')}`;
  const was = laid.get(key);
  if (was !== undefined) {
    laid.delete(key);
    laid.set(key, was);
    return was;
  }
  const parts = layers.flatMap((l) => {
    const r = rows(l[0])?.get(`${set} ${way} ${frame}`);
    const image = sheet(colours(l)).now;
    const near = sheet(depths(l)).now;
    return r && image && near ? [{ r, image, near, by: NEARER[slotOf(l[0])] ?? 0 }] : [];
  });
  let made: Laid | null = null;
  if (parts.length > 0) {
    let left = 0;
    let up = 0;
    let right = 0;
    let down = 0;
    for (const { r } of parts) {
      left = Math.max(left, r[7]);
      up = Math.max(up, r[8]);
      right = Math.max(right, r[5] - r[7]);
      down = Math.max(down, r[6] - r[8]);
    }
    const W = left + right;
    const H = up + down;
    const n = parts.length;
    const col: Uint8ClampedArray[] = [];
    const dep: Uint8ClampedArray[] = [];
    for (const { r, image, near } of parts) {
      col.push(dots(image, r[3], r[4], r[5], r[6]));
      dep.push(dots(near, r[3] >> 1, r[4] >> 1, (r[5] + 1) >> 1, (r[6] + 1) >> 1));
    }
    const out = new ImageData(W, H);
    const px = out.data;
    const zs = new Float32Array(n);
    const at = new Int32Array(n);
    const of = new Int32Array(n);
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++) {
        let k = 0;
        for (let i = 0; i < n; i++) {
          const { r, by } = parts[i]!;
          const u = x - left + r[7];
          const v = y - up + r[8];
          if (u < 0 || v < 0 || u >= r[5] || v >= r[6]) continue;
          const j = (v * r[5] + u) * 4;
          if (col[i]![j + 3]! <= 6) continue;
          const z = dep[i]![((v >> 1) * ((r[5] + 1) >> 1) + (u >> 1)) * 4]! + by;
          // Farthest first.
          let p = k++;
          while (p > 0 && zs[p - 1]! > z) {
            zs[p] = zs[p - 1]!;
            at[p] = at[p - 1]!;
            of[p] = of[p - 1]!;
            p--;
          }
          zs[p] = z;
          at[p] = j;
          of[p] = i;
        }
        if (!k) continue;
        let R = 0;
        let G = 0;
        let B = 0;
        let A = 0;
        for (let p = 0; p < k; p++) {
          const c = col[of[p]!]!;
          const j = at[p]!;
          const a = c[j + 3]! / 255;
          R = c[j]! * a + R * (1 - a);
          G = c[j + 1]! * a + G * (1 - a);
          B = c[j + 2]! * a + B * (1 - a);
          A = a + A * (1 - a);
        }
        const o = (y * W + x) * 4;
        px[o] = R / A;
        px[o + 1] = G / A;
        px[o + 2] = B / A;
        px[o + 3] = A * 255;
      }
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    canvas.getContext('2d')!.putImageData(out, 0, 0);
    made = { canvas, ax: left, ay: up };
  }
  laid.set(key, made);
  if (laid.size > KEPT) {
    const oldest = laid.keys().next().value!;
    const gone = laid.get(oldest);
    if (gone) gone.canvas.width = gone.canvas.height = 0;
    laid.delete(oldest);
  }
  return made;
}

/** Lays the shadow under them on the ground for a pose, their soles at (x, y) in the canvas's dots. */
export function layShade(
  ctx: CanvasRenderingContext2D,
  set: number,
  way: number,
  frame: number,
  x: number,
  y: number,
  k: number,
): void {
  const r = rows('shade')?.get(`${set} ${way} ${frame}`);
  const image = sheet('hero/shade.webp').now;
  if (!r || !image) return;
  const s = k / INK_DOTS;
  ctx.drawImage(image, r[3], r[4], r[5], r[6], x - r[7] * s, y - r[8] * s, r[5] * s, r[6] * s);
}

/** What the light does to a figure: nothing by day; at dusk cool, or warm by a lamp. */
export interface LightOn {
  /** 0 in the dusk, 1 right by a lamp. */
  readonly lamp: number;
  /** The colour of the dark, multiplied. */
  readonly dark: readonly [number, number, number];
}
export const DUSK_DARK = [0.5, 0.58, 0.86] as const;
const LAMP = [1, 0.88, 0.68] as const;
export const lightColour = (l: LightOn): string => {
  const c = l.dark.map((d, i) => Math.round(255 * (d + (LAMP[i]! - d) * l.lamp)));
  return `rgb(${c.join(' ')})`;
};

/**
 * The hero as a picture on a canvas of the caller's size, their soles' middle at
 * (`ax`, `ay`) art pixels. Facing left they are the mirror of facing right.
 */
export function heroArt(
  look: HeroLook,
  worn: readonly string[],
  set: PoseSet,
  way: Way,
  frame: number,
  o: {
    readonly ax: number;
    readonly ay: number;
    readonly left?: boolean;
    readonly shade?: boolean;
    readonly size?: number;
  },
): InkArt {
  const n = POSE[set];
  const layers = layersOf(look, worn, n >= 7 && n <= 17);
  return {
    needs: needsOf(layers),
    draw(ctx, k) {
      const l = lay(layers, n, way, frame);
      const s = (k / INK_DOTS) * (o.size ?? 1);
      ctx.save();
      ctx.translate(o.ax * k, o.ay * k);
      if (o.left) ctx.scale(-1, 1);
      if (o.shade !== false) layShade(ctx, n, way, frame, 0, 0, k * (o.size ?? 1));
      if (l) ctx.drawImage(l.canvas, -l.ax * s, -l.ay * s, l.canvas.width * s, l.canvas.height * s);
      ctx.restore();
    },
  };
}

/** Gear on nobody, as it hangs on a stand: standing square to us, the middle of the soles at the origin. */
export function gearArt(worn: readonly string[], size: number): InkArt {
  const layers = worn.flatMap((id) =>
    Object.hasOwn(ITEMS, id) && !/arrows$/.test(id) ? [ITEMS[id]!] : [],
  );
  return {
    needs: needsOf(layers),
    draw(ctx, k) {
      const l = layers.length ? lay(layers, POSE.full, 9, 0) : null;
      const s = (k / INK_DOTS) * size;
      if (l) ctx.drawImage(l.canvas, -l.ax * s, -l.ay * s, l.canvas.width * s, l.canvas.height * s);
    },
  };
}

/** Fetches a dress ahead of need. */
export function warmHero(look: HeroLook, worn: readonly string[]): Promise<void> {
  const needs = needsOf(layersOf(look, worn));
  return ready(needs)
    ? Promise.resolve()
    : new Promise((done) => {
        whenIn(needs, () => done());
        setTimeout(done, 8000);
      });
}

export { scratch };
