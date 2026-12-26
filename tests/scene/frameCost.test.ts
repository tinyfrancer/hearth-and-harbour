/*
 * What a frame of a dark room costs (wave 20): the dark is worked out once
 * per look of the room, with its ground (`DarkLayers`), and a frame only
 * looks things up in it; the overlay's words are drawn on small canvases
 * over their own patches, not one canvas the width of the room; what a
 * lantern lit or put out does not reach is not painted again.
 */
import { describe, expect, it } from 'vitest';
import { DETAIL, rasterize2 } from '../../src/art/town2/raster';
import { burrowLevel2 } from '../../src/art/dungeonArt2';
import { dimDungeon } from '../../src/scene/dungeons';
import { DARKER_LIGHT } from '../../src/scene/modifiers';
import { castIn } from '../../src/scene/fightArt';
import {
  HERO_POOL,
  IN_THE_DARK,
  NIGHT_RGB,
  OwnLight,
  groundPixels,
  groundWithDoors,
  heroLightPixels,
  nightRule,
  BURROW_NIGHT,
  SHIFTED,
  lampMask,
  lightsOf,
  litRoom,
  poolsNear,
  shadeAt,
  shadeIn,
  steadyGlows,
  themeOf,
} from '../../src/scene/grottoArt';
import { fitOverlay, overlayClusters } from '../../src/scene/stage';
import { BURROW_DUNGEON } from './burrowBot';
import { GROTTO_DUNGEON } from './grottoBot';

const T = 24;

describe('the overlay, cut into patches', () => {
  it('keeps boxes far apart on canvases of their own, and close ones on one', () => {
    const bar = (x: number, y: number) => ({ x, y, w: 92, h: 52 });
    // Two bars at either end of a room: two patches, not one the width of the room.
    expect(overlayClusters([bar(10, 40), bar(700, 60)])).toHaveLength(2);
    // Two bars side by side: one.
    expect(overlayClusters([bar(10, 40), bar(60, 50)])).toHaveLength(1);
    // Never more than four, however many there are, and every box inside one.
    const many = Array.from({ length: 9 }, (_, i) => bar(i * 110, (i % 3) * 90));
    const cut = overlayClusters(many);
    expect(cut.length).toBeLessThanOrEqual(4);
    for (const b of many)
      expect(
        cut.some(
          (c) => b.x >= c.x && b.y >= c.y && b.x + b.w <= c.x + c.w && b.y + b.h <= c.y + c.h,
        ),
      ).toBe(true);
    // Far less to copy each frame than one box round them all.
    const area = (bs: readonly { w: number; h: number }[]) => bs.reduce((n, b) => n + b.w * b.h, 0);
    expect(area(overlayClusters([bar(10, 40), bar(700, 160)]))).toBeLessThan((782 * 172) / 3);
  });
});

describe('an overlay canvas, sized to its patch', () => {
  it('shows a device pixel each from the first, whatever size the page made it', () => {
    for (const [w, h] of [
      [100, 60],
      [200, 90],
      [300, 150],
      [640, 200],
    ] as const) {
      const c = document.createElement('canvas');
      fitOverlay(c, { w, h }, 3);
      expect(c.width).toBeGreaterThanOrEqual(w);
      expect(c.height).toBeGreaterThanOrEqual(h);
      expect(parseFloat(c.style.width)).toBeCloseTo(c.width / 3, 3);
      expect(parseFloat(c.style.height)).toBeCloseTo(c.height / 3, 3);
      // A little smaller keeps what it has.
      const had = c.width;
      fitOverlay(c, { w: w - 10, h }, 3);
      expect(c.width).toBe(had);
    }
  });
});

describe('a dark room’s layers, worked out with its ground', () => {
  const room = litRoom(BURROW_DUNGEON.rooms.hollow!, lampMask([true, true, false]));
  const painted = groundPixels(room, 0, false);
  const dark = painted.dark!;
  const lights = lightsOf(room);

  it('has every pixel’s level, the ground lit, and the ground painted by its level (lane B’s night ramp)', () => {
    expect(dark.w).toBe(painted.cells.w);
    expect(nightRule(room)).toBe(BURROW_NIGHT);
    const { cells } = groundWithDoors(room, 0, false);
    const steady = steadyGlows(room);
    const plain = rasterize2({ grid: cells, glows: steady }, themeOf(room).palette, DETAIL);
    // Print by print, not `toEqual`: a room is a few million numbers.
    expect(Buffer.compare(Buffer.from(dark.lit), Buffer.from(plain.data))).toBe(0);
    let seen = 0;
    let darker = 0;
    for (let y = 0; y < dark.h; y += 7)
      for (let x = 0; x < dark.w; x += 5) {
        const i = y * dark.w + x;
        const level = burrowLevel2(lights, x, y);
        expect(dark.shade[i]).toBe(level);
        // The middle of the cell, at the detail it is printed.
        const dot = (y * DETAIL * dark.w * DETAIL + x * DETAIL) * 4;
        if (level >= 2 && painted.data[dot]! < dark.lit[dot]!) darker += 1;
        if (level >= 2) seen += 1;
      }
    expect(seen).toBeGreaterThan(500);
    expect(darker / seen).toBeGreaterThan(0.9);
  }, 60_000);

  it('keeps the grotto’s darker day as it was: colours taken toward the night by two bands', () => {
    const grotto = dimDungeon(GROTTO_DUNGEON, DARKER_LIGHT).rooms.pools!;
    expect(nightRule(grotto)).toBe(SHIFTED);
    const out = groundPixels(grotto, 0, false);
    const layers = out.dark!;
    const at = lightsOf(grotto);
    let whole = 0;
    for (let y = 0; y < layers.h; y += 9)
      for (let x = 0; x < layers.w; x += 7) {
        const i = y * layers.w + x;
        const s = shadeAt(at, x, y);
        expect(layers.shade[i]).toBe(s);
        // A dot well inside its shade is wholly that shade; only an edge is between two.
        const dot = y * DETAIL * layers.w * DETAIL + x * DETAIL;
        if (layers.veil[dot] !== s) continue;
        whole += 1;
        const k = s === 0 ? 1 : IN_THE_DARK[s];
        const want = layers.lit[dot * 4]! * k + NIGHT_RGB[0] * (1 - k);
        expect(Math.abs(out.data[dot * 4]! - want)).toBeLessThanOrEqual(1);
      }
    expect(whole).toBeGreaterThan(1500);
  }, 60_000);

  it('gives a plain day no layers at all, and its ground as before', () => {
    expect(groundPixels(GROTTO_DUNGEON.rooms.pools!, 0, false).dark).toBeNull();
  }, 60_000);

  it('lays the hero’s own light only where it is lighter than the ground, from the layers', () => {
    const own = new OwnLight(HERO_POOL);
    // In the dark, far from every burning lantern.
    const feet = { x: 30 * T, y: 9 * T };
    const at = own.placeAt(feet);
    const W = own.bw * DETAIL;
    const H = own.bh * DETAIL;
    const into = new Uint8ClampedArray(W * H * 4);
    expect(heroLightPixels(dark, own, at, into)).toBe(true);
    let drawn = 0;
    let heart = 0;
    let lifted = 0;
    const roomW = dark.w * DETAIL;
    const sum = (d: Uint8ClampedArray, i: number) => d[i]! + d[i + 1]! + d[i + 2]!;
    for (let j = 0; j < H; j++)
      for (let i = 0; i < W; i++) {
        const x = at.x * DETAIL + i;
        const y = at.y * DETAIL + j;
        const o = (j * W + i) * 4;
        const inRoom = x >= 0 && y >= 0 && x < roomW && y < dark.h * DETAIL;
        const mine = own.depth[j * W + i]!;
        const ground = inRoom ? dark.veil[y * roomW + x]! : 0;
        if (!into[o + 3]) {
          // Not drawn: beyond his light, or no lighter than the ground already is.
          if (inRoom && dark.lit[(y * roomW + x) * 4 + 3])
            expect(Math.min(2 - mine, ground - mine)).toBeLessThan(0.01);
          continue;
        }
        drawn += 1;
        expect(mine).toBeLessThan(ground);
        const p = (y * roomW + x) * 4;
        if (mine === 0) {
          // In his light: the ground as its lights would leave it, its heart lifted a little.
          expect(sum(into, o)).toBeGreaterThanOrEqual(sum(dark.lit, p) - 3);
          if (own.heart[j * W + i] === 1) {
            heart += 1;
            if (sum(into, o) > sum(dark.lit, p) + 3) lifted += 1;
          }
        } else if (mine === 1) {
          const k = IN_THE_DARK[1];
          expect(
            Math.abs(into[o]! - (dark.lit[p]! * k + NIGHT_RGB[0] * (1 - k))),
          ).toBeLessThanOrEqual(1);
        }
      }
    expect(drawn).toBeGreaterThan(2000 * DETAIL * DETAIL);
    expect(lifted / heart).toBeGreaterThan(0.5);
    expect(shadeIn(dark, own, feet.x, feet.y)).toBe(0);
    // Beside a burning lantern, where the ground is lit already, nothing of his.
    const lamp = room.ground.lamps.findIndex((_, i) => (room.lit! & (1 << i)) !== 0);
    const l = room.ground.lamps[lamp]!.cell;
    const by = own.placeAt({ x: l.col * T + T / 2, y: l.row * T + T + 2 });
    heroLightPixels(dark, own, by, into);
    for (let j = 0; j < H; j++)
      for (let i = 0; i < W; i++) {
        const x = by.x * DETAIL + i;
        const y = by.y * DETAIL + j;
        if (x < 0 || y < 0 || x >= roomW || y >= dark.h * DETAIL) continue;
        if (dark.veil[y * roomW + x] === 0 && into[(j * W + i) * 4 + 3])
          throw new Error(`his light lies on lit ground at ${x}, ${y}`);
      }
  });

  it('never lays it over ground it is told to leave (an open door’s)', () => {
    const own = new OwnLight(HERO_POOL);
    const at = own.placeAt({ x: 30 * T, y: 9 * T });
    const into = new Uint8ClampedArray(own.bw * own.bh * DETAIL * DETAIL * 4);
    const skip = [{ x: at.x, y: at.y, w: own.bw, h: own.bh }];
    expect(heroLightPixels(dark, own, at, into, skip)).toBe(false);
  });
});

describe('what a lantern lit or put out paints again', () => {
  it('takes only the pools that can reach a picture: its shades are the same by them alone', () => {
    const room = litRoom(
      BURROW_DUNGEON.rooms.sett!,
      lampMask([true, true, true, true, true, true]),
    );
    const lights = lightsOf(room);
    let some = 0;
    let none = 0;
    for (let bx = 0; bx < 816; bx += 37)
      for (let by = 30; by < 300; by += 41) {
        const box = { x: bx, y: by, w: 24, h: 40 };
        const near = poolsNear(lights, box);
        if (near.length) some += 1;
        else none += 1;
        for (let y = box.y; y < box.y + box.h; y += 3)
          for (let x = box.x; x < box.x + box.w; x += 2)
            expect(shadeAt(near, x, y)).toBe(shadeAt(lights, x, y));
      }
    expect(some).toBeGreaterThan(10);
    expect(none).toBeGreaterThan(10);
  });
});

describe('a room’s cast, drawn before it is met', () => {
  it('knows everyone a room may show: who waits there and whom its boss calls', () => {
    expect(castIn(BURROW_DUNGEON.rooms.sett!).sort()).toEqual(
      ['badger_king', 'bramble_hound', 'lantern_moth', 'spore_puff'].sort(),
    );
    expect(castIn(BURROW_DUNGEON.rooms.hollow!)).toEqual(['spore_puff']);
  });
});
