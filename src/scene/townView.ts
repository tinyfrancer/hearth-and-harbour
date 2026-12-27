import type { Palette } from '../art/palette';
import { sheet } from '../ink/ink';
import type { Content } from '../core/content';
import type { GameState } from '../core/state';
import { h } from '../ui/dom';
import type { Shell, View } from '../ui/view';
import { other, timeOfDayAt, type TimeOfDay } from './daylight';
import { closePanel, startPlay, visitsTo, type Play } from './play';
import { loadingScene } from './loadingScene';
import { sayingFor } from './panel';
import { stage } from './stage';
import type { Cell, Point } from './tileMap';
import type { Thing } from './things';
import { chartPanel, type ChartPanel } from './chartPanel';
import {
  idleRunOf,
  sendIn,
  chartOpened,
  dungeonsInOrder,
  dungeonStatus,
  takeRequest,
  todaysModifier,
} from './fromLaneA';
import { BOAT_LANDING2, BOAT_TAP, STROLLERS2, TOWNSFOLK2_AT, personTap, town2Scene } from './town2';
import { townExtra } from './townExtras';
import { diagonalPointersIn, largeMarkersIn } from './fromLaneB';
import { boatPointer, labelFor, labelPlace, panFocus, ringed } from './townMarks';
import { SCENE_BUTTONS, type StageLook } from './stage';
import { KEYS, remember, remembered, rememberWith } from './remember';
import type { Town2Art } from './town2Art';
import type { Image } from './draw';
import {
  LANDING2,
  START2,
  art2Now,
  forget2,
  FOCUS_RISE2,
  prepareTown,
  strollersAt,
  town2Stage,
  townLoading,
  townProgress,
  townReady,
  wear2,
} from './town2Place';

/**
 * Where the hero was and what was open when the Town tab was last on screen.
 * The shell rebuilds the tab on a level-up or when an action stops, and
 * coming back to the tab should find things as they were left. It lasts as
 * long as the page does; a position in town is not part of the save.
 */
let play: Play | null = null;

/** Day or dusk chosen with the sun-and-moon button, for this session; null follows the clock. */
let chosen: TimeOfDay | null = null;

/**
 * Whether the first visit's pan (the camera out to the boat and back) has
 * been weighed this page. Once it has played, or the chart has been opened,
 * that is remembered (`KEYS.pan`, in the save through the shell where it can,
 * `remember.ts`), and a save that has rowed out before is never shown it.
 */
let panned = false;

/** Where the camera looks while the boat is shown: the middle of the boat and its mooring. */
const BOAT_FOCUS: Point = { x: BOAT_TAP.x + BOAT_TAP.w / 2, y: BOAT_TAP.y + BOAT_TAP.h / 2 };

/** Everyone in town who is talked to, by id: their markers say so. */
const PEOPLE: ReadonlySet<string> = new Set(TOWNSFOLK2_AT.map((p) => p.id));

/** Whether a thing in town opens the harbour chart (the boat, the ferryman, the sign, the lantern). */
const opensChart = (id: string | null): boolean =>
  !!id && !!town2Scene().things.find((t) => t.id === id)?.use?.chart;

/** What the ferryman says while the hero is away in the boat, on trips to a dungeon. */
export const FERRYMAN_AWAY =
  'The boat’s out on your standing orders. Knows the way by now. I just wave it off and count the oars back.';

/** Where the boat leaves from and lands: on the quay beside it, looking at it (24-pixel tiles). */
export const BOAT_LANDING: Cell = BOAT_LANDING2;

/** Whether it is day or dusk in town, as the player has it. */
export const townTime = (): TimeOfDay => chosen ?? timeOfDayAt(new Date().getHours());

// The town is worked out in a worker as soon as the page has loaded, so it is
// usually ready before the Town tab is first opened. Only where there are
// workers: without one (tests) it is worked out when the tab asks.
if (typeof Worker === 'function' && typeof window !== 'undefined')
  setTimeout(() => prepareTown(townTime()), 0);

/**
 * What shows while the town is still coming: a little harbour scene with the
 * boat pulling in as the work's real steps are done, the town's name, a line
 * and a bar (`loadingScene.ts`). Never a dark empty scene.
 */
function loadingCard(): { el: HTMLElement; update(): void } {
  // At the town's own grain on this screen, so the card and the town have the same pixels.
  const screen =
    typeof innerWidth === 'number' && innerWidth > 0
      ? { width: innerWidth, height: innerHeight }
      : undefined;
  const card = loadingScene(townTime(), screen);
  return { el: card.el, update: () => card.update(townProgress(), performance.now()) };
}

/**
 * What the Town tab shows. This is the scene lane's one door into the app:
 * `src/ui/app.ts` calls it and knows nothing else about scenes, so everything
 * behind it can change without touching the shell.
 */
export function townView(state: GameState, content: Content, shell?: Shell): View {
  prepareTown(townTime());
  // One-off things remembered (the pan, the chart opened) go in the save through this shell.
  rememberWith(shell);
  /** The state as of the last frame. */
  let latest = state;
  wear2(state);
  const host = h('div', { class: 'scene-host' });
  let current: View;
  /** Over the town until its first picture is in. */
  let loading: ReturnType<typeof loadingCard> | null = null;

  /** The loading card on its own, while the town's facts are not yet in. */
  const showComing = (): void => {
    loading ??= loadingCard();
    current = { el: h('div', { class: 'scene' }) };
    host.replaceChildren(current.el, loading.el);
  };

  const showTown = (): void => {
    if (!townReady()) {
      showComing();
      return;
    }
    play ??= startPlay(START2);
    const town = town2Stage();
    current = stage({
      ...town,
      play: play!,
      keep: (next) => {
        play = next;
      },
      // The boat and all by it open the chart, which is this view's own, not a panel.
      ownPanel: opensChart,
      outside: (now) => {
        let next = now;
        if (wantClose) {
          wantClose = false;
          next = closePanel(next);
        }
        if (wantCut) {
          // To the quay by the boat, at once, with the chart open: asked for from the menus.
          wantCut = false;
          next = {
            ...next,
            walker: { at: LANDING2, path: [] },
            facing: 'left',
            heading: null,
            open: 'rowboat',
          };
        }
        return next;
      },
      lookAt: () => {
        if (panFrom === null || clockNow === undefined) return null;
        const hero = shownPlay().walker.at;
        const at = panFocus(clockNow - panFrom, { x: hero.x, y: hero.y - FOCUS_RISE2 }, BOAT_FOCUS);
        if (!at) panFrom = null;
        return at;
      },
      tap: (point, min, tapped) => {
        // Any tap while the boat is being shown ends the showing, and does nothing else.
        if (panFrom !== null) {
          panFrom = null;
          return tapped;
        }
        return town.tap(point, min, tapped);
      },
      extra: (stageNow, palette, seenNow) => {
        const shown = shownPlay();
        const strollers = new Map(
          strollersAt().map((feet, i) => [STROLLERS2[i]!.id, personTap(feet)] as const),
        );
        const open = shown.open !== null || chart !== null;
        // What a tap would use and its label, worked out by this frame's camera, as drawn.
        frameLabel(shown, open, seenNow);
        const view = {
          x: seenNow.camera.x,
          y: seenNow.camera.y,
          w: seenNow.view.width,
          h: seenNow.view.height,
        };
        art2Now()?.ahead({ ...seenNow.camera, ...seenNow.view });
        const per = seenNow.cssPerArt > 0 ? seenNow.cssPerArt : 1;
        const sun = SCENE_BUTTONS.light;
        // Away in the boat: nothing points at an empty mooring.
        const gone = away();
        const pointer =
          panFrom !== null || gone
            ? null
            : boatPointer(
                view,
                {
                  somewhereNew: somewhereNew(),
                  chartSeen: remembered(KEYS.chart),
                  panelOpen: open,
                },
                {
                  x: view.x + sun.left / per - 8,
                  y: view.y + sun.top / per - 8,
                  w: sun.width / per + 16,
                  h: sun.height / per + 16,
                },
                diagonalPointersIn(),
              );
        return townExtra(
          {
            scene: town.scene,
            play: shown,
            time: art2Now()?.held() ?? (palette.name === 'dusk' ? 'dusk' : 'day'),
            now: clockNow ?? stageNow,
            marks: {
              people: PEOPLE,
              somewhereNew: somewhereNew() && !gone,
              panelOpen: open,
              away: gone,
              hero: {
                x: shown.walker.at.x - 14,
                y: shown.walker.at.y - 66,
                w: 28,
                h: 68,
              },
              strollers,
              view,
              largeIn: largeMarkersIn(),
            },
            ring: ringedNow,
            pointer,
            away: gone ? waterOf(palette) : null,
          },
          palette,
        );
      },
      seen: (camera, cssPerArt) => {
        lookedAt = { camera, cssPerArt };
        lastCamera = lookedAt;
      },
      light: {
        current: townTime,
        flip: () => {
          chosen = other(townTime());
        },
      },
      press: (opens) => {
        // Coming back to town should not find the panel still open over the square.
        play = closePanel(shownPlay());
        if ('tab' in opens) shell?.openTab(opens.tab);
        else if ('skill' in opens) shell?.openSkill(opens.skill);
        else if ('house' in opens) shell?.openHouse?.();
      },
      label: 'Gullwick, the town. Tap the ground to walk there, or tap something to walk up to it.',
      fallback: 'The town needs a browser that can draw on a canvas.',
    });
    if (townLoading()) {
      loading ??= loadingCard();
      host.replaceChildren(current.el, loading.el, label);
    } else {
      loading = null;
      host.replaceChildren(current.el, label);
    }
    if (chart) host.append(chart.el);
  };

  /* ----- Saying what can be tapped: the label, the chart, the first visit's pan ----- */

  /** The name of the thing a tap would use, with what a tap does, over it. */
  const label = h('div', { class: 'scene-label', attrs: { 'aria-live': 'polite' } });
  label.hidden = true;
  /** Where the town's camera was for the last frame, and an art pixel's size on screen. */
  let lookedAt: { camera: Point; cssPerArt: number } | null = null;
  /** Half the label's width for its words, and its height, in CSS pixels. */
  let labelHalf = 0;
  let labelTall = 0;
  /** The thing ringed and named this frame (`ringed`). */
  let ringedNow: string | null = null;
  /** Changes asked of the town's stage for its next frame. */
  let wantClose = false;
  let wantCut = false;
  /** The chart asked for from the menus before the town could show it. */
  let wantChart = false;
  /** When the first visit's pan began, on the app's clock; null while none is playing. */
  let panFrom: number | null = null;
  /** The harbour chart, while it is open, and which thing opened it. */
  let chart: (ChartPanel & { for: string }) | null = null;

  /** The hero is away on trips to a dungeon: the boat is out. */
  const away = (): boolean => idleRunOf(latest) !== null;

  /** The mooring with the boat away, in this palette's light; none until its print is in. */
  const waterOf = (palette: Palette): { water: Image } | null => {
    const print = sheet(`town/still/mooring.${palette.name}.webp`);
    if (!print.now) void print.load();
    return print.now && { water: print.now };
  };

  /** Somewhere on the chart is open and no trip has ever come home from it. */
  const somewhereNew = (): boolean =>
    dungeonsInOrder(content).some(
      (row) => dungeonStatus(latest, row.id, content)?.state === 'open',
    );

  const openChart = (by: string): void => {
    if (chart) return;
    const thing = town2Scene().things.find((t) => t.id === by);
    const use = thing?.use;
    const line =
      use && by === 'ferryman'
        ? away()
          ? FERRYMAN_AWAY
          : sayingFor(use, townTime(), visitsTo(shownPlay(), by))
        : null;
    const panel = chartPanel({
      content,
      state: () => latest,
      say: line && use ? { who: use.name.split(',')[0]!, line } : null,
      // Off in the boat, or home again: the chart closes on it.
      rowOut: (id) => {
        closeChart();
        sendIn(shell, id);
      },
      callHome: () => {
        closeChart();
        shell?.callHome?.();
      },
      close: () => closeChart(),
      // The day's modifier on each landing, by the shell's clock (S16).
      today: (id) => todaysModifier(shell, id),
    });
    chart = Object.assign(panel, { for: by });
    host.append(panel.el);
    panel.update(latest, clockNow);
    chartOpened(shell);
    // The boat has been found: the first visit's pan and the pointer have nothing left to show.
    remember(KEYS.pan);
    remember(KEYS.chart);
  };

  const closeChart = (): void => {
    if (!chart) return;
    chart.el.remove();
    chart = null;
    wantClose = true;
  };

  /** The label for this frame, worked out as it is drawn: its words and where they go. */
  let labelNow: { words: string; thing: Thing; look: StageLook; feet: Point } | null = null;

  /**
   * The thing a tap would use, ringed and named, by the camera of the frame
   * being drawn (the ring is drawn in it; the label laid over it after), so
   * neither trails a frame behind after a big move.
   */
  const frameLabel = (shown: Play, open: boolean, look: StageLook): void => {
    const near = ringed(town2Scene(), shown, open || panFrom !== null, PEOPLE);
    // An empty mooring is not ringed or named while the boat is out.
    const thing = near?.id === 'rowboat' && away() ? null : near;
    ringedNow = thing?.id ?? null;
    const words = thing ? labelFor(thing, PEOPLE) : null;
    labelNow = thing?.tap && words ? { words, thing, look, feet: shown.walker.at } : null;
  };

  /** The label over the thing a tap would use, placed by the camera of the frame just drawn. */
  const showLabel = (): void => {
    if (!labelNow) {
      label.hidden = true;
      return;
    }
    const { words, thing, look, feet } = labelNow;
    if (label.textContent !== words || label.hidden) {
      label.textContent = words;
      label.hidden = false;
      // Measured once for its words, not every frame.
      labelHalf = label.offsetWidth / 2;
      labelTall = label.offsetHeight;
    }
    const width = current.el.clientWidth || Infinity;
    const at = labelPlace(thing, feet, look, labelHalf, width, labelTall || undefined);
    if (!at) return;
    const place = `translate(${at.left}px, ${at.top}px) translate(-50%, -100%)`;
    if (label.style.transform !== place) label.style.transform = place;
    label.hidden = false;
  };

  /**
   * The first time the Town tab shows the town to a save that has never
   * rowed out (and not this page already): the camera pans to the boat and
   * back, once. Skipped by any tap.
   */
  const maybePan = (): void => {
    // Only over the town as painted: never a pan across a town still coming, or none at all.
    if (panned || panFrom !== null || clockNow === undefined || townLoading()) return;
    if (!art2Now()?.held()) return;
    panned = true;
    if (remembered(KEYS.pan) || Object.keys(latest.dungeons).length > 0 || away() || wantChart)
      return;
    panFrom = clockNow;
    remember(KEYS.pan);
  };

  /** The app's clock as of the last frame (`View.update`'s `now`). */
  let clockNow: number | undefined;

  showTown();

  /** Set while this view is updating, so a shell call that draws a frame does not come back in. */
  let busy = false;
  return {
    el: host,
    update: (next, now) => {
      if (busy) return;
      busy = true;
      try {
        if (now !== undefined) clockNow = now;
        latest = next;
        wear2(next);
        // The facts came in: the town can be walked, under the loading card until its picture comes.
        if (loading && !current.update && townReady()) showTown();
        current.update?.(next, now);
        // The menus asked for the chart: to the quay by the boat with it open, once the town is up.
        if (takeRequest(shell) === 'chart') wantChart = true;
        if (wantChart && townReady() && current.update) {
          wantChart = false;
          panFrom = null;
          panned = true;
          wantCut = true;
        }
        const open = play?.open ?? null;
        if (opensChart(open) && !chart) openChart(open!);
        chart?.update(next, now);
        if (current.update) {
          maybePan();
          showLabel();
        }
        if (loading) {
          loading.update();
          if (!townLoading()) {
            loading.el.remove();
            loading = null;
          }
        }
      } finally {
        busy = false;
      }
    },
  };
}

/** Puts the hero back at the start with nothing open. For tests. */
export function resetTown(): void {
  play = null;
  chosen = null;
  panned = false;
  forget2();
}

/** Where the town's camera was for the last frame drawn, and CSS pixels an art pixel. For scripts. */
let lastCamera: { camera: Point; cssPerArt: number } | null = null;
export function townCamera(): { camera: Point; cssPerArt: number } | null {
  return lastCamera;
}

/** Where the hero is, whether he is on his way somewhere, and what is open. For tests. */
export function heroAt(): { x: number; y: number; walking: boolean; open: string | null } {
  const play = shownPlay();
  return {
    x: play.walker.at.x,
    y: play.walker.at.y,
    walking: play.walker.path.length > 0 || play.heading !== null,
    open: play.open,
  };
}

/** Where things stand in town: as left, or the start before the tab has been shown. */
function shownPlay(): Play {
  return play ?? startPlay(START2);
}

/** The town's look, once it is coming. For tests and the frame-rate check. */
export function town2ArtNow(): Town2Art | null {
  return art2Now();
}
