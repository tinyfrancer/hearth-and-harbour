/*
 * How the town looks on the stage. The town is printed whole, everything that
 * stands still on it, by day and at dusk; it comes in tiles, the ones near the
 * view fetched and the rest let go (whole, it is four times what a phone will
 * hold in one picture). Everything standing also has a print of its own, for
 * drawing again in front of anyone who walks behind it. This holds them, moves
 * the town's life about (chimney smoke, gulls) and paints the hero.
 *
 * On a change of time of day the old town stays up until the new one has its
 * first, small print to show, and everything drawn with it (the hero, the
 * townsfolk, the smoke) follows the town's time, not the button's, so they
 * always match.
 */
import type { Palette } from '../art/palette';
import type { Glow } from '../art/raster';
import { DETAIL } from '../art/town2/raster';
import { TOWN2_H, TOWN2_W } from '../art/town2/town';
import type { GameState } from '../core/state';
import { Seen, Tiled } from '../ink/ink';
import { SMOKE_FRAMES, smokePuffs } from '../ink/marks';
import type { TimeOfDay } from './daylight';
import type { Image, Placed, Standing } from './draw';
import {
  FIGURE2_ANCHOR_X,
  FIGURE2_SOLE_Y,
  anchorOf,
  breathFrame,
  heroFigure2,
  lampOn,
  poseKey,
  POSES2,
  townsfolkFigure2,
  type Figure2,
  type Pose2,
  type Townsfolk2,
} from './figures2';
import { dressKey, dressOf } from './hero';
import type { Facing } from './play';
import type { Life, StillPicture } from './stage';
import type { Point } from './tileMap';
import { feetOf, NOTICE2, STANDING2 } from './town2';
import type { TownFacts } from './town2Facts';

/** Where a figure's feet are in its canvas, facing right: the stage's `heroFeet`. */
export const FIGURE2_FEET: Point = { x: FIGURE2_ANCHOR_X, y: FIGURE2_SOLE_Y };

/** How long each frame of smoke shows. */
export const SMOKE_FRAME_MS = 220;

/** Whether pixels can be made here at all: not in tests, where there is no canvas. */
export const canPaint = (): boolean =>
  typeof ImageData !== 'undefined' && typeof document !== 'undefined';

/** Lets a picture's pixels go now rather than whenever it is collected (Safari holds them otherwise). */
function release(image: HTMLCanvasElement): void {
  image.width = 0;
  image.height = 0;
}

/* ----- People who move: the hero, and townsfolk who stroll ----- */

/** How finely a walker's light follows them, in art pixels: one lit picture per step of this. */
const LIGHT_STEP = 6;
/** Lit pictures of one walker kept at once; the least lately shown goes first, its canvas reused. */
const LIT_KEPT = 72;
/** How many steps lamplight falls on them in. */
const LEVELS = 6;

/** One lamp that lights a figure just so much, for a pose painted at that level. */
const lampAt = (lamp: number, pose: Pose2): Glow => ({
  x: anchorOf(pose) + (pose.facing === 'left' ? 1 : 0),
  y: FIGURE2_SOLE_Y - 24,
  radius: 100,
  strength: lamp / 2.6,
});

/**
 * Someone who moves, as the town shows them: their figure in each pose,
 * painted on the page the first time it is shown and kept (by day, a stride
 * and a breath each way is about 28 canvases of 16 KB), and lit at dusk by
 * the lights near them, a lit picture per place and pose kept a while.
 *
 * A lit picture pushed out of the keep lends its canvas to the next one
 * rather than going to the collector: walking past a lamp at dusk makes a
 * picture every few steps, and new canvases at that rate were a pause every
 * so often for the collector to catch up.
 */
export class Painted {
  private figure: Figure2 | null;
  private readonly plain = new Map<string, HTMLCanvasElement>();
  /** In the order last shown: the first is the next to go. */
  private readonly lit = new Map<string, HTMLCanvasElement>();
  private lights: readonly Glow[] = [];
  /** How many pictures have been painted, for tests. */
  painted = 0;

  constructor(figure: Figure2 | null = null) {
    this.figure = figure;
  }

  /** Paints from a different figure from now on. */
  show(figure: Figure2 | null): void {
    this.figure = figure;
    this.forget();
  }

  /** The figure it paints. */
  get figureNow(): Figure2 | null {
    return this.figure;
  }

  /**
   * The lights to light them by at dusk (the town's, or a room's). Their
   * plain pictures are kept (no light is in them), and their lit ones too,
   * each kept by the glows that light it: a lantern lit or put out in a
   * room, which changes its lights, paints again only where it reaches.
   */
  lightBy(lights: readonly Glow[]): void {
    if (lights === this.lights) return;
    this.lights = lights;
    this.last.key = '';
  }

  /** Lets every picture go. */
  forget(): void {
    for (const c of [...this.plain.values(), ...this.lit.values()]) if (c) release(c);
    this.plain.clear();
    this.lit.clear();
    this.last.key = '';
    this.warmed = { time: null, next: 0 };
  }

  /** How far `warm` has got through its poses, for a time of day. */
  private warmed: { time: TimeOfDay | null; next: number } = { time: null, next: 0 };

  /**
   * Paints the next of `poses` not yet painted, if any: called once a frame,
   * so every frame of a walk is ready before it is first needed. Painting
   * them as they were first needed (posing a figure is the art lane's work,
   * a few milliseconds each on a slow phone) was a hitch the first time he
   * walked each way.
   */
  warm(poses: readonly Pose2[], time: TimeOfDay): void {
    if (!this.figure) return;
    if (this.warmed.time !== time) this.warmed = { time, next: 0 };
    while (this.warmed.next < poses.length) {
      const pose = poses[this.warmed.next]!;
      const key = `${poseKey(pose)} ${time}`;
      if (time === 'dusk' || this.plain.has(key)) {
        this.warmed.next += 1;
        continue;
      }
      const made = this.figure.paint(pose, time, []);
      // Its prints are still on their way.
      if (!made) return;
      this.warmed.next += 1;
      this.plain.set(key, made);
      this.painted += 1;
      return;
    }
  }

  /** The last answer, to give again while nothing about it changes: most frames. */
  private readonly last = { key: '', image: null as HTMLCanvasElement | null };

  /** Them in `pose` with their feet at `feet`, at this time of day. */
  at(feet: Point, pose: Pose2, time: TimeOfDay): HTMLCanvasElement | null {
    const qx = Math.round(feet.x / LIGHT_STEP);
    const qy = Math.round(feet.y / LIGHT_STEP);
    const pk = poseKey(pose);
    // By day the place does not matter: one picture a pose.
    const key = time === 'day' ? `${pk} day` : `${pk} dusk ${qx} ${qy}`;
    if (key === this.last.key) return this.last.image;
    const image = this.find(qx * LIGHT_STEP, qy * LIGHT_STEP, pose, pk, time);
    // Nothing to show yet: asked again until its prints are in.
    this.last.key = image ? key : '';
    this.last.image = image;
    return image;
  }

  private find(
    x: number,
    y: number,
    pose: Pose2,
    pk: string,
    time: TimeOfDay,
  ): HTMLCanvasElement | null {
    const figure = this.figure;
    if (!figure) return null;
    const plainKey = `${pk} ${time}`;
    if (time === 'day') {
      const was = this.plain.get(plainKey);
      if (was) return was;
      const made = figure.paint(pose, time, []);
      if (made) {
        this.plain.set(plainKey, made);
        this.painted += 1;
      }
      return made;
    }
    // At dusk, by how much lamplight falls on them, in a few steps.
    const level = Math.round(lampOn(this.lights, x, y) * LEVELS);
    const key = `${plainKey} ${level}`;
    const kept = this.lit.get(key);
    if (kept) {
      // Shown again: last to go.
      this.lit.delete(key);
      this.lit.set(key, kept);
      return kept;
    }
    let spare: HTMLCanvasElement | undefined;
    if (this.lit.size >= LIT_KEPT) {
      const oldest = this.lit.keys().next().value!;
      spare = this.lit.get(oldest) ?? undefined;
      this.lit.delete(oldest);
    }
    const made = figure.paint(pose, time, [lampAt(level / LEVELS, pose)], spare);
    if (made) {
      this.painted += 1;
      this.lit.set(key, made);
    } else if (spare) release(spare);
    return made;
  }
}

/**
 * The hero at the C scale: his figure in the player's look and gear from
 * the adapter, kept until he changes, painted as `Painted` paints anyone
 * who moves.
 */
export class Hero2 {
  private look: GameState['look'] | null = null;
  private equipment: GameState['equipment'] | null = null;
  private key = '';
  private readonly painter = new Painted();
  /** How many times he has been drawn afresh, for tests. */
  drawn = 0;

  /** Takes the state's look and gear; true if he now looks different. */
  wear(state: GameState): boolean {
    if (state.look === this.look && state.equipment === this.equipment) return false;
    this.look = state.look;
    this.equipment = state.equipment;
    const dress = dressOf(state);
    const key = dressKey(dress);
    if (key === this.key) return false;
    this.key = key;
    this.painter.show(heroFigure2(dress.look, dress.worn));
    this.drawn += 1;
    return true;
  }

  /** The town's lights, to light him by at dusk. */
  lightBy(lights: readonly Glow[]): void {
    this.painter.lightBy(lights);
  }

  /** The figure he is drawn from now. */
  get dressedAs(): Figure2 | null {
    return this.painter.figureNow;
  }

  /** The key of what he wears now. */
  get dressKey(): string {
    return this.key;
  }

  /** How many pictures of him have been painted, for tests. */
  get painted(): number {
    return this.painter.painted;
  }

  /** Lets every picture of him go. */
  forget(): void {
    this.painter.forget();
  }

  /** He in `pose` with his feet at `feet`, at this time of day. */
  at(feet: Point, pose: Pose2, time: TimeOfDay): HTMLCanvasElement | null {
    return this.painter.at(feet, pose, time);
  }

  /** Paints one more of his poses ahead of need (`poses`: the walk and breath unless said), once a frame. */
  warm(time: TimeOfDay, poses: readonly Pose2[] = POSES2): void {
    this.painter.warm(poses, time);
  }
}

/* ----- Putting it together ----- */

/** The town's print, cut in square tiles this many dots across. */
const TILE = 1080;
/** How many tiles are kept: a phone's view and what is round it. */
const TILES_KEPT = 9;

/** One time of day's town. */
interface Made {
  readonly time: TimeOfDay;
  readonly tiles: Tiled;
  readonly still: StillPicture;
  readonly gull: Seen;
}

function madeOf(facts: TownFacts, time: TimeOfDay): Made {
  const tiles = new Tiled(TOWN2_W * DETAIL, TOWN2_H * DETAIL, {
    tile: TILE,
    path: (i, j) => `town/still/${time}-${i}-${j}.webp`,
    small: `town/still/${time}-small.webp`,
    keep: TILES_KEPT,
  });
  const prints = new Map<string, Seen>();
  const printOf = (id: string): Seen => {
    let p = prints.get(id);
    if (!p) {
      const [w, h] = facts.pieces[id]!;
      p = new Seen(`town/${id}.${time}.webp`, w!, h!);
      prints.set(id, p);
    }
    return p;
  };
  const standing = facts.standing
    .map(([id, x, y, base]) => ({ image: printOf(id), x: x / DETAIL, y: y / DETAIL, base }))
    .sort((a, b) => a.base - b.base);
  return { time, tiles, still: { still: tiles, standing }, gull: printOf('gull') };
}

/** Someone walking about town this frame, besides the hero: who, where, and how they stand. */
export interface Walking {
  readonly figure: Townsfolk2;
  readonly feet: Point;
  readonly pose: Pose2;
}

/** How out of step each standing person's breath is with the next, so the square does not breathe as one. */
const BREATH_PHASE = 370;

/** Everything the stage needs to draw the town, beside the hero. */
export interface Town2Art {
  still(palette: Palette): StillPicture | null;
  /** The townsfolk this frame: those who stand, breathing, turned to the hero if he is near; and those who stroll. */
  standers(palette: Palette, walker: Point, now: number): readonly Standing[];
  /** Nobody's: each figure is printed with its own shadow. */
  shadowAt(feet: Point, palette: Palette): null;
  readonly life: readonly Life[];
  /** The time of day whose town is held, if any: what everything drawn with it follows. */
  held(): TimeOfDay | null;
  /** Whether the first town is still on its way: what the Town tab shows a loading state for. */
  loading(): boolean;
  /** Asks for what is just past the view. */
  ahead(view: { x: number; y: number; width: number; height: number }): void;
  /** Lets every picture go. */
  forget(): void;
}

export interface Town2ArtOptions {
  /** The townsfolk walking about this frame (the strollers), in a fixed order. None by default. */
  readonly walking?: () => readonly Walking[];
}

/** Which way someone standing at `feet` looks: toward the hero when he is near, else out of the picture. */
export function lookTo(feet: Point, walker: Point): Facing | 'down' {
  const dx = walker.x - feet.x;
  const dy = walker.y - feet.y;
  if (Math.hypot(dx, dy) > NOTICE2 || Math.abs(dx) < Math.abs(dy) * 0.8) return 'down';
  return dx < 0 ? 'left' : 'right';
}

export function town2Art(facts: TownFacts, options: Town2ArtOptions = {}): Town2Art {
  const walking = options.walking ?? (() => NO_WALKING);
  let made: Made | null = null;
  /** The time of day on its way, until its small print is in. */
  let coming: Made | null = null;
  const folkShown: Standing[] = [];
  const folkFeet = STANDING2.map(feetOf);
  /** Each person's pictures, by figure. */
  const people = new Map<string, Painted>();
  const painterFor = (figure: Townsfolk2): Painted => {
    let p = people.get(figure);
    if (!p) {
      p = new Painted(townsfolkFigure2(figure));
      p.lightBy(facts.lights);
      people.set(figure, p);
    }
    return p;
  };
  /** Records for the people drawn, reused frame to frame. */
  const placed: { image: Image; x: number; y: number; base: number }[] = [];

  /** The held town, asking for the time of day wanted if it is not the one held. */
  const hold = (time: TimeOfDay): Made | null => {
    if (made?.time === time || !canPaint()) return made;
    if (coming?.time !== time) {
      coming?.tiles.forget();
      coming = madeOf(facts, time);
      coming.tiles.load();
    }
    if (coming.tiles.smallIn) {
      made?.tiles.forget();
      made = coming;
      coming = null;
    }
    return made;
  };

  const smokeLives: Life[] = facts.smoke.map((at, i) => ({
    layer: 'above',
    at(ms, palette) {
      const m = hold(palette.name);
      if (!m) return null;
      const f = Math.floor((ms + i * 1300) / SMOKE_FRAME_MS) % SMOKE_FRAMES;
      const puff = smokePuffs(f, m.time);
      return puff && { image: puff.canvas, x: at.x - puff.anchor.x, y: at.y - puff.anchor.y };
    },
  }));

  const gullLives: Life[] = facts.gulls.map((loop) => {
    const spot = { image: null as Image | null, x: 0, y: 0 };
    return {
      layer: 'above',
      at(ms, palette) {
        const m = hold(palette.name);
        if (!m) return null;
        const a = 2 * Math.PI * (loop.start + (loop.turn * ms) / loop.lapMs);
        spot.image = m.gull;
        spot.x = Math.round(loop.x + loop.rx * Math.cos(a) - m.gull.width / DETAIL / 2);
        spot.y = Math.round(loop.y + loop.ry * Math.sin(a) - m.gull.height / DETAIL / 2);
        return spot as Placed;
      },
    };
  });

  return {
    still(palette) {
      return hold(palette.name)?.still ?? null;
    },

    standers(palette, walker, now) {
      const m = hold(palette.name);
      if (!m) return NO_STANDERS;
      folkShown.length = 0;
      let n = 0;
      const show = (who: Townsfolk2, at: Point, pose: Pose2): void => {
        const painter = painterFor(who);
        painter.warm(POSES2, m.time);
        const image = painter.at(at, pose, m.time);
        const i = n++;
        if (!image) return;
        const x = Math.round(at.x) - anchorOf(pose);
        const y = Math.round(at.y) - FIGURE2_SOLE_Y;
        const s = placed[i];
        // A new record only when something about it changed: the stage tells patches by record.
        if (!s || s.image !== image || s.x !== x || s.y !== y)
          placed[i] = { image, x, y, base: Math.round(at.y) };
        folkShown.push(placed[i]!);
      };
      STANDING2.forEach((p, i) =>
        show(p.figure, folkFeet[i]!, {
          walking: false,
          facing: lookTo(folkFeet[i]!, walker),
          frame: breathFrame(now, i * BREATH_PHASE),
        }),
      );
      for (const w of walking()) show(w.figure, w.feet, w.pose);
      return folkShown;
    },

    shadowAt: () => null,
    life: [...smokeLives, ...gullLives],
    held: () => made?.time ?? null,
    loading: () => canPaint() && !made,
    ahead(view) {
      const past = 90;
      made?.tiles.ahead(
        (view.x - past) * DETAIL,
        (view.y - past) * DETAIL,
        (view.width + 2 * past) * DETAIL,
        (view.height + 2 * past) * DETAIL,
      );
    },
    forget() {
      made?.tiles.forget();
      coming?.tiles.forget();
      made = null;
      coming = null;
      folkShown.length = 0;
      for (const p of people.values()) p.forget();
    },
  };
}

const NO_STANDERS: readonly Standing[] = [];
const NO_WALKING: readonly Walking[] = [];
