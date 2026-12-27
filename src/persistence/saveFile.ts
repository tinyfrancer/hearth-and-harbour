import { BOARD_SIZE } from '../core/bounty';
import { SEEN_MAX, isSeenKey } from '../core/remembered';
import { SLOTS } from '../core/content';
import { GAME_STATE_VERSION, nameProblem, type GameState } from '../core/state';
import { MOVED_TO_BACK, migrateGameState } from './migrations';

// Harvested from untitled-boomer-mmo and trimmed to what this game's save holds.

/**
 * What names a file as one of this game's saves, whatever version wrote the
 * game inside it. It is the difference between "that is not a save" and "that
 * save is damaged", which are two different things to be told.
 */
export const SAVE_FILE_GAME = 'hearth-and-harbour';

interface SaveEnvelope {
  game: typeof SAVE_FILE_GAME;
  save: GameState;
}

/** Which of the two ways out a save was asked for. */
export type SaveExportKind = 'file' | 'code';

/** A save written for taking away: a file to download, or a code to copy. */
export type SaveExport =
  { kind: 'file'; fileName: string; text: string } | { kind: 'code'; text: string };

export type SaveReadResult = { ok: true; state: GameState } | { ok: false; reason: string };

const NOT_A_SAVE = "That isn't a Candle Coast: Hearth save.";
const TOO_NEW =
  'That save was made by a newer version of the game. Reload to update, then try again.';
const TOO_OLD = 'That save is from a version of the game too old to load.';

export function writeSaveExport(
  kind: SaveExportKind,
  state: GameState,
  now = new Date(),
): SaveExport {
  const envelope: SaveEnvelope = { game: SAVE_FILE_GAME, save: state };
  if (kind === 'code') {
    return { kind, text: encodeCode(JSON.stringify(envelope)) };
  }
  return {
    kind,
    fileName: `${SAVE_FILE_GAME}-${slug(state.name)}-${localDate(now)}.json`,
    // Indented, since a file is the form somebody might open to read.
    text: `${JSON.stringify(envelope, null, 2)}\n`,
  };
}

/**
 * Reads a save back from either form it was handed out in, and brings it up to
 * the current version through the same migration chain a stored save takes.
 */
export function readSave(text: string): SaveReadResult {
  const envelope = parseSaveText(text);
  if (!isRecord(envelope) || envelope.game !== SAVE_FILE_GAME || !isRecord(envelope.save)) {
    return { ok: false, reason: NOT_A_SAVE };
  }
  const { version } = envelope.save;
  if (typeof version !== 'number') {
    return { ok: false, reason: damaged('version should be a number') };
  }
  if (version > GAME_STATE_VERSION) {
    return { ok: false, reason: TOO_NEW };
  }
  let migrated: GameState | null;
  try {
    migrated = migrateGameState(envelope.save);
  } catch {
    // A step reads the older shape it upgrades, and a hand-edited one can
    // throw inside it before there is anything to name.
    return { ok: false, reason: damaged('it could not be brought up to date') };
  }
  if (!migrated) {
    return { ok: false, reason: TOO_OLD };
  }
  const problem = saveProblem(migrated as unknown as Record<string, unknown>);
  if (problem) {
    return { ok: false, reason: damaged(problem) };
  }
  return { ok: true, state: migrated };
}

/**
 * What is wrong with a current-version save, or null. A file can be edited by
 * hand, so nothing in it is trusted; each field the state gains gets a line.
 */
function saveProblem(state: Record<string, unknown>): string | null {
  if (typeof state.name !== 'string' || nameProblem(state.name) !== null) {
    return 'the name is missing or too long';
  }
  for (const field of ['createdAt', 'savedAt']) {
    const value = state[field];
    if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) {
      return `${field} should be a time`;
    }
  }
  if (!isRecord(state.skills) || !Object.values(state.skills).every(isCount)) {
    return 'skills should be amounts of XP';
  }
  if (!isRecord(state.bank) || !Object.values(state.bank).every(isWhole)) {
    return 'the bank should hold whole numbers of things';
  }
  if (!isWhole(state.coins)) {
    return 'coins should be a whole number';
  }
  if (!isRecord(state.mastery) || !Object.values(state.mastery).every(isCount)) {
    return 'mastery should be amounts of XP';
  }
  const { action } = state;
  if (
    action !== null &&
    !(
      isRecord(action) &&
      typeof action.id === 'string' &&
      isCount(action.progressMs) &&
      // A stun is time still to wait, so never nothing, and nothing fills the bar during it.
      (action.stunMs === undefined ||
        (isCount(action.stunMs) && action.stunMs > 0 && action.progressMs === 0))
    )
  ) {
    return 'the current action is not one';
  }
  const { potion } = state;
  if (
    potion !== null &&
    !(
      isRecord(potion) &&
      typeof potion.item === 'string' &&
      isWhole(potion.charges) &&
      potion.charges > 0
    )
  ) {
    return 'the potion should be a potion and a whole number of charges';
  }
  const { look } = state;
  if (
    !isRecord(look) ||
    !Object.entries(look).every(([part, id]) => isLookPart(part) && typeof id === 'string')
  ) {
    return 'the look should be a skin, a hair, a hair colour and a beard';
  }
  const { equipment } = state;
  if (
    !isRecord(equipment) ||
    !Object.entries(equipment).every(
      ([slot, worn]) =>
        (SLOTS as readonly string[]).includes(slot) &&
        isRecord(worn) &&
        typeof worn.item === 'string' &&
        isWhole(worn.qty) &&
        (slot === 'ammo' ? worn.qty > 0 : worn.qty === 1),
    )
  ) {
    return 'the equipment should be one thing a slot, or a stack of ammunition';
  }
  // Version 12 wears the red cloak on the back; at the neck it is an older save's, unmigrated.
  if (isRecord(equipment.neck) && equipment.neck.item === MOVED_TO_BACK) {
    return 'the red cloak should be worn on the back';
  }
  const { fight } = state;
  if (fight !== null && !isFight(fight)) {
    return 'the fight under way is not one';
  }
  if (fight !== null && action !== null) {
    return 'it is fighting and doing something else at once';
  }
  const { food } = state;
  if (
    food !== null &&
    !(isRecord(food) && typeof food.item === 'string' && isWhole(food.qty) && food.qty > 0)
  ) {
    return 'the food slot should hold a stack of one kind of food';
  }
  if (!isWhole(state.eatAt) || state.eatAt > 100) {
    return 'the line to eat at should be a percentage';
  }
  if (!isWhole(state.rng) || state.rng >= 2 ** 32) {
    return 'the dice should be a whole number below 2^32';
  }
  const { bestiary } = state;
  if (
    !isRecord(bestiary) ||
    !Object.values(bestiary).every(
      (record) =>
        isRecord(record) &&
        isWhole(record.kills) &&
        Array.isArray(record.seen) &&
        record.seen.every((item) => typeof item === 'string'),
    )
  ) {
    return 'what is known of monsters should be kills and drops seen';
  }
  const { marks } = state;
  if (
    !isRecord(marks) ||
    !Object.values(marks).every(
      (record) =>
        isRecord(record) &&
        isWhole(record.picked) &&
        isWhole(record.caught) &&
        Array.isArray(record.seen) &&
        record.seen.every((item) => typeof item === 'string'),
    )
  ) {
    return 'what is known of marks should be pockets picked, times caught and things seen';
  }
  const { bounty } = state;
  if (
    bounty !== null &&
    !(
      isRecord(bounty) &&
      typeof bounty.monster === 'string' &&
      isWhole(bounty.count) &&
      bounty.count > 0 &&
      isWhole(bounty.done) &&
      bounty.done <= bounty.count &&
      // Left out only on a bounty taken before offers carried their pay.
      (bounty.points === undefined || isWhole(bounty.points))
    )
  ) {
    return 'the bounty should be a monster, a count of kills made of those asked, and its pay';
  }
  if (!isWhole(state.bountyPoints)) {
    return 'bounty points should be a whole number';
  }
  const board = state.bountyBoard;
  if (
    !Array.isArray(board) ||
    board.length > BOARD_SIZE ||
    !board.every(
      (offer) =>
        isRecord(offer) &&
        typeof offer.monster === 'string' &&
        isWhole(offer.count) &&
        offer.count > 0 &&
        isWhole(offer.points) &&
        offer.points > 0,
    ) ||
    new Set(board.map((offer: Record<string, unknown>) => offer.monster)).size !== board.length
  ) {
    return 'the notice board should be up to three offers, each on a different monster';
  }
  if (bounty !== null && board.length > 0) {
    return 'it holds a bounty with offers still on the board';
  }
  if (state.lastBounty !== null && typeof state.lastBounty !== 'string') {
    return 'the last bounty should be a monster or nothing';
  }
  if (typeof state.autoBounty !== 'boolean') {
    return 'auto bounty should be on or off';
  }
  const { health } = state;
  if (
    health !== null &&
    !(isRecord(health) && isWhole(health.hp) && health.hp > 0 && isCount(health.regenMs))
  ) {
    return 'health should be hit points and time towards the next';
  }
  if (health !== null && fight !== null) {
    return 'it has hit points in a fight and out of one at once';
  }
  if (!isIdList(state.collection)) {
    return 'the collection log should be a list of things found, each once';
  }
  if (!isIdList(state.achievements)) {
    return 'achievements should be a list of those earned, each once';
  }
  const { dungeons } = state;
  if (
    !isRecord(dungeons) ||
    !Object.values(dungeons).every(
      (record) =>
        isRecord(record) &&
        isWhole(record.clears) &&
        record.clears > 0 &&
        (record.bestMs === undefined || (isWhole(record.bestMs) && record.bestMs > 0)),
    )
  ) {
    return 'dungeons should be clears and a best time';
  }
  if (
    !Object.values(dungeons).every(
      (record) =>
        isRecord(record) &&
        ['leastDamage', 'leastFood', 'idleRuns', 'closeCalls', 'packed'].every(
          (field) => record[field] === undefined || isWhole(record[field]),
        ),
    )
  ) {
    return "a dungeon's best damage, food and idle runs should be whole numbers";
  }
  if (
    !Object.values(dungeons).every(
      (record) =>
        isRecord(record) &&
        ['challenges', 'modifiers', 'goals'].every(
          (field) => record[field] === undefined || isIdList(record[field]),
        ),
    )
  ) {
    return "a dungeon's challenges, modifiers and goals should be lists of ids, each once";
  }
  const { stats } = state;
  if (
    !isRecord(stats) ||
    !Object.entries(stats).every(([id, count]) => STATS.includes(id) && isWhole(count))
  ) {
    return 'the running counts should be whole numbers of things done';
  }
  if (isRecord(stats) && (stats.streak ?? 0) > (stats.bestStreak ?? 0)) {
    return 'the bounty streak should be no longer than the best';
  }
  if (!isIdList(state.perks)) {
    return "the store's lasting things should be a list of those bought, each once";
  }
  if (state.run !== null && !isSavedRun(state.run)) {
    return 'the dungeon run under way is not one';
  }
  const { seen } = state;
  if (!isIdList(seen) || seen.length > SEEN_MAX || !seen.every(isSeenKey)) {
    return 'what is remembered should be a list of short keys, each once';
  }
  const { house } = state;
  if (
    !isRecord(house) ||
    !isIdList(house.built) ||
    !isRecord(house.shown) ||
    !isIdList(Object.values(house.shown)) ||
    !isWhole(house.rested)
  ) {
    return 'the house should be what is built, what is on show (each thing once) and rest';
  }
  const { idleRun } = state;
  if (idleRun !== null && !isIdleRun(idleRun)) {
    return 'the dungeon being run idle is not one';
  }
  if (state.tripPack !== null && typeof state.tripPack !== 'string') {
    return 'what is packed for a trip should be one thing or nothing';
  }
  if (idleRun !== null && (action !== null || fight !== null)) {
    return 'it is running a dungeon idle and doing something else at once';
  }
  if (idleRun !== null && health !== null) {
    return 'it has hit points in an idle run and out of one at once';
  }
  return null;
}

/** The furthest from UTC any place keeps its clocks, in minutes. */
const UTC_OFFSET_MOST = 14 * 60;

/**
 * A dungeon run idle: where, its calendar, the run under way (the room, the
 * walk or the fight, the hero's hit points and wait, the foes standing) and
 * its tally. The dungeon and the foes are the tables' to judge when it runs.
 */
function isIdleRun(run: unknown): boolean {
  return (
    isRecord(run) &&
    typeof run.dungeon === 'string' &&
    isWhole(run.clock) &&
    Number.isInteger(run.utcOffset) &&
    Math.abs(run.utcOffset as number) <= UTC_OFFSET_MOST &&
    (run.modifier === null || typeof run.modifier === 'string') &&
    (run.packed === null || typeof run.packed === 'string') &&
    typeof run.close === 'boolean' &&
    isWhole(run.room) &&
    isWhole(run.walkMs) &&
    isWhole(run.hp) &&
    run.hp > 0 &&
    isWhole(run.playerMs) &&
    run.playerMs > 0 &&
    Array.isArray(run.foes) &&
    run.foes.every(
      (foe) =>
        isRecord(foe) &&
        typeof foe.id === 'string' &&
        isWhole(foe.hp) &&
        foe.hp > 0 &&
        isWhole(foe.ms) &&
        foe.ms > 0,
    ) &&
    // Walking to a room, or fighting in one: never both, never neither.
    run.walkMs > 0 === (run.foes.length === 0) &&
    ['runs', 'kills', 'coins', 'eaten', 'arrows'].every((count) => isWhole(run[count])) &&
    isRecord(run.loot) &&
    Object.values(run.loot).every(isWhole)
  );
}

/** The most a kept run may take up, as JSON: a run is a few dozen foes and piles, far below it. */
export const RUN_MAX_CHARS = 256 * 1024;

/**
 * A kept dungeon run: a dungeon, the scene's snapshot version, spoils in the
 * shape `settleRun` takes (numbers not below nothing; it rounds them itself),
 * and the snapshot itself, a plain object under the cap. The snapshot
 * is the scene's to judge; the save checks only that it is data.
 */
function isSavedRun(run: unknown): boolean {
  if (!isRecord(run) || typeof run.dungeon !== 'string') return false;
  if (!isWhole(run.scene) || run.scene < 1) return false;
  const spoils = run.spoils;
  if (!isRecord(spoils)) return false;
  for (const field of ['coins', 'foodEaten', 'arrowsUsed', 'timeMs', 'hp']) {
    if (spoils[field] !== undefined && !isCount(spoils[field])) return false;
  }
  if (spoils.dungeon !== undefined && typeof spoils.dungeon !== 'string') return false;
  if (
    spoils.modifier !== undefined &&
    spoils.modifier !== null &&
    typeof spoils.modifier !== 'string'
  ) {
    return false;
  }
  // How the run is going so far, kept with it (a statistic left out is not known).
  const stats = spoils.stats;
  if (stats !== undefined) {
    if (!isRecord(stats)) return false;
    for (const field of ['timeMs', 'damageTaken', 'foodEaten', 'braces', 'stepOuts', 'kills']) {
      if (stats[field] !== undefined && !isCount(stats[field])) return false;
    }
    if (stats.knockedOut !== undefined && typeof stats.knockedOut !== 'boolean') return false;
  }
  for (const field of ['xp', 'loot', 'kills']) {
    const counts = spoils[field];
    if (counts !== undefined && !(isRecord(counts) && Object.values(counts).every(isCount))) {
      return false;
    }
  }
  if (!isRecord(run.data)) return false;
  try {
    return JSON.stringify(run.data).length <= RUN_MAX_CHARS;
  } catch {
    return false;
  }
}

/** The running counts a save may hold (StatId in src/core/state.ts). */
const STATS: readonly string[] = ['bounties', 'streak', 'bestStreak', 'potions', 'bought'];

/** A list of ids, none twice. */
function isIdList(value: unknown): value is string[] {
  return (
    Array.isArray(value) &&
    value.every((id) => typeof id === 'string') &&
    new Set(value).size === value.length
  );
}

/** A fight: a monster, both sides' hit points, both waits, and the tally so far. */
function isFight(fight: unknown): boolean {
  return (
    isRecord(fight) &&
    typeof fight.monster === 'string' &&
    isWhole(fight.hp) &&
    fight.hp > 0 &&
    isWhole(fight.foeHp) &&
    // The next blow is always ahead: a wait of nothing has already happened.
    isWhole(fight.playerMs) &&
    fight.playerMs > 0 &&
    isWhole(fight.foeMs) &&
    fight.foeMs > 0 &&
    ['kills', 'coins', 'eaten', 'arrows'].every((count) => isWhole(fight[count])) &&
    isRecord(fight.loot) &&
    Object.values(fight.loot).every(isWhole)
  );
}

/**
 * The parts of a look a save may name: those known, and any other the art
 * offers by a plain name (the menus build a row for every part the art has,
 * so a part it adds is saved before this file has heard of it, and such a
 * save must still load). Their values are the art's to judge.
 */
const LOOK_PARTS: readonly string[] = ['skin', 'hair', 'hairColour', 'beard'];
const isLookPart = (part: string): boolean =>
  LOOK_PARTS.includes(part) || /^[a-z][A-Za-z]{0,23}$/.test(part);

function isCount(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0;
}

function isWhole(value: unknown): value is number {
  return isCount(value) && Number.isInteger(value);
}

function damaged(problem: string): string {
  return `That save is damaged: ${problem}.`;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** Either form: a file's JSON as it is, or a code, which is that JSON in base64. */
function parseSaveText(text: string): unknown {
  const trimmed = text.trim();
  try {
    return JSON.parse(trimmed.startsWith('{') ? trimmed : decodeCode(trimmed));
  } catch {
    return null;
  }
}

// Base64 over the UTF-8 bytes, so a name with an accent survives, and because
// a code is pasted through notes and messages that curl a straight quote.
function encodeCode(json: string): string {
  let binary = '';
  for (const byte of new TextEncoder().encode(json)) {
    binary += String.fromCharCode(byte);
  }
  return btoa(binary);
}

function decodeCode(code: string): string {
  // A message wraps a long code, and a wrap is whitespace base64 never holds.
  const binary = atob(code.replace(/\s+/g, ''));
  return new TextDecoder().decode(Uint8Array.from(binary, (char) => char.charCodeAt(0)));
}

function slug(name: string): string {
  const cleaned = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return cleaned || 'character';
}

function localDate(now: Date): string {
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}
