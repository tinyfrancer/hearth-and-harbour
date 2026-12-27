import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { BEARD_CHOICES, LOOK_CHOICES } from '../../src/art/character';
import { ITEM_ICON_IDS, SKILL_ICON_IDS, TAB_ICON_IDS } from '../../src/art/icons';
import { PORTRAIT2_IDS } from '../../src/art/portraits2';
import { CONTENT } from '../../src/data';
import { FOES_INK, FOLK_INK, foeSize } from '../../src/ink/folk';
import { layersOf } from '../../src/ink/hero';
import HOUSE from '../../src/ink/house.json';
import { PRINTING, inkUrl } from '../../src/ink/ink';
import TOWN from '../../src/ink/town-facts.json';
import { ACTIVITY2_IDS } from '../../src/ui/atWork';
import { TABS } from '../../src/ui/tabs';

// The game names its pictures by id, and a page only finds out that one is
// missing by showing a gap. So every print the game can ask for is looked for
// here, on the disk it is served from. Tests run from the repository root.

const at = (path: string): string => resolve(process.cwd(), 'public/ink', path);
const missing = (paths: Iterable<string>): string[] =>
  [...new Set(paths)].filter((path) => !existsSync(at(path)));
const both = (path: string): string[] => ['day', 'dusk'].map((time) => `${path}.${time}.webp`);

describe('the ink prints', () => {
  it('has the hero in every look and everything that can be worn, each with how near it is', () => {
    const items = Object.values(CONTENT.items).filter((item) => item.equip);
    const looks = LOOK_CHOICES.skin.flatMap((skin) =>
      LOOK_CHOICES.hair.flatMap((hair) =>
        LOOK_CHOICES.hairColour.flatMap((hairColour) =>
          BEARD_CHOICES.map((beard) => ({
            skin: skin.id,
            hair: hair.id,
            hairColour: hairColour.id,
            beard: beard.id,
          })),
        ),
      ),
    );
    const layers = [
      ...looks.flatMap((look) => layersOf(look, [])),
      // Hair under a hat is a print of its own.
      ...looks.flatMap((look) => layersOf(look, ['tricorn'])),
      ...items.flatMap((item) => layersOf({}, [item.id])),
      ...layersOf({}, [], true),
    ];
    expect(
      missing([
        'hero/shade.webp',
        'hero/shade.json',
        ...layers.flatMap(([shape, colour]) => [
          `hero/${shape}.${colour}.webp`,
          `hero/${shape}.d.webp`,
          `hero/${shape}.json`,
        ]),
      ]),
    ).toEqual([]);
  });

  it('has everyone in town and everyone met in a dungeon, and a face for each', () => {
    expect(
      missing([
        ...[...FOLK_INK, ...FOES_INK].flatMap((id) => [`folk/${id}.webp`, `folk/${id}.json`]),
        ...PORTRAIT2_IDS.map((id) => `folk/face-${id}.webp`),
      ]),
    ).toEqual([]);
    for (const dungeon of Object.values(CONTENT.dungeons!))
      for (const foe of dungeon.cast ?? []) {
        expect(FOES_INK, foe.id).toContain(foe.id);
        expect(foeSize(foe.id).w, foe.id).toBeGreaterThan(0);
      }
  });

  it('has every room a trip goes through', () => {
    const rooms = Object.values(CONTENT.dungeons!).flatMap((dungeon) =>
      (dungeon.idle?.rooms ?? []).map((room) => `trips/${dungeon.id}-${room.look}.webp`),
    );
    expect(rooms.length).toBeGreaterThanOrEqual(13);
    expect(missing(rooms)).toEqual([]);
  });

  it('has the town, the house, the work, the title and the chart, by day and by dusk', () => {
    const tiles = readdirSync(at('town/still')).filter((name) => /^day-\d/.test(name));
    expect(tiles).toHaveLength(24);
    expect(
      missing([
        ...Object.keys(TOWN.pieces).flatMap((id) => both(`town/${id}`)),
        ...tiles.flatMap((name) => [
          `town/still/${name}`,
          `town/still/${name.replace('day', 'dusk')}`,
        ]),
        'town/still/day-small.webp',
        'town/still/dusk-small.webp',
        ...both('town/still/mooring'),
        ...Object.keys(HOUSE).flatMap((id) => both(`house/${id}`)),
        // What the trophy wall gains by going back, and its plaques in gold.
        ...[0, 1, 2].flatMap((n) => [
          ...both(`house/trophy${n}`),
          ...both(`house/trophy${n}_more`),
          ...both(`house/gilt${n}`),
        ]),
        ...ACTIVITY2_IDS.filter((id) => !/melee|ranged|defence|vitality/.test(id)).flatMap((id) =>
          both(`job/${id}`),
        ),
        ...['harbour', 'jetty', 'logo'].map((id) => `title/${id}.webp`),
        'chart.webp',
        'icons.webp',
      ]),
    ).toEqual([]);
  });

  it('has an icon for everything in the menus', () => {
    for (const id of Object.keys(CONTENT.items)) expect(ITEM_ICON_IDS, id).toContain(id);
    for (const id of Object.keys(CONTENT.skills)) expect(SKILL_ICON_IDS, id).toContain(id);
    for (const { id } of TABS) expect(TAB_ICON_IDS, id).toContain(id);
  });

  it('is asked for by printing, and the service worker keeps the same one', () => {
    expect(inkUrl('icons.webp')).toMatch(new RegExp(`/ink/icons\\.webp\\?v=${PRINTING}$`));
    const worker = readFileSync(resolve(process.cwd(), 'public/sw.js'), 'utf8');
    expect(worker).toContain(`const PRINTING = ${PRINTING};`);
  });
});
