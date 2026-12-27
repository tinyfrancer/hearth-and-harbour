/*
 * Everyone who is not the hero, in ink: the townsfolk and the caves' creatures,
 * each a sheet of whole figures with their shadows, and every face.
 */
import { data, INK_DOTS, sheet, type InkArt } from './ink';
import sizes from './foe-sizes.json';

type Row = readonly [number, number, number, number, number, number, number, number, number];
const maps = new Map<string, ReadonlyMap<string, Row>>();
function rows(id: string): ReadonlyMap<string, Row> | null {
  const kept = maps.get(id);
  if (kept) return kept;
  const d = data<Row[]>(`folk/${id}.json`).now;
  if (!d) return null;
  const m = new Map(d.map((r) => [`${r[0]} ${r[1]} ${r[2]}`, r]));
  maps.set(id, m);
  return m;
}

export const FOLK_INK = [
  'smith',
  'trader',
  'pirate',
  'alewife',
  'market',
  'docker',
  'elder',
  'ferryman',
];
export const FOES_INK = [
  'dock_rat',
  'sand_crab',
  'smuggler',
  'giant_crab',
  'deckhand',
  'powder_monkey',
  'ships_parrot',
  'old_snapper',
  'brinebeard',
  'spore_puff',
  'cap_guard',
  'bramble_hound',
  'lantern_moth',
  'badger_king',
];

/** Every face printed. */
export const FACES_INK: readonly string[] = [
  'alewife',
  'badger_king',
  'black_bear',
  'bramble_boar',
  'bramble_hound',
  'bramble_wyrm',
  'briar_hag',
  'brigand',
  'brinebeard',
  'cap_guard',
  'deckhand',
  'dire_wolf',
  'dock_rat',
  'docker',
  'elder',
  'ferryman',
  'footpad',
  'giant_crab',
  'goblin_poacher',
  'grey_wolf',
  'hill_ogre',
  'hobgoblin',
  'lantern_moth',
  'market',
  'marsh_troll',
  'moss_golem',
  'old_snapper',
  'pirate',
  'powder_monkey',
  'sand_crab',
  'ships_parrot',
  'smith',
  'smuggler',
  'spore_puff',
  'steal_counting_house',
  'steal_customs_house',
  'steal_fish_stall',
  'steal_fisherman',
  'steal_guild_coffer',
  'steal_noble',
  'steal_pedlar',
  'steal_sailor',
  'steal_spice_merchant',
  'steal_strongbox',
  'thieving_gull',
  'trader',
];

/** Sets, as printed: standing, walking, winding up, striking, struck, falling, and a boss's two own. */
export const FOE_SET = { idle: 0, walk: 1, windup: 2, strike: 3, hurt: 4, fall: 5, x1: 6, x2: 7 };

/** How wide a creature's body is, how tall it stands, and how far off the ground it keeps, in art pixels. */
export function foeSize(id: string): { w: number; tall: number; hover: number } {
  const [w, tall, hover] = (sizes as unknown as Record<string, [number, number, number]>)[id] ?? [
    32, 40, 0,
  ];
  return { w, tall, hover };
}

/** One figure from a sheet, its foot at (`ax`, `ay`) art pixels. */
export function folkArt(
  id: string,
  set: number,
  way: 0 | 2 | 4,
  frame: number,
  o: {
    readonly ax: number;
    readonly ay: number;
    readonly left?: boolean;
    readonly bright?: boolean;
  },
): InkArt {
  const s = sheet(`folk/${id}.webp`);
  return {
    needs: [s, data(`folk/${id}.json`)],
    draw(ctx, k) {
      const m = rows(id);
      const r =
        m?.get(`${set} ${way} ${frame}`) ?? m?.get(`${set} ${way} 0`) ?? m?.get(`0 ${way} 0`);
      if (!r || !s.now) return;
      const f = k / INK_DOTS;
      ctx.save();
      ctx.translate(o.ax * k, o.ay * k);
      if (o.left) ctx.scale(-1, 1);
      ctx.drawImage(s.now, r[3], r[4], r[5], r[6], -r[7] * f, -r[8] * f, r[5] * f, r[6] * f);
      ctx.restore();
      if (o.bright) {
        ctx.save();
        ctx.globalCompositeOperation = 'source-atop';
        ctx.fillStyle = 'rgb(255 244 214 / 0.72)';
        ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
        ctx.restore();
      }
    },
  };
}

/** A face on its disc, filling the picture it stands for. */
export function faceArt(id: string, size: number): InkArt {
  const s = sheet(`folk/face-${id}.webp`);
  return {
    needs: [s],
    draw(ctx, k) {
      if (s.now) ctx.drawImage(s.now, 0, 0, size * k, size * k);
    },
  };
}
