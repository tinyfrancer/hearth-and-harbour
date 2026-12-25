# Lane C: scenes

**Next session: Cody's review of Thistlewood Burrow** (wave 21: on lane B's art, balanced on the
tables, open through the chart once lane A's PR 4 drops `comingSoon`), then the weak list below.

## BURROW READY

For lane A's PR 4 (wave 20, branch `lane-a/w20-burrow-open`): drop `comingSoon`. The `?burrow=1`
switch and every stand-in are gone (wave 21); the Burrow is a normal dungeon in the registry
(`dungeons.ts`, `plans.ts`), landed at lane B's `thistlewood_burrow` spot on the chart, and the
boat rows there only when `mayEnter` says so. Its idle rooms are unchanged (your content case
holds them to the plan).

## NUMBERS FOR LANE A (wave 21: these replace wave 20's)

Measured on `main` after lane B's batch 4 (#97, #98), with the hero built from the tables
(`tier2State`: Melee, Defence and Vitality 40; salt-iron helm, plate, greaves, kite shield and
longsword, the red cloak; 20 cooked swordfish) and the careful scripted player at a person's
0.4 s, **over 120 seeds** (the twelve fixed ones and 108 more; two sets of 60 measured apart, both
given where they disagree). The scene's finished rules and rooms (the dressing props, the
flagstones) are what was played; the art does not touch a rule.

**The cast: no change. Wave 20's ask (PR #96, defence up and hit points down) is withdrawn.** On
your rows as they are the careful level-40 player clears **113 of 120** (median 9.0 min, lowest
health 38% on the median run), one who never lights a lantern **24**, a careful level-30 player
**36**: all on target. (Wave 20 reported 22 of 48 at level 30 on these rows; this session could
not reproduce it on today's code and rooms, where level 30 fails as it should.)

**The days** (rewards unchanged in every row):

| Day               | As it is on `main`                                                | Clears now | Asked                                                     | Clears asked | Harder, asked           |
| ----------------- | ----------------------------------------------------------------- | ---------- | --------------------------------------------------------- | ------------ | ----------------------- |
| `thick_caps`      | foeHealth 1.2, foeSpeed 0.8                                       | 109        | **no change**                                             |              | clear +17% (10.5 min)   |
| `fierce_brambles` | foeDamage 1.1, **foeHealth 0.95**: loses no more than a plain day | 108        | **`{ foeDamage: 1.08, loot: 1.1 }`** (no foeHealth)       | 105          | lost to blows +9%       |
| `swift_hounds`    | foeSpeed 1.1, **foeHealth 0.93**: loses less than a plain day     | 109        | **`{ foeSpeed: 1.08, xp: 1.15 }`** (no foeHealth)         | 105          | lost to blows +5%       |
| `short_rations`   | foodHeals 0.8, foeHealth 0.9 (shared with the grotto)             | 104        | **no change** (no `lean_rations` row needed)              |              | food per hit point +19% |
| `deep_gloom`      | darker, **heroDamage 0.9**, foeSpeed 0.9                          | **97**     | **heroDamage 0.95** (darker, foeSpeed 0.9, xp, loot kept) | 109          | clear +7% (9.6 min)     |

Plain: 113 of 120, lost to blows 712 (mean), clear 8.9 min (mean). Lane A's target is ten of
twelve, 100 of 120. Fierce Brambles and Swift Hounds as written lose their foes' health faster
than their blows add up, so on the whole they cost less than a plain day; Deep Gloom at 0.9
clears 52 of the first 60 and 45 of the next. Until your rows read as asked,
`tests/scene/burrowRun.test.ts` plays these three as asked (`ASKED`); once they do, it plays your
rows, which are the same numbers, so either order of merging is green.

The challenges' numbers suit the run as it plays: of 113 careful clears, the median is 9.0 minutes
(Quick Through the Warren asks eight: a stretch), the median hit points lost to blows 723 (Barely
Brambled asks 450: a hard one).

## The cave's map

Three rooms in `src/scene/tidepool.ts`, each 26 x 10 tiles (624 x 240 art pixels: drawn at the
largest whole scale the room fits, 4 on an 844 x 390 phone at 3x, the camera held still with the
room centred), no tide, drawn in lane B's
`'tidepool'` theme (its tiles, doors, day light and palette; every `L` is a shaft of sun, not a
lantern). Lessons in `src/scene/lessons.ts` (`CAVE_LESSONS`), in this order.

| Room      | Who (col, row)                                                                          | Found                                   | Lessons                                         |
| --------- | --------------------------------------------------------------------------------------- | --------------------------------------- | ----------------------------------------------- |
| `landing` | dock rat (20, 4), far enough off to be met only after the walk                          | 4 cooked shrimp at (8, 3), by the crate | walk; attack; door                              |
| `pools`   | three rats under the pool (12–15, 6–7); two sand crabs by the far door (22, 4), (21, 7) |                                         | wide swing; heavy blow (brace or step out); eat |
| `snapper` | Old Snapper (16, 5); the end (14, 2)                                                    |                                         | eat (at the latest); the boss                   |

Props (B15 letters, `ground.ts`): `P` rock pool, `G` kelp, `S` starfish, `E` anemones, `W`
driftwood, `H` a boat's ribs; each solid on its tile.

## The town's map

Everything is in art pixels; walking tiles are 24 (`TOWN2_TILE`). The town is lane B's
(`src/art/town2/`): 60 x 89 tiles, 1440 x 2136, laid out by `town2Layout()` and walked on
`town2Walk()`. This lane adds only footprints for the townsfolk, words, lookouts and taps
(`src/scene/town2.ts`).

| Rows  | What                                                                                             |
| ----- | ------------------------------------------------------------------------------------------------ |
| 0–8   | The forest (solid); its back-row pines are scenery, the front row (row 9) can be tapped          |
| 9–45  | Grass: the road north, your house (cols 34–47, rows 22–27) with its garden fence, the oak, pines |
| 40–45 | The tavern (cols 3–23) and the smithy (cols 34–51), fronts on row 45                             |
| 46–59 | The square: well, stall, benches, lamps, notice board; the quay's cargo along rows 57–59         |
| 57–64 | The beach west of the quay, down its stairs                                                      |
| 60    | The quay wall; the pier (cols 27–30) runs out to row 77                                          |
| 61–88 | Sea: the rowing boat, the ship, the rock and its wreck, two buoys                                |

- Townsfolk (`TOWNSFOLK2_AT`): smith (40, 48), trader (13, 53), captain (28, 64) on the pier; the
  villagers alewife (17, 46) and docker (38, 58). Each stands on a tile of their own (solid), is
  talked to from the side(s) listed at a talking point (`Thing.stand`) far enough off not to
  overlap, breathes, and casts a contact shadow laid into the ground when it is painted.
- Strollers (`STROLLERS2`, routes in `TOWNSFOLK2_AT.stroll`): the market woman from (6, 53) up to
  (6, 51) and west to (2, 51), 40 px/s, resting 4 s at each end; the old man from (34, 54) up to
  (34, 52) and east to (41, 52), 30 px/s, resting 5 s. Never solid, tapped where they are, their
  shadows cut from the ground as they walk; nobody else is sent to stand on their tiles.
- Start: lane B's `TOWN2_START` (26, 56); the boat lands him at (18, 59).
- The way out (wave 15): the ferryman stands at (16, 59), talked to from (18, 59); the boat's sign
  stands on (14, 59) and the bow lantern rides in the boat, both placed by this scene
  (`STAND_IN_PIECES`). The boat, the ferryman and the sign open the harbour chart.
- Scenery only (no tap, no words): forest pines with nowhere to stand beside them. `buoy-far`
  (moved by lane B to foot (840, 2084)) is tapped like the near buoy, looked at from (30, 77).

## The grotto's map

Five rooms in `src/scene/grotto.ts` (each sketched in a comment above its rows), read by
`buildDungeon` (`src/scene/dungeon.ts`) through `readGround` (`src/scene/ground.ts`, which has the
key: `#` rock, `.` rock floor, `:` dry sand, `=` planks, `~` deep water, `,` shallows, `0`-`3` sand
the tide reaches by height, `s` start, `x` end, `B`/`D` cell bars of the first and second wave,
`K C T A R N` props, `L` a lantern on the rock, any other lower-case letter a door). The tide
(`src/scene/tide.ts`) has four levels; one level over a tile is shallows, two is deep water.
Tiles are 24 art pixels (`DUNGEON = C_SCALE`): every room is 34 across (816 px, a little over two
sideways screens of 360), with two rows of rock on top so lane B's wall is two tall over the
floor (the lanterns hang on the second).

Every door is in a side wall (the room's first or last column) and is drawn with lane B's
side-wall door piece (`dungeonDoor2`, B13: 2 x 3 tiles, its door cell the middle of the inner
column, the outer column past the room's edge), turned to the open ground beside it
(`doorPieces`, `grottoArt.ts`). The ground is painted with every door barred; the open piece and
the ground its light from beyond reaches are laid over it (`doorPaints`, `RoomLook.doorsAt`),
fading in as the room is cleared. A door is still one walkable cell; its whole piece is its tap
target (`doorUnder`), and a tap or a held finger anywhere on it walks to that cell (`aim`).

| Room     | Tiles   | Doors              | Who (col, row)                                                          | The tide here                                                                                        |
| -------- | ------- | ------------------ | ----------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| `pools`  | 34 x 13 | `a` east (33, 6)   | giant crab (28, 6), (31, 9)                                             | a sandbar over the channel: the short way at low water, wading at 1, gone at 2; the ledge goes round |
| `store`  | 34 x 13 | `a` west, `b` east | deckhand (12, 4), (22, 6); powder monkey (29, 3)                        | the sand below the plank deck floods to shallows: kegs go out in water, but you wade                 |
| `bridge` | 34 x 13 | `b` west, `c` east | deckhand (28, 5), (31, 6), (31, 3); parrot, perches (14, 3) and (18, 9) | the bridge never floods; sandbars below are a second way only at low water, and reach the low perch  |
| `brig`   | 34 x 14 | `c` west, `d` east | two waves of two, behind bars `B` then `D`                              | stone floor; the sea wells up through the grating and pushes the fight out to the walls              |
| `cove`   | 34 x 14 | `d` west           | Brinebeard (24, 5); help comes ashore at (7, 6) and (28, 6)             | his own tide: out until he calls it at two thirds, then up a level every 5 s to high water           |

- Every room keeps its doors' inside tiles and the start dry at every level; at low water each
  room is one floor; ground only gets wetter as the water rises, so anywhere dry at a high tide
  rejoins the floor when it falls (the cycle always comes back to low); the cove is one floor at
  every level. `tests/scene/grotto.test.ts` holds all of it, and that every wash-off lands within
  five tiles.
- Lanterns (`L`) hang on the wall's second row, over the face; `grottoArt.test.ts` holds that
  each one's post stands at the wall's foot, on the face over the floor.

## The burrow's map

Five rooms in `src/scene/burrow.ts` (each sketched above its rows), 34 x 13 tiles like the
grotto's, run in this order: `hollow` -> `watch` -> `gallery` -> `run` -> `sett` (the boss's).
Its mechanic is light (`mechanic: 'light'` on the plan, `src/scene/light.ts`): every room is
dark but for the pools of lanterns on posts, `Y` burning as the room is written and `Q` waiting
to be lit. Props: `M` toadstools, `O` root tangle, `U` bramble patch, `V` mossy stone, `F` fallen
log, `J` the root throne, `I` a mushroom dwelling, `X` a larder, `Z` a court bench; each solid on
its tile, as are the posts. Floors: `.` earth, `:` leaf litter, `=` the sett's flagstones (lane
B's `'burrow'` theme). No tide.

| Room      | Lanterns (lit / to light) | Who                                                   | About                                                         |
| --------- | ------------------------- | ----------------------------------------------------- | ------------------------------------------------------------- |
| `hollow`  | 1 / 2                     | three spore puffs                                     | the dark, and that puffs creep only in it                     |
| `watch`   | 1 / 2                     | two cap guards, two puffs                             | guards that block in front and turn slowly                    |
| `gallery` | 1 / 3                     | two lantern moths, two puffs, a cap guard             | moths put lanterns out; hit one to stop it                    |
| `run`     | 1 / 3                     | two bramble hounds, a moth, a puff                    | a hound's charge down a marked lane; it sticks where it stops |
| `sett`    | 2 / 4                     | the king; his calls (two puffs, a moth, then a hound) | three phases: slams; going under; enraged                     |

The rules, each in a sentence (all in `light.ts`'s header, numbers beside them):

- A point is lit inside a burning lantern's pool (out to its ragged edge) and not in a spore cloud.
- Tap a lantern: he walks beside it (in front of the post where there is floor) and lights it in
  1.2 s, striking nothing meanwhile; a blow that lands puts the match out; any other order ends it.
- In the dark his blows land 0.55 as often and blows at him find him as if his defence were 0.35
  of itself; a heavy blow begun in the light is marked 0.5 s longer. Marks are never dimmed.
- Puffs creep only in the dark and burst into a spore cloud when they fall; a cloud stings every
  second and burns off within 1.5 s in a pool.
- A cap guard blocks every blow from in front (no dice rolled) and turns to face him 1.2 s late;
  a guard that has swung is open for 1.5 s; a brace staggers it.
- A hound marks a lane (drawn edged, filling as it comes, chevrons the way it runs), charges down
  it, and sticks where it stops for 2.6 s; a lane ending at a lantern puts it out.
- A moth flies to the nearest burning lantern and puts it out after 4 s unless hit (which starts
  it over); with nothing burning it fights like anything else.
- The king: slams (phase 1); goes under and comes up beneath him in the dark, or, if he stands in
  a lantern's light, at that lantern (putting it out) and dazzled for 2.5 s (phase 2); quicker
  in everything (phase 3). Each phase calls help.
- A darker day (`darker`, any dungeon whose light is a rule): a lantern takes 1.25 times as long
  to light, and his own small light is drawn smaller. Elsewhere `darker` is as wave 18 has it.

The lanterns' states are kept in the run (`Battle.lamps`, room -> burning) and so in the kept-run
blob (`RUN_SCENE_VERSION` 3: a run kept by an older build is not resumed, and what it picked up
is still paid, as before). Each mask of burning lanterns is its own painted look of the room
(`litRoom`, `Room.lit`, painted in the worker), switched to once its ground is in.

## Done

- S18, the house (Dec 2026): the town's house has a **Go in** button (`Opens` gains
  `{ house: true }`, `Shell` gains `openHouse`). The account is in `docs/status/lane-a.md`.

- **Wave 21: Thistlewood Burrow on lane B's art, balanced on the tables, ready to open.** One PR
  (#100). The grotto and the cave did not move: `grottoRun`, `caveRun`, `scaleTimeline`,
  `grottoRules`, `modifierRun` and every grotto and cave test pass with their expectations
  untouched. Review sheets in `/home/claude/lane-shots/w21-c/` (`balance.txt`, `frames.txt`,
  `burrow.gif`).
  - **Taken from wave 20's interrupted branch** (`lane-c/w20-burrow-finish`, read as a quarry):
    the dark worked out once per look of a room, in the worker with its ground (`DarkLayers`:
    each pixel's level and the ground as lit), the hero's own pool put together by lookup from it
    each frame (`OwnLight`, `heroLightPixels`), and a rule for how a room's dark is painted
    (`NightRule`: `SHIFTED`, the grotto's darker day exactly as wave 18 had it; `BURROW_NIGHT`,
    lane B's night ramp, a palette a level, lights and glows keeping their colour); figures in the
    Burrow drawn in the palette of the level at their feet (a creature in the dark is a dim shape
    with its own small lights, as lane B drew them); props and doors kept across a room's lantern
    looks (`litPicture`), so lighting a lantern paints again only what its light reaches; the
    overlay cut into patches (`overlayClusters`, `stage.ts`); lane B's lantern frames (catching,
    burning, snuffed), spore clouds, mound and eruption; the fungus glow along the walls; the
    creatures' own moves (swell and burst, block and turn, crouch, charge and stuck, hover and
    snuff); faces drawn once; `foeXp` for the fight's experience (lane A's ask); the lantern hint
    counted learned when he lights one unbidden; a hint for the king's dazzle; the dressing props
    (`I` mushroom dwelling, `X` larder, `Z` court bench), leaf litter and the sett's flagstones;
    `frameCost.test.ts`. **Dropped**: its experiment switches (`NODARK`, `NOOVER`,
    `SCRATCH_AIM`, `SCRATCH_GUARD`) and its review-only settling (it was for the preview).
  - **The king's own moves** (drawing only): lane B's `burrow` as he goes under (a `dive` effect
    says when and where; then the mound), `erupt` as he comes up over the eruption, then `stunned`,
    looping, while dazzled; his box and `mid` (−9) from lane B's sizes, so his bar, rings, taps and
    shadow centre on his body. A looping move's frame is wrapped to its count, so it is a few
    cached pictures, not a new one every step.
  - **Every stand-in gone** (`fromLaneB.ts`): the prop and lantern stand-ins, the king's, the
    "Stand-in art" tag, the guard's code-drawn shield (lane B's guard holds its own).
  - **The preview switch gone**: `preview.ts` deleted; the chart lands the Burrow at lane B's
    `thistlewood_burrow` spot and rows there only when lane A's `mayEnter` says so.
  - **A boss's words kept clear of the top panels**: where they would sit under them (the king by
    the north wall), they are drawn under his feet with the tail up (`speech`). The dazzle hint is
    shorter: it was cut off at the end of its box at 844 x 390.
  - **Balance on the tables** (`burrowRun.test.ts`, `burrowBot.ts`; NUMBERS FOR LANE A above,
    `balance.txt`): the hero and the cast from the tables; plain, careless and level-30 cases on
    the twelve fixed seeds; each day against a plain day on 24 seeds (on twelve the medians wander
    by as much as a day's trade); three days played as asked until lane A's rows read so.
  - **No tick lost to frames that are not whole milliseconds** (`advanceBattle`, `TICK_HAIR`):
    frames that came to a hair under a 100 ms tick in floating point (16.7 + 16.7 + 16.6, or a
    phone's 1000 / 60) had the tick taken as already passed, and lost: at 1000 / 60 about four
    ticks in ten. Every dungeon's fight in the browser ran at roughly half to two-thirds of the
    pace its balance tests measure in 100 ms steps (found because the first browser run of the
    Burrow took 12:16 against the bot's median 9). The same bot stepped in 16.7 ms frames now
    clears 23 of 24 in a median 8.9 minutes, as in 100 ms steps. A test holds it
    (`battle.test.ts`, three kinds of frame); every expectation in 100 ms steps is unchanged.
  - **A landing's name runs inward near the chart's edge** (`NAME_EDGE`, `data-side`): the
    Burrow's landing is near the left edge and its name was cut off there.
  - **Frame rate** in the king's fight, 4x CPU throttle, 844 x 390 at 3x (`frames.txt`): 53.5 fps
    over 160 s (median frame 16.7 ms, 87 frames over 40 ms, 11 over 100 ms); 55 or more in five
    of eight 20 s windows, down to 46 where his phases turn (help called, lanterns put out, new
    looks of the room painted). Wave 19 measured 35.6 there. Short of the 55 asked for over the
    whole fight; a CPU profile puts half the time in the browser's own drawing (software here)
    and no script function over 3%.
  - **Played in the browser** (production build of this branch, 844 x 390 at 3x, touch, the
    scripted player at the controls, with lane A's PR 4 opening and the asked days applied at
    build time in a scratch build only), after the tick fix:
    - **A plain day** (the day nulled in the scratch build): cleared in 6:54, 100 health left;
      every room, lanterns lit and put out, clouds, a hound's charge, a guard's block, the hints
      (the lantern hint counted learned, as the bot lights unbidden), the king in each phase and
      each move (slam marked, sinking, mound, eruption marked, climbing out, stunned at the lantern,
      the third phase's slam), the results card with its first clear and a new challenge.
    - **Fierce Brambles** (the day by the page's date, as asked of lane A): cleared in 7:52, two
      challenges new; **reloaded in the gallery** mid-fight: "Back where you were", the same room,
      health and lanterns, and on to the king after Resume.
    - Before the fix the same plain run took 12:16, ate all 20 fish and lost 950 (kept in
      `before-tick-fix/`).
    - The chart with the Burrow picked (`chart-burrow-*.png`), at 844 x 390 and 390 x 844.

- **Wave 19: Thistlewood Burrow (plan S23), designed and built, still locked.** The second
  dungeon on the general code: a plan module (`burrow.ts`), a registry row (`dungeons.ts`,
  `plans.ts`), its foes' moves as rows (`foes.ts`: `BURROW_KINDS`), light as a reusable,
  data-driven rule (`light.ts`, chosen by the plan's `mechanic`), lanterns as tappable props
  (`tendLamp`, their state in the run and the kept-run blob), spore clouds as timed ground
  effects, the moth's aim, the king's three phases. Lane A's row (#82) is on `main` and the run
  fights by it (`castOf`: the tables win); the stand-in row and cast this lane carried until then
  are deleted. The grotto and the cave did not move: `grottoRun`, `caveRun`, `scaleTimeline`,
  `grottoRules`, `modifierRun` and every grotto and cave test pass with their expectations
  untouched. Review sheets in `/home/claude/lane-shots/w19-c/` (with `balance.txt`).
  - **The way in** was a temporary `?burrow=1` switch, deleted in wave 21.
  - **General paths, no grotto-only assumptions left:** statistics, the day's modifier,
    challenges, the results card, the tracker, resume, the HUD's layout and Row out again all take
    the Burrow as they take the grotto. The dark of the darker day is now `isDark(room)` for any
    room whose light is a rule, and its pools are the rules' pools (`lightsOf`, `heroPoolIn`).
    `darker` has a generic meaning where light is a rule (slower lighting, `DARKER_LIGHTING`), and
    its wave 18 meaning everywhere else.
  - **Fairness, held by tests** (`burrow.test.ts`): every heavy blow is marked before it lands
    (puff, guard, hound, king, eruption), long enough to walk out of its worst spot; every mark is
    drawn in its own full colours over a dark room, whether the foe making it is dimmed or not
    (pixels compared); the dark may hide bodies, never marks.
  - **Deterministic:** no new dice. The dark's aim multiplies the existing roll; the guard's block
    rolls nothing. A Burrow run comes to the same thing however its time is cut, and one kept and
    restored mid-run goes on exactly as the unbroken run, its lanterns and clouds and all.
  - **First-run hints** (`BURROW_LESSONS`, remembered as `burrow.lesson.<id>`): lighting a lantern
    (blocking, the first time he stands in the dark with something awake); the moth (blocking,
    the first time one is at a lantern); the guard's front (not blocking, after a first block).
  - **Balance by a scripted player** (`burrowBot.ts`, `burrowRun.test.ts`; numbers below and in
    `balance.txt`), on the cast as this lane asks lane A for it (Needs).
  - **The results card** counts a clear as settling does (`clearCounts`): a review clear of a
    landing to come shows no first-clear or challenge rewards it will not pay.
  - **Looked at in the browser** (production build, the switch, 844 x 390 at 3x, touch, the bot
    at the controls; 932 x 430 and 667 x 375 to the second room): every room, a lantern lit, a moth
    at a lantern, a cloud, a hound's lane, each of the king's phases, the results, the hints, the
    locked silhouette without the switch. Changed from what they showed: the hero stood behind a
    post to light it (he now stands in front of it where there is floor), a moth hid in its
    post (it now hovers beside it), a hound's lane was edged only at its ends (now all round, its
    fill stronger), the floor's sand patches read as light (gone), and the card promised a review
    clear's rewards (no longer).
  - **Stand-in art** until lane B's was in (all replaced in wave 21).
  - **The numbers that work** (the asked cast, 20 swordfish, a person's 0.4 s to react; twelve
    fixed seeds, then 60 more as a check):

    | Who                                     | Fixed 12 | Median clear | Lowest (median) | 60 more |
    | --------------------------------------- | -------- | ------------ | --------------- | ------- |
    | Careful, level 40, best tier-2 gear     | 12       | 8.8 min      | 39%             | 55      |
    | Careless (never lights), level 40       | 2        | 10.6 min     | 0%              |         |
    | Careful, level 30, the same gear (coat) | 3        | 11.0 min     | 0%              | 23      |
    | Careful, level 40, lane A's first pass  | 1        | 14.1 min     |                 |         |

    The days (careful, level 40, fixed 12; target 10 and harder in the stated way): Thick Caps
    11 (clear 10.4 min against 8.8); Fierce Brambles 11 (868 lost to blows against 655); Swift
    Hounds 10 (808 lost); Short Rations 12 (more food per hit point lost, as the test holds); Deep
    Gloom 9 as it stands, 10 at hero damage 0.9 (9.7 min).

- **Wave 18: replay polish, on lane A's wave 18 trades (#79).** Two PRs: C18a (#80) changed the two
  cases that read `no_rations` from the tables to give the no-food flag whole, so lane A's #79
  could go green (checked on `main` and on `main` with #79 merged in); C18 (this one) the rest.
  No grotto or cave rule, position, pace or number moved: `grottoRun`, `scaleTimeline`, `caveRun`,
  `grottoRules` and every plain balance case pass with their expectations untouched. Review sheets
  in `/home/claude/lane-shots/w18-c/`.
  - **Every grotto day held to lane A's target** (`modifierRun.test.ts`, data-driven over the
    grotto's pool, directions read from the effects, never the ids): cleared on at least 10 of 12
    seeds by the careful player at combat 20, and harder than a plain day in its stated way: a
    longer median clear (foes' health up, or the hero's blows softer) by at least a twenty-fifth,
    more lost to blows (foes' damage or swing up, a faster tide) by at least a fiftieth, more food
    eaten (food healing less) on the whole and by a seventh per hit point lost. Measured on `main`
    (`modifiers.txt`): plain 12 of 12, 8.2 min, 406 lost; thick skulls 12, 9.8 min; angry crew 11,
    422 lost; quick tempers 10, 441; spring tide 10, 447; short rations 11 (food per hit point
    +28%); unlit lamps 11, 8.9 min. Every day meets it; quick tempers and spring tide sit on the
    line. The no-food flag keeps its own case (0 of 12).
  - **Short Rations wired once** (`modifiedFighter`, `modifiedHeals`, `foodShare` in
    `modifiers.ts`): the food slot's fish and every kind found heal by lane A's `foodUnder` from
    the moment the boat rows out (kept in the run, so a reload keeps it); the Eat button carries
    "−20%" in its corner and says so to a screen reader; the chart and the results card word it
    by lane A's `effectWords`; the statistics count what is eaten as before. A day of rewards alone
    is still the same objects (a test).
  - **The chart's panel on a phone** (`chartPanel.ts`): the sheet fills the Town tab and never
    scrolls as a whole. Without scrolling: the map (cropped from above and below round the
    landing picked, never shrunk: `chartShiftY`; 296 to 300 CSS tall at 390 x 844, 192 to 210 at
    360 x 740), lane B's seal beside the name once cleared (gold with every challenge done) and the
    state; today's modifier with its icon and plain effect; the challenges as a row of 48-pixel
    medals (tap one for its words in a line over the day's, tap again to put it away; each says
    its words to a screen reader), a medal done since the chart last showed it glinting once
    (lane B's `'new'` frames; this page's memory); "Level 20 · you 19" beside them; Row out and
    Send him in side by side. The rest (the line, clears and best time, what to bring, a warning,
    an unlock) scrolls in its own box with a fade and "More ▾" while there is more. The
    ferryman's word lies along the top of the map. The pennants are lane B's `chartPennant2`, as
    before.
  - **The results card** (`runCard.ts`, laid out for 844 x 390, 932 x 430 and 667 x 375): heading
    and time along the top; how it went on the left (the line in two lines at the most, the
    statistics flowing as many to a row as fit, each challenge met with "New!" and the glinting
    medal); what it earns on the right (the first clear's and each new challenge's rewards on the
    card itself, `runRewards`, as lane A's `settleRun` will pay them; the day's modifier on a line
    of its own with its icon and what it added, its full effect on a long press; what comes home),
    each column scrolling on its own if it must; Row out again and Back to town along the foot,
    whole, 48 pixels, clear of the edge, inside the safe area.
  - **A darker day looks and plays dark** (`grottoArt.ts`: `shadeAt`, `darkenPixels`, `HeroLight`,
    `litness`; `inTheDark` in `fightArt.ts`): beyond the lanterns' smaller pools (lane B's pools
    and their ragged edges) the floor goes toward the cave's night in two bands (to 0.6 of its
    colour at a pool's edge, 0.3 beyond); props, barred doors and contact shadows as dark as the
    ground they stand on; the hero carries a pool of his own (the floor as lane B's light leaves
    it, its heart a step lighter, its edge a band); a foe out of every pool is drawn as a dim
    shape. Heavy blows' rings, marked ground, health bars and words are drawn over it and never
    dimmed, and the sea's warning stays a step darker than the ground round it (a test). The room
    as a whole: 62 to 33 in mean luminance on the canvas (was 56 in wave 17: about a tenth). Plain
    days pixel for pixel as before (a test; the same canvas luminance in the browser).
  - **Three in a knot** (`apart.ts`): those the pairs' rule leaves overlapping, three or more joined
    by overlaps, are looked at again where they are shown, the lower-ranked giving way further, to
    a tile at the most as the knot draws tight (`APART_CHAIN`, `APART_TIGHT`). Two alone are drawn
    exactly as before (a test over every distance). The cove arrangement that knotted: 21 pixels of
    overlap left by the pairs' rule, 10 now (`knot-before-after.png`). Drawing only.
  - **The tracker** in a 16-pixel hand, three lines at the most (`TRACKER_LINES`): what can still be
    had first (one against the clock first of those), then waiting, met, lost last; its box 264 by
    64 (`HUD_SIZES.tracker`; `hudFit.test.ts` still passes at every size).
  - **Row out again** finds the first room still painted: the first room of a dungeon is never let
    go during a run (`showRoom`), so going straight back from the card needs nothing painted.
  - **A tap under a control is never needed** in a room the camera travels: from anywhere he
    stands some cell nearer to any place in the room is in view and clear (`reachView.test.ts`,
    every room at 844 x 390 with and without a notch and at 667 x 375); and the camera eases toward
    framing the foe he fights (`framedFocus` in `hud.ts`, `targetBox` and `FRAME_SPEED` in
    `dungeonView.ts`), so a bow's foe picked off below or to the side is never hidden under a
    control (the test fails without it). Drawing only.
  - **Lane B's optional pieces**: the bow lantern's pennant stirs (`pieceFrameAt`,
    `town2PieceFrame`). Medium markers looked at over the square and the quay by day and at dusk
    (`markers-small-medium.png`): in play the square shows few markers and the small ones read;
    left small. The turned standing hero looked at true size on lane B's sheet: it reads as
    squeezed in the face and the iron turned left reads oddly; the idle stays front-on.
  - **Checked** in headless Chromium, production build, 3x, touch: the chart at 390 x 844 and
    360 x 740 for both dungeons (Row out's top at 654 and 550, inside the sheet), a medal tapped;
    the results card at 844 x 390 (first clear with its rewards), 932 x 430 (a repeat with new
    challenges), 667 x 375 (a knock-out), and 844 x 390 with a notch's and home bar's safe area
    (simulated by padding: `env()` cannot be set in Chromium); the grotto played through by its
    scripted player at the controls of the real app on the day's modifier (the page's clock shifted
    by whole days): Unlit Lamps cleared in 9:30 (342 lost, 16 eaten); Short Rations knocked out in
    the cove at 7:18 with all 20 cod eaten (a level-19 save; the Eat button read "−20%" and its
    fish healed 16, not 20); Thick Skulls cleared in 10:31; An Angry Crew in 8:05.

- **Wave 17, second PR: S16 in play, on lane A's contract (#73) and lane B's pictures (#72).**
  Nothing here is a stand-in: a stand-in of the contract was written behind `fromLaneA.ts` while
  #73 was not on `main`, and deleted when it landed. Every grotto and cave balance case that was
  here passes with its expectations untouched; a plain run is the run it always was (a run without
  a modifier never passes through any of it; a modifier of rewards alone is proved tick for tick
  identical to a plain run). Review sheets in `/home/claude/lane-shots/w17-c/`.
  - **What a run did** (`runStats`, `runSpoils` in `modifiers.ts`; `Battle.count`): counted from the
    fight as it happens, never read by a rule: hit points lost to blows after a brace's halving
    (the sea's wash is not a blow), heavy blows (and cannon volleys) braced, and stepped out of (a
    mark he stood in while it was marked and was clear of when it landed: `Telegraph.stoodIn`);
    food eaten from the slot and found; kills; knocked out; time from rowing out to the boss's fall
    (the run's clock, which stops behind the prompt, through a pause and while the page is away;
    the beat after the last blow left out). Reported in every settle and in the kept run's spoils
    with `dungeon` and `modifier`. `RUN_SCENE_VERSION` 2: a version-1 run is settled from its
    spoils, as before. A run reloaded half way counts exactly what the unbroken run does (a test,
    plain and under a modifier).
  - **The day's modifier in play** (`modifiers.ts`, generic from its effects, no code per
    modifier): read once from `shell.todaysModifier` as the boat rows out and kept in the run (a run
    across midnight keeps it, and keeps what it does); foe health, damage and swing by lane A's
    `foeUnder` on the rows the run starts with, hero damage by `heroMaxHitUnder`, the tide's pace
    (`cycleTide(clock, pace)`, `Battle.mods.tidePace`), no food (`foodProblem` says `banned`: the
    Eat button reads "No food", struck through, and does nothing), darker (every light pool
    `DARKER_LIGHT`, 0.45, as wide: `Room.dim`, `dimDungeon`, painted in the worker; drawing only).
    Loot, coins and XP are settling's (`spoilsUnder` for the card). A boss's cannon keeps its own
    damage (it is not his blow).
  - **Balance under each modifier** (`modifierRun.test.ts`, the grotto's careful player at combat
    20, twelve seeds; plain: 12 of 12, median 8.2 minutes, 406 lost): thick skulls 4 of 12, 10.2
    minutes; angry crew 3, 482 lost; quick tempers 5, 475 lost; spring tide 9, 428 lost; unlit
    lamps 8, 8.8 minutes; **no rations 0 of 12** (he falls in the first rooms without the 18 fish
    he eats on a plain day, at combat 20 and 28 alike: lane A's to decide, below). The cave's
    novice clears every seed under slack tide (lowest health 14 against 7) and rich pickings (the
    same runs exactly).
  - **Challenges in play** (`runCard.ts`; judged only by lane A's `challengeMet`): the chart's
    landing shows today's modifier (lane B's `modifierIcon`, its name, lane A's `effectWords`) and
    the dungeon's challenges with a medal each, done or to do, and a pennant beside each landing
    with a modifier today (`chartPennant2`). In a run, a quiet tracker in the lesson's corner (never
    both; a slot in `hudLayout`) lists what can still be met: a challenge is open while the run,
    cleared now, would meet it, lost (struck through) once it no longer would, waiting until it
    would (brace three), met (green); a time challenge shows its clock; one only another day can
    meet is left out. It folds to one 48-pixel button, and once folded starts folded on later runs
    (`run.tracker.off`). The results card (two columns, buttons always in view): time, damage,
    eaten, braced, stepped out, kills; each challenge met, new ones with lane B's medal glinting
    once by the page's clock; the modifier and what it added; what the bank gets; **Row out again**
    and **Back to town**.
  - **Idle runs** (lane A's part 2 is not on `main`): the chart offers **Send him in** for a
    cleared dungeon `mayIdle` allows, through `shell.sendIdle` (none without it); with an idle run
    under way (`GameState.idleRun`) it says he is away there, the boat is gone from its mooring (open
    water from the still laid over it, its lantern with it, no marker, ring, label, beacon or
    pointer) and the ferryman has a line of his own.
  - **Checked** in headless Chromium, production build, 3x, touch: the cave through from the
    landing under slack tide (cleared in 2:55, three challenges new); the grotto through under unlit
    lamps by its scripted player at the controls; first clear, a repeat meeting new challenges under
    rich pickings, and a knock-out in the cove; the chart's panel for both dungeons; the captain's
    fight at 4x CPU throttle with the tracker showing: 58.8 fps, median 16.7 ms, 2 frames over 40 ms
    in 20 s.

- **Wave 17, first PR: wave 16's weak spots.** No grotto or cave rule, position, pace, event or
  number moved: `scaleTimeline.test.ts`, `grottoRun.test.ts` (its three cases), `grottoRules.test.ts`
  and `caveRun.test.ts` pass with their expectations untouched. Review sheets in
  `/home/claude/lane-shots/w17-c/`.
  - **Old Snapper round his body** (`bodyMid` in `foes.ts`): lane B's `mid` (B16), mirrored as he
    turns, for any foe that declares one: his tap box (`foeAt`), contact shadow, target and rally
    rings, health bar, the overlay's box, the room name's keep-clear box and the lessons' ring all
    centre on the middle of his body; drawn apart with `half = box.w / 2 - |mid|` (ahead of him,
    27, as before). A tap on a hero standing at his head no longer picks him
    (`snapper-box-before-after.png`).
  - **The controls laid out round the room** (`hud.ts`): `hudLayout` places every control
    (health, target or boss, Leave, the tide, the bar laid out for three buttons, the lesson, a slot
    for S16's tracker) inside the safe area, read from a probe padded by `env(safe-area-inset-*)`,
    and the view puts each panel at its box (fixed heights in `scene.css`, `HUD_SIZES`). A dungeon
    seen whole (the cave) is drawn at the largest whole scale at which no walkable cell, door or
    foe's place is under a control or a notch, nudged off the middle by whole art pixels where it
    must be (`roomFit`; the stage's `holdOffset`); one the camera travels (the grotto) takes the
    controls' bands as its insets (`hudBands`; `DUNGEON_INSETS` top 64 to 72 for the target's 62-tall
    panel). Where the top is too narrow for hero, target, tide and Leave in a row, the tide's gauge
    goes under Leave. `hudFit.test.ts` walks every room of both dungeons at 844 x 390, 932 x 430,
    852 x 393 (each with and without a notch's safe area) and 667 x 375. In the browser at 844 x 390
    the cave's first room had 12 walkable cells under the lesson card and the snapper's 3; now none,
    still at 4x (`hud-cave-landing-844-before-after.png`, `hud-three-sizes.png`). With a notch the
    cave drops to 3x (the doors would be under it at 4x).
  - **The boat**: the large marker floats at (520, 1474), clear over the gunwale (`BOAT_MARK_LARGE`;
    `boat-far-before-after.png`). The label is placed by the thing as drawn (the boat's hull, a
    footprint's middle across), over it; under it if over it would cover the hero; over his head
    only if both would (`labelPlace`, `boat-label-before-after.png`: from the quay above the boat it
    no longer floats over his head off to the right). The pointer picks the nearest of eight ways
    when lane B's diagonal chevrons are in (`diagonalPointersIn`, read through a local signature),
    else the nearest of four by angle (`pointerWay`).
  - **Watched by script** (GIFs in the review folder): a lesson let go after 20 s (the rat walked
    up, the hero fought it by himself, which ended the lesson): it was then remembered as learned
    though the player never did it; now a lesson done only after it let go counts for the run but
    is shown again next run. Stepping out of the captain's sweep and touching nothing: he went back
    in on time, to the deckhand he had been fighting. Bracing the captain: half the blow, but
    nothing showed that it was answered (and his swing timer, frozen full through his wind-up,
    often hides the 2.4 s reel); a braced blow now says "Staggered!" over its maker (a `reel`
    effect; drawing only). Seen and not changed: three figures (hero, a deckhand, the captain)
    crowd into one knot at high tide.
  - **Bracing every heavy blow does not trivialise the captain** (`grottoBot.ts`'s `brace`, a new
    case in `grottoRun.test.ts`, the old three untouched): a prepared player who braces every heavy
    blow he can and walks out of the cannon's lines clears 4 of 12 seeds (the careful player 10),
    in a median 7.2 minutes (8.3), heavy blows costing 117 hit points a run on average (7); bracing
    the lines as well, 2 of 12. At half strength, none either way. Nothing tuned.
  - **Strollers pass deeper behind the hero** (`PASS_BEHIND` 46, `stroll.ts`): her feet at his
    shoulders, so only his head is drawn over her; in front, and where there is no room behind, as
    before (26). The strollers' places are now reckoned from where the hero is each step, drawn or
    not (`town2Place.ts`), so a tap lands on her where she is.
  - **The cave's lessons once over**: each fits three lines of its card on an SE (100 letters at
    the most, plainest and let go: a test); the heavy blow's and the boss's said shorter.

- **Wave 16: the weak spots of wave 15**, reported to Cody after wave 15. No grotto fight
  position, reach, pace, event or number changed: `scaleTimeline.test.ts`, `grottoRun.test.ts`,
  `grottoRules.test.ts` and every balance test pass with their expectations untouched, and all 24
  scripted grotto runs hashed tick by tick (clock, room, hit points, dice, target, chase, where
  everyone stands) are identical to `main`'s (a scratch comparison of the two trees). Review sheets
  in `/home/claude/lane-shots/w16-c/`.
  - **Going back in after a heavy blow** (`RETURN_MS`, `stepOut`, `goBack` in `battle.ts`; every
    dungeon). The rule: a walk ordered while the hero stands in a heavy blow's mark, with a foe to
    fight (his target, tapped or picked in reach), is getting out of the way (`Battle.back`); a
    walk ordered anywhere else is an order of its own. Once nothing marked is left in the room, he
    has stopped (his step out done) and 700 ms have gone by since the last mark landed or lapsed,
    he goes after that foe again by himself, walking back into reach (`chase`). Any order of the
    player's before then is what happens: a tap on a foe makes it the target; a tap on the ground
    out of every mark cancels the going back. It is dropped if that foe falls, takes wing or
    leaves the room, if the sea carries him off, or if something else has come into reach and he
    is fighting it. Step back (a bow's) counts as stepping out. Whether a walk was out of a mark is
    weighed where he stood when it was given, at the start of the run's next stretch
    (`Battle.walked`), so the view, the bots and the tests all go through the same path. The 700 ms
    is longer than any scripted player takes to re-tap: the grotto's bot steps out more than 50
    times a run and always re-taps first (`goBack.test.ts` holds it), so his timelines do not move;
    only a player who gives no order is helped. The cave's heavy-blow lesson says it once ("Once it
    lands you go back in by yourself").
  - **Brace, answered** (`BRACE_REEL_MS`): a heavy blow taken braced still costs half, but leaves
    its maker reeling 2.4 s before its next ordinary blow, and the hero's next swing comes at once.
    In the cave the bracing novice now clears about 9 s quicker than one who steps out (median 2:26
    against 2:35), at a cost in health (lowest 7 to 12 of 20, against 7 to 15): a trade, not a
    worse stepping out. No scripted grotto player uses an ability, so no grotto test moved; a person
    bracing in the grotto gets the same answer (Cody may want to know: it is a rule for every
    dungeon).
  - **Remembered across reloads** (`remember.ts`): `remembered(key)` / `remember(key)` through
    lane A's `Shell.remembered`/`remember` (save version 10, #68), read through a local type, and
    kept for the page as well (all there is for a shell without them). Keys: `town.pan` (the first
    visit's pan has played, or the chart has been opened), `town.chart` (the chart has been
    opened: the edge pointer is done), `cave.lesson.<id>` for each lesson learned, `cave.tips.off`
    for Skip tips. Checked through the real shell in the browser: the save's `seen` gains each key
    as it happens; after a reload there is no pan, and the next run starts with the lessons learned
    already done.
  - **The cave's pacing, on lane A's wave 16 numbers** (#68: dock rat hp 6 attack 4, sand crab hp 6
    attack 5, Old Snapper hp 18 attack 5 max hit 2): back to three rats under the pool (four in
    all, and two crabs; wave 15 had padded it to five rats), no slower for it. The eat lesson comes
    a quarter down once the heavy blow has been shown (was 40 % down), so it is learned in the rock
    pools, hurt, on 10 of 12 seeds bracing and 9 of 12 not. The scripted novice, twelve seeds:
    cleared 12/12 both ways; bracing 2:17 to 2:38 (median 2:26), never bracing 2:27 to 2:44 (median
    2:35); lowest health 7 to 12 bracing, 7 to 15 not; the lessons in order on every seed; reading
    adds 7 s. With the first clear's bronze sword and no lessons, the median is under 90 s still.
  - **Lessons that let go** (`LESSON_PLAIN_MS`, `LESSON_GO_ON_MS`, `lessonText`, `lessonStage`):
    a lesson not done after 8 s of the page's time (counted only while it can be seen) is said more
    plainly (each lesson that holds the run has a `plain` line: "Tap right on the dock rat, inside
    the gold ring, to fight it."); after 20 s one that held the run lets it go on while it still
    shows ("The fight goes on meanwhile."). The time is kept in the run's lessons (`for`), so a
    reload keeps it. `dungeonView`'s `update` takes the app's clock (`townView` passes it on).
  - **The boat from across the square** (`boatMarkSize`, `boatPointer` in `townMarks.ts`;
    `townMarker(…, size)` and `townPointer` in `fromLaneB.ts`): lane B's large travel marker (B16,
    29 x 30) over the boat whenever the hero is more than four tiles off or the boat is within 40
    px of the screen's edge, its sparkle out beside it; beside the boat, the quiet small one. While
    somewhere new is open and the chart has never been opened, a chevron at the screen's edge on
    the line toward the boat while it is off the screen (lane B's `townPointer2`; a plain one of
    this scene's own until that landed), kept off the sun-and-moon button, gone once the chart has
    opened. Before lane B's PR the marker stayed small with its sparkle where it was (`largeIn`).
  - **Words**: the label says "Rowing boat — tap to row out" and "Ferry sign — tap to row out"
    (was "tap to open the chart"), the ferryman "— tap to talk" (he has a word first); the chart's
    what-to-bring for the cave is "Nothing but yourself: there are fish to find in the cave."; the
    boss lesson says "brace or step out".
  - **This frame's camera** (`StageLook`, the stage's `extra(now, palette, look)`): the town's ring
    and label and the dungeon's way-onward edge arrow are worked out from the camera of the frame
    they are drawn with, not the one before (`labelPlace`, `frameLabel`, `viewBox(look)`).
  - **The chart's route** (`routeShort`, `ROUTE_SHORT`): the dots and the rowboat stop 12 map px
    short of the landing, and the boat is drawn under the markers, so it no longer sits on the
    landing's pole and ring when it arrives (`chart-route-end-before-after.png`).
  - **The cave's rooms fill the screen** (`roomScale` in `scale.ts`; the stage's `holdWhenFits`):
    each dungeon is drawn at the largest whole scale at which its biggest room fits the view (never
    under the old rule), the same for all its rooms; a dungeon of one-screen rooms (no wider than
    two dungeon screens, 720, `ONE_SCREEN`) holds the camera still with the room centred. The cave:
    4 device pixels an art pixel on an 844 x 390 phone at 3x (was 3), 4 on a 932 x 430, 3 on a 740
    x 360, 2 on an SE; the grotto as before everywhere. Every 4 x 4 device-pixel block of the floor
    in a 3x screenshot is one colour (`cave-crispness-400pc.png`); the lesson ring sits on the
    crate's fish, the marks on the ground under their makers.
  - **Tests**: `goBack.test.ts` (steps out and touches nothing: striking again within RETURN_MS and
    a walk; Step back counts; a later tap elsewhere is not dragged back; a walk with nothing marked
    is never a step out; tapping a foe meanwhile is that order; the grotto's bot never needs it),
    `battle.test.ts` (the brace answered), `lessons.test.ts` (remembered through a shell, and the
    page fallback; plainer words, then play goes on), `harbour.test.ts` (the pan remembered through
    the shell; a page-only shell pans again after a reload), `townMarks.test.ts` (sizes, the
    pointer and its rules, the label placed by the camera given, the new words), `chart.test.ts`
    (the route short), `scale2.test.ts` (each phone's room scale), `caveRun.test.ts` (below).
  - **Test bounds moved, in `caveRun.test.ts` only**: the median clear's lower bound 1.5 → 2
    minutes (tightened: the cave is two to three minutes now); the kills `dock_rat: 5` → `4`; two
    cases added (bracing quicker than stepping out, stepping out keeping more health, nobody's
    lowest under 5; the eat lesson in the rock pools on at least 8 of 12 seeds, both ways).
    `caveBot.ts` records the room and health each lesson first showed in (`shownIn`).
  - Checked in headless Chromium, a production build with screenshot hooks, 3x, touch: a new
    character from the title through the cave following only the hints, on wave 16's numbers
    (cleared in 2:23 of run and 2:33 on the page, every lesson in order, the eat lesson in the rock
    pools at 15 of 20); one run stepping out of the snapper's slam and then touching nothing (back
    in reach by himself about 1.4 s after it landed and fighting on, struck by each slam after
    since nobody moved him: `step-out-then-touch-nothing.gif`); a reload mid-cave (paused behind Resume, the lessons done not shown again); the real
    shell's memory across a reload; the boat and the pointer from across the square; the chart's
    route; the grotto to the captain, played by the balance test's scripted player at a phone's
    pace in the real app.

- **Wave 15: the harbour chart, the Tidepool Cave, and the boat made plain** (Cody: the dungeon was
  more fun than expected; a chart at the boat for every dungeon; a level-1 learning dungeon; "make
  it more apparent we need to click the boat"). Built against stand-ins behind two seams
  (`fromLaneA.ts`, `fromLaneB.ts`) and swapped to the real thing as lane A's #61/#64 and lane B's
  #63/#65 landed: nothing here is a stand-in any more but the pieces this scene places itself.
  No grotto fight position, reach, pace, event or number changed: `scaleTimeline.test.ts`,
  `grottoRun.test.ts`, `grottoRules.test.ts` and every balance test pass untouched. Review sheets
  in `/home/claude/lane-shots/w15-c/`.
  - **A dungeon by id.** `dungeons.ts` is the registry: each dungeon's plan (`plans.ts`, the
    worker's lean copy), its words (results card, the turn-your-phone lines, a boss's shouts), any
    cast row the tables lack, and its lessons. `dungeonById(id)`, `castOf(content, id)` (the
    tables' monsters, then `content.dungeons[id].cast` as that dungeon's own), `healsOf`,
    `sayingOf`. The worker paints a room by both ids (`GroundRequest.dungeon`; `Room.dungeon`).
    `DungeonPlan` gains `finds` (things lying on a floor from the start) and `theme`; a `Room`
    carries both. `BossRules` with no volley phases fights with its own blows only.
  - **Food found in a run** (`battle.ts`): a plan's finds start as piles and are picked up as loot
    is; food among them (anything with `heals`, `RunSetup.heals`) can be eaten in the run, the
    least filling first and before the food slot's own; it leaves the loot it was picked up into
    (`Tally.ateFound`) and never counts as eaten from the slot (`foodEaten` stays the slot's). The
    food button shows for a dungeon with food to find, empty until some is picked up.
  - **The Tidepool Cave** (`tidepool.ts`, map above): lane A's cast numbers; this lane's rooms,
    counts and places. Old Snapper's moves in `foes.ts`: slow (16), one plain slam (radius 50,
    warned 2.2 s, every 7 s, first after 4 s, twice his max hit), a boss with no cannon and nobody
    to call. Results card and words of its own.
  - **Lessons** (`lessons.ts`): data per dungeon: words, a ring (on a place in the room, or a
    pulsing button), due and done read off the run. The first lesson due shows; one that blocks
    holds the run still (`playing()` false: no time passes, so nothing notices or lands) until the
    player does it, taps and presses still counting; done is never shown again this run or page;
    "Skip tips" puts them all away; a player who has cleared the dungeon sees none. Kept in the
    run (`Run.lessons`), so a reload keeps them. The heavy-blow lesson rings Brace, not the mark
    (a tap on the mark's middle is a tap on its maker, and walking up to him stays in it).
  - **The harbour chart** (`chart.ts`, `chartPanel.ts`): lane B's map at whole device pixels
    (cropped at its sides on a phone narrower than 380, never shrunk below a CSS pixel an art
    pixel), every dungeon of `dungeonsInOrder` at its landing (a landing to come at the next spare
    `unknown_`), its marker by `dungeonStatus` and its emblem (flat ink while locked), the one
    picked ringed, a dotted route laid out from home over 1.4 s with the rowboat at its head
    (`chartRoute2`). A 48 px button over each landing. Under the map: name and line (a silhouette
    says "Uncharted waters" and what opens it), the level it is meant for against the character's
    combat level, a plain warning 5 or more levels under, clears and best time, what to bring, and
    "Row out" held at the foot of the sheet. Opens on the first open landing never cleared. Picking
    a landing paints its first room ahead. Opened by walking up to the boat, the ferryman (with a
    word from him first) or the sign, and by `shell.takeRequest()` giving `'chart'` (the hero put on
    the quay by the boat, the chart open, once); `shell.chartOpened()` each time. The old boat panel
    is gone (`Use.chart`; the stage's `ownPanel`).
  - **The town says what can be tapped** (`townMarks.ts` decides, `townExtras.ts` draws, lane B's
    pictures): a marker over people (talk), doors and the bank's crate (enter), trees, bushes and
    boulders (gather), the boat, ferryman and sign (travel), only within four tiles of the hero;
    the boat's always, from anywhere, with lane B's sparkle beside it and a beacon spreading on the
    water round it while an open dungeon has never been rowed to; none over the hero or an open
    panel. A ring under the nearest thing worth walking up to within a tile and a half, and its name
    with what a tap does in a label over it, clear of the hero, kept on the screen ("Rowing boat —
    tap to open the chart"). Barrels, lamps and benches stay tappable but get no marker, ring or
    label. The boat's tap box takes in its lantern and the water up to the quay (`BOAT_TAP`).
  - **The ferryman** (lane B's figure, words here) at (16, 59), talked to from where the boat is
    boarded; **the boat's sign** at (14, 59) and **the bow lantern** in the boat, placed by this scene
    (`STAND_IN_PIECES`: the layout does not hold them), drawn as standing actors, lit at dusk.
  - **The first visit**: the first time the town shows painted to a save that has never rowed out,
    the camera pans to the boat and back (4 s, `panFocus`, eased), skipped by any tap; once a page.
  - **Tests**: `chart.test.ts` (statuses for a new save, mid-game and all cleared, the route, the
    scale and crop), `harbour.test.ts` (the boat, ferryman and sign open the chart; the request opens
    it once; rowing out with lessons and without; no Row out for a landing to come; the pan once,
    skipped by a tap, never for a save that has rowed out), `townMarks.test.ts`, `lessons.test.ts`,
    `dungeons.test.ts` (the registry, the casts, found food), `caveRun.test.ts` (the novice's
    balance, below). Boat-panel steps in `run.test.ts`, `runKeep.test.ts`, `townView.test.ts` and
    `town2.test.ts` now go through the chart; nothing else in them changed.
  - **The novice's balance** (`caveBot.ts`: level 1, linen, no weapon, no food; 0.6 s to notice, 1.2
    s to read a lesson; twelve fixed seeds): cleared 12/12 bracing and 12/12 never bracing, 1:36 to
    2:00 of run (median about 1:50), a few seconds of reading on top; the lessons show in their
    written order on every bracing seed; with the first clear's bronze sword, under 90 s every time
    (lane A's Quick Study is in reach). Played by tapping in the browser, following only the
    lessons: cleared in 2:03, every lesson in order.
  - Checked in headless Chromium at 390 x 844 (town, chart) and 844 x 390 (the cave), 3x, touch,
    on a production build of the app with screenshot hooks: town 59 fps at 4x CPU throttle, day
    and dusk, standing by the boat and walking the quay, no frame over 40 ms.

- **Wave 14: the doors as the way onward, the run kept through a reload, beards, the weak spots**
  (Cody's Milestone A feedback #22, "dungeon doors to new areas too small", and lane A's save
  version 9). No fight position, reach, pace, event or number changed: `scaleTimeline.test.ts`,
  `grottoRun.test.ts` and every balance test pass with their expectations untouched. Review
  sheets in `/home/claude/lane-shots/w14-c/`.
  - **Doors as pieces** (`doorPieces`, `doorPaints`, `groundWithDoors`, `doorUnder` in
    `grottoArt.ts`): every one of the eight grotto doors is lane B's `dungeonDoor2` piece, told
    its neighbours (`aroundOf`) so it turns to its room, laid after the tiles and before anything
    standing at the door cell's top-left plus (`dx`, `dy`). The ground (in the worker) is painted
    with the barred pieces; with the open pieces and their light from beyond (moved with
    `lightAt`, added to the room's lights) the ground about each door is worked out too, only
    there (lit cells only inside each door's reach, so the worker's cost per tide state is
    about the same: 112 to 157 ms a state with the doors' boxes, 120 to 142 for the barred ground
    alone, in jsdom; lit across the whole room it was nearly double), and handed over
    as a box of cells per door, barred and open (`DoorPaint`, `GroundAnswer.doors`). Past the
    room's edge only the passage and its jambs show (the cells where the two pieces differ, 4 px
    above and below); the rock round it would stand out of the room into the dark like a block.
    `RoomLook.doorsAt` paints each box both ways; `fightExtra` draws barred while anything in the
    room stands, then the open box fading in over `DOOR_LIFT_MS` (the light coming on), and draws
    the boxes again whenever that changes (`FightArt.doorsDrawn`, so a run put in place with its
    doors open is drawn open at once). The hero's contact shadow and the foes' are cut from the
    open ground once the doors open (`cellsAt(level, warn, open)`), and the hero is lit by the
    doors' glows too (`openGlows`). `barredDoor` and `FightArt.bars` are gone.
  - **The way onward** (`wayOnward`, `wayMarks`, `doorsOpen` in `fightArt.ts`): once a room is
    clear, over each open door to a room not yet cleared, a gold chevron at the screen's
    resolution bobbing out through it, two rings spreading from it for `WAY_PULSE_MS` (2.4 s)
    after it opens, and while it is off the screen a larger chevron at the screen's edge (inside
    the HUD's insets, from the camera of the last frame, `viewBox` in `dungeonView.ts`) pointing
    to it. None while shut, none back the way he came, none in the last room.
  - **Tapping a door**: the whole piece, past the room's edge too, grown to a thumb where smaller
    and 4 px all round, is the door (`doorUnder`). The stage takes a new `aim` option: a tap, or
    a held finger steering, anywhere on an open door's piece walks to its one cell, so through it
    (walking into it works as before); on a barred door's piece, to the cell inside it, and the
    door says "Barred" over itself for `BARRED_SAY_MS` with a small shake (`barredTap`). Foes
    under the finger still come first.
  - **Proof nothing logical moved**: walkability, door cells, the doorway's timing and every
    fight rule are untouched (`grottoRules`, `grotto`, `dungeon` tests unchanged);
    `scaleTimeline.test.ts` and `grottoRun.test.ts` pass with their expectations untouched. New
    `tests/scene/doors.test.ts`: pieces on all eight doors (size, place, turned to the room,
    light only when open), barred and open ground differing only within four tiles of a door,
    each door's boxes holding exactly the ground as painted each way and every changed cell,
    the off-map passage only, a painter that leaves the doors out giving the same, the tap target
    over the whole piece, the fade, the way onward (which doors, the edge arrow), and what the
    frame says it draws. `run.test.ts`: a tap on the rock over a barred door walks him to the cell
    inside it and no further; once cleared, a tap on the rock below the opening past the room's
    edge takes him through to the next room.
  - **The run kept through a reload** (`townView.ts`, `runSave.ts`, `dungeonView.ts`): the run is
    handed to the shell (`Shell.keepRun`, lane A's) as it rows out, whenever its room, a door,
    its kills or what was picked up change (`runMark`), at least every `KEEP_EVERY_MS` (3 s) of
    the app's clock, and at once when the page is hidden (`pagehide`, and `visibilitychange` to
    hidden, heard on `window` in the capture so it comes before the app's own save on the same
    event). Each snapshot carries when it was kept (`savedRunOf(run, keptAt)`, `keptAtOf`; not
    part of the run, left out by `restoreRun`); one over the save's 256 KB is handed over with its
    spoils and an empty snapshot instead, so the save is never set aside for it (a run is about
    14 KB). When the Town tab is built with no run in memory and `Shell.savedRun()` holds one this
    scene can read, the run is put back as it stood, the idle clock stopped and the bars gone, and
    paused behind a Resume card (`dungeonView`'s `resume`: the stage frozen, the ability, food and
    room taps refused, Leave still there over it); one it cannot read, or kept more than
    `TAKE_UP_MS` (60 s) ago by the app's clock on the first frame, is settled from its spoils as
    rowed home early and the town shown. Settling (leave, a knock-out, a clear) hands the shell
    `null` as well as settling, and nothing is kept once a run is settled or finished. The dice's
    seed now comes from the app's clock as passed in (`View.update`'s `now`; a view updated
    without one, as tests do, reads the date as before). Measured: the keep is 0.4 ms (median,
    worst 7.8 ms) at 4x CPU throttle in the captain's second phase; frame rates with the cadence
    on match `main`'s within the sandbox's noise (`frame-rates.txt`). Proved in Playwright (dev
    server, 844 x 390 at 3x, `reload-proofs.txt`): reloaded mid-fight on the bridge, the Town tab
    takes it up in the same room with the same health, the deckhands' health the same, the clock
    held while the card shows, and on Resume it runs; reloaded in the captain's second phase, the
    same phase and health (76 of 180); reloaded with the save two minutes old, the app settles it
    ("cut short") with the three doubloons and coins in the bank and no run left kept, and Town
    shows the town. `tests/scene/runKeep.test.ts` (through a stand-in shell that keeps what it is
    handed through JSON, as the app does): kept on rowing out, on a kill and every 3 s; at once on
    page hide; taken up in the same room paused behind Resume, time held; after Resume, 20 s of a
    real fight (the crabs brought to him, one his target, dice rolled) equal to the unbroken run
    through the shell's path; settled, not taken up, when kept too long ago or unreadable; let go
    of on leaving and never kept again.
  - **The look key** (`dressKey`, `hero.ts`): every part of the look by name (`beard=…`,
    `hair=…`, sorted), whatever parts it has, then what is worn; so a change of beard, or of any
    part lane B adds later, draws the hero afresh in town and in the dungeons. The loading card
    does not show him. Tested over every part of `LOOK_CHOICES2`, a part the art does not have,
    and a beard change redrawing `Hero2`.
  - **Strollers** (`stroll.ts`, `town2Folk.ts`, `town2Place.ts`): on a way across the screen a
    stroller steps aside by at least `PASS_DEPTH` (26 px, more than a tile) where she passes the
    hero, so she reads as walking behind him (her head over his) or in front, not through him
    (was 11.5 px); which side is chosen once for her whole passing, by whether it is open where
    she is furthest aside, so she never swaps sides as the ground beside her changes; she comes
    back onto her route over the last tile of each stretch, so a step aside never ends in a jump
    at a corner or a rest (`END_EASE`). Where someone crosses straight through her line beside
    her she still goes round his other side, but she is drawn sliding there at most
    `GLIDE_SPEED` (120 px/s, three times her walk; `glide`), drawing only: taps and the hero's
    walk go by where she is. Tested: never in his room, passing at least 25 px off level with
    him, smooth frame to frame (a pixel or so a frame), and the cut-across drawn without a jump
    while where she is does jump.
  - **Rowing out on a slow phone** (`townView.ts`): the town now waits up to `ROW_OUT_WAIT_MS`
    (8 s, was 1.5) for the first room's ground from the worker, up and moving, and after
    `ROW_OUT_SHOW_MS` (0.3 s) says so with a "Rowing out…" card and a moving bar
    (`.scene-rowing`); only past 8 s is the room worked out on the spot. Tested with a worker
    that never answers: the card shows, the strollers walk on under it, and out he goes at the
    end.
  - **The loading card at the town's grain** (`cardScale(dpr, screen)`, `cardView`,
    `loadingScene.ts`): three device pixels an art pixel on a 3x phone, the town's own scale rule
    on this screen, the harbour cut on the left to the card's width (330 of its 432 at 390 wide;
    the boat comes in from the cut edge, the gull flies within it); wider on a wide screen (up to
    640 CSS, the card with it).
  - **The face at 1x** (`faceFrame`, `face.ts`): no whole scale is under 72 CSS pixels there, so
    the face is cut top and bottom to its safe box's height (56), centred on it, and the panel
    keeps its height; phones unchanged.
  - **Wide foes** (`APART_MOST` 12 to 14 in `apart.ts`, drawing only): with lane B's narrowed
    captain (front 38) he needs 8 px and gets them; the giant crab needs 14 (its front 41 against
    the hero's 13 at the 36 px stand, less the 4 allowed) and now gets it, so its claws touch him
    by the 4 px every pair is allowed rather than 6. `wide-foes-before-after.png`.
  - **Foes' blades**: nothing in the scene mirrors a foe's picture itself; foes come from lane
    B's `foePicture2`/`foeSprite2` by facing (its left is its exact mirror, which is right for a
    figure seen from the side), the hero's standing left is the mirror of his right, as before.
    Brinebeard's cutlass held up reads as a slightly curved blade, point up, in both facings
    (`captain-cutlass-both-facings.png`); the smuggler is not in the grotto.

- **Wave 12: the cleanup and the weak spots** (Cody: "Go for the cleanup and the weak spots you
  mentioned"). No fight position, reach, pace, event or number changed: `scaleTimeline.test.ts`,
  `grottoRun.test.ts` and every balance test pass with their expectations untouched.
  - **Side doors** (`doorTile`, `grottoArt.ts`): every door is in a side wall, so all eight are
    lane B's `door_side_open`, barred `door_side_barred`, each told its neighbours so it turns to
    the room; the rock above and below is `wall_top`, as `roomKinds2` has it (tested equal on
    every room; a test checks all eight doors, which side the room is on, and that an east door
    and a west door draw differently).
  - **Figures drawn apart** (`apart.ts`, used by `fightArt.ts` and `stage.ts`'s new
    `walkerOffset`): where two figures would be painted over each other (the hero at his
    blade's stand, 36 px, beside a giant crab or the captain; a deckhand against the captain's
    coat), the smaller is drawn to the side, by the overlap of their bodies from `FOE2_SIZES`
    (body width; what is drawn ahead of and behind the feet, less a weapon held clear: at most
    the body's half plus 8), less 4 px of touching allowed, at most 12 px (half a tile), faded
    as they stand apart up and down the room (6 to 20 px) and as a foe falls. Pure, smooth in
    everyone's positions (a pixel of offset at most per pixel walked, tested). The hero's
    shadow moves with his drawing; a foe's rings, health bar and marks over it move with its
    drawing; what the fight judges (feet, reach, marks on the ground, tap boxes) stays where the
    rules put it. **Proof nothing logical moved:** only drawing code reads it (`fightExtra`,
    the stage), a test holds that drawing a frame leaves the run unchanged, and
    `scaleTimeline.test.ts` (every blow, miss, heal, splash and kill on the same millisecond,
    every place to a thousandth of a tile, 24 runs) and `grottoRun.test.ts` pass unchanged. At
    the stand the hero is shown 12 px off a giant crab and 9 off the captain.
  - **The hero's strike** (`heroStrikeFrame`, `heroStrikePose`, `HERO_STRIKE` in
    `fightArt.ts`; `Pose2.striking` and `STRIKE_POSES2` in `figures2.ts`): lane B's blow
    (`characterStrikePicture2`, four frames, the blow on `STRIKE2_HIT_FRAME`), drawn from the
    fight's state with the time passed in. The blow's frame shows on the very millisecond the
    fight's blow falls: the frames before it play as his next blow comes due (a target in reach;
    the blow falls on the tick his swing timer reaches nothing, so its moment is known from the
    state), the frames after it from when it fell; 100 ms a frame (lane B suggests 90 to 110),
    the recovery held 150 ms more. Facing his target: across as he faces, or toward the camera or
    away when the target is more than one and a half times as far up or down as across. A blow
    that does not come (the target steps out of reach at the last) just ends the wind-up. The
    fight's poses (walk, breath, blow) are painted ahead a frame at a time. The 3 px lunge and
    the white glint are deleted. Tested against the scripted hero's real blows (the blow frame
    on every blow, the frame before it the one before, at lane B's timing and two others) and
    however the frames fall; nothing in the fight reads it.
  - **Loot** (`lootArt`, `fightArt.ts`): lane B's `loot_pile` prop through
    `dungeonProp2`/`dungeonPropSprite2`, stood on its foot (`foot`, `base`); this scene's own
    sack is deleted.
  - **Strollers step round** (`giveWay`, `stroll.ts`; `town2Folk.ts`): a stroller walking into
    the hero steps aside from her route, away from him, by as much as his room (`PERSONAL`)
    needs at that point of her passing and 15% more (`PASS_ROOM`), eased in and out over twice
    the room's length and its depth again (`(1 - k²)²`), then back onto her way; she never stops
    and never turns back where the ground beside her way is open (the town's walk map). Only
    where neither side is open does she stop at his room's edge, wait and turn back as before.
    Pure: where she is drawn is a function of her clock and where he stands; her clock is the
    same however time is cut. The hero walking still plans round strollers (`walkAmong`), now
    round where they are drawn. Taps find them where they are drawn. Tested on her horizontal
    way (passes behind him, reaches the far end and home, never in his room), her vertical way
    (steps onto open ground), smoothness frame to frame, and the blocked case.
  - **Never a dark room** (`grottoArt.ts` `nearestIn`/`paintNow`, `dungeonView.ts`,
    `townView.ts`): the first room's every tide state is painted in the run's worker as soon as
    the boat's panel opens; rowing out keeps the town up until the first room's ground is in
    (`ROW_OUT_WAIT_MS`, 1.5 s at most); while a tide state is still being painted the nearest
    one that is in is shown; and if a room has none of its ground in when it is shown, it is
    worked out on the spot then, which through a door is in the door's dark. Measured: on
    `main` the first room was dark for about 0.6 s after rowing out (dev build, 3x); here, 0.
  - **The room's name** (`titleOpacity`, `showTitle`): shown once the room is seen (sideways, out
    of the door's dark, its ground in) and timed on the run's own clock, so it waits behind the
    turn-your-phone prompt and while the page is away instead of playing out unseen; the strip
    slot now has its CSS (`.dungeon-title[data-slot='strip']`: it had none and stayed over the
    room).
  - **The loading card** (`loadingScene.ts`): recomposed as a wider harbour, 432 x 150, the boat
    under a third of it (was nearly half), a buoy riding the swell and the quay's cargo (lane
    B's barrel and crate) on the right; shown at the largest whole device pixels an art pixel
    that keeps it within 330 CSS px (`cardScale`: 2 at 3x and 2.625x, 1 at 2x and 1x).
  - **Faces whole at any screen** (`face.ts`, `wholeFace`): a panel's face is the art lane's
    portrait (`portraitPicture2`) at the largest whole number of device pixels an art pixel
    that keeps it within 56 CSS px, its frame its own size: 48 at 3x, 55 at 2.625x, 36 at 2x,
    41 at 3.5x, and 72 at 1x (no whole scale is smaller; the panel grows). Used by the target
    and boss panels and the town's panels. `portraitScales2`'s three sizes would have given 27
    px at 2.625x, so this picks its own whole scale per ratio.
  - **Lane A's needs**: the grotto's cast is read from `src/data/dungeons.ts` (`cast.ts` keeps
    only the id, `CastDef` and the keyed rows; `PickDrop` from core), so lane A's drift test is
    trivially true; `tap()` in `run.test.ts` takes `.scene canvas.scene-canvas` and that run's
    test puts a canvas in the header first (lane A has already shown the face there);
    `townView.test.ts` takes `canvas.scene-canvas` too. **Who dropped what**: the battle's tally
    keeps `dropped` (each kind of foe's items, each once, as rolled when it falls, picked up or
    not) and `spoilsOf` gives it as `RunSpoils.dropped`; the settle also gives `timeMs` (the
    run's length) for a best time.
  - **The run's save, as pure functions** (`runSave.ts`): `snapshotRun(run)` (plain JSON data;
    infinite numbers written as `{ "$n": "-Infinity" }`), `restoreRun(data, scene?)` (null for
    another `scene` version or anything that is not a run), `savedRunOf(run)` (lane A's
    `SavedRun`: dungeon, `scene` = `RUN_SCENE_VERSION` 1, spoils so far, data). Tested: through
    JSON and back equals the run; restored then played 60 s by the scripted hero equals the
    unbroken run, dice and all (three seeds, one stopped with the parrot in the air); a brig
    snapshot is well under 256 KB. Nothing wired: no save, no shell calls.
  - **Old-scale code**: no scene file imports any of the first scale's art doors (`dungeonTile`,
    `dungeonProp`, `foePicture`, `GROTTO_SHADOW`, `portrait`, `portraitPicture`,
    `PORTRAIT_SIZE`, `townPiece`, `characterPicture`, `characterCanvas`, the old `town`,
    `scenery`, `portraits`, `dungeonArt` modules); `art/character` only for the `Look` type and
    `DEFAULT_LOOK`, which lane B keeps. The panels' last use of `portrait2` went with the face
    change. No dead export is left in `src/scene` (checked by name across `src` and `tests`).
    `FIRST_SCALE` and `FIRST_KINDS` stay: `scaleTimeline.test.ts` plays at both scales.
  - **Frame rates** (production build, 844 x 390 at 3x, headless Chromium, the captain held in
    his second phase with his crew ashore and the tide in, the scripted hero fighting, 20 s at
    4x CPU throttle, two runs each): `main` 59.8 and 59.9 fps, p95 16.8 ms, worst 49.9 and 66.7
    ms, 1 and 2 frames over 40; this branch with the strike wired 60.0 and 60.0 fps, p95 16.8
    and 16.7 ms, worst 50.0 and 33.3 ms, 1 and 0 frames over 40. The sandbox varies by a frame
    or two over 40 run to run.

- **Wave 11: the grotto at the C scale, and the weak spots.** Brinebeard's Grotto is drawn and
  played on 24-pixel tiles in lane B's C-scale art; the old-scale dungeon drawing is gone; the
  four weak spots from wave 10 are dealt with.
  - **The switch** (`dungeonMetrics.ts`): `DUNGEON = C_SCALE` (360 across, tile 24, distances
    ×1.5 through `far` and `kindAtScale`; times unchanged). What `far` did not reach is scaled by
    hand or made scale-free: the line-of-sight step (`far(4)`), the line test's step (in
    proportion to the tile, `path.ts`), the facing margins (`turnToward`), a wedge's centre, the
    volley lines' rounding (a whole first-scale pixel). An exactly ×1.5 world still differs from
    the first in the last digits of its sums, so every tie is settled to a hair the same way at
    any scale: `within`/`under` for distances (`battle.ts`), a corner reached to a hair
    (`walker.ts`), a tile's edge (`EDGE` in `tileMap.ts`, used by `cellAt` and the line test), a
    line of exactly so many steps, a wedge's edge. **Proof**: `scaleTimeline.test.ts` plays the
    balance test's 24 runs (12 seeds, both strengths, the scripted hero) on the same rooms once
    with `FIRST_SCALE` and once with `C_SCALE` (the metrics module mocked, everything reloaded):
    every blow, miss, heal, mark, splash and kill on the same millisecond for the same amount,
    every hit point at every tick, the same ending and loot, everyone in the same place counted in
    tiles to a thousandth of a tile. All 24 identical. (Checked as well on `main`'s own rows, 38 x
    14 and so on, at both scales: all 24 identical there too.) A foe's `walked` counts its ground
    for its stride.
  - **The rooms re-cut** (`grotto.ts`): every room 34 tiles across; two rows of rock on top so
    the wall is two tall over the floor (`roomKinds2`'s rule), lanterns on the second. Pools: 38 x
    14 to 34 x 13, the channel, bar and ledge kept, the crabs at (28, 6) and (31, 9). Store: 36 x 14
    to 34 x 13, two columns narrower, the monkey at (29, 3). Bridge: 42 x 14 to 34
    x 13, the bridge 20 tiles (was 24), the sandbars below re-drawn so low water still walks to a
    blade's reach of the low perch, perches (14, 3) and (18, 9), the deckhands at (28, 5), (31, 6),
    (31, 3). Brig: unchanged (it already had the shape). Cove: 36 to 34 across, cannons and the
    chest on the wall's foot row, the end at (16, 3), help ashore at (7, 6) and (28, 6). Every
    guarantee in `grotto.test.ts` holds (its only edits are tile size and the bridge's two sample
    cells); the wash-off still lands within five tiles.
  - **Ground** (`grottoArt.ts`, `grottoWorker.ts`, `grottoPainter.ts`): tiles from `dungeonTile2`
    with their neighbours and place (`aroundOf`), kinds from the same rule as `roomKinds2` (tested
    equal on every room at every tide), the brig's grating only when it is dry; contact shadows cut
    into the ground's own cells by `GROUND2_SHADOW` (none on deep water); `lightGround2` with the
    lanterns' lights; `CAVE_DUSK`. A room's ground is painted per state of the tide in a worker
    (none in jsdom: on the spot) and handed over without copying, so a turn of the tide never
    stops a fight; the room is dark until its ground is in, the next room's is painted ahead, a
    room left behind is forgotten. Rooms are painted ahead only where a worker paints them
    (`GroundPainter.offThread`); without one, each state is worked out when it is shown. Lantern flicker by `flicker2` on the scene's clock.
  - **Props** stand on their feet (`dungeonPropSprite2`'s `foot`; a lantern's post at the wall's
    foot, `LANTERN_FOOT` 8), each with its contact shadow; the parrot sits on its perch's `seat`.
    The powder monkey's lit fuse lights the ground about him (`FUSE_LIGHT2`, wavering by
    `flicker2`).
  - **The hero** is `character2.ts`'s figure: four facings, walk frame by ground walked
    (`WALK2_STRIDE`), breath standing, lit by the room's lanterns. Striking has no pose of its own
    in lane B's art yet: he lunges three pixels toward his target for 140 ms (`LUNGE`, `LUNGE_MS`) and his weapon flashes
    (`heroLunge`, `heroSwinging`, `flashOf`), all drawn from the fight's state.
  - **Foes** by `foePicture2`/`foeSprite2`: pose from the fight (walking by ground walked, standing,
    winding up, striking, the parrot flying or perched), facing the hero, the captain's phases;
    tap boxes from `FOE2_SIZES` (`tapBox` in `foes.ts`), shadows sized to the figure. The old
    placeholder figures and their drawing are deleted.
  - **Faces** by `portrait2`/`heroPortrait2` at their own sizes in the target panel, the boss
    panel, the town's panels and the villagers' panels (`panel.ts`, `townsfolk.ts`); this lane
    asks only the doors and `PORTRAIT2_SAFE`/`portraitScales2`.
  - **Pixels and words** (`stage.ts`, `scale.ts`): the room is a pixelated canvas at one pixel an
    art pixel (`pixelFit`); words, numbers, health bars, rings and thin lines go on a second
    canvas at device resolution, sized each frame to the box they need (`overlayBox`,
    `overlayFit`, `overlayRect`) and moved over the room by a CSS transform. A full-screen overlay
    cost 18 fps at 4x; the boxed one costs nothing measurable.
  - **Frame rates** (production build, 844 x 390 at 3x, headless Chromium in software, the
    captain from his second phase with his crew ashore, volleys and the anchor, 20 s each, the
    scripted hero fighting): `main` 59.6 fps unthrottled (worst frame 100 ms), 53.5 and 54.6 at 4x
    CPU throttle (p95 33 ms, 1 to 5 frames over 40 ms); this branch 60.0 unthrottled, 59.8 and
    59.6 at 4x (p95 16.8 ms, worst 33 ms, none over 40). Upright (390 x 844) the run is held
    behind the turn-your-phone card, so there is no fight to time: 60.0 on this branch, 59.0 on
    `main`. The wave's earlier figure for `main` at 4x was 49.2; this sandbox varies by a few fps
    run to run.
  - **The HUD**: 48 px targets, safe-area insets, sideways and the turn-your-phone prompt as
    before; the target panel's face at the panel's size.
  - **Weak spots from wave 10:**
    - _Passing each other_ (`stroll.ts`, `town2Folk.ts`, `town2Place.ts`): everyone has a room of
      their own (an ellipse 24 by 10 about the feet, `PERSONAL`). A stroller stops at the edge of
      the hero's, waits, and after 1.2 s (`TURN_MS`) turns back and goes round her route the other
      way; her clock is the same however time is cut (a long step is checked every 20 ms along
      it). The hero, walking, stops at a stroller's edge and plans round (`walkAmong`). Tested
      with the hero parked on the market woman's route for two minutes: never inside his room,
      she turns back short, and still goes home; and the hero walking through a stroller's way goes round her and
      gets there.
    - _The room's name always shown_: when both places over the room are taken, it takes the
      HUD's top strip (the target panel's place) for its moment (`titleSlot` never says "none").
    - _The loading scene_ (`loadingScene.ts`): the sky in clumped bands with clouds, the boat
      smaller in a wider frame (296 x 100), with a shadow on the water under its keel that moves
      with its bob (`BoatShadow`, `keelOf`).
    - _No sliding, in lane B's pixels_ (`planted.test.ts`): walking right and left, plain and in
      iron, every frame-to-frame step keeps a foot on the ground where it was (the planted sole
      on the lowest row grows or shrinks in place, never moves); shown a stride and a half per
      frame instead, a foot slides, so the test can fail.
  - **Deleted**: `walkerArt.ts`; the old `Hero` class in `hero.ts` (only `Dress`, `dressOf`,
    `dressKey` remain); the placeholder foes in `foes.ts`; the old-scale tile, prop, shadow and
    light drawing in `grottoArt.ts` and `fightArt.ts`; their tests (`hero.test.ts` rewritten).
    **Old `src/art` doors `src/scene` no longer imports**: `dungeonTile`, `dungeonProp`,
    `foePicture` (`dungeonArt.ts`), `GROTTO_SHADOW` (`grottoRoom.ts`), `portrait`,
    `portraitPicture`, `PORTRAIT_SIZE` (`portraits.ts`), `townPiece` (`town.ts`),
    `characterPicture` (`character.ts`). Lane B may retire them.
  - **Tests whose expectations changed**, each only where it named the first scale (16-pixel
    cells, 64 px/s, first-scale coordinates or the old rooms' cells), now given through `T` and
    `far`: `battle` (places through `P`, the bow's edge, the step back, the warning's walk-out
    pace), `grottoRules` (the same, walking and wading paces), `grotto` (the wash-off's five tiles,
    the bridge's two sample cells, a blade's reach), `dungeon` (tile size and cells), `run` (the
    canvas it taps at one CSS pixel an art pixel, the doors' new cells), `grottoBot.ts` (its
    distances through `far`). No outcome changed in any of them. `run.test.ts` also has a 30 s
    timeout: jsdom has no worker, so each room's ground is worked out on the spot as it is shown
    (a few hundred ms a room), which a slow CI runner took past 5 s once.
  - **Balance** (`grottoRun.test.ts`, unmodified, passes): the scale switch moves nothing (the
    proof above). The bot's single-seed outcomes are chaotic, so the tie rule and the re-cut
    rooms each move a seed or two within the test's bounds. At tier 1: `main` 11 of 12 clear,
    median 8.22 min, the captain's median 164 s; this code on `main`'s rows 11, 7.80 min, 169 s;
    this branch (re-cut rooms) 10, 8.31 min, 182 s, both losses at the captain. Half strength:
    none clear anywhere, falling in the brig or the cove.
  - **New or rewritten tests**: `scaleTimeline` (above), `grottoArt` (wall rule, two-tall wall,
    lanterns, shadows, lighting, worker and on the spot agree), `fightArt` (poses from state,
    lunge, flash, facing, walked one step against many), `dungeonPolish` (title slot with the
    strip, faces at phone ratios, tap boxes from `FOE2_SIZES`, the overlay landing on the art
    pixel it names at 360, 390 and 430 CSS px both ways round), `hero`, `stroll` (passing each
    other), `loadingScene` (boat shadow, sky), `planted`. 1163 tests pass (on `main` with lane A's wave 11b).
  - **Checked** in Playwright, production build, touch, 844 x 390 and 390 x 844 at 3x: a geared
    save (level 30, iron, 20 cod) played by the scripted hero through all five rooms and the
    captain's three phases, cleared in 4 min 56 s, back to town: food 20 to 15, 32 doubloons, a
    pearl and four feathers in the bank, the clear recorded. A weak save (level 6, two cod) was
    knocked out in the store at 2 min 44 s: washed back to town with its 4 doubloons and XP, its
    fish eaten, no clear. Shots: each room, its name, the target panel, a blow mid-swing in four
    rooms, each kind of mark mid-warning, the captain's three phases, the tide in every state in
    the pools and the cove, the results both ways round (cleared and knocked out), the
    turn-your-phone card, the old and new store side by side, a 400% crop (every device pixel of
    art shares its colour with a neighbour across and one down: 100% over the floor and the
    figures; the words sharp), `grotto-fight.gif`, the hero and the market woman meeting in town,
    and the loading card. All in `/home/claude/lane-shots/w11-c/`.

- **Wave 10: the walk, and the weak spots.** Lane B's B9 walk cycle is wired for the hero and two
  strollers, the town is kept between visits, and every weak spot left by S16a is dealt with.
  The grotto is untouched in behaviour (its test files unmodified, all passing).
  - **The walk** (`figures2.ts`): a figure is painted in a `Pose2` (walking: lane B's facing and
    frame; standing: a breath frame each way) through `characterWalkPicture2`,
    `characterIdlePicture2`, `townsfolkWalkPicture2` and `townsfolkIdlePicture2`, lit by the
    scene's own lights as before. Frame by distance: `strideFrame(walked - strideFrom,
WALK2_STRIDE)`, so the ground moves exactly one stride under the planted foot a frame at any
    pace (the strollers use `TOWNSFOLK2_STRIDE`); a walk starts on frame 0 (`Play.strideFrom`
    is set when he stops); `walked` now counts the path walked, corners included
    (`stepBy`), so one long frame and many short ones give the same distance and frame. Lane B's
    `'left'` frames are used as given. The stage's one-pixel bob is gone for the town's walker
    (`StageArt.walkerPlaced` places him; the dungeons keep the old path). Standing, the breath
    alternates by the scene's clock (`breathFrame(now)`), the standing townsfolk each out of step.
    - **Facing**: `Play.way` (across, down, up) with hysteresis in `wayAfter`: across turns to
      down or up only past 60 degrees from level, and back only under 30, so a diagonal never
      flickers. The choice of lane B's facing is one function, `walkFacing(way, side)`: down
      shows the down frames, across the side frames (lane B's `'left'` as given, never mirrored
      here), and **up shows lane B's `'up'` back view** (B10b landed during this wave; the
      switch was that one line, and the walk was recorded again after it).
    - Every pose (32 stride frames in four facings and 4 breaths) is painted ahead of need, one a frame
      (`Painted.warm`), so the first walk each way does not hitch. By day a walker's pictures are
      36 canvases of 16 KB (about 580 KB for the hero, the same per stroller); at dusk a lit picture
      per place and pose is kept, 48 at most, the oldest lending its canvas to the next.
  - **Strollers** (`stroll.ts` pure, `town2Folk.ts` rules): the market woman and the old man take
    a turn there and back on data-defined routes, resting at each end; where they are is a pure
    function of their own clock, which runs with the scene's time and holds while the hero is on
    his way to them or talking. Their routes keep clear of every tap box, door spot and talking
    spot (tested every 100 ms of a round), and no one is sent to stand on their tiles. A tap on
    one (their own box first; a thumb-grown box only where no thing's own box holds the tap)
    stops them; the hero walks to the nearer talking point beside where they stopped, they turn
    to him and breathe, he turns to them, and they walk on when the panel closes. The others
    stand and breathe. Their pictures are painted on the page (the standing ones in the worker),
    and each has a contact shadow cut from the ground as they walk.
  - **Talking spots** (`Thing.stand`, `talkGap`, `standBeside` in `town2.ts`): the hero stands
    level with whoever he talks to, their reach toward him (from lane B's picture) plus his
    widest reach in any gear (`HERO_FRONT` 17, every wearable tested) plus 2 px of air: smith 35,
    trader 37, captain 33, alewife 34, docker 39, market 30, old man 32. Reached from the tile
    beside them by a short last step (`STAND_HALF`, so his boots may come up to the smith's anvil).
    Both face each other. Shots: `talk-smith.png`, `talk-trader.png`, `talk-alewife.png`.
  - **The town kept between visits** (`town2Cache.ts`, all in the worker): the facts and, per time
    of day, the still (every standing piece on it), pieces, foam, smoke, gull and townsfolk as
    PNG bytes, and the ground cells gzipped (`CompressionStream` where there is one), in
    IndexedDB. **Key**: the worker's own fingerprinted file name (`town2Worker-<hash>.js`),
    prefixed with a format number. Vite hashes the worker's whole bundle, which holds every line
    that decides a town pixel (lane B's drawing, palettes, layout, figures; this lane's painting,
    shadows, words, townsfolk), so any deploy that changes the town's look is a new key, and one
    that changes only menus keeps the kept town; it needs nothing from another lane and no
    hand-kept version. A worker without a hash (the dev server) keeps nothing. Each store throws
    away every other version. The worker answers from storage when it can (bitmaps decoded
    straight from the PNGs, `colorSpaceConversion: 'none'`), and otherwise works the town out,
    sends it, and keeps it after (the page lets the worker go on its last word, `kept`, or 30 s
    after the town). Storage that is missing, refuses, is full or does not answer in 1.5 s is
    skipped: the town is worked out as before. `forgetTown2Grids()` frees lane B's composed ground
    after painting, and the pieces too once painted in the worker; the gull's size and loops come
    from `town2Facts(id)` without drawing it.
    - **Storage used**: 1.68 MB for one time of day (1,680,485 bytes of pictures and cells), about
      3.4 MB with both; Chromium reports 5.1 MB of IndexedDB for the origin (its own overhead).
    - **First open**, measured from the page's start with the Town tab tapped as soon as it is
      there (production build, Playwright 390 x 844 at 3x, headless Chromium), three of each:
      unthrottled, cold 2.34 to 2.91 s, warm 0.48 to 0.66 s (the town 90 to 250 ms after the tab);
      at 4x CPU throttle, cold 3.27 to 4.29 s, warm 1.01 to 1.18 s. The kept town is pixel for pixel
      the town worked out (the whole 1440 x 2136 still compared).
  - **The loading card is a scene** (`loadingScene.ts`): the harbour from the water at the town's
    own size on screen (240 x 96 art pixels, one CSS pixel each at 3x), sky and far shore and the
    swell rocking in the town's cells, the quay in its stone, lane B's rowing boat pulling in
    toward the quay a quarter of the way for each real step of the work, bobbing, and lane B's
    gull crossing; the town's name, its line and the stepped bar under it. Shot: `loading.png`.
  - **The slow walking frames**: measured with long-animation-frame attribution, CPU profiles and
    traces at 4x. Causes found and fixed: a tap's path search over the 60 x 89 map (two searches
    for a tap on a thing) was 34 to 38 ms of event handling at 4x, made of a tuple per heap push
    and an object per tile looked at; it now works on typed arrays with each map's solid tiles
    worked out once (`path.ts`), the same order of visits, 7 times faster (2.1 ms to 0.3 ms a search
    unthrottled). The walker's shadow made two new buffers every frame he walked (with two
    strollers, three), keeping the collector busy; it now paints into one kept buffer. Posing a
    walk frame the first time it was needed was a hitch on the first walk each way; they are
    painted ahead. Every patch asked every standing piece its size (a call into the browser each
    time, about a fiftieth of a frame's script); the boxes are kept. What is left: at 4x, 0 to 4
    frames over 40 ms in two minutes of walking (was about one a minute), each with no script in it
    by long-animation-frame attribution and next to no rendering: the browser's own work (the
    canvas's commit in software, or collection between tasks), which headless Chromium cannot
    say more about.
  - **Frame rates** (production build, 390 x 844 at 3x, a scripted tap route round the square,
    quay and upper street, frames where the hero moved): unthrottled 60.0 fps, p95 16.7, worst
    33 ms, none over 40 in a minute; at 4x 59.9 fps, p95 16.8, two frames over 40 (50, 67 ms) in
    two minutes; dusk at 4x 59.8, two (67 ms) in a minute. Measured again after rebasing onto
    lane B's four-facing walk (B10b). One 4x run of several showed three frames of 150 to 167 ms
    together 18 s in, on a cold open while the worker was likely still storing the town (the
    throttle slows the worker too, and this sandbox has few cores); not seen again. JS heap 15 to
    30 MB.
  - **Contact shadow on busy ground** (`shadow2.ts`): on cobbles and stone (flagstones, the well's
    paving, the quay) the shadow goes a step further and is never lighter than a floor (core at
    least step 5, penumbra step 4), so it reads as one dark shape among the joints; grass, sand,
    the road and boards keep one and two steps. Shot: `shadow-cobbles-400.png` (cobbles, quay,
    grass, at 400%).
  - **`buoy-far`** is tappable (out of `LOOKED_AT_ONLY`, now empty); `reach.test.ts` passes at 360,
    390 and 430 CSS px with it.
  - **The dungeon's target panel** (`framedFace` in `dungeonView.ts`): the face is lane B's
    48 x 48 `portraitPicture`, drawn at the most whole device pixels an art pixel that fit the
    48 px frame (3 at 3x), so the whole face shows, hat to chin; the boss panel the same. It was
    lane B's 2x canvas (96 px) cut to its middle 48. Shot: `grotto-fight.png`.
  - **The room's name** (`titleSlot`, `combatantBoxes`): while it shows, it sits under the health
    bars unless anyone in the fight (hero, any foe still standing, each box with its health bar)
    is under it; then above the ability bar; if both are taken, it waits unseen. The stage now
    says where its camera was after each frame (`seen`). Shot: `banner-cove-600ms.png`.
  - **The dungeons' scale as data** (`dungeonMetrics.ts`): `DUNGEON` (today `FIRST_SCALE`: 270
    across, 16-pixel tiles, distance 1) decides `dungeonScale`'s world, every tile in `dungeon.ts`,
    `battle.ts` and `ground.ts`'s maps, and every distance in `battle.ts` (reaches, stands, pickup,
    the brig's step, sweeps, step back, backing off, keeping beside, the hero's pace) and in
    `foes.ts` (`kindAtScale`: paces, notice, reach, keep, shy, tap boxes, heavy marks and ranges,
    fliers, rallies, volley lines). `C_SCALE` (360, 24, 1.5) is declared, not in force. Every grotto
    test passes unmodified; the steps left are under Notes.
  - Tests: `walk2` (frame by distance at five paces; a stride of ground per frame shown on real
    walks with uneven frames at three paces; first frame on setting off; the breath; facings;
    hysteresis at 29/31 and 59/61 degrees and a wavering diagonal; down the pier and back up it from behind; one step against many for place,
    distance and frame), `stroll` (the hero's widest reach in any gear; every talking point clear,
    level, walkable and within notice; walking up to each standing person and facing them; rounds;
    clocks however time is cut, held while talking; routes clear of taps and spots; tapping each
    stroller mid-walk stops them, the hero comes beside, both face each other, and they walk on;
    a thing's own box wins a tap), `town2Cache` (version from the file name; miss, store, hit with
    the same pixels, cells and facts; both times counted; a new version misses and evicts the old;
    an old shape is not read; failing, full and silent storage fall back), `dungeonPolish` (the
    whole face in its frame at five ratios; the room's name never over anyone over a grid of
    arrangements, moving or waiting; first scale unchanged; C scale's numbers), `loadingScene`,
    `townView` (a stroller stopped by a tap and walking on after; villagers walked up to where they
    are), `shadow2` and `town2Paint` for the busy grounds, `town2` for strollers and the buoy.
  - Checked in Playwright (390 x 844 at 3x, touch, production build; 844 x 390 for the grotto).
    Recorded on a stepped clock from the canvas's own pixels and looked at frame by frame:
    `walk-in-town.gif` (across the square right, left past the old man, up, and down to the quay)
    and `stroll-elder.gif`; no sliding or facing flicker seen. All in `/home/claude/lane-shots/w10-c/`.

- **S16a: the C-scale town is the town.** No query string, no preview: the Town tab shows lane
  B's C-scale town with lane B's C-scale figures for everyone. The dungeons are untouched (same
  scale, figures and rules; their seven test files pass unmodified).
  - **Deleted:** `preview.ts` and its test; the first town's `town.ts`, `townArt.ts`,
    `ambient.ts` and their tests (`town.test.ts`, the preview's `town2View.test.ts`, which
    became `townView.test.ts`). Its words came across into `town2.ts` under the same names. The
    few old-scale figure helpers the grotto still draws with (`HERO_FEET`, `litWalker`, `litBy`,
    `mirrored`, `walkerShadow`) moved to `walkerArt.ts`, unchanged; the dungeon files only had
    their import path changed. The town's code is no longer loaded on demand. Nothing under
    `src/art` was touched (lane B retires the first town's art).
  - **Scrolling at one canvas pixel per art pixel.** The stage takes `pixelated: true` (the town
    only): the canvas holds the view at one pixel per art pixel and the browser enlarges it by
    the whole scale (`image-rendering: pixelated`, with `-webkit-optimize-contrast`,
    `-moz-crisp-edges` and `crisp-edges` before it for older engines). `pixelFit` (`scale.ts`)
    sizes it so the enlargement is exactly the scale both ways and the CSS size is whole device
    pixels, trimming a step at most. A frame writes a ninth of the pixels it did at 3x. The
    dungeons keep drawing every device pixel, because the fight writes words and thin lines.
    Measured (production build with a scripted tap route round the whole town, about 58 s of
    walking, counting only frames where the hero moved, 390 x 844 at 3x, headless Chromium in
    software): unthrottled 60.0 before, 59.8 after; at 4x CPU throttle 46.1 fps before (p95 33 ms,
    worst 117) and 59.9 after (p95 16.7, worst 50); at dusk at 4x 42.4 before, 59.9 after. A
    second route (holding a finger to steer, standing included): 51.5 before, 59.9 after at 4x.
  - **First open.** Nothing heavy on the page's thread: the worker (`town2Worker.ts`) now works
    out the facts too (`town2Facts.ts`: the scene, the lights, where smoke and gulls are, as plain
    data), and paints everything time-dependent (ground with townsfolk's shadows, pieces, foam,
    smoke frames, the gull, the townsfolk facing each way). Where workers can draw
    (`OffscreenCanvas`) it composes the still and sends bitmaps; elsewhere raw pixels, composed
    on the page. The page starts the worker as soon as it loads, so the town is usually ready
    before the tab is opened; if not, the tab shows a loading card at once (the town's name, a
    line, a bar filled a quarter at a time by the worker's real steps: facts, ground, pixels,
    town), with the stage under it from the moment the facts are in. Measured at 4x, tab tapped
    about a second after load: before, a 914 ms long task and a dark scene until 2.7 s; after,
    the card on the first frame, no long task, worst frame 20 ms, the town at 2.8 s. Opened the
    moment a reloaded page is up, at dusk, at 4x: before, a 1.77 s freeze and the town at 7.0 s;
    after, worst frame 53 ms, the town at 2.3 s. Unthrottled: the card at 2 ms, the town at
    0.9–1.4 s, worst frame 17–67 ms.
  - **Shadows** (`shadow2.ts`): a person's contact shadow is the ground's own cells darkened, as
    the art lane shades everything (two steps in a core under the soles, one step in a penumbra
    that falls further right than left, longer at dusk; never to the line step). The townsfolk's
    are laid into the ground before it is painted; the hero's is cut from the ground's cells as
    he walks and painted with the lamps that reach it, onto one small canvas reused. Right on
    grass, road, cobbles, flagstones, sand, the pier and the quay, and at dusk.
  - **Taps:** `reach.test.ts` walks every tile the hero can stand on at 360, 390 and 430 CSS px
    (3x, with each phone's Town-tab height) and holds every tappable thing to being brought on
    screen and picked by a tap somewhere not under the sun button (whose place now comes from
    `SCENE_BUTTONS`). It found 17: back-row forest pines whose only unhidden part lay off the map
    (one under the sun button), and `buoy-far`. The pines with nowhere to stand beside them are
    scenery now; `buoy-far` is scenery until lane B moves it.
  - **The villagers**: the alewife by the tavern, the market woman by the stall, the docker by
    the east cargo, the old man by the bench east of the well, each with a name, a round of
    lines and an evening one, no button (`townsfolk.ts`).
  - **Day/dusk flip:** the new time's town arrives as bitmaps; nothing is composed on the page.
    Worst frame 33 ms at 4x (was 183, with two long tasks of about 100 ms), 17 ms unthrottled
    (was 33). The old picture stays up until the new one is in, as before.
  - **Crisp, checked in Chromium**: screenshots at 390 x 844 at 3x (day and dusk), 412 x 915 at
    2.625x and 375 x 667 at 2x, every art pixel tested as a uniform block of 3 x 3 (2 x 2 at 2x)
    device pixels across the whole canvas: no exceptions. **Not checked in Safari or WebKit:**
    no WebKit build in this sandbox and its download is blocked (see Deferred).
  - Walked on a phone-shaped screen by taps: every villager's panel, the house, the oak, the
    tavern, the smithy at dusk, the pier's end, the boat, into the grotto (sideways) and back to
    the boat. Screenshots in `/home/claude/lane-shots/w9-c/`.
  - Tests: `townView` (rewritten for the town: no query string shows it, the hero at its start,
    buttons, crate, smithy, house, stall, oak, smith's round, each villager, day and dusk,
    steering, dress, the boat and back; the loading card with a stand-in worker, asked once a
    page, a flip keeping the old picture), `reach`, `shadow2`, `scale2` (`pixelFit` at seven
    screens), `town2` (words, villagers, scenery), `town2Paint` (the paint as the worker makes
    it, shadows laid only near the townsfolk and only one or two steps), and `path`, `walker`,
    `steer`, `hero`, `draw`, `run` moved off the first town. `run.test.ts` changed only where it
    walks the town to the boat and where it expects the landing.

- **S16-prep: the C-scale town, walkable, as a preview.** Lane B's redrawn town
  (`src/art/town2/`, 1440 x 2136 art pixels) is a scene to walk in, shown only on a page opened
  with `?town=2`. Without the query nothing a player sees has changed: the default town was
  screenshotted on `main` and on this branch at day and at dusk, standing and after a walk, on a
  frozen clock, and the PNGs are byte-identical.
  - **The switch** (`preview.ts`, temporary): reads `?town=2` once a page. `townView` asks it and
    shows either town through the same door, loading the new town's code (`town2Place.ts`) only
    when asked, so players download 4.5 KB more than before, not the new town; the dungeons are
    the same either way, and the boat lands the hero back beside the boat in whichever town he
    left.
  - **Scale belongs to the scene** (`scale.ts`): `SceneSize` (width, least height, slack) and
    `scaleFor(size)`; the current town and the dungeons keep 270 wide, the new town is
    `TOWN2_SCENE`, 360 wide and at least 213 tall with 12 pixels of slack, so a 412-wide Android
    at 2.625x (whose canvas `canvasFit` trims to 1071 device pixels) keeps 3 rather than dropping
    to 2. Whole device pixels everywhere: 3 at 360, 390 and 430 CSS pixels at 3x (360, 390 and 430
    art pixels across); 2 on a 375-wide iPhone SE. Wider screens: the app column stops at 480
    CSS pixels, so a 2x tablet gets 2 and a 1x desktop 1, which is one CSS pixel an art pixel,
    showing 480 art pixels across with the people the same size on screen as on a phone.
  - **Tiles belong to the map** (`tileMap.ts`): `TileMap.tile` (16 when absent), `tileOf(map)`,
    and `cellAt`/`centreOf` take a tile size. Path-finding, walking, steering, facing and the
    stage read the map's; feet are `FOOT_HALF` in proportion (6 on 24-pixel tiles). A scene may
    set its own `speed` (88 here), `stride` (8) and `notice` (54).
  - **The stage takes a scene-made still** (`stage.ts`): `StageArt.still(palette)` instead of
    `ground` and the things' sprites, `standers` (people drawn as actors, redrawn only when one
    turns), `life` (moving things already on canvases), a canvas wherever a `Picture` went
    (`Look`), and `focusRise`. The current town and the dungeons take the old paths unchanged.
    `drawFrame` now copies only the part of a picture a patch needs (the same pixels; a building
    redrawn in front of the hero no longer costs its whole size at the scale).
  - **The town** (`town2.ts` data, `town2Art.ts` drawing, `town2Paint.ts` pixels,
    `town2Worker.ts`): every placement but smoke, gulls and the pier's boards is a thing under
    lane B's name, with lane B's footprints, spots and tap boxes (trees tapped by trunk and lower
    boughs, as the oak's whole-picture box took taps meant for the bush and boulder in front of
    it). Places that share a name with the current town say and open exactly what they do there
    (the same `Use` objects); new words for the signpost (two arms now), the house, the oak
    (Woodcutting), the forest's pines (Woodcutting), fences, benches, planters, bushes (Foraging)
    and boulders (Mining). Things afloat and the net have lookout spots on the quay, pier and
    beach. The smith stands between the anvil and the forge, the trader at the stall's east end,
    the captain on the pier.
  - **Drawing, memory and time.** One still at a time: the ground's pixels and every standing
    piece composed into one 1440 x 2136 canvas (12.3 MB), the pieces' own canvases kept for
    drawing in front of the hero (26 canvases, 4.0 MB by day; 38, 4.2 MB at dusk, where lamps
    light their neighbours), the moved foam (0.5 MB): about 17 MB, plus under 1 MB of figures and
    smoke. The pixels are painted in a worker, colours a 128-row strip at a time (never the art
    lane's 98 MB whole-town colour buffer), and handed over without copying; until the first
    arrives the scene shows its backdrop, and on a day/dusk flip the old still stays up (with the
    hero, townsfolk and smoke in its time of day) until the new one is ready, then goes. Figures
    from the adapter: the hero lit at dusk by lamps within reach, a picture per 6 pixels of
    ground, the last 48 kept.
  - **Life**: chimney smoke on the house, tavern and smithy sways (lane B's plume, each row moved
    in proportion to its height, so the mouth stays put and the loop has no jump); three gulls
    circle where lane B put them, facing the way they fly; the shore's foam shifts along
    `shoreAt` every 1.1 s, on water only.
  - **Figures** (`figures2.ts`): the only door for people in the new town. Written against a
    stand-in (today's figures blown up to 64 pixels) while lane B drew the C-scale ones; lane B's
    B8 landed on `main` during the session, and the swap to `character2.ts`
    (`characterPicture2`, `facingLeft2`, `townsfolkPicture2`, the `FIGURE2_*` constants) was a
    change to that file alone, as intended. Lit at dusk by the lamps near them; none glow.
  - **Measured** (Playwright, 390 x 844 at 3x, touch, production build): steering
    the hero across town for 24 s, 60.0 fps by day and at dusk (1,446 frames, the worst
    16.8 ms). At 4x CPU throttling, 38.2 to 38.4 fps (frames 33 ms): every frame the camera moves is a
    whole-view redraw, and in the big town the camera nearly always moves; the current town
    kept scrolling the same way manages 44.8 (54.8 on the same walk, as its camera soon stops
    at an edge). Headless software rendering; not checked on a phone's GPU. The JS heap stays
    at 6 to 10 MB; the town's own code allocates nothing a frame (heap sampling shows only the
    shared stage's small records, about 0.8 MB/s while walking as before, and path searches,
    larger on the bigger map). Day/dusk flip: no stop; the new still is up 1.5 to 1.9 s later
    (2.3 to 2.4 s at 4x), with one frame of up to 90 ms (220 ms at 4x) as it goes on.
  - Tests: `preview`, `scale2` (both scales at seven screens, the camera at all four edges of the
    big town), `town2` (the walk map is lane B's, every usable thing reachable from the start,
    taps pick the thing under them, doors on lane B's spots, shared words, new words, pace),
    `town2View` (the Town tab with `?town=2` walked by taps to the crate, smithy, house, stall,
    oak and boat, through the shell, into the grotto and back), `figures2` (size and anchor),
    `town2Paint` (strip painting matches whole, lights match lane B's, foam on water only, smoke
    loops).

- **S15: Brinebeard's Grotto.** The grey box is gone; the first real dungeon is in.
  - **The tide** (`tide.ts`, pure): a 60 s cycle on the run's own clock, 18 s low, a level every
    6 s up, 18 s high, and down; the run starts 4 s into low water. Every rise is shown 3 s ahead:
    the gauge's water creeps and it says "Rising" with a flashing arrow, sand about to be covered
    turns to wet sand with foam ripples drifting over it, shallows about to go deep darken. The
    cove's tide is the captain's (`surgeTide`). A room is a tile map per state of the tide, barred
    doors and opened cells (`groundMap`, each made once and kept).
  - **The water in a fight** (`battle.ts`): shallows slow anyone in them to 0.6 of their pace;
    deep water is solid; anyone (hero or foe; fliers excepted) standing where the sea has just
    gone deep is carried at three times walking pace to the nearest ground to stand on, reached
    over water and never through rock (`shoreOf`). For the hero that costs a fourteenth of his
    hit points, never the last one. A walk the water has since cut is planned again round it. All
    of it is decided on ticks, so a run is the same however the frames fall (tested through a turn
    of the tide at 20, 50 and 100 ms frames).
  - **The cast** (`cast.ts` for numbers and drops, `foes.ts` for how they move); the idle game's
    formulas decide every blow. Deckhands walk up and hit. The powder monkey keeps 92 px off,
    backs away inside 60, and lobs a lit keg at where the hero stands; it stands still while the
    fuse burns, and a keg that lands in shallows or deep water goes out. Giant crabs are slow and
    slam all round them. The parrot sits on a perch out of a blade's reach (a bow reaches it),
    comes down beside the hero after 6 s, stays 2.8 s and flies up to its other perch; while it
    lives, any of the crew within 120 px of it strike half as fast again (green chevrons over
    them, a green ring at their feet, a squawk spreading from the parrot).

    | Id              | Level | HP  | Attack | Defence | Max hit | Blow every | Walks | Heavy attack                                             |
    | --------------- | ----- | --- | ------ | ------- | ------- | ---------- | ----- | -------------------------------------------------------- |
    | `deckhand`      | 16    | 30  | 54     | 36      | 8       | 2.4 s      | 44    | none                                                     |
    | `powder_monkey` | 14    | 22  | 44     | 34      | 6       | 2.0 s      | 50    | keg, radius 28, marked 1.8 s, 18 damage, every 4.6 s     |
    | `giant_crab`    | 18    | 52  | 50     | 50      | 8       | 3.0 s      | 22    | slam, radius 46, marked 1.7 s, 24 damage, every 5.6 s    |
    | `ships_parrot`  | 15    | 18  | 58     | 56      | 3       | 2.0 s      | flies | none (rallies the crew)                                  |
    | `brinebeard`    | 22    | 180 | 64     | 50      | 12      | 2.8 s      | 34    | anchor (phase 3), 210-degree sweep, radius 58, 1.6 s, 24 |

  - **Brinebeard**, in three phases by his hit points. Phase 1: in person, with cannon volleys of
    two lines straight down the cove every 7 s, marked 2 s, 18 damage, the first through the hero,
    lines at least 48 px apart, each 20 px wide. Phase 2 (two thirds): he shouts, calls the sea in
    (a 3 s warning, then a level every 5 s to high water, where it holds) and two deckhands come
    ashore. Phase 3 (one third): he shouts again; volleys of three every 4.5 s, marked 1.6 s, and
    the anchor every 7 s. One big thing at a time: no volley starts while the anchor is winding up
    and no sweep while a volley is coming (tested over a minute of phase 3). When he falls his
    crew run for it (no kill), the sea goes out, and the cove is cleared.
  - **Readable at a glance**: circles in red with a fire edge (slams, kegs; a keg arcs over and
    lies sparking where it fell), lines hatched in marching fire with the shots' shadows growing
    (volleys), a pale steel wedge filling round as he swings (the anchor), and blue for the sea.
    The fairness test now finds each mark's worst spot by search and holds every warning to the
    walk out of it plus half a second, and to the wade out of it plus a quarter.
  - **The brig**: the doors bar as you come in (every room's do while anything stands); its first
    two cells open once the hero is 40 px inside, the other two when those are beaten.
  - **Loot and spoils**: each of the cast drops doubloons and sometimes its own thing (deckhand:
    cutlass 1 in 30, boarding axe 1 in 45; powder monkey: tricorn 1 in 20; crab: pearls 1 in 5;
    parrot: feathers). The captain drops 8 to 14 doubloons, the coat or the spyglass one clear in
    two, the anchor one in 30, the figurehead one in 20. Every roll is made whether or not the
    tables know the item, and an item they do not know is left out, so the dungeon worked before
    lane A's items landed and rolls the same after. Loot from something that falls over water
    lands on the nearest shore. `spoilsOf` now gives `kills` by monster id and, for a clear,
    `cleared: 'brinebeards_grotto'`. After rebasing onto lane A's items a clear paid doubloons and
    a spyglass into the bank.
  - **On screen**: dusk, lit by lanterns (the hero is lit by the room's lanterns, not the town's);
    a tide gauge beside Leave; the captain's health in the target's place while he stands, with a
    notch across his bar where each phase begins; each room's name for a moment on the way in; what the captain shouts in a
    bubble over him. The boat's panel says where it goes and what to bring. Art comes through
    `dungeonTile`, `dungeonProp` and `foePicture`, each falling back to this lane's own drawing on
    null; a sprite of any size drops in (its feet and height taken from the picture for drawing
    only, its health bar above whichever is taller, picture or tap box), mirrored to face left.
  - **The scripted hero** (`tests/scene/grottoBot.ts`): walks out of anything marked or about to
    flood, eats below half health, goes for the nearest foe he can reach, never uses an ability,
    and notices anything new 0.4 s late. `grottoRun.test.ts` plays twelve fixed seeds at each
    strength. Over twenty seeds: at the end of tier 1 (levels 19, full iron, 20 cooked cod) 19
    cleared, median 8.3 min (6.8 to 10.3), eating a median 19 of the 20 fish; median room times
    pools 90 s, store 61, bridge 97, brig 84, cove 167; the one failure fell to the captain. With
    no reaction delay: 17 of 20, median 8.2 min, the three failures all in the cove. At half
    strength (levels 10, bronze, the same fish): 0 of 20, falling in the brig (12) or the cove (8).
  - **Seen dressed** after rebasing onto lane B's grotto art (B6), and fixed on this side: each
    cell asks for its own tile wear (its index in the room); shadows, under props and walkers, in
    lane B's step for the ground (`GROTTO_SHADOW`); every light taken from the glows in the props'
    own pictures, so the lanterns light from their flames; the parrot drawn by how far its picture
    already hovers (perched on its post, down on the ground when it lands); health bars over the
    top of what is drawn, not the picture's empty rows; the monkey's fuse glow mirrored with him;
    tap boxes grown to the new figures (deckhand 22 x 44, monkey 18 x 36, parrot 22 x 22, captain
    36 x 56); and the captain's name fitting beside his portrait at 667 x 375 (phases became
    notches on the bar). Depth order, the brig's bars and the props' feet sat right as they were.
  - Found on the way: the room's ground is refreshed after each frame as well as before it, so a
    tap in the instant after a room clears walks through its door; `mergeBoxes` leaves apart boxes
    whose union would be mostly empty.
  - Measured in headless Chromium at 844 x 390 (3x), CPU throttled 4x, on a production build: a
    quiet room 60 fps (median 16.7 ms, p95 16.8); the bridge fight (three deckhands and the
    parrot) median 16.7, p95 33.4, worst 50, about 48 fps; the captain's last phase with his crew,
    volleys and the anchor, median 16.7, p95 33.4, worst 50, about 49 fps. The frame callbacks
    take p95 4.6 ms (bridge) and 6.5 ms (cove). Most of each fight frame is the browser copying
    the changed 2532 x 1170 canvas for the compositor, in software here (about 14 ms a frame);
    `main`'s grey-box rat fight, measured the same way, pays about 12 and just holds 60. Dressed
    in lane B's art, the same: quiet rooms 60, the bridge fight about 48 fps, the captain's last
    phase about 46, frame callbacks p95 4.5 and 6.8 ms.
  - Checked in headless Chromium at 844 x 390 and 667 x 375 with a melee character of the
    intended strength, a ranged one (willow bow) and a weak one; screenshots in
    `/home/claude/lane-shots/wave6-c/`.

- **S14b: Fighting in dungeons.** A run is now a fight, played with the thumbs.
  - **The rules** (`src/scene/battle.ts`, pure): a `Battle` inside the `Run`, advanced by
    `advanceRun` with the hero's walk. The numbers are lane A's: `playerCombat` for the hero
    (attack, defence, max hit, hit points; the run starts at `hp`, the hit points he carries,
    and takes them home), `hitChance`, each monster's row, `PLAYER_ATTACK_MS`, `XP_PER_DAMAGE`
    and `DEFENCE_XP_PER_MAX_HIT` with Vitality's half, loot rolled from each monster's table as an
    idle kill rolls it. Dice: `Dice` seeded from the clock when the boat leaves; `state.rng`,
    `state.fight` and `state.action` are never read.
  - **Time.** The rules act on a tick every 100 ms of the run's own clock (it stops behind the
    turn-the-phone prompt and through doors); movement is carried exactly between ticks. Every
    timer is a whole number of ticks, so a heavy attack lands on a tick and is judged by exactly
    where the hero's feet are then, and the same seed with the same taps at the same moments
    gives the same run however the frames fall (tested at 20, 50 and 100 ms frames).
  - **Foes** (`src/scene/foes.ts`: speed, how far they notice, reach, how near they come, heavy
    attack and tap box, per monster id). They notice the hero in range and in sight (rock hides;
    water does not), walk up beside him, level with his feet (never one over the other), and
    wind up 0.8 s on arriving before the first blow, so stepping away and back resets it. The
    smuggler keeps 72 pixels off and throws. A room's doors are barred (and solid) while anything
    in it stands; the bars lift when it is clear.
  - **The hero** strikes whatever is in reach on his timer: the target if it is in reach, else
    the nearest in reach, which becomes the target. A tap on a foe (its tap box grown to a thumb)
    targets it and he walks up beside it; a tap on the ground walks there and keeps the mark.
    Melee reaches 30 pixels; a bow 120 with nothing but water between, an arrow a shot; out of
    arrows, he says so and does not shoot.
  - **The telegraph.** A heavy attack marks a circle on the ground: the whole circle faintly, its
    edge solid from the first frame, and a fill growing from the middle that reaches the edge as
    it lands; the edge flickers in the last 0.3 s, the attacker flashes and shows a "!" over its
    health, and a thrown one is seen in the air on its way. It lands only on feet nearer the
    middle than the radius, for twice the monster's max hit, no dice. Killing the attacker first
    calls it off. Sand crab: a slam round itself, radius 40, warning 1.3 s, 8 damage, every 6 s,
    only with the hero within 32. Smuggler: thrown at where the hero stands, radius 26, warning
    1.3 s, 26 damage, every 4.5 s, within 136 and in sight. The hero walks 64 pixels a second, so
    walking out from the very middle takes 0.63 s (slam) or 0.41 s (bottle), leaving at least
    0.67 s to see it and tap; a test holds every heavy attack to its walk out plus half a second.
  - **Abilities**, two per style, cooldown on the button: melee, Wide swing (a blow at everything
    within 40, 8 s; with nobody near it does nothing and costs nothing) and Brace (the next heavy
    blow within 6 s is halved, 12 s); ranged, Double shot (two arrows at the target, 8 s) and
    Step back (40 pixels straight away from the nearest foe at four times walking pace, turning
    up to 90 degrees round rock, 9 s). Food: a button with the slot's count, one fish a press,
    3 s between, not at full health; no slot, no button.
  - **On screen.** Foes are placeholder figures from the base ramps (rat grey and low, crab red
    and wide, smuggler tall in navy with a red scarf), each with a red health bar, a thin bar
    under it for its next blow while beside him (hot in the last 0.5 s), and on the target a gold
    ring at its feet and a gold chevron over its bar. Struck: a white flash and a number rising
    (white on foes, red over the hero, green for a heal, "miss"). Loot falls as a sack where the
    foe fell and is picked up by walking over it. The hero's health (with a bar for his next
    blow) is top left, the target's name, level and health top centre (with `portrait(id)` if the
    art lane has one), Leave top right; the three buttons bottom left, 76 × 64, inside the safe
    area, taking only their own taps (the bar between them lets taps through to the floor).
    Ready: a bright edge. Cooling: a dark shade draining away and the seconds left. Ready with
    nobody to use it on: dimmed.
  - **Endings**, each settled once through `shell.settleRun` with `spoilsOf` (XP, loot and coins
    picked up, fish eaten, arrows shot, the hit points left). Clearing the last room (the one
    with the marked spot) gathers its floor and ends the run 1.2 s after the last blow, with
    results: time, kills, XP by skill, coins and loot. Falling to 0 ends it the same way, washed
    back with what was picked up (hp 0 is lane A's knock-out). Leave keeps what was picked up and
    settles before the clock starts again. Loot left lying on a floor is lost.
  - **Drawing.** `fightArt.ts` adds to the stage through three new stage hooks (`drive` moves the
    walker by the run's rules, `tap` offers a tap to the fight first, `extra` adds actors and
    drawing on the ground and over everyone). The fight says where it draws, and the stage
    redraws those boxes (this frame's and last's) rather than the whole view; bars in the HUD
    move by transform. Measured with the CPU throttled 4x at 844 × 390 (3x): on the built app,
    mid-fight with two rats, frames median 16.7 ms, p95 16.8, worst 33; scripting 1.6 ms a frame
    and main-thread task time 14.2 ms a frame, against 14.6 standing still with nothing aware.
    On the dev server in the crabs' room, which scrolls, with telegraphs: median 16.7, p95 33.3,
    worst 50; scripting 2.1 ms a frame.
  - Checked in headless Chromium at 844 × 390 and 667 × 375: a strong melee character in iron and
    a ranged one with a willow bow cleared the grotto (dodging bottles and slams, standing in
    one), a new character with a bronze sword and no food fell in the crabs' room, and the bank,
    skills, food slot, quiver and the save afterwards showed what each run earned and spent.
  - Tests: targeting and reach (melee, bow, rock between), the tap box, noticing and wind-up, a
    thrower in and out of sight; the telegraph landing on him, walked out of, inside the edge and
    on it, braced, called off; every heavy attack's warning against its walk out; each ability
    and its cooldown; food; doors shut until the room is clear; each ending and its spoils, hit
    points carried in and out; a run the same from the same seed at three frame lengths; in
    jsdom, three rooms fought through with the doors opening and one settle, a fall with one
    settle, Leave settling before the clock, the HUD and buttons, and in the real app the spoils
    in the save, the bank and the skills.

- **S12c and S14a: your own character in town, and the way into a dungeon.**
  - The hero is the player's character: `characterPicture(fullLook(state.look), wornItemIds(state))`
    through `Hero` (`src/scene/hero.ts`). A new character is a villager in his everyday tunic.
    Every frame's state is compared by the identity of `look` and `equipment` first, then by a key
    of the look's parts and the worn ids; only a real change draws him again and drops his kept
    dusk pictures. The `Hero` lives with the Town tab's module state, so a rebuilt tab does not
    draw him again.
  - The townsfolk turn to look at the hero: the smith, the trader and the captain each have a
    mirrored picture (`Sprite.turned`); someone within 40 art pixels each way with the hero off to
    their left turns (`turnedTo` in `play.ts`), otherwise they stand as drawn. The map's still
    picture is composed with them turned (once, then kept: up to eight per scene, by palette and
    who is turned), so turning costs one composition, not a frame's work.
  - Hold and drag to steer: a press on the ground still walks there as a tap does; held 220 ms or
    dragged 12 CSS pixels it becomes steering, and the hero heads for the finger, re-planning only
    when the finger is over another tile (`steering` and `steer` in `play.ts`). The point under a
    still finger moves as the camera follows him, so holding near an edge keeps him walking. A
    press on a thing is only ever a tap.
  - A person's panel shows `portrait(id)` beside their name if the art lane has drawn one
    (`smith`, `trader`, `pirate`); null today, so nothing shows.
  - The rowing boat's panel says plainly that the grotto is unfinished and offers to row out.
  - A run (`dungeonView.ts`, rules in `dungeon.ts`): entering asks the shell for full screen, then
    pauses the idle clock. A prompt to turn the phone covers the run until the view is wider than
    tall; turning back puts it up again and stops the run's clock and the walker. A Leave button,
    top right inside the safe area, asks once more ("Row back" or "Stay"). Rooms are tile maps
    with doors; walking onto a door dims the screen (180 ms), loads the next room with the hero on
    the tile inside the matching door facing in, and dims back in. The marked spot ends the run:
    the results give the time taken (only time played sideways) and a button back to town.
  - Landscape: the dungeon's scale is the town's scale for the screen's short side
    (`dungeonScale`), so the hero is the same size on screen after the phone is turned. The camera
    keeps the hero clear of insets (`DUNGEON_INSETS`: 56 CSS pixels top and sides, 72 bottom) where
    the Leave button, the notches, and S14b's health (top) and ability bar (bottom) go; a room
    smaller than what is left is centred in it.
  - The clock and the bars, by every way out:
    - Leaving (confirmed): full screen off, clock on, back in town on the quay by the boat.
    - Finishing: the clock starts again the moment the end is reached, while the results show in
      full screen; "Back to town" turns full screen off.
    - Rotating back to portrait: neither changes; the run is paused behind the prompt.
    - The tab being rebuilt: the run is module state like the hero's place, so the new tab shows it
      as it was and, on its first frame, asks the shell again for full screen and (unless the run
      is over) the pause, in case the shell let go. A rebuilt tab with no run gives back anything
      this scene still holds, so the town is never shown paused or without its bars.
    - Leaving the Town tab: the shell gives both back itself; the bars are hidden during a run, so
      the player cannot do this.
    - Shell calls made from inside a frame (finishing, a rebuilt tab) are guarded: pausing ticks
      the game, which draws a frame, and that frame does not come back into the scene.
  - Checked in headless Chromium: a woodcutting action left running made
    no progress during a 25-second run (the save at 11 s and 25 s into it, and straight after
    leaving, all at 10 XP and 1 log) and carried on afterwards (3 logs 6.5 s later). The same is a
    jsdom test against the real app, with half an hour's gap inside the run.
  - Measured on the dev server at 390 × 844 (3x) with the CPU throttled 4x, walking to the smith:
    median frame 16.7 ms, p95 16.8 ms once the dusk pictures and the turned still are made (the
    first pass has one hitch of up to 83 ms when the smith turns and the still is composed); main
    measured the same way gave p95 16.8 to 33 ms. Walking the grotto in landscape: every frame
    16.7 ms.
  - Tests: the hero in look and gear, drawn again only on a change, lit at dusk; door links (every
    door leads somewhere and back, onto open floor), every door and the end reachable, a bad plan
    refused; a door's dark and the next room; the end stopping the clock; the rotate prompt's rule
    and the dungeon's scale; steering and re-aiming, tap versus hold; who turns which way; in
    jsdom, rowing out, the prompt, rotating mid-run, Leave asking once more, three rooms walked to
    the results and back, a rebuilt tab mid-run and after, and the idle task paused in the real
    app.

- **S12b: The whole town.** The Town tab is the approved mock-up, walkable, with its people.
  - Every piece from lane B's index in its place: the smithy (forge glowing by day, brighter at
    dusk), the stall, the quay wall with its rings, the pier (192 long, drawn with lane B's
    `pier()`), the ship, the rowing boat on its line to a ring, the rock and wreck, two buoys, the
    signpost, anvil, net, bucket, crab, three gulls and both chimneys' smoke; the tavern, well,
    board, lamps, barrels, crates and pines now come from the index too, so they are the mock-up's
    own pictures.
  - Grounds painted with lane B's painters in the mock-up's order: grass, wild flowers, the road
    with its ruts, the cobbled square with its ragged top edge, the forest, the quay wall, the sea
    with its swell and shore foam, then the pier and net. A shadow under every standing thing on
    land in its ground's dark step (the index's own where it has one). No flat plot is left; a
    test checks that no tile of land is a single colour.
  - Footprints for all of it: the pier walks to its end, never onto the water, the boat or the
    ship; there is room behind the tavern and the smithy, where their roofs stand in front of the
    hero, and behind the stall's awning.
  - The three townsfolk stand where the mock-up has them: the smith in front of his smithy, the
    trader beside her stall, the captain on the pier. Tap one and the hero walks up beside them
    (never in front, where he would stand over them) and the panel gives their name and the next
    of their lines. Each has five lines that go round in order, visit by visit, and one or two of
    their own after dark that start the round. The smith's panel offers Smithing; the trader's
    offers the Bank.
  - Doors and counters from the index: the smithy's door spot and the anvil lead to Smithing; the
    stall's counter spot opens the trader's panel (counted as a visit to her). New things with
    lines: the smithy, anvil, signpost, crab, bucket, net, rowing boat, ship (another line after
    dark), rock and buoys.
  - Drawing: the ground and everything standing still are composed once per palette into one
    picture of the map. A frame copies what the camera sees of it, then draws only what moves and
    the few things that stand in front of the hero where he overlaps them, clipped to his box. When
    the camera has not moved, only the patches that changed are redrawn (a gull's few pixels).
  - A little life, all as pure functions of time, redrawn in small patches and only while the tab
    is showing: chimney smoke rising (six frames from lane B's puffs, the first exactly hers), three
    gulls on lazy loops over the harbour, and the shore foam shifting along every second or so.
  - The hero is lit at dusk by the lamps and windows near him, like everything else: one lit
    picture per four-pixel step of where he stands, each made once and kept.
  - Measured on the built app at 390 × 844 (3x) in headless Chromium with the CPU throttled 4x:
    59–61 fps standing and walking, day and dusk. Each frame's update and draw (the shell's
    animation-frame callback) took 0.1 ms median standing, 0.2 ms median walking by day
    (p95 1.4 ms), 0.7 ms median walking at dusk (p95 4 ms, max 9.5 ms when he first stands
    somewhere new by a lamp). That is CPU time issuing the canvas work; the GPU's share is not in
    it.
  - Tests: lines going round by visit and after dark, the stall opening the trader, who is picked
    where tap boxes overlap, the pier walkable to its end and not onto water, room behind the
    buildings, every index piece placed, the townsfolk's places and spots, the doors and buttons,
    the grounds painted, shadows, lights, the lit hero and his kept pictures, smoke, gulls and foam,
    the patch-redraw rules, and the view in jsdom walking up to the smith, the trader and the
    captain.

- **S12a: The town on the engine.** The first piece of Gullwick with lane B's art: the tile map,
  depth order, footprints, spots, tap targets grown to a thumb, the panel, day and dusk with the
  sun-and-moon button, the scene driven by the shell's frames.

## Weak spots, honestly (wave 21)

- **The king's fight is under 55 fps at 4x** over the whole of it (53.5), dipping to 46 where his
  phases turn. Half the time is the browser's own drawing in software here; on a phone's GPU it
  may be better or worse. Not measured on a phone.
- **Floating point still parts runs a little**: with the tick fix a run in frames comes to the
  same pace as in 100 ms steps, but positions differ in the last decimal places, so the same taps
  in frames and in 100 ms steps can part ways late in a run (a seed's outcome, not the
  balance). Exact equality across cuttings holds only for whole-millisecond cuts, as the tests
  play.
- **Every dungeon was slower in the browser than measured until this wave** (the lost ticks): the
  grotto's and the cave's challenge times and their scripted balance were right; what players
  felt was not. Their pace in the browser now matches the tests; nobody has played them since.
- **The chart in landscape** shows the map and needs a scroll for the name and Row out (as it
  always has: it was laid out for the phone upright).
- **Swift Hounds' trade is thin**: as asked it loses 5% more to blows than a plain day over 120
  seeds (2.4% on one set of 60): it is harder in its stated way, but not by much. A quicker swing
  costs this player little because he is rarely in a hound's reach long.
- **Twelve seeds tell a day from a plain one badly**: the day cases play 24, so the burrow's
  balance file is the slowest scene test (about a minute on a laptop's two cores).
- **The dazzled king stands in the dark**: he comes up at the lantern lighting the hero and puts
  it out, so he is stunned at level 2 of the night ramp, a face and two eyes (lane B's rule). The
  hint and the ring say where he is; his stunned frames are hard to see there.
- **The dark is a strong lever** (from wave 19, still so): one who never lights a lantern clears
  24 of 120. The first hint is the only teacher.
- **Lighting is standing still for 1.2 s**, cut by any blow: tried by the bot, not by a thumb.
- **Each mask of lit lanterns is its own painted look of a room** (at most the look shown, the one
  before and those one lantern away; about a megabyte each). Props and doors are now kept across
  the looks, so a new look paints only its ground. Not measured on a phone.
- **The guard's facing** is now only in lane B's picture (the code-drawn shield is gone): at phone
  size its cap reads, but which way it faces is a few pixels.
- **A moth at a lantern is crowded** (from wave 19): post, moth and hero overlap when he strikes it.
- **The hero's own pool in the Burrow** is a blotchy brown patch at the edge of the night ramp
  (`moth hint` sheet): it reads as light, not as lane B would draw it.
- **The overlay's patches** draw the overlay once per patch, each clipped to its own box (only
  the foes' bars are left out of a patch they are not on): cheaper to copy than one wide canvas,
  not cheaper to draw.
- Frame rates are headless Chromium in software on a shared two-core sandbox, not a phone. Not
  checked in WebKit or Safari, nor on the live site (unreachable from here).
- **Played only by the scripted player**, in a scratch build that opened the Burrow and applied
  the asked days by transform (lane A's PR 4 and day rows were not on `main`); "a plain day"
  does not exist for the Burrow in the game (every day draws one of its five), so the plain run
  nulled the day in that build.

## Weak spots, honestly (wave 18)

- **Two grotto days sit on the line**: quick tempers and spring tide clear exactly 10 of 12 for the
  scripted player; a change that costs one seed breaks the target case (a decision, as it should).
- **Short Rations' cost is small in fish**: the careful player eats 19 or 20 of 20 cod either way,
  so the trade shows per hit point lost (+28%) and only a little on the whole; its foes' tenth less
  health makes its clears quicker than a plain day's.
- **The dark is a colour shift, not more steps**: lane B's ramps reach their darkest a step or two
  past the scheme's own dark, too light for "dark", so the darker day takes pixels toward the
  cave's night by two bands with lane B's pool shapes and ragged edges. The floor keeps its hues;
  it is not lane B's step rule. If lane B would rather own a night ramp, the bands are one
  function (`shadeAt`/`darkenPixels`).
- **A foe is dimmed whole, by its feet**: one half in a pool is all lit or all dim; it changes as
  its feet cross a pool's edge (lit, edge, dark: three looks, no fade).
- **The hero's own pool** is recut when he moves a pixel (a small canvas, about 110 by 70): fine in
  headless Chromium; not timed on a phone.
- **The knot** still leaves some overlap when three stand almost on one spot (a tile is the most
  anyone is moved); the hero's shield can still lie over a deckhand's arm.
- **The chart's "new" medal** is this page's memory: a medal done before a reload is not new after
  it. The "More ▾" cue is drawn over the last line of the details box until scrolled.
- **The results card**'s modifier line keeps the full effect for a long press (`title`), which a
  phone does not show; the chart shows it in full before rowing out. Its right column scrolls on
  its own when a first clear's rewards are long (with a notch at 844 x 390 the last skill's line is
  below the fold), with no cue that it does.
- **Camera framing** eases at a quarter of an art pixel a millisecond; the camera can drift while
  fighting a foe at the edge of the view (drawing only, never the fight).
- **The first room kept painted** costs its pictures' memory all run (the grotto's pools: seven
  states, about 8 MB of canvases).
- **Lane A's reward toasts** still cover the results card on a phone on its side for a few seconds
  (`results-first-844x390-toasts.png`); the card shows the same rewards now (Needs).
- From wave 17, still so: the brace's reel is often small; the cave with a notch is drawn at 3x;
  the Leave button's confirm panel is not kept off the room; safe areas are read from CSS and
  checked in Chromium with made-up numbers, not on a notched iPhone.
- From wave 14 to 16, still so: a tap on a barred door walks him to the cell inside it; the 1x face
  is cut to its safe box; the town's ship, boat and buoys do not bob; the chart is day only; what a
  reload takes back is up to a frame old; the browser playthroughs are by a tap-script player.
- Frame rates and timings are headless Chromium in software on a shared sandbox, not a phone. Not
  checked in WebKit or Safari, nor on the live site (unreachable from here).

## Deferred

- From wave 21: the king's stunned frames read in the dark (lane B, if they will); a way for a
  person to see why the king came up at a lantern beyond the one hint; the Burrow played by a
  thumb, not a script; the browser runs' gap from the headless bot (Weak spots).

- From wave 18: the chart's "new" medal kept beyond the page (it would need a remembered key a
  medal); a darker day by lane B's own steps (needs a night ramp); a dark day for the cave (it
  draws only kind days); the turned standing hero for idle (it reads as squeezed).

- From wave 15, now done: the lessons and the pan remembered beyond the page (lane A's save
  version 10); a hero who steps out walking back by himself.
- The town's ship, boat and buoys still do not bob.
- The overlap's balance-changing fix (stand the hero off by the foe's body instead of a fixed
  36 px), Cody's decision; this lane's view, as in wave 14, is that the look no longer needs it.
- From S16a: **not checked in Safari.** No WebKit build exists under `/opt/pw-browsers` and the
  Playwright WebKit download is blocked by this sandbox's proxy. Unverified there: that WebKit
  enlarges the town's and the rooms' canvases nearest-neighbour (`image-rendering: pixelated`;
  on an iPhone a zoomed screenshot should show square, even pixels, no blur), that the overlay's
  words sit on the room in Safari's own rounding, that module workers with `OffscreenCanvas` take
  the bitmap path (Safari 16.4 and later), the kept town in Safari and the home-screen app, and
  frame rates on a real phone. If Safari smooths, the way back is `pixelated: true` off in
  `town2Stage()` (`town2Place.ts`) and the dungeon's stage options, at the old frame cost. Also
  unverified there: that `pagehide` heard in the capture comes before the app's save in Safari
  and the home-screen app (else the run is kept up to 3 s old).
- From wave 10: a few frames over 40 ms still occur in town at 4x (0 to 4 in two minutes), with no
  script in them; not something this lane's code can reach in headless Chromium.
- From S15: dungeons are always dusk (the cave is day by its own theme).
- From S14b, by choice: no eating by itself in a run (the food button is the player's); a heavy
  attack's circle is drawn over rock as well as floor.

## Needs from another lane

- **Lane A (wave 21), for the Burrow** (NUMBERS FOR LANE A, at the top):
  1. **Open it**: drop `comingSoon` (your PR 4). Nothing else of this lane's is waited on.
  2. **Three days** (rewards unchanged): `fierce_brambles` `{ foeDamage: 1.08, loot: 1.1 }`;
     `swift_hounds` `{ foeSpeed: 1.08, xp: 1.15 }`; `deep_gloom` hero damage 0.95. The cast,
     Thick Caps and Short Rations stay as they are; no `lean_rations` row.
  3. **Wave 20's PR #96 asks are withdrawn** (the cast's defence and hit points, the four days,
     `lean_rations`).
  4. Unchanged: the plan's foes and the king's calls match your idle rooms; `foeXp` is used for
     every blow's experience.
- **Lane B (wave 21)**: nothing blocking; every Burrow piece is yours on screen. From the
  playthrough, if there is time: (1) the king stunned in the dark is very hard to see (he puts out
  the lantern he comes up at, so he is at level 2): a little more light in his stunned frames' own
  sparks, or eyes that read, would help; (2) the guard's facing at phone size; (3) the hero's own
  small pool is drawn by this lane from your edge palette (`burrowNight(1)`) and reads blotchy: if
  you would rather own how his light lies, say how and the scene will use it.
- **Lane A (wave 18)**: (1) The results card now shows the first clear's and each new challenge's
  rewards itself (`runRewards`: `DungeonDef.firstClear` once, `rewardOf` for each challenge met
  for the first time); your reward toasts still cover most of the card on a phone on its side for a
  few seconds. Could they wait until the card is gone, or be left out while it shows? If
  `settleRun` comes to pay anything else on a clear, say so and the card shows it. (2) Short
  Rations is wired through your `foodUnder` (slot and found food, as the run starts). (3) Two grotto
  days sit exactly on your target for the scripted player (quick tempers and spring tide, 10 of
  12): the target case will fail if either loses a seed. (4) Unchanged from wave 17: `damageTaken`
  is hit points lost to blows and heavy blows (after a brace's halving), not the sea's wash;
  `stepOuts` counts cannon volleys as heavy blows too.
- **Lane B (wave 18)**: nothing blocking. Used: `dungeonSeal` (the chart's name line), the `'new'`
  medal (the chart and the results card), `chartPennant2`, the bow lantern's pennant frames. Not
  used, by looking: medium markers (the small read in play), the turned standing hero (squeezed at
  true size). The darker day's dark is this lane's own two bands toward a night colour, over your
  pools' shapes and ragged edges; a night ramp of your own (a step or two darker than step 5 for
  the cave's materials) would let it be your step rule instead.
- **Lane A:** (1) `tests/data/cave.ts` models the pool room with four rats; the scene now has
  three there (four in all, with the landing's). Your model counts one rat more than the cave
  holds, which only makes it more careful; bring it to three if you want it exact. (2) Nothing
  else: `remembered`/`remember` are used as designed (keys `town.pan`, `town.chart`,
  `cave.lesson.<id>`, `cave.tips.off`, all within your 48-character shape). (3) As before, later:
  the notice board could open `openBounties`.
- **Lane B:** nothing blocking. The large travel marker and `townPointer2` are in use exactly as
  briefed (the large marker's anchor over the middle of the boat, `BOAT_MARK`). If the pointer
  should read from further, a version with a small boat inside it would say where it leads.

## Adding a dungeon (the steps, now that the scene is general)

1. **Lane A** adds its row to `src/data/dungeons.ts` (name, description, order, recommended level,
   unlock and its text, loot, cast with numbers). The chart shows it from then on (at a spare
   `unknown_` landing until lane B gives it its own).
2. **Lane B** gives it a landing in `harbourChart2`, an emblem, any new foes' pictures and sizes,
   and a theme if it is not the grotto's or the cave's.
3. **This lane** writes `src/scene/<name>.ts`: a `DungeonPlan` (rows per room, foes, finds, titles,
   perches, spawns, own tide, theme) and any boss words; adds it to `DUNGEON_PLANS` (`plans.ts`)
   and a row to `DUNGEON_SCENES` (`dungeons.ts`: plan, words, lessons if any); adds a `FIRST_KINDS`
   row (`foes.ts`) for each new monster's moves (an unknown one moves as a rat). New prop letters
   go in `PROP_LETTERS` (`ground.ts`).
   A mechanic is the plan's `mechanic` (`'tide'` or `'light'`), checked against its rows; a
   light dungeon needs only lanterns on posts (`Q`, `Y`) in its rooms.
4. Tests: its balance in the style of `grottoRun.test.ts` / `caveRun.test.ts` (a bot in
   `tests/scene/`), its scale if it has new distances (`scaleTimeline.test.ts`), and the registry
   test's list (`dungeons.test.ts`).
5. Nothing else: the worker, the painter, the fight, keeping the run through a reload, the results
   card, the chart and the boat take any dungeon the registry knows.

## Notes for this lane's next session

- **Wave 21's pieces:** `grottoArt.ts`'s `DarkLayers`, `OwnLight`/`ownLight`, `heroLightPixels`,
  `shadeIn`, `NightRule` (`SHIFTED`, `BURROW_NIGHT`, `nightRule`), `litPicture`, `poolsNear`,
  `tileGlowsOf`, `FIGURE_GLOW_MIN`; `stage.ts`'s `overlayClusters`, `StageExtra.overlayBoxes`
  and the overlay's `area`; `fightArt.ts`'s `FoeShown.special`, `chargeShownAt`, `diveShown`,
  `BLOCK_SHOWN_MS`, `CHARGE_SHOWN_MS`, `SNUFF_SHOWN_MS`, `DIVE_SHOWN_MS`, `RISE_SHOWN_MS`,
  `pieceCanvas` (lane B's Burrow pieces), `speech`'s `minTop`; `battle.ts`'s `dive` effect;
  `lessons.ts`'s `learnedBy`, `minMs`, the `dazzle` lesson; `face.ts`'s `warmFaces`. Tests:
  `frameCost.test.ts`; the Burrow's balance plays lane A's three days as asked (`ASKED` in
  `burrowRun.test.ts`) until their rows read so: delete `ASKED` once they do.
- **Measuring (wave 21):** a scratch harness outside the repo (nothing committed): a Vitest config
  whose `include` is the scratch file, `node_modules` linked beside it, and the balance as JSON
  in an environment variable (a cast or day tweak, which cases, how many seeds; per-run output to
  compare statistics). In the browser, a scratch Vite config builds the real app from the
  worktree with a plugin that prepends a hooks module to `main.ts` (a fresh level-40 save once,
  `?plain=1` to null the day, `?fast=N` to fast-forward to the sett) and puts the bot at the
  controls in `dungeonView.ts`'s `drive`; for a run before lane A's PR 4 it also opens the Burrow
  and applies the asked days by transform of `dungeons.ts`. Serve the build folder without
  emptying it (`emptyOutDir: false`), so a running server keeps serving it. The page's day is
  shifted by an init script that subclasses `Date`. A kept run comes back behind "Back where you
  were": tap Resume.
- **Wave 19's pieces:** `light.ts` (every rule's number, `lampStand`, `hoverSpot`, `lampUnder`,
  `litBy`, `inCloud`); `battle.ts`'s `tendLamp`, `litAt`, `inLight`, `inFrontOf`, `blocks`,
  `Battle.lamps`/`clouds`/`tend`, the `'lane'` mark and the effects `blocked`, `lit`, `snuffed`,
  `interrupted`, `charge`, `erupt`, `dazzled`; `foes.ts`'s `BURROW_KINDS` and the kinds' new
  fields (`creeps`, `seeksLight`, `hovers`, `guard`, `bursts`, a heavy's `aim: 'charge'`,
  `stuckMs`, `spores`, `smashes`, a boss's `more`, `burrow`, `rage`); `grottoArt.ts`'s
  `lampMask`, `litRoom`, `litRooms`, `heroPoolIn`; `dungeonView.ts`'s `followLamps`;
  `runCard.ts`'s `clearCounts`. The Burrow's bot is
  `tests/scene/burrowBot.ts` (`decideBurrow`, `playBurrow`, `tier2`, `tier2State`).
- **Wave 18's pieces:** `chartShiftY`, `forgetMedalsSeen`, `levelWords` (`chartPanel.ts`);
  `chartSeal`, `pieceFrameAt` (`fromLaneB.ts`); `runRewards`, `rewardWords`, `trackerShown`,
  `TRACKER_LINES` (`runCard.ts`); `modifiedHeals`, `foodShare` (`modifiers.ts`), lane A's
  `foodUnder` as `foodHealsUnder` (`fromLaneA.ts`); `shadeAt`, `litness`, `darkenPixels`,
  `darkenCanvas`, `isDark`, `HeroLight`, `IN_THE_DARK`, `NIGHT_RGB`, `POOL_EDGE`, `HERO_POOL`
  (`grottoArt.ts`), `inTheDark` (`fightArt.ts`), `CaveShadow.at`'s `shade`; `APART_CHAIN`,
  `APART_TIGHT`, `APART_ROUNDS` and `shownApart`'s `rounds` (`apart.ts`); `framedFocus`,
  `FRAME_MARGIN` (`hud.ts`), `targetBox`, `FRAME_SPEED` (`dungeonView.ts`). The bots take a
  modifier by id or whole (`modifierOf`).
- **Measuring (wave 18):** the scratch harness as before (`.shots/` with `perf.html`, `hooks.ts`,
  `vite.perf.ts`), built and served from a folder of its own (the serving folder is refilled, never
  deleted, so a running `http.server` keeps serving it). A day's modifier in the browser: shift the
  page's `Date` by whole days in an init script registered before the save's (`playday.mjs`); the
  grotto's pool comes round in a shuffled order, so find the day with `modifierOn` first. A plain
  day's pixels: the canvas's mean luminance, before and after, on the same save.

- **Wave 17's pieces:** `hud.ts` (`hudLayout`, `hudBands`, `roomFit`, `mustSee`, `HUD_SIZES`: any
  new control on a run's screen gets a box there and a case in `hudFit.test.ts`); the stage's
  `stageCamera` (pure), `holdOffset` and insets as a getter; `bodyMid` (`foes.ts`); `BOAT_MARK_LARGE`,
  `BOAT_HULL`, `pointerWay`, `labelPlace`'s `tall` (`townMarks.ts`); `diagonalPointersIn`
  (`fromLaneB.ts`); `PASS_BEHIND` (`stroll.ts`); the `reel` effect (`battle.ts`); the grotto bot's
  `brace` option; S16: `modifiers.ts` (`RunModifier`, `runStats`, `runSpoils`, `modifiedMonsters`,
  `battleMods`, `dimOf`), `runCard.ts` (`trackerLines`, `trackerView`, `resultsCard`), `Battle.count`,
  `Battle.mods`, `Telegraph.stoodIn`, `Room.dim` and `dimDungeon`, `cycleTide(clock, pace)`, the chart
  panel's `today` and `sendIn`, `MOORING` (`townExtras.ts`) and `FERRYMAN_AWAY`; both bots take a
  `modifier`. Lane A's S16 contract is read only through `fromLaneA.ts`, lane B's through `fromLaneB.ts`.
- **Measuring (wave 17):** `.shots/` as before (`hooks.ts` adds `roomBoxes`, `toScreen`); saves
  with a kept run are written by a scratch vitest file and put in place by `addInitScript` with
  `savedAt` set to now, so the app takes the run up paused behind Resume, already sideways: a
  landscape `recordVideo` then makes a smooth sideways GIF. Get past the title with its Continue
  button. Vitest shows a passing test's `console.log` nowhere: write measurements to a file.

- **Wave 16's pieces:** `remember.ts` (one-off flags through the shell, `KEYS`); `RETURN_MS`,
  `BRACE_REEL_MS`, `Battle.back` and `Battle.walked`, `stepOut`, `goBack` (`battle.ts`);
  `LESSON_PLAIN_MS`, `LESSON_GO_ON_MS`, `lessonText`, `lessonStage`, `Lesson.plain`,
  `LessonsState.for` (`lessons.ts`); `boatMarkSize`, `boatPointer`, `labelPlace`, `EDGE_NEAR`,
  `POINTER_INSET`, `LARGE_MARK_BOX` (`townMarks.ts`); `townMarker(…, size)`, `townPointer`,
  `largeMarkersIn` (`fromLaneB.ts`); `roomScale` (`scale.ts`); the stage's `holdWhenFits` and
  `StageLook` (`extra` gets this frame's camera); `ONE_SCREEN` (`dungeonView.ts`); `routeShort`
  (`chartPanel.ts`); `shownIn` on the cave bot's outcome.
- **Measuring (wave 16):** `.shots/` as before, its hooks adding `lessonNow`, `doors`, `endAt`,
  `prepared` and `bot(on)` (the grotto's scripted player at the controls of the real app, for
  playing to the captain at a phone's pace). Scripts in the session's own scratch folder: `cave.mjs`
  (`MODE=hints|stepout|idle`), `boat.mjs`, `chart.mjs`, `remember.mjs`, `grotto.mjs`. A save is
  edited for a script with `context.addInitScript` before the app loads (the app saves over
  anything written while it is up). A video recorded in portrait stays portrait after the
  viewport turns: for a sideways GIF, screenshots in a loop. To prove a rule leaves the bots
  alone, hash every tick of the 24 grotto runs in both trees (a scratch test copied into each).

- **Wave 15's pieces:** `dungeons.ts` (registry), `plans.ts`, `tidepool.ts`, `lessons.ts`,
  `chart.ts`, `chartPanel.ts`, `townMarks.ts`, `townExtras.ts`, `fromLaneA.ts` and `fromLaneB.ts`
  (what this scene takes from the other lanes, in one place each); `themeOf(room)` and
  `RoomLook.theme` (`grottoArt.ts`); `withRing` and `dungeonCamera()` (`dungeonView.ts`);
  `townCamera()` (`townView.ts`); the stage's `ownPanel`, `outside` and `lookAt`; `Battle.larder`,
  `Tally.ateFound`, `foundFood`, `nextFood`; `Run.lessons`.
- **Measuring (wave 15):** the scratch `.shots/` harness as before, with `hooks.ts` putting
  `toScreen` (town points to the page, by `townCamera()`), `roomToScreen` and `lesson()` on
  `window.hh`. Saves for scripts are written by a scratch vitest file into the session's own
  scratch folder. Use a folder of your own in the scratchpad (it is shared with other sessions):
  moving `.shots` aside under a common name once landed it inside another session's folder.
- A lesson's `due` gets the lessons done this run, for ordering (eat waits for the heavy blow
  unless the hero is badly hurt or at a boss's door).

- **Wave 14's pieces:** `doorPieces`, `doorPaints`, `groundWithDoors`, `doorUnder`,
  `openGlowsOf` and `RoomLook.doorsAt` (`grottoArt.ts`); `doorsOpen`, `wayOnward`, `wayMarks`,
  `FightExtraOptions` and `FightArt.doorsDrawn` (`fightArt.ts`); the stage's `aim`; `keepIt`,
  `runMark`, `KEEP_EVERY_MS`, `TAKE_UP_MS` and the take-up (`townView.ts`); `savedRunOf(run,
keptAt)` and `keptAtOf` (`runSave.ts`); `dungeonView`'s `resume`; `PASS_DEPTH`, `END_EASE`
  (`stroll.ts`); `glide` (`town2Folk.ts`); `ROW_OUT_SHOW_MS` and `.scene-rowing`;
  `cardScale(dpr, screen)` and `cardView` (`loadingScene.ts`); `faceFrame` (`face.ts`).
- **Measuring (wave 14)**: on the dev server a second copy of `townView.ts` after an edit makes a
  script's `runNow()` read null: restart the server after every edit. A reload in a script saves
  the app's state on the way out, so edit the save in `context.addInitScript`, not before the
  reload. `recordVideo` on the context and then `ffmpeg` (in `/usr/bin`) make a smooth GIF;
  screenshots in a loop come about three a second.

- **Wave 12's pieces:** `apart.ts` (figures drawn apart; `fightFigures`/`fightApart` in
  `fightArt.ts` say who and how wide), `face.ts` (a whole face at whole device pixels),
  `runSave.ts` (a run as plain data), `giveWay` in `stroll.ts` (stepping round), `lootArt` and
  `heroStrikeFrame` in `fightArt.ts`, `nearestIn`/`paintNow` on a `RoomLook`, `titleOpacity`
  and `showTitle` in `dungeonView.ts`, `paintAhead`/`rowOn` in `townView.ts`.
- **Measuring (wave 12):** a scratch `.shots/` with `perf.html` (loading a hooks module and
  `src/main.ts`), `hooks.ts` (puts `runNow`, `keepRun`, `heroAt`, the town's camera and the
  scripted hero's `decide` on `window.hh`) and `vite.perf.ts` (root the repo, input the HTML,
  out to `.shots/dist`), served by `python3 -m http.server`. Move or delete `.shots` before
  `npm run check` (`eslint .` lints it). On the dev server, restart it after an edit before a
  script imports `/src/scene/townView.ts`, or it gets a second copy of the module.

- **For S16 (dungeon progression and replay)**, what the scene gives and needs:
  - A dungeon is a `DungeonPlan` (`grotto.ts`): rooms as rows, foes, perches, spawns, titles, its
    own tide. A second dungeon is a second plan plus its cast rows (`cast.ts`, `foes.ts`) and any
    new tile or prop ids from lane B; `buildDungeon` and the painter take any plan, but the worker
    today builds only `GROTTO` (`grottoWorker.ts`): give it the plan's id.
  - A run's whole truth is the `Run` (`dungeon.ts`, with its `Battle`): plain data, so saving one
    is a matter of a place in the save (lane A) and a version.
  - `spoilsOf` gives kills by monster id and `cleared` with the dungeon's id. Replay is a new
    `Run` from the same plan.
  - The boat's panel (`town2.ts`) is the one door to a dungeon; more dungeons need a choice there.
  - Balance for a new dungeon goes in `grottoRun.test.ts`'s style, and its scale in
    `scaleTimeline.test.ts`'s.
- **The C scale in the dungeons**: `DUNGEON` in `dungeonMetrics.ts` is the one switch; every
  distance in the rules is `far(first-scale px)` and every foe row `kindAtScale`. A new rule that
  compares distances uses `within`/`under` (`battle.ts`), never a bare `<`; a new tile lookup
  uses `cellAt` (which has `EDGE`). `scaleTimeline.test.ts` will catch anything missed. Drawing
  sizes in `fightArt.ts` (bars, rings, numbers) are C-scale numbers.
- **Painting a room**: `roomLook(room, painter)` holds its ground per tide state;
  `groundInAWorker()` paints off the thread (jsdom answers on the spot). The overlay canvas only
  covers `overlayBox`: anything the fight draws in words must be inside the boxes it reports.
- **Measuring**: `.shots/` (ignored by git, but `eslint .` lints it: move it aside before
  `npm run check`) holds `perf.html`, `hooks.ts` (puts `runNow`, `keepRun`, the bot's `step` on
  `window.hh`) and `vite.perf.ts`; a scratch folder with `main` extracted and the same three files
  gives the "before".
- **The walk** (wired): `heroPose(play, now)` and `strollersNow` give `Pose2`s; `Painted`
  (`town2Art.ts`) paints any `Figure2` per pose, lit at dusk, warming every pose a frame at a
  time; `walkFacing` is the one place a facing is chosen. Lane B's frames are relied on only for
  their size, anchor and the `WALK2_*`/`TOWNSFOLK2_*`/`IDLE2_*` constants.
- **The kept town**: `townKept()` (`town2Place.ts`) says whether this visit's town was a hit, was
  stored (with bytes) or not kept and why; screenshot scripts read it. In DevTools it is the
  `hearth-and-harbour-town` IndexedDB database. Moving `.shots` aside for a check: use a new,
  unique name (a shared scratch folder may already hold one of the same name).
- **The town's pieces:** `town2.ts` (things, words, lookouts, townsfolk, scenery, pace),
  `townsfolk.ts` (what people say), `town2Facts.ts` (the facts and the paint: what the worker
  works out, pure), `town2Worker.ts` (bitmaps, or raw pixels), `town2Paint.ts` (pure pixel
  helpers: palettes, lights, foam, smoke), `shadow2.ts` (contact shadows), `town2Art.ts` (what
  the stage draws: held pictures, life, the hero and his shadow, the painter), `town2Place.ts`
  (asking for the town once a page, the loading progress, the stage's options), `figures2.ts`
  (the only door for people). `townView.ts` starts the worker when the page loads.
- Measuring: a scratch entry under `.shots/` (`perf.html` loading `src/main.ts` and a hooks
  module that puts `heroAt` and `town2ArtNow` on `window`), built with its own Vite config
  (`root` the repo, `rollupOptions.input` the HTML), lets a script count only frames where the
  hero moved and know when the town is held. `.shots` is ignored by version control but `eslint .`
  lints it: move it aside before a local `npm run check`. For "before" numbers, extract `main`
  into a scratch folder with `node_modules` linked and build the same entry there.
- Crispness: screenshot at the phone's ratio and test every `scale` x `scale` block of device
  pixels over the canvas for one colour (skip the sun button, which is DOM); offset the grid by
  0..scale-1 both ways and take the best.

- **The grotto's pieces:** the tide in `tide.ts`, a room's ground in `ground.ts`, the rooms in
  `grotto.ts`, the cast's numbers in `cast.ts`, how they move in `foes.ts`, the rules in
  `battle.ts` (`tideOf`, `mapOf`, `shoreOf`, `bossTurn`, `fly`), drawing in `grottoArt.ts`
  (rooms, tiles, props) and `fightArt.ts` (marks, foes, effects), words in `grottoWords.ts`.
  `groundNow(dungeon, run)` is the map to walk on now.
- A room's tide matters only if its rows use `0`-`3`; `stoneTide` draws that ground as a flooded
  stone floor with a grating at height 0. A flier in a plan must start on one of its room's
  `perches`.
- `keepRun(run)` in `townView.ts` lets a screenshot script put a run in place (jump rooms, set
  the clock or a foe's health). To time frames on a production build, build a scratch HTML entry
  that also loads the screenshot helpers and exposes them on `window`.
- Balance is held by `tests/scene/grottoRun.test.ts` (twelve fixed seeds a strength, 0.4 s
  reactions). Changing a number in `cast.ts` or `foes.ts` that breaks it is a decision.

- **The fight's pieces:** rules in `battle.ts` (pure: `advanceBattle`, `targetFoe`,
  `useAbility`, `eat`, `spoilsOf`), foes as data in `foes.ts`, a room's foes in the plan's
  `foes`, drawing in `fightArt.ts`, the HUD and buttons in `dungeonView.ts`. A new monster in a
  dungeon is a `FOE_KINDS` row (an unknown one fights as a rat) and a figure. A new heavy attack
  is a `Heavy` row: its warning must be a whole number of ticks and pass the fairness test.
- Taps go to the fight first (`tap` on the stage): a foe under the finger is targeted, anything
  else walks. The run's `play` is the truth; the stage's is only a way in for taps (`given` in
  `dungeonView.ts`).
- A run is settled once (`settled` in `townView.ts`), from `finished` or `leave`, whichever comes
  first. Since wave 14 a run under way is kept through a reload (`keepIt` hands it to the shell;
  the Town tab takes it up paused behind Resume, or settles it if it cannot).
- Screenshot scripts on the dev server can read the run with `runNow()` (its `battle` has every
  foe, pile and timer). Restart the dev server after an edit: it otherwise serves a second copy
  of `townView.ts` that the page's own app does not use.

- **What S14b needs from lane A's combat (S8):** the player's side as numbers a scene can read
  without running the idle fight: hit points and their maximum, attack, strength, armour and attack
  speed for the weapon in hand (`equipmentTotals` and the combat skills), and a pure function for
  one blow (hit chance and damage range) that takes its dice from a caller-supplied generator, so a
  dungeon can roll its own dice without touching the save's seeded generator. Monsters by id with
  their numbers and loot tables (`dock_rat` and friends, plus the grotto's own). Food: which cooked
  fish heal how much, and a rule to take items from the bank and give loot back at the end of a
  run, as one state change, so failing a run can keep what was picked up. Nothing of the run
  itself needs saving.
- The run never reads `state.action`; it only pauses the clock. The look and worn ids are the only
  things a scene reads from the state.
- A new room's stage is told its size by its own `ResizeObserver`; jsdom tests must call the
  observers again after a door (see `tests/scene/run.test.ts`).
- `runNow()`, `heroAt()` and `heroNow()` in `townView.ts` report the run, the hero's place and his
  pictures, for tests and screenshot scripts. A screenshot script on the dev server can import
  them (`await import('/src/scene/townView.ts')`) to find where things are.
- Taps near a thin thing pick it: a 12-pixel lamp's tap box grows to a thumb. A hold that starts
  on or near a thing is a tap on it, not steering.
- Where the hero is, what is open, how many times each person has been visited and any run under
  way live in module variables in `townView.ts`, not the save; they start again when the page is
  reloaded.
- The smith's bald head catches the forge's glow at dusk so strongly it reads orange; that was so
  before this session (the glow is lane B's).
- Checked in headless Chromium at 390 × 844 (3x) and 844 × 390. Not checked on a real phone or in
  Safari: notably not the safe-area insets on a notched phone held sideways, or iOS's own handling
  of rotation in a home-screen app.
