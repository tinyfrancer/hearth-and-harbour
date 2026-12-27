import type { Content } from '../core/content';
import { ACHIEVEMENTS } from './achievements';
import { ACTIONS } from './actions';
import { BOAT } from './boat';
import { DUNGEON_MODIFIERS, DUNGEONS } from './dungeons';
import { HOUSE, TROPHIES } from './house';
import { ITEMS } from './items';
import { AREAS, MONSTERS } from './monsters';
import { PACKS } from './packs';
import { SHOP } from './shop';
import { SKILLS } from './skills';
import { STORE } from './store';

/** Every table the rules read, in one piece. */
export const CONTENT: Content = {
  skills: SKILLS,
  items: ITEMS,
  actions: ACTIONS,
  areas: AREAS,
  monsters: MONSTERS,
  shop: SHOP,
  store: STORE,
  dungeons: DUNGEONS,
  modifiers: DUNGEON_MODIFIERS,
  packs: PACKS,
  boat: BOAT,
  achievements: ACHIEVEMENTS,
  house: HOUSE,
  trophies: TROPHIES,
};
