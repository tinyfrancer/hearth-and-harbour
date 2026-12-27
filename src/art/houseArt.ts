/**
 * The house, cut open: its walls, its rooms and everything that can be built
 * in it, each printed in ink by day and by lamplight (`ink/house`), and laid
 * together here with what is shown in it.
 */
import facts from '../ink/house.json';
import { gearArt } from '../ink/hero';
import { INK_DOTS, sheet, tint, type Print } from '../ink/ink';
import { DUSK_DARK, lightColour } from '../ink/hero';
import { INK } from '../ink/marks';
import iconFacts from '../ink/icons.json';
import {
  HOUSE2_H,
  HOUSE2_W,
  ROOMS2,
  SPOT2,
  STAND_AT,
  STAND_PREFIX,
  STARS2,
  STARS2_MOST,
} from './house2/plan';

export * from './house2/plan';

export type TimeOfDay = 'day' | 'dusk';

/** What to draw, in the game's ids. */
export interface HouseScene {
  readonly built: readonly string[];
  /** Item ids by the place they stand in. */
  readonly shown: Readonly<Record<string, string>>;
  /** How many additions each trophy won has, by the dungeon it is from: 0 for the trophy alone. */
  readonly trophies: Readonly<Record<string, number>>;
  /** Stars earned, for the chart. */
  readonly stars: number;
}

/** Each print's place on the whole picture, in dots. */
const AT = facts as unknown as Readonly<Record<string, readonly [number, number, number, number]>>;

/** Everything there is to build, from the back of the house to the front, and what each brings with it. */
const ORDER: readonly (readonly [string, readonly string[]])[] = [
  ['loft', ['loft']],
  ['cabinet', ['cabinet']],
  ['bed', ['bed']],
  ['hide_rug', ['hide_rug']],
  ['armour_stand', ['armour_stand']],
  ['cellar', ['cellar']],
  ['workbench', ['workbench']],
  ['still', ['still']],
  ['hearth', ['fireback', 'hearth']],
  ['star_chart', ['star_chart']],
  ['trophy_wall', ['trophy_wall']],
  ['weapon_rack', ['weapon_rack']],
  ['kitchen', ['kitchen']],
  ['chandelier', ['chandelier']],
  ['rug', ['rug']],
  ['table', ['table']],
];
const TROPHIES: Readonly<Record<string, number>> = {
  tidepool_cave: 0,
  brinebeards_grotto: 1,
  thistlewood_burrow: 2,
};
/**
 * A trophy's prints, back to front: its plaque once gilded, over the plain one; and the trophy, by
 * itself or with what joins it for going back.
 */
const trophyPrints = (id: string, more: number): string[] => {
  const at = TROPHIES[id];
  if (at === undefined) return [];
  return [...(more > 1 ? [`gilt${at}`] : []), `trophy${at}${more > 0 ? '_more' : ''}`];
};
/** The stand's gear, printed 400 dots to the metre, to the house's 44 art pixels. */
const STAND_SIZE = 0.33;

type Ctx = CanvasRenderingContext2D;
/** The house laid together at `k` dots an art pixel, or null until every print of it is in. */
export interface HousePrint {
  readonly needs: readonly Print<unknown>[];
  draw(c: Ctx, k: number): void;
}

const print = (id: string, time: TimeOfDay): Print<ImageBitmap> =>
  sheet(`house/${id}.${time}.webp`);
function put(c: Ctx, id: string, time: TimeOfDay, k: number): void {
  const [x, y, w, h] = AT[id]!;
  const s = k / INK_DOTS;
  const image = print(id, time).now;
  if (image) c.drawImage(image, x * s, y * s, w * s, h * s);
}

/** A wooden stand for armour: a post, a bar for the shoulders and a block for a head. */
function dummy(c: Ctx, k: number): void {
  c.save();
  c.scale(k, k);
  c.lineCap = 'round';
  c.lineJoin = 'round';
  const post = (): void => {
    c.beginPath();
    c.moveTo(0, -4);
    c.lineTo(0, -60);
    c.moveTo(-11, -56);
    c.quadraticCurveTo(0, -60, 11, -56);
    c.moveTo(-6, -33);
    c.lineTo(6, -33);
  };
  for (const [colour, w] of [
    [INK, 6.4],
    ['#a86f40', 4.2],
  ] as const) {
    c.strokeStyle = colour;
    c.lineWidth = w;
    post();
    c.stroke();
  }
  c.beginPath();
  c.ellipse(0, -69, 5.4, 7, 0, 0, 7);
  c.fillStyle = '#c08a55';
  c.strokeStyle = INK;
  c.lineWidth = 2.2;
  c.stroke();
  c.fill();
  c.beginPath();
  c.ellipse(2.4, -68, 2.6, 5.6, 0, 0, 7);
  c.fillStyle = '#8c5930';
  c.fill();
  c.restore();
}

/** Stars earned, pricked on the chart in rows. */
function stars(c: Ctx, k: number, n: number): void {
  c.save();
  c.scale(k, k);
  for (let i = 0; i < Math.min(n, STARS2_MOST); i++) {
    const x = STARS2.x + (i % STARS2.across) * STARS2.step;
    const y = STARS2.y + Math.floor(i / STARS2.across) * STARS2.rowStep;
    c.beginPath();
    for (let j = 0; j < 8; j++) {
      const a = (j * Math.PI) / 4;
      const r = j % 2 ? 0.7 : 2.2;
      c.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
    }
    c.closePath();
    c.fillStyle = '#ffd98a';
    c.fill();
  }
  c.restore();
}

/** What gives light after dark: where, how far, how strongly and in which room, by what brings it. */
const LAMPS: Readonly<
  Record<string, readonly (readonly [number, number, number, number, keyof typeof ROOMS2])[]>
> = {
  hearth: [[302, 254, 170, 1, 'hall']],
  chandelier: [[127, 186, 120, 0.9, 'hall']],
  table: [[181, 238, 60, 0.6, 'hall']],
  workbench: [[150, 318, 120, 0.95, 'cellar']],
  still: [[290, 384, 110, 0.9, 'cellar']],
  loft: [[74, 118, 260, 0.62, 'loft']],
  cellar: [[74, 330, 90, 0.4, 'cellar']],
};

/** The loft's own shape, inside the thatch. */
const UNDER_THE_EAVES = [
  [12, 141],
  [12, 117],
  [92, 36],
  [268, 36],
  [348, 117],
  [348, 141],
] as const;

/** The sky over the roof: a flat wash, with stars in it after dark. */
function sky(c: Ctx, k: number, time: TimeOfDay): void {
  c.save();
  c.scale(k, k);
  c.fillStyle = time === 'day' ? '#a9cfc9' : '#1b2348';
  c.fillRect(0, 0, HOUSE2_W, 200);
  if (time === 'dusk') {
    c.fillStyle = '#ffe2a0';
    for (const [x, y, r] of [
      [14, 18, 0.9],
      [31, 41, 0.6],
      [22, 63, 0.7],
      [44, 12, 0.6],
      [8, 86, 0.6],
      [331, 14, 0.8],
      [349, 44, 0.7],
      [320, 30, 0.6],
      [341, 74, 0.7],
    ] as const) {
      c.beginPath();
      c.arc(x, y, r, 0, 7);
      c.fill();
    }
  }
  c.restore();
}

export function housePrint(scene: HouseScene, time: TimeOfDay): HousePrint {
  const plain = houseIn(scene, 'day');
  if (time === 'day') return plain;
  const dark = houseIn(scene, 'dusk');
  const lamps = scene.built.flatMap((id) => LAMPS[id] ?? []);
  return {
    needs: [...dark.needs, ...plain.needs],
    /** The house in the dark, and over it the house by day, warmed, wherever lamplight falls. */
    draw(c, k) {
      dark.draw(c, k);
      const w = Math.round(HOUSE2_W * k);
      const h = Math.round(HOUSE2_H * k);
      const page = (): Ctx => {
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        return canvas.getContext('2d')!;
      };
      const lit = page();
      lit.imageSmoothingQuality = 'high';
      plain.draw(lit, k);
      lit.globalCompositeOperation = 'multiply';
      lit.fillStyle = 'rgb(255 214 158)';
      lit.fillRect(0, 0, w, h);
      const pools = page();
      for (const [x, y, r, strength, room] of lamps) {
        const { wall, floor } = ROOMS2[room];
        pools.save();
        pools.beginPath();
        if (room === 'loft') for (const [px, py] of UNDER_THE_EAVES) pools.lineTo(px * k, py * k);
        else pools.rect(wall.x * k, wall.y * k, wall.w * k, (floor[1] - wall.y) * k);
        pools.clip();
        const g = pools.createRadialGradient(x * k, y * k, 0, x * k, y * k, r * k);
        // In steps, as light is inked everywhere else: bright, a softer ring, then the dark.
        for (const [at, a] of [
          [0, 1],
          [0.42, 0.95],
          [0.5, 0.66],
          [0.72, 0.56],
          [0.8, 0.26],
          [1, 0],
        ] as const)
          g.addColorStop(at, `rgb(0 0 0 / ${a * strength})`);
        pools.fillStyle = g;
        pools.fillRect(0, 0, w, h);
        pools.restore();
      }
      lit.globalCompositeOperation = 'destination-in';
      lit.drawImage(pools.canvas, 0, 0);
      c.drawImage(lit.canvas, 0, 0);
      lit.canvas.width = pools.canvas.width = 0;
    },
  };
}

function houseIn(scene: HouseScene, time: TimeOfDay): HousePrint {
  const built = new Set(scene.built);
  const loft = built.has('loft');
  const cellar = built.has('cellar');
  const parts: string[] = ['shell'];
  for (const [id, prints] of ORDER) if (built.has(id)) parts.push(...prints);
  if (!loft) parts.push('loft_shut');
  if (!cellar) parts.push('cellar_shut');
  if (loft) parts.push('ladder_loft');
  if (cellar) parts.push('ladder_cellar');
  const trophies = built.has('trophy_wall')
    ? Object.entries(scene.trophies).flatMap(([id, more]) => trophyPrints(id, more))
    : [];
  const onStand = Object.entries(scene.shown)
    .filter(([spot]) => spot.startsWith(STAND_PREFIX))
    .map(([, item]) => item);
  const stand = built.has('armour_stand') && loft ? gearArt(onStand, STAND_SIZE) : null;
  const shelf = Object.entries(SPOT2).flatMap(([id, spot]) => {
    const item = scene.shown[id];
    if (!item || !built.has(id.split('.')[0]!)) return [];
    const at = iconFacts.names.indexOf(`item-${item}`);
    return at < 0 ? [] : [{ at, x: spot.x, y: spot.y }];
  });
  const icons = sheet('icons.webp');
  return {
    needs: [
      ...[...parts, ...trophies].map((p) => print(p, time)),
      ...(stand?.needs ?? []),
      ...(shelf.length ? [icons] : []),
    ],
    draw(c, k) {
      /** Gear and finds are printed by day only: in the dark they are drawn apart, and dimmed. */
      const shown = (draw: (on: Ctx) => void): void => {
        if (time === 'day') {
          draw(c);
          return;
        }
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(HOUSE2_W * k);
        canvas.height = Math.round(HOUSE2_H * k);
        const on = canvas.getContext('2d')!;
        on.imageSmoothingQuality = 'high';
        draw(on);
        tint(on, lightColour({ dark: DUSK_DARK, lamp: 0 }));
        c.drawImage(canvas, 0, 0);
        canvas.width = 0;
      };
      sky(c, k, time);
      for (const p of parts) {
        put(c, p, time, k);
        if (p === 'star_chart') stars(c, k, scene.stars);
        if (p === 'trophy_wall') for (const t of trophies) put(c, t, time, k);
        if (p === 'armour_stand' && stand)
          shown((on) => {
            on.save();
            on.translate(STAND_AT.x * k, STAND_AT.y * k);
            dummy(on, k);
            stand.draw(on, k, time);
            on.restore();
          });
      }
      const { cell, cols } = iconFacts;
      const side = 24 * k;
      shown((on) => {
        for (const { at, x, y } of shelf)
          on.drawImage(
            icons.now!,
            (at % cols) * cell,
            Math.floor(at / cols) * cell,
            cell,
            cell,
            x * k - side / 2,
            y * k - side / 2,
            side,
            side,
          );
      });
    },
  };
}

/** One frame of the fire in the hearth, laid where it burns. */
export function drawFire(c: Ctx, frame: number, time: TimeOfDay, k: number): void {
  put(c, `fire${((Math.floor(frame) % 4) + 4) % 4}`, time, k);
}
export const firePrints = (time: TimeOfDay): Print<unknown>[] =>
  [0, 1, 2, 3].map((f) => print(`fire${f}`, time));
