import { STRIKE2_FRAMES, STRIKE2_HIT_FRAME, WALK2_FRAMES, WALK2_STRIDE } from '../art/figures';
import type { Content } from '../core/content';
import { dungeonDef } from '../core/dungeons';
import { PLAYER_ATTACK_MS, playerCombat } from '../core/combat';
import { wornItemIds } from '../core/equipment';
import type { GameState } from '../core/state';
import { FOE_SET, foeSize, folkArt } from '../ink/folk';
import { heroArt, isBow, lightColour, DUSK_DARK, type PoseSet } from '../ink/hero';
import { ready, sheet, tint, whenIn, type InkArt } from '../ink/ink';
import { activityFrames2, jobArt } from './atWork';
import { fullLook } from './look';

/*
 * A trip as it goes, on the Combat page: the room the hero is in, with
 * everyone met there. It follows the trip's own clock (`GameState.idleRun`):
 * the hero walks in as the walk ends, strikes as his own blow lands, and each
 * foe as its. Between trips, the boat. Nothing here changes the game.
 */

/** The strip a room is printed as (`art/inktrips.py`), in art pixels, and the line figures stand on. */
const STRIP = { w: 480, h: 150, feet: 122 } as const;
/** CSS pixels an art pixel, at the least; a wide card shows the whole strip larger. */
const SCALE = 1.3;
/** How long before a foe's blow it winds up, and how long the blow and a flinch are shown, in ms. */
const WINDUP_MS = 420;
const BLOW_MS = 260;
const FLINCH_MS = 220;
/**
 * The hero is seen walking in for this long at the end of a walk, over this
 * many art pixels, and out of the room before it for as long before that.
 */
const ENTER_MS = 3600;
const ENTER_PX = 210;

export interface TripStage {
  readonly el: HTMLElement;
  show(state: GameState, ms: number): void;
}

const still = (): boolean =>
  typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

export function tripStage(content: Content): TripStage {
  const canvas = document.createElement('canvas');
  canvas.className = 'trip-stage';
  canvas.setAttribute('role', 'img');
  // jsdom has no pixels.
  const ctx = typeof ImageData === 'undefined' ? null : canvas.getContext('2d');
  const figures = ctx ? document.createElement('canvas').getContext('2d') : null;
  const dpr = typeof devicePixelRatio === 'number' && devicePixelRatio > 0 ? devicePixelRatio : 1;
  let shownKey = '';
  let draws = 0;
  /** The foe being struck, as last seen: its health going down is a flinch. */
  let struck = { left: 0, hp: 0, at: -Infinity };

  const size = (): number => {
    const css = canvas.clientWidth || 340;
    const scale = Math.max(SCALE, css / STRIP.w);
    const w = Math.round(css * dpr);
    const height = Math.round(STRIP.h * scale * dpr);
    if (canvas.width !== w || canvas.height !== height) {
      canvas.width = w;
      canvas.height = height;
      canvas.style.height = `${height / dpr}px`;
      shownKey = '';
    }
    return scale * dpr;
  };

  return {
    el: canvas,
    show(state, ms) {
      const run = state.idleRun;
      if (!run) return;
      const dungeon = dungeonDef(content, run.dungeon);
      // Until the hero is at its door, what shows is where they were: the boat, or the room before.
      const between = run.foes.length === 0 && run.walkMs > ENTER_MS;
      const room = dungeon?.idle?.rooms[Math.max(0, run.room - (between ? 1 : 0))];
      if (!dungeon || !room) return;
      const rowing = between && run.room === 0;
      canvas.dataset.trip = rowing ? 'rowing' : (room.look ?? '');
      canvas.dataset.foes = String(run.foes.length);
      canvas.setAttribute(
        'aria-label',
        rowing ? 'Your hero in the rowing boat' : `Your hero in ${dungeon.name}`,
      );
      if (!ctx || !figures) return;
      if (document.visibilityState === 'hidden') return;
      const k = size();
      const wide = Math.min(STRIP.w, canvas.width / k);
      const calm = still();
      const worn = wornItemIds(state);
      const look = fullLook(state.look);

      if (rowing) {
        const n = activityFrames2('dungeon') || 1;
        const frame = calm ? 0 : Math.floor(ms / 320) % n;
        const key = `row ${frame} ${JSON.stringify([look, worn])}`;
        if (key === shownKey) return;
        const at = { ax: wide / 2, ay: 104 };
        const layers = [
          ...jobArt('dungeon', at),
          heroArt(look, worn, 'dungeon', 9, frame, { ...at, shade: false }),
          ...jobArt('dungeon_front', at),
        ];
        paint(
          key,
          layers.flatMap((l) => l.needs),
          () => {
            const sea = ctx.createLinearGradient(0, 0, 0, canvas.height);
            sea.addColorStop(0, '#2b3357');
            sea.addColorStop(0.62, '#7a5a66');
            sea.addColorStop(0.63, '#23425c');
            sea.addColorStop(1, '#172c44');
            ctx.fillStyle = sea;
            ctx.fillRect(0, 0, canvas.width, canvas.height);
            for (const l of layers) l.draw(ctx, k, 'dusk');
          },
        );
        return;
      }

      const { style } = playerCombat(state, content);
      const strip = sheet(`trips/${dungeon.id}-${room.look}.webp`);
      /** Where the hero stands to fight, how far short of it they still are, and how far past it on the way out. */
      const spot = wide / 2 - 58;
      const short =
        run.foes.length > 0 || between ? 0 : Math.min(1, run.walkMs / ENTER_MS) * ENTER_PX;
      const past = between ? Math.max(0, 2 - run.walkMs / ENTER_MS) * ENTER_PX : 0;
      const heroX = calm ? spot : spot - short + past;
      const since = PLAYER_ATTACK_MS - run.playerMs;
      const ranged = style === 'ranged';
      let poses: PoseSet = 'idle';
      let frame = calm ? 0 : Math.floor(ms / 260) % 4;
      if (short + past > 0 && !calm) {
        poses = 'walk';
        frame = Math.floor((ENTER_PX - short + past) / WALK2_STRIDE) % WALK2_FRAMES;
      } else if (run.foes.length > 0 && !calm) {
        // The blow lands as his wait starts again: drawn back before it, through it, and after.
        const blow = strikeFrame(run.playerMs, since);
        if (blow !== null) {
          poses = ranged ? 'shoot' : 'strike';
          frame = blow;
        }
      }
      const layers: { y: number; art: InkArt }[] = [];
      const wears =
        ranged && !worn.some(isBow)
          ? ['pine_shortbow', ...worn]
          : ranged
            ? worn
            : worn.filter((id) => !isBow(id));
      layers.push({
        y: STRIP.feet,
        art: heroArt(look, wears, poses, 2, frame, { ax: heroX, ay: STRIP.feet }),
      });

      // A foe's health down since the last frame shown, and none fallen: it flinches.
      const first = run.foes[0];
      if (first) {
        if (struck.left === run.foes.length && first.hp < struck.hp) struck.at = ms;
        struck = { left: run.foes.length, hp: first.hp, at: struck.at };
      }
      // Side by side at their own widths, closed up where the card is narrow.
      const half = run.foes.map((foe) => foeSize(foe.id).w / 2);
      const stand: number[] = [];
      half.forEach((w, i) =>
        stand.push(i === 0 ? 34 + w : stand[i - 1]! + (half[i - 1]! + w) * 0.72),
      );
      const last = stand.at(-1) ?? 0;
      const fits = wide - heroX - 16 - (half.at(-1) ?? 0);
      const close = last > fits && stand.length > 1 ? (fits - stand[0]!) / (last - stand[0]!) : 1;
      const marks: { x: number; y: number; hp: number }[] = [];
      run.foes.forEach((foe, i) => {
        const row = dungeon.cast!.find((c) => c.id === foe.id)!;
        const { tall, hover } = foeSize(foe.id);
        const x = heroX + stand[0]! + (stand[i]! - stand[0]!) * close;
        const y = layerY(i);
        let set: number = FOE_SET.idle;
        let f = calm ? 0 : Math.floor(ms / 240 + i * 1.7) % 4;
        if (!calm) {
          const gone = row.speedMs - foe.ms;
          if (i === 0 && ms - struck.at < FLINCH_MS) [set, f] = [FOE_SET.hurt, 0];
          else if (gone < BLOW_MS && run.playerMs !== PLAYER_ATTACK_MS)
            [set, f] = [FOE_SET.strike, Math.min(2, Math.floor((gone / BLOW_MS) * 3))];
          else if (foe.ms < WINDUP_MS) [set, f] = [FOE_SET.windup, foe.ms < WINDUP_MS / 2 ? 1 : 0];
        }
        layers.push({ y, art: folkArt(foe.id, set, 2, f, { ax: x, ay: y, left: true }) });
        marks.push({ x, y: y - tall - hover - 9, hp: foe.hp / row.hp });
      });
      layers.sort((a, b) => a.y - b.y);

      const key = JSON.stringify([
        dungeon.id,
        room.look,
        poses,
        frame,
        Math.round(heroX * k),
        look,
        wears,
        calm,
        run.foes.map((foe) => foe.hp),
        layers.length,
        struck.at,
        calm ? 0 : Math.floor(ms / 60),
      ]);
      if (key === shownKey) return;
      paint(key, [strip, ...layers.flatMap((l) => l.art.needs)], () => {
        const s = k / (strip.now!.width / STRIP.w);
        ctx.drawImage(
          strip.now!,
          Math.round((canvas.width - STRIP.w * k) / 2),
          0,
          strip.now!.width * s,
          strip.now!.height * s,
        );
        figures.canvas.width = canvas.width;
        figures.canvas.height = canvas.height;
        figures.imageSmoothingQuality = 'high';
        for (const l of layers) l.art.draw(figures, k, 'day');
        // The grotto is by lantern light.
        if (dungeon.id === 'brinebeards_grotto')
          tint(figures, lightColour({ lamp: 0.62, dark: DUSK_DARK }));
        ctx.drawImage(figures.canvas, 0, 0);
        for (const m of marks) health(ctx, m.x * k, Math.max(7, m.y) * k, m.hp, k);
      });
    },
  };

  /** Clears and draws, once everything it needs is in. */
  function paint(key: string, needs: InkArt['needs'], draw: () => void): void {
    shownKey = key;
    draws += 1;
    const mine = draws;
    if (!ctx) return;
    if (!ready(needs)) {
      // What is there stays until the rest comes; then drawn as things stand by then.
      whenIn(needs, () => {
        if (mine === draws) shownKey = '';
      });
      return;
    }
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    draw();
  }
}

/** The line the `i`th foe stands on: the first beside the hero, the rest a step behind or before. */
const layerY = (i: number): number => STRIP.feet + (i === 0 ? 0 : i % 2 ? -17 : 13);

/** Which frame of a blow, `left` ms before it lands or `since` it did; null between blows. */
function strikeFrame(left: number, since: number): number | null {
  if (since < 240) return since < 120 ? STRIKE2_HIT_FRAME : STRIKE2_FRAMES - 1;
  if (left < 240) return left < 110 ? 1 : 0;
  return null;
}

/** A foe's health over its head, as on the cards: red on a dark track, in an ink line. */
function health(c: CanvasRenderingContext2D, x: number, y: number, left: number, k: number): void {
  const w = 24 * k;
  const h = 4 * k;
  c.fillStyle = '#1c1511';
  c.fillRect(x - w / 2 - k, y - k, w + 2 * k, h + 2 * k);
  c.fillStyle = '#4a3730';
  c.fillRect(x - w / 2, y, w, h);
  c.fillStyle = '#c4482c';
  c.fillRect(x - w / 2, y, w * Math.max(0, Math.min(1, left)), h);
}
