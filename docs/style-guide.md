# Art Style Guide: Hearth & Harbour

Status: approved by Cody 2026-10-04 (session S0). The reference picture is the town mock-up, whose
full drawing code is `docs/art-reference/town-mockup.html`: the source to harvest the pixel engine,
palettes and figures from. ("Gullwick" is the town's placeholder name.)

## The look in one line

Bright, confident pixel art for grown-ups: heroic rather than cute, colourful rather than grim, with
a dusk mood for evenings and dungeons.

## What was chosen, and what was ruled out

- **Pixel art**, not cartoon/vector. Chosen direction was "X1 Heroic" for day and "X2 Dusk" for
  evening.
- **Not cute.** Ruled out: big heads, blush, dot eyes, chunky 8×12 sprites, rounded toy-like
  buildings. Cody: "fun vibe but not looking like a kids game."
- **1.5× detail** for everything in the world. The first, smaller size (20×34 figures) did not carry
  enough expression.
- **2× portraits** for close-ups, where expression matters most.

## Sizes

The game is drawn at the C scale (next section, and its sizes table). _History: the first scale,
approved in S0 with the mock-up, drew a screen 270 art pixels wide at 4 device pixels each, people
about 30 × 47 on a 38 × 48 canvas, 48 × 48 portraits at 3x and 16 × 16 dungeon tiles; it was
superseded by the C scale in waves 7 to 11 and its art retired in B12. The item and skill icons
(24 × 24) and their palette are still the first scale's._

Scaling: art pixels are always drawn at a whole number of device pixels (on a typical phone, 4
device pixels each). Never scale by a fraction. A canvas is also padded, by under one CSS pixel on
most phones, so its CSS size is a whole number: browsers stretch a canvas whose CSS size is
fractional by a hair, and that blurs it.

## The C scale (chosen 2026-10-05; the whole game since wave 11)

After the scale study (four options on the same corner of town), Cody chose **option C** as the
base for the whole game: "the details are great. For the town especially." The town is in
`src/art/town2/`, the figures in `src/art/figure2/`, the dungeon in `src/art/dungeon2/`. What made
the difference, in Cody's order: buildings
to scale; every element shaded as a solid; cast and contact shadows; six-step ramps with cool
shadows and warm lights; outlines in each material's own darkest tone.

### Sizes at the C scale

| Thing                      | Size (art pixels)                                                       |
| -------------------------- | ----------------------------------------------------------------------- |
| One phone screen, portrait | 360 wide at least (3 device pixels each; a 390-wide 3x phone shows 390) |
| A metre                    | 38 (`METRE`, `m()` in `src/art/town2/scale.ts`)                         |
| Person                     | about 64 tall (1.7 m)                                                   |
| Door                       | about 76 tall, 40 wide (2 m × 1.05 m)                                   |
| Storey                     | 110 to 130 with its floor and beams                                     |
| Tavern; smithy; your house | 593 × 412 (five bays, sign and chimney); 485 × 301; 358 × 286           |
| Barrel, crate              | 24–27 wide                                                              |
| Street lamp                | about 120 tall                                                          |
| Pine; oak                  | 200–276 tall (5.2–7.2 m), three kinds; 238 × 260                        |
| Walking tile               | 24 (a person is 2.7 tiles tall)                                         |

Everything is laid out in metres and drawn natively at the size it is seen: nothing is scaled up
from a smaller drawing. A thing's size comes from its real size (`m(2.0)` for a door), not from a
pixel count picked to look right.

### Light, ramps, shadows and lines at the C scale

- **Light** comes from the upper left and a little in front. Every element is shaded as a solid:
  domed cobbles, scalloped roof tiles with each course shading the next, slates with a hard line
  under each course, timbers with a lit edge, a shadow edge and grain, stone blocks lit on their top
  and left, barrels, posts and trunks as cylinders, foliage and rocks as lumps lit by a bevel worked
  out from their shape (`bevel` and `solid` in `cells.ts`).
- **Ramps** (`src/art/town2/ramps.ts`, the only file that names a C-scale colour) have six steps and
  a line: step 0 a glint or sunlit edge, 1–2 the lit side, 3–4 the shadow side, 5 the deepest
  shadow, 6 the line. Lights lean warm (toward yellow), shadows lean cool (toward blue-violet).
  The base colours go through the game's own day and dusk shifts, so the new town keeps the
  approved palette's character. A cell is a material and a step, so a shadow is cast by darkening
  whatever is underneath by a step or two, never by painting a grey over it.
- **Cast shadows** go down and to the right: under eaves, jetties, sills, shutters, porch hoods and
  signs; timbers onto plaster; a chimney onto the roof; each pine tier onto the one below; a
  building's wedge on the ground to its right. **Contact shadows** sit right under every foot,
  post and step (two steps darker in the row they touch). Shadows on the ground are the ground's own
  steps darkened, so they work on grass, cobbles, sand and water alike.
- **Outline rule**: each separate object gets a one-pixel line in the darkest tone (step 6) of the
  material it goes round (`outlined`), never one ink. Smoke and the flat net have no line.
- **Large flat areas are broken up without noise**: render in broad soft patches a step either way,
  stains running from window sills, hairline cracks lit on their lower lip, a patch where the
  plaster has fallen and the stones show, damp rising at the plinth. No per-pixel speckle.
- **Moss is cushions**: small domes lit top left with a dark underside where they meet the roof,
  gathered low on the slope and along hips. Never single dashes.
- **Pines are tiers of drooping boughs**: each bough's upper face lit (most on the sun's side), its
  underside in shadow, its tips drooping to points, each tier casting a band of shadow on the next.
  No two tiers alike (B9, after B7's read as chevrons): each has its own gap from the one above, and
  each side of it its own reach, droop and number of needle clumps; now and then a bough is broken
  short. The three pines differ in kind, not only size: a full even young tree, a short wind-bent
  gappy one, a tall old one with heavy drooping boughs.
- **The oak is masses on limbs** (B9; B7's crown was one round mass): wide, nearly level limbs from a
  fork, leaf masses at their ends at different heights, light through between them and through
  holes in them, the limbs showing in the gaps. Each mass is a heap of small leaf domes lit from the
  upper left, darker below and to the right and where it tucks behind a nearer one. B10b: a dome
  is a lumpy heap (two or three slow lobes and leaf-sized nicks in its rim, no two alike), lit as a
  slope in ragged bands, with scattered sprigs of two or three leaves; never a scalloped disc with a
  lit centre and a ring, which enlarged reads as a rosette.
- **No ordered dither on grass or water** (B9): at game scale a Bayer dither shows as an even fine
  texture, like cloth. Where two steps meet on a large ground, the edge breaks into clumps a few
  pixels across (`clumps`, `clumpRound` in `texture.ts`), stretched sideways on water so it reads as
  ripples. Shadows on grass and water break the same way.
- **Grounds have structure people made** (B9): the square has ways worn pale by feet from each door
  to the well and down to the pier, cart ruts from the road's mouth to the cargo, a drain across it
  into the gutter (so it reads as fields of cobbles, not a sea), patches mended in granite setts,
  moss in the joints along its edges, puddles in its hollows showing the sky, leaves blown against
  its kerbs. The street has stones along its paths, a trodden way to the grove and stumps in it,
  drifts of wild flowers (a plant is a dark clump with two or three heads), long grass in clumps
  against posts and rocks, stones lying in twos and threes, a garden bed by your door. Each is
  placed by hand in `town2/town.ts`, never scattered by noise.
- **The ship and the rock** (B9): the ship has a stern castle (three gilded windows, a gallery, a
  taffrail with balusters, the stern lantern), shrouds with deadeyes and ratlines, a furled sail
  gathered in bunches, worn and salted planking with rust under the ports. The rock is planes
  (each facet lit by which way it faces, its edges a lit lip or a dark crack), its face on one broad
  plane and unchanged, dark and weeded below the tide line with barnacles above; the wreck's ribs
  are as tall as the rock, with planking still on them. B10b: the planes' borders wander and their
  edges are worn away in places, the planes a little closer in tone, lichen in crusts on the
  sky-facing planes and pocks in clumps, so it reads as weathered stone rather than a cut gem.
- **Ground marks read at true size** (B10b): a cart rut is a groove a wheel wide, its floor one
  smooth polished band with no joints, its walls a dark line; a mended patch is squarer setts of
  granite and reused cobble a step either side of the cobbles' own tone, joints in the cobbles'
  joint tone, the outline ragged and frayed with old cobbles left in, never a bright grid; a wild
  flower's head is two pixels square on a wider dark clump.
- **Each building has its own materials**: the tavern timber, plaster and red tile; the smithy
  rubble with cut quoins, slate and an oak lintel; your house limewash, thatch and blue paint.
- **Signs read at game scale**: pictures on painted boards (a gull over an anchor, a horseshoe)
  and the signpost's words in a three-by-five letter set cut into the wood.

### Dusk at the C scale

The same drawing in the dusk shift, as before. Windows drawn in `glass` light up (warm, brightest at
the reflection band); windows drawn in `pane` stay dark, so not every room is lit; lamps (`lamp`)
light and glow; the forge glows by day and more at dusk; `fire` never shifts. Ground shadows are
**longer at dusk** (the town is composed per time of day: a building's wedge reaches about three
times as far, trees' shadows stretch to the right), and the dusk shift leans them plum-cool.

### Figures at the C scale (B8)

The hero and the townsfolk redrawn for the C-scale town, beside the current figures
(`src/art/figure2/`, door `src/art/character2.ts`). Cody chose the study's H2 head ("Let's go h2,
with whatever enhancements you see fit"); what follows is what it was drawn to.

- **Canvas and anchor.** A figure is 56 × 72 art pixels, outline included. Its skull is centred on
  column 28 (its face a column right of that since B9); the soles' outline is row 70, the lowest row
  drawn; row 71 and the outer columns stay empty. The anchor, where a figure stands, is (28, 70): the middle of the soles. Every
  part is drawn a pixel inside the canvas so the outline always fits. Figures face right as drawn;
  mirror for left.
- **Proportions.** About 64 pixels tall, 4.6 heads: hair top at row 6, jaw at row 19, shoulders 22 to
  25, belt 36 to 38, crotch about 44, soles 69. The head is 13 wide and 14 tall, round, with ears;
  the jaw (7 wide) is wider than the neck (5).
- **The face, by hand.** Brows one skin row above the eyes; eyes three wide with a skin column
  between them and the nose: a lid line over the outer and inner corners, the iris in the middle,
  two rows tall (its top cutting the lid line), whites either side. The study's H2 had two-pixel
  eyes with the iris on the inner side, which read as cross-eyed enlarged; centring the iris and
  opening it to two rows is what fixed it (the eye tests hold it: mirror-symmetric about the face's
  centre line, column 29 since B9, irises at columns 26 and 32). A nose lit on its left, a three-pixel mouth, no blush. Only a
  deliberate patch (the captain's) breaks the mirror.
- **Hair** is drawn in `hair`, a pixel proud of the skull, and split as before into a crown (what
  head gear covers) and what hangs (locks, a braid, the nape), so under any helmet or hood only the
  hang is worn. Long hair hangs as a curtain beside the face, in vertical strands, onto the
  shoulders. Hair never covers an eye or a brow.
- **Brows on every look.** Brows are drawn in `brow` and take the look's hair colour at the step that
  stands clear of its skin (a contrast of 1.6 at least): the hair's own dark steps on fair skin,
  darker ones where hair and skin are close in value (blonde on fair, dark brown on deep), lighter
  ones where the hair is lighter than the skin (blonde or grey on brown and deep skin).
- **Light, ramps and lines** are the C scale's (seven-step ramps in `town2/ramps.ts`, figures' ones
  appended there; lit from the upper left; each thing outlined in its own darkest step). A part
  lying over another casts one step of shadow just below and right of its edge; a fist never takes
  one, so it always shows whole.
- **Hand-placed, with one assist.** Faces, hands, hair and every piece of armour and metal are rows of
  characters, each pinned to a material and a step. Cloth alone may be roughed in by `cloth()` (a lit
  edge, a field, a shadow third, folds laid as unbroken lines with a lit lip) and is then corrected
  pixel by pixel. Folds go only where cloth is pulled or gathered (below a belt, at the knee, down a
  skirt from the hips), widening as they fall. Plate is never bevelled automatically: each plate has
  a white specular where the light strikes it, a ridge between its lit and shaded facets, and a dark
  lower edge where one lame overlaps the next.
- **The stance.** The weight on the near leg (the viewer's left), that hip a row higher (the belt
  tilts, the hem hangs a row lower on the other side), that shoulder a row lower, the far leg eased
  with its knee in and its foot turned out. The far hand rests on the hip, the elbow out; the near
  arm hangs a little out from the hip, its hand closed on what it holds or, with nothing held, open
  and easy where the fist would be (B9: B8 rested it on the belt, which with the other hand on the
  hip read as both hands at the waist). Both poses share the whole arm, so every sleeve, bracer and
  vambrace is drawn once (`hold` marks them).
- **The three-quarter rule** (B9). Figures face right as drawn, a little turned toward it: the
  face's centre line is a column right of the skull's (`FACE_AXIS`, 29), so the near cheek shows
  more, the far ear is hidden behind the far cheek, and nose, mouth and chin sit a column over; the
  near shoulder is a pixel broader. The eyes still mirror each other, about the face's own centre
  line, irises at columns 26 and 32, so the gaze stays straight out. Anything worn that is drawn to
  the face, not the skull (a helm's nasal, a hood's opening), moves with it; hair and the rest of
  head gear follow the skull. The body stays square, because every wearable is fitted to it;
  townsfolk faces are turned row by row (`turnRow` in `folk.ts`).
- **Bronze** (B9) is an old metal's colour: a warm cream glint over a dull brass-brown, its shadows
  going olive-brown, darker than blonde hair at every step and apart from every hair colour, from
  gold and from the hunter's tan (measured in `tests/art/figure2.test.ts`). B8's pale yellow read as
  gold and sat on blonde hair.
- **Folds belong to the garment** (B9). No two garments share a set of folds: a fitted tunic is
  pulled taut over the raised hip and hangs slack on the far side; loose linen blouses over its
  belt in short sags; stiff leather creases across at the knee rather than folding; a full skirt
  fans out from whatever pushes it (a basket on the hip), a slim one hangs in one long fold and one
  that starts at the knee; an apron gathers under its tie; a heavy coat parts its skirts and drags
  toward a weighted pocket.
- **Mail catches light by the body under it** (B9), not row by row: a bright patch high on the
  chest, a few rings at a glint, darker under the chest and the arm, the skirt hanging in two folds,
  and here and there a ring set crooked a step darker, so no row is a perfect repeat.
- **The hand rule at this size.** The fist is 5 × 5 (thumb over the top, knuckles, two rows of
  fingers) at columns 14 to 18, rows 39 to 43; every grip is two columns (15 and 16) under it. A held
  thing shows directly above the fist (a guard, a haft, a binding) and directly below it (a pommel, a
  butt), lies on one straight line through the grip leaning out one column every six to nine rows,
  and passes left of the forearm, which comes into the fist from above and to the right, so the
  forearm is never hidden. A shield is strapped to the far forearm and hides the hand on the hip; a
  spyglass is held in that hand with the fingers drawn over it.
- **The ladder still reads at a glance at true size**: linen (no metal, nothing held), leather (tan,
  laced, a bow, a quiver), bronze (a domed cap, a hide jerkin with one disc, a plank buckler, a short
  leaf blade), iron (a conical nasal helm, mail in offset rows of rings, a heater, a sword above the
  head), the knight (polished plate, pauldrons of three lames, the red cloak, the kite shield, the
  long sword to the top of the canvas). Shields grow buckler → heater → kite; blades reach higher.
- **Townsfolk** are each a person of their own, drawn whole, told apart by silhouette first, then
  dyes, then something in their hands: the smith (bald, bearded, leather apron, a hammer hanging head
  down), the trader (a green headscarf, a violet dress, a basket on her hip and an apple offered on
  her open palm, out from her side), the captain (tricorn, patch, red coat, a hook, a turned wooden
  peg, his cutlass point down), the alewife (a broad bun low at the back, a madder dress, a dulled
  cream apron, a tankard), the market woman (a braid, a knotted ochre shawl, a flat basket of loaves
  and apples on her head, steadied by her raised arm), the docker (a flat cap, a waistcoat, a sack
  of grain on his far shoulder, its neck in his raised hand), the old man (stooped a head lower, a
  long grey beard, a stick). Auburn is deeper and redder than the study's, so it no longer sits on
  golden skin at the same value.
- **A gesture must read at true size** (B9): a gesture is a shape against the street, not a few
  pixels on the figure's own clothes. B8's apple at the trader's chest, the market woman's hand at
  her knot and the docker's folded arms were each lost on the body at 3 device pixels; an arm held
  out, raised, or carrying something bigger than a hand reads from across the square.
- **A peg leg is not a leg**: two pixels wide, dark wood turned in a cup, a neck and a bead, an
  iron ferrule, no boot, the trouser leg tied off above it.

#### Walking (B9)

Every figure walks without a second drawing of anything (`src/art/figure2/walk.ts`). Each part
moves with a bone: the head, the body, the near or far leg (split at the crotch), the near or far
arm, what each hand holds, a skirt, a cloak. A frame is a key (how far each foot is from where it
stands and how high it is lifted, where each knee is, how far each hand swings, how far the body
bobs, how far a hem and a cloak sway), and each bone is bent by its joints a whole row at a time:
a row moves sideways by its share of the joint's move, rows are dropped or repeated where a leg is
shortened or stretched, nothing is rotated, so lit edges stay unbroken. The rules:

- **Eight frames a cycle**, the same clock for every facing: contact (heels apart, body down), the
  weight taken, passing (the free foot lifted past the planted one, body level), pushing off (body
  highest, the back heel up), then the same with the legs swapped.
- **Across** (right; left is the exact mirror): the hips close toward each other so the legs
  scissor about one line, the feet lengthen toward the walk (toe first), the head leads by a
  column, the near hand swings against the near leg. **Toward the camera**: the feet stay under the
  hips and step by lifting, a lifted knee shortening its leg; the body bobs; the hands swing a
  little. There is no back view (see the status file).
- **No sliding**: the planted foot moves back exactly the ground's stride each frame, 7 art pixels
  for the hero (a half step of 14), 4 for townsfolk (they stroll, and a long skirt still covers the
  step). Show frames for stride ÷ speed.
- **Half the foot is always on the ground**: a heel lifts while its toe stays down, or a toe while
  its heel stays down; every frame has a sole on the anchor's row.
- **The hand rule holds in every frame**: what a hand holds moves rigidly with its wrist, so the
  grip stays under the fingers and the fist shows whole; the forearm is bent to meet it.
- **Busy arms do not swing**: a basket on the hip, a full tankard, a sack on the shoulder stay put;
  a hammer hanging from a fist swings. The far hand on the hero's hip stays on the hip, its shield
  swaying a little.
- **The far leg is behind** everything but the cloak, so a near leg stepping across covers it and
  throws its step of shadow on it. A skirt sways from the hips; a cloak trails, most at its hem.
- **Breathing**: two frames; the second lifts the chest, shoulders, arms and head one row, the legs
  still.
- **Handedness**: left is the mirror of right, so walking left the hero carries his weapon in the
  hand nearer the viewer (he looks left-handed). Kept on purpose: the weapon is how the ladder reads,
  and a right-handed hero facing left would carry it behind his body. _Superseded in B10b (below):
  the sword now stays in the right hand._

#### Walking in four facings (B10b)

Cody's review of B9: the side walk read as a shuffle (a body facing the camera on legs striding
sideways, legs bent by shifting rows, front boots stretched), there was no back view, walking left
swapped the sword hand, the walk toward the camera was subtle at true size, dresses did not kick and
the far hand stayed on the hip. What replaced it:

- **Across is a true profile** (`src/art/figure2/rig2.ts`, `side.ts`). The figure is a skeleton
  posed per frame: each leg two bones (thigh 11, shin 11) from the hip at (28, 44), the knee found
  from where the foot must be, bending forward; each arm two bones (8 and 6) from the shoulder at
  (27, 26). A limb is drawn along its bones at its own width (thigh 8 to 6, shin 6 to 5, arm 5 to
  4), lit across its round from the upper left, so a bent knee is a real bend and the lit edge runs
  unbroken from hip to ankle. What covers a limb is a stretch of it measured from its root (a
  trouser from the hip to the ankle, a boot's shaft from 15, a sleeve to 14 or rolled at 6, mail to
  the elbow, a vambrace from 8, laced bracers 9 to 14), so a garment drawn once fits every pose.
- **What does not bend is drawn by hand in profile** (`sideHeads.ts`, `sideDress.ts`,
  `sideFolk.ts`): the head from the H2 rules (round skull, one eye with its lid line and the iris
  at its front, the brow a skin row above it, a nose lit on top, a jaw shadow from under the ear to
  the chin, the ear a rim round a darker hollow, never the mouth's red, which reads as a blush),
  every hairstyle (crown and hang, as at the front), every hat and helm, the torso of every
  garment (the collar's V, the jerkin's laces at its front edge and the disc's rim at the chest,
  mail's rings, the coat's braid, the breastplate's lit back and shadowed front), and five boot
  poses (heel striking toe up, flat, heel rising, high on the toe, hanging in the swing).
- **Skirts are laid per frame** between the legs that push them: a tunic's, a jerkin's tabs, the
  mail's skirt, the fauld's lames, a coat's skirts, every long dress. Its front follows the leading
  knee and shin, its back the trailing one, so a hem kicks with the stride. An apron is a panel in
  front of the belly, kicked a little by the knee. A cloak hangs from the shoulders behind and
  trails, more at its hem, with each step.
- **The gait**: a foot strikes with its heel (frame 0 the near foot, 4 the far), rolls flat and
  leaves from its toe, down for five frames (the double supports shared), through the air for
  three: lifted behind, brought past the planted foot with the knee forward, reached out toe up.
  While a foot is down it moves back exactly the stride each frame (7 for the hero, 4 for
  townsfolk), and the pixel bearing its weight (the heel, then the sole, then the toe) is the one
  the flat foot would have there, so it never slides; the heel rises by itself when the hip has
  gone too far ahead for a flat foot to reach. The hips are lowest as a foot lands (two rows) and
  highest passing; the head leads by a column.
- **Arms swing against the legs**, the forearm bending forward on the forward swing. A busy arm
  does not swing: the shield arm stays bent with the shield on its forearm, the off hand closes on
  a spyglass, the townsfolk's baskets, tankard, sack and raised arm stay put, the old man's stick
  is planted where his far foot bears his weight.
- **Handedness** (the rule): the hero is right-handed in every facing. Walking right his right
  side is toward the viewer, so the sword is in the near hand, in front of the body, and the
  shield is on the far forearm, shown as its edge (the face squeezed to its rim, field and device)
  held out beyond the chest. Walking left his left side is toward the viewer: the shield's face is
  on the near forearm over the body and the sword is in the far hand behind it, its blade showing
  above and ahead. The left walk is drawn as the right with the arms' jobs swapped and then
  mirrored, and then **re-lit from the left** (B11, `figure2/relight.ts`): along each row, every
  run of one material has its steps put back in their order before the mirror, so a sleeve, a
  face or a skirt is lit on its left again while its shape stays mirrored; nothing held changes
  hands. Townsfolk walking left are their right walk mirrored and re-lit the same way. Toward the camera the sword is on the viewer's left;
  from behind, on the viewer's right. Townsfolk carry no weapon, so their left walk is their right
  mirrored.
- **Held things in profile** are the front drawing turned about the fist's own middle column, so
  the guard, knuckle bow and haft keep their places round the fingers.
- **The weapon-carry rule** (B11; Cody: "Sword goes through head on knight right image"): walking
  across, **nothing held ever overlaps the head, hair or hat in any frame of any facing**, and no
  shield covers the face. A blade, an axe or a cudgel is carried low (`figure2/carry.ts`): turned
  point-down about the fist (exactly, row for row) and leant forward by sliding each row sideways
  (the way the rig bends a limb, so a blade's edge and midrib stay unbroken), foreshortened by
  dropping rows where it is longer than the hip-to-ground (a knight's long sword points partly
  toward the viewer). A bow is tilted forward from the top. The grip shows only under the fingers
  and nothing is drawn over them, so the fist is whole and the line still runs through it; the
  weapon arm swings a third as far as a free one (a weapon has weight) and the hand never goes so
  far that the weapon leaves the canvas. A tall shield is slung low on the forearm, its top below
  the chin and the neck. Toward the camera, away and standing, weapons stand beside the body as
  drawn and already clear the head. A test holds every held thing in every frame of every facing,
  bare-headed and under the widest hats and long hair.
- **From behind** (`views.ts`, `folkBack.ts`): the front figure mirrored (the figure's right is
  now the viewer's right) and re-lit so each row is still lit on its left (`flipLit`), with the
  back of everything in place of its front: the back of the head (a step darker than a face and
  featureless, so it never reads as one), the back of every hairstyle and head gear (and the hair
  that shows below a hat's rim), a shirt lit afresh with a fold down the spine, a belt without its
  buckle, a jerkin without its disc or laces, a coat closed, the quiver across the back, a shield's
  planks and straps, the cloak over all. With no shield both arms hang. _What covers what from
  behind was changed in B12 (below): the B10b back showed the sword and the shield in front._
- **Toward the camera** the free foot comes up past the planted one with the knee toward the
  viewer (the thigh foreshortened, the foot lifted seven rows), the planted foot climbs the screen
  two rows a frame as the walker passes over it (B11: it stepped on the spot and slid; the whole
  stride would need the feet 28 rows apart, more than the canvas has, so this is a quarter of it)
  and the free foot leaves from where it ends and lands where it began, so the lowest sole may sit
  up to four rows above the anchor's row mid-stride, the body rides a column over the foot that bears the weight, a skirt's hem
  is pushed up over the knee that comes forward, and with no shield the far arm hangs and swings
  like the near one (the near arm's own drawing moved across). Walking away is the same keys with
  the lifted sole showing.
- **Timing**: eight frames, 80 ms each for the hero (stride 7, so 87.5 art px/s against the scene's
  88), 100 ms for townsfolk (stride 4); unchanged from B9. The step (28 art pixels) is long for the
  figures' legs; B11 gave the thigh a pixel more (12) and the hips a gentler bob (down one row at
  contact, up one passing, instead of down two), which is as far as the stride allows.
- **Backs are drawn, not turned** (B11): from behind, the market woman's shawl is a point down her
  back (its knot is in front), the smith's apron strings are tied in a bow at the small of his
  back, a bald head shows its crown's light, the backs of both ears and the cords of the neck,
  and long hair has a sheen across it and lit strands so black hair is not a dark mass.
- **Boots**: the heel striking with the toe turned up has its sole as a dark line rising to the toe.

#### Standing turned (B17)

The three-quarter turn had been one column since B9. `characterThreeQuarterPicture2` turns the
standing figure before its outline, row by row about the body's middle: the near side widened
(about 1.2 at the head, 1.1 at the chest, 1.06 at the legs), the far side drawn in (0.58, 0.74,
0.82), the rows moved three, one and one columns toward the facing, eased through the neck and
the hips; then the outline. Rows only move sideways and are resampled to the nearest pixel, so
lit edges hold; the near side gains a repeated column here and there, the far side loses some
(mail rings, a far pauldron's lames). It is one construction for every look and wearable, never
a turned head on a square body, and not a redrawn three-quarter.

#### What covers what (B12)

Cody, on B11's walk: "sword and shield are visible when character is facing away. Shoes through
the cape/body." The rule, in every facing, is the plain anatomy of who is nearer the viewer; the
frames' provenance (`posedTagged` in `walk.ts`, the side view's tags) holds it in
`tests/art/layers2.test.ts`, for every wearable and weapon, every frame.

- **From behind, the body hides what it holds in front of it.** A weapon, a bow, a spyglass and a
  shield are drawn behind everything of the person (`BACK_DEPTH.HELD` in `views.ts`) and show only
  where they reach past the silhouette of the body, head, limbs and cloak: a blade above the
  shoulder and beside the hip, a pommel below the fist, a shield's rim (its planks and straps)
  past the elbow. Chosen over slinging the shield on the back: it is what the eye expects of
  someone walking away, it needs no second drawing, and the shield still shows as a shield's edge.
- **The shield arm from behind**: the upper arm hangs and the elbow comes out, but the forearm goes
  forward to the straps, so from row 35 down it is behind the body and in front of the shield
  (`BACK_FOREARM_ROW`). Where the front drawing never drew the torso under that forearm, the shield
  shows through the gap between arm and body, as it would.
- **What is worn on the back is in front**: the quiver over the shirt, the cloak over the quiver
  (its fletchings above the shoulder), long hair over the cloak, head gear over the hair, and the
  hands over the cloak's edge where they come out from under it (`BACK_DEPTH`).
- **Townsfolk from behind**: what each holds in front (the captain's cutlass, the smith's hammer,
  the alewife's tankard and the forearms round it, the trader's basket and the arm round it, the
  old man's stick) is behind their body the same way (`IN_FRONT` in `folkBack.ts`); what is carried
  on the head or a shoulder (the market woman's basket, the docker's sack) stays in front. A held
  thing moves with the hand that holds it, never with a leg (the captain's blade reached below the
  hip and walked with his leg until B12), and thighs move with the legs (the smith's hung as a
  skirt from behind, and a lifted boot showed over them).
- **A cloak, a coat's tails, a dress or a skirt hides the legs down to its hem** wherever it hangs
  in front of them from the viewer's side: from behind, cloak and skirt; toward the camera, the
  skirt (a cloak hangs behind there); across, the cloak behind the body's back line (the back of
  the hips) is the outermost thing, so a leg striding back goes in under it and only its foot shows
  below the hem (`SIDE.CLOAK_OVER`); under the body the cloak stays behind the legs.
- **B17 from behind**: a shield is held out three columns and cut at the body's side, so it shows
  as a solid band past the arm and never through the gap between arm and body; a cloak's top is
  a mantle over the shoulders; across, a cloak covers a leg striding back only to the knee (the
  calf presses back through the drape below it, and the trailing shin and boot show).
- **Under before over**: across, the everyday tunic is dressed first, so a coat's, mail's or
  jerkin's skirt and sleeves are laid over it (until B12 the tunic came last and its skirt and
  sleeves replaced theirs in profile: the captain's coat was a short jacket, mail had teal sleeves).

#### Hair in profile and from behind (B13)

Cody: "Hair styles not showing when not facing forward." B10b drew every style in profile and from
behind, but at true size short, braid and shaggy were the same cap of hair from the side, and
under head gear the profile showed only the long styles' hang (short hair was bald under a cap). The
rules now (`figure2/hair.ts`, `hairStyles.ts`, `sideHeads.ts`):

- **Each style is a silhouette first**, in all four facings: what sticks out of the head's outline
  (a tail, a bun, a fin, a cloud, a curtain to the jaw, plaits over the shoulders, tufts) is what
  reads at three device pixels. A test holds every style's profile and back apart from every other's
  (`tests/art/hair2.test.ts`).
- **Under head gear the style shows below the rim** in every facing, by one rule: the whole style
  cut at the rim's row (row 11 from the front, row 10 in profile and from behind), with the head
  gear drawn over it. So short hair keeps its sideburns and nape, curls and a bob bulge out under a
  helm's edge, a ponytail's tail and a mohawk's strip still show behind. A topknot and a mohawk's
  crest are on the crown and go under it.
- **Under a hood**, what falls out of it is laid over its cape (`HAIR_OVER`): long hair's locks out
  of the opening onto the chest (front and profile), a braid's plait over the hood's back, twin
  braids down the front. Curls are tucked away whole (they bulged out of the hood's sides). From
  behind long hair is inside the hood.
- **Hair laid over head gear keeps its depth in profile**, over the hood (the side view used to
  flatten every hair part to one depth under the head gear).
- **The B13 styles** (appended to the choices, so saved ids keep their meaning): `ponytail` (pulled
  back from a high hairline, the tail swinging out past the far side of the head from the front,
  back and down behind the neck in profile, down the back from behind), `topknot` (pulled tight to
  a bound bun on the crown), `curly` (a round cloud of curls, each placed by hand as a centre and a
  size and shaded as a small dome: `curls()`), `mohawk` (a swept-back fin of spikes from brow to
  nape, the sides shaved: a stubble tone on the scalp from the front and behind), `bob` (a straight
  fringe above the brows and a blunt curtain to the jaw, covering the ears), `twin_braids` (a centre
  parting and a plait over each shoulder, down the chest over whatever is worn). The portrait draws
  each with its own crown and what hangs (`dungeon2/heroHair.ts`).

#### Beards (B13)

Cody: "Need more hairstyles/beard options." A look part of its own (`beard`, missing is `none`), in
the hair's colour (`figure2/beard.ts`; portrait in `dungeon2/heroHair.ts`):

- `stubble` (one tone over the jaw and chin, its top edge broken; in the portrait the skin a step
  darker over the jaw and a band of the hair's tone along its edge), `moustache` (over the upper
  lip, drooping at the corners), `short_beard` (trimmed close to the jaw, a moustache, a pixel or two
  below the chin), `full_beard` (ear to ear, bushy, rounded well below the chin), `braided_beard`
  (a short beard with a plait from the chin, a gold bead at its end), `mutton_chops` (sideburns
  flaring across the cheeks to the moustache, the chin bare).
- **Solid shaded masses with a silhouette**, never a stipple; a few strokes for partings and a lit
  lock in the portrait. **The mouth always shows** (a moustache sits on the upper lip, a beard parts
  under the lower one; the portrait lays the mouth back over the beard) and **nothing covers an
  eye** (tested).
- **What covers what**: above the jaw a beard is under head gear like hair, so a hood's sides cover
  the cheeks and only the beard in its opening shows; below the jaw (row 20 down) it lies over head
  gear, over a hood's cape. From behind only a full or braided beard shows, as tufts beside the neck.

#### The weapon-edge rule (B13)

Cody: "Curved sword looks funky on side character view, curves down?" Held things are drawn once,
upright, and turned about the fist; point down and pointing back were mirror images, which suits a
straight blade (its lit edge stays on the top or the left) but flips a curved one, so the cutlass
was carried with its belly on top and its point drooping. Each asymmetric weapon now declares its
working side (`figure2/edges.ts`, `EDGE2`) and how it turns:

- **A cutlass turns rigidly** (true rotations only, in the carry and every blow, every facing): its
  edge is its belly, the convex side, and its point sweeps back toward the spine. Carried point down
  and forward, the belly is underneath and the point curls up; in a blow the belly leads the way the
  blade travels (on the clockwise side of the blade from the fist, facing right; tested in every
  profile frame). The townsfolk captain's cutlass is curved the same way (it had been straight).
- **An axe keeps its bit forward** (toward the walk and the one struck) in the carry and the blow:
  turning it point down is a turn about the haft, which mirrors it.
- Bows draw on the near side; the anchor, the cudgel and the straight blades are symmetric. The foes'
  cutlasses (the smuggler's, Brinebeard's) are their own drawings and were left as they are.

#### Greaves (B13)

Cody: "Leg armor from smithing?" Two rungs of leg armour (`figure2/greaves.ts`), worn in the art's
`knees` slot so the trousers stay on under them:

- **Bronze (militia)**: a shin plate under a domed knee cop, lit down its ridge, two hide straps
  across, narrower than the shin so the trouser shows either side. **Iron (town guard)**: a plate
  as wide as the shin with a ridge, a knee cop of two lames, leather straps at its edges. Iron
  covers more of the leg than bronze, as mail covers more than the jerkin.
- **What covers what**: over the trousers and the boots' tops (`DEPTH.FEET + 1`), under every
  shirt, skirt, tabard and coat (a coat's skirt takes the knee cop; the shin shows below it), and
  under the cloak from behind.
- **From behind** only the plates' edges where they wrap the calf and the straps across it show;
  **in profile** the plate is stretches of the shin from the knee to the boot's top, the straps
  their own short stretches, the cop riding on the knee in its own metal (`kneeMat`).
- **Short of the boot** (B17): each plate stops a few rows above the boot's top, so a band of the
  boot's leather shows between plate and foot; down to the foot they read as tall metal boots.
- The icons are the pair stood side by side, the far one lower: a domed cop over a plate that
  narrows to the ankle and flares at the foot.

#### Activity poses (B13)

Cody: "idle animation: maybe something in the afk menu showing our character mining/fletching/
fighting/etc." A short loop per skill (`figure2/activity.ts`, door `characterActivity2`), drawn on
the blow's machinery (the walk's skeleton posed per frame):

- **Side-on, facing right**, four or five frames, the hero's own look and outfit (helm, coat,
  greaves, beard) but **the work's own tool** in hand, a generic one (a hatchet, a pick, a smith's
  hammer, a rod and line, a ladle, a needle, a knife and a shaft, a flask, a basket on the arm, a
  purse): the weapon and shield are put down. Tools are drawn upright in the fist by the hand rule
  and turned about it as weapons are; the long thin ones are laid along a line each frame.
- **The work lands on its prop**: the hatchet's bit on the log's top, the pick's point on the rock,
  the hammer on the anvil's face, the ladle in the pot, the hand into the bush and to the purse on
  the counter. Props are small pictures of their own (a log on a chopping block, an ore boulder, the
  water's edge with a float, a bramble, a pot on a fire, an anvil on its block, a bench with cloth,
  a stump with shafts, a table of flasks, a stall's counter), each with its foot and its place
  beside the hero as data, drawn behind the hero or (the pot, the counter) in front.
- **A loop is a motion with a beat**: wind-up, the blow or the stroke, the contact held a frame,
  the recovery. The body drops a row or two and leans into the work at the contact; foraging and
  thieving crouch.
- Combat's loops are the blow (`melee`, `defence` as worn; `ranged` with the bow worn or a pine
  shortbow) and the breath (`vitality`).
- **B14, after the B13 review sheets**: every prop stands at least two pixels clear of the front
  foot in every frame, and the work touches its prop in its contact frame (both tested). A prop a
  hand must reach standing is drawn tall enough to be reached (the bramble is waist-high on its
  stems; the arm is 14 pixels from shoulder to wrist). What the off hand holds is held out in
  front of the body, not tucked behind it (the basket at the belly, the shaft level and long). The
  rod is a rod: a cork grip, the reel under it, ferrules, the butt thicker than the tip, the line
  sagging to a float the line can reach on the hero's canvas.

#### The blow (B12)

Lane C struck with a lunge and a glint. The hero's blow is four frames, the same in every facing
and for every outfit (`figure2/strike.ts`, door `characterStrike2` in `character2.ts`): the wind-up,
the swing, the blow landing (frame 2, `STRIKE2_HIT_FRAME`), the recovery.

- **By weapon class**: a blade, an axe, the cudgel or the anchor is swung (`swing`); a bow is
  raised, drawn to the cheek and loosed (`bow`); empty hands punch (`unarmed`). No weapon in the
  game is a thrusting one, so there is no thrust.
- **Across**: the walk's skeleton in a pose (`SidePose` in `side.ts`): the feet planted a stride
  apart, the hips dropping a row and moving two columns into the blow as it lands, each wrist placed
  and its elbow found. A swing is cocked high behind the head with the blade down the back (behind
  the body), brought over the top, laid out at the full stretch of the arm as it lands, and let fall
  to the carry. A bow is held out in the left hand and drawn with the right (a right-handed archer:
  the walk carries the bow in the right hand, the blow changes hands); its string makes a V to the
  hand on the draw and is straight once loosed; the arrow is drawn nocked until the loose. A punch
  is cocked at the chest and driven out at the shoulder's height, the other fist up by the chin.
  Walking left the arms swap jobs and the frame is mirrored and re-lit, as the walk does.
- **Toward the camera**: the weapon raised beside the head, brought down past the shoulder and
  landing pointing at the viewer below the fist; **away**: cocked out to the right, up past the
  shoulder, the blow landing ahead (up the screen) with arm and blade behind the body and only the
  blade's end showing past the head (the back-view rule holds in a blow). The arms are drawn again
  along their bones in the outfit's own sleeves (`drawLimb`, the side view's covers; plate down the
  whole arm where a pauldron hides the upper arm across). A bow toward or away is end-on: a stave a
  few columns wide.
- **The weapon is its own drawing turned about the fist**: by quarter turns, exactly, then leant by
  sliding rows (or columns), as the carry does, so a blade's edge and midrib stay unbroken.
- **Reach**: the canvas stays 56 x 72 with the anchor at (28, 70). A weapon longer than the room
  in front of the fist is foreshortened (rows dropped along its length, as pointing partly toward
  the viewer), then leant less, and as a last resort its far end left off; nothing touches the
  canvas's edge (tested). A knight's long sword at full stretch is drawn about half its length.
- **The shield arm is braced**: raised a little toward the blow and held there. With a bow the
  shield stays (B17): strapped to the bow arm across, its edge by the grip; slung on the back
  toward the camera and away.
- **B17, toward the camera and away**: a swing is a diagonal cut across the front (over the right
  shoulder, across the chest, landing low on the left with the blade laid out beside the body),
  never pointing at the viewer over the legs; from behind the same cut, the blade landing past
  the body's left side. At the landing a long weapon gives up its lean before its length. A swung
  weapon trails an arc on the swing and the landing: a crescent about the shoulder, thickening
  toward the weapon, pale steel at its outer edge, laid only on empty pixels so it needs no line.
  A bow toward and away is three-quarter (its limbs drawn in to half their spread and canted),
  drawn to the jaw in a V. A punch lands clear of the chest (a fist on the same cloth is lost), a
  larger fist for one thrown toward the viewer, with a flash of eight short rays about it that
  never covers the fist or the arm.

### The title screen (B14)

Cody chose direction A of the title study, "but clean it up. House on hill is wider than hill": the
harbour at dusk, the town seen across the water as the lamps come on. Code: `src/art/title/`,
door `src/art/title.ts`.

- **Layers with anchors, not a bitmap**: the sky stretches to fill whatever is above the town; the
  town is anchored to the waterline, a little below the middle (57% down, clamped so its smoke
  clears the logotype and its reflection clears the menu); the logotype sits in the upper part of
  the sky; the water below the town's reflection is a calm band kept for the menu (`safe`). The
  scenery beyond the town (hills, woods, the rocky shore past the quay) is a function of distance
  from the middle, so a wider screen shows more of it and never moves the town. One art pixel is a
  whole number of device pixels: the largest scale that keeps 360 art pixels across and 560 down
  (3 on every portrait 3x phone).
- **The menu's place** (`safe`) is the calm water under the town's reflection, about 150 CSS
  pixels tall; on a screen much wider than tall (a phone on its side) it is the calm water beside
  the town instead, where there is room for a button. The water under it is kept calm (`calm`).
- **Ground carries every building**: the house stands on a broad shoulder of the hill, its flat top
  three times the house's width, seen as a strip of ground before and beside the house, fenced as
  a garden, a low dry-stone wall along its front edge, falling away in slopes that go down behind
  the tavern and the smithy, with a path in turns down the face to the pier's head. The tavern
  and the smithy stand at the back of the quay's top, on one ground line. Tested: every column of
  each building's foot is on painted ground.
- **Atmospheric steps**: the far hills, the far forest and the nearer woods are each one flat colour
  with a lit rim on the slopes that face the light, each a step nearer the night than the one
  behind (the `haze` ramp, farthest first). No noise in a silhouette.
- **The sky is bands**: sixteen flat bands from the plum-navy zenith to the amber afterglow, deep at
  the top, thinner toward the hills; where two meet, a row of short dashes of the lower colour
  pokes up into the upper and the upper hangs a row down between them, unevenly spaced (in the
  zenith, where neighbours are close, only a sparse single row: a full interlock there read as
  stripes behind the name). Never a gradient, never clumped noise (it read as mud).
- **The afterglow is behind the town**: the sky's last bands end just above the far ridges, so the
  amber glows between the peaks behind the house and comes back warm in the water below the
  town's reflection, above the menu's band. The zenith's bands always reach below the logotype,
  however short the screen (the afterglow is squeezed instead), so the name sits on the dark.
- **Stars are placed**: a jittered grid (never clumped, never in lines), thinning toward the
  afterglow and absent where the sky is warm, kept off the logotype and the moon; four bright
  crosses where the eye rests between the words and the edges; the Plough low on the left. A star
  twinkles as a short dip once in a few seconds, not a constant flicker.
- **Halos are rings**: a light adds warm light in two or three flat rings whose borders interlock
  in a one-pixel checker (`light.ts`); never a soft radial gradient.
- **The water is a mirror**: water row d shows the row d above the waterline (k = 1, column by
  column), the sky a step darker and everything else two, cooled toward the sea and leaning
  further toward the depth toward the viewer; nearer things (the pier, the ship) are mirrored
  about their own waterlines. A lit window mirrors as one patch of light (its bars lost in the
  blur) drawn out downward in dashes; lamps leave pools. Ripples are bands two or three rows
  tall, each shifting the mirror a pixel or two (none right by the quay, up to three toward the
  viewer) and broken by short runs of the water's face (the mirror halfway to the depth) and,
  on some bands' top rows, a lip catching the afterglow. In the menu's band the runs are long and
  the lips few.
- **Motion is quiet and comes from the time passed in**: ripples drift and shift, smoke rises and
  thins, lamps gutter rarely, the forge breathes, stars dip, clouds drift a pixel every 1.6 s
  round a strip wider than the screen, two gulls glide and flap, the flag streams, the buoy bobs
  a pixel. Nothing crosses the logotype. 8 frames a second is enough.
- **The logotype** is the study's gilt Roman capitals with a cream uncial ampersand on a gold rule,
  trued: every stem 7 pixels, every hairline and bar 3, serifs reaching 3 and 2 thick, all on whole
  pixels at its one size (a 40-pixel cap); letters spaced by their shapes (the tightest gap 2
  pixels, about 5 on average down their facing sides), not one fixed gap. Navy rim and a 3-pixel
  navy drop shadow; it always sits on the zenith's dark bands (tested). It is drawn by
  `logoDraw.ts` and baked into `logoData.ts`; change the drawing, then run the title test with
  `UPDATE_LOGO=1`.

- **B17, at 360 wide**: nothing tall in the water stands in front of a building's face: the ship's
  mast stands in the gap between the hill's path and the smithy, its flag against the hill. A
  slope with nothing on it reads as unfinished: the hill's face has a dry-stone wall, sheep and
  gorse, few and small. A light's reflection breaks across all its columns at once; staggered
  breaks read as hooks when enlarged. Gulls are 13 pixels across with dark wingtips.

#### Buildings at a fifth of their size (B14)

- About 7.5 art pixels a metre at the quay (the house up the hill a little less, the ship nearer a
  little more, 9.2): a door 15 pixels, a storey about 20, a window 7 to 9 across.
- **Each building keeps what makes it itself at a glance**, drawn by its own painter, not one
  generic house: the tavern's red tile in courses, its jettied timber upper storey with braces,
  five bays, the gull-and-anchor sign on its bracket; the smithy's slate with hard course lines,
  rubble walls with paler cut quoins, the forge open under an oak lintel with the fire at the back,
  the log store, the horseshoe; the house's thick thatch combed in strands with an eyebrow over
  the dormer, limewash, blue door and shutters, a box of flowers.
- Lit from the upper left as at full size: hipped roof ends lit on the left and in shadow on the
  right, eaves shading the wall, a jetty shading the storey below, chimneys casting down the roof.
  Outlined in each material's own darkest step.
- Not every window is lit; lit windows are the `glass` ramp (bright high in the pane, amber under
  the head), dark ones `pane` with a glint.

### The dungeon at the C scale (B10a)

Brinebeard's Grotto redrawn for a 64-pixel person (`src/art/dungeon2/`, doors
`src/art/dungeonArt2.ts` and `src/art/portraits2.ts`), beside the first scale's dungeon, which the
section "Dungeons" below still describes until lane C switches the rooms over. The first dungeon
sets the look of the ones after it.

- **Palette.** The cave's ramps live in `src/art/dungeon2/cave.ts`, six steps and a line like the
  town's, through the same day and dusk shifts: `caverock` (cooler and more violet than the town's
  rock, so a cave reads as underground), `cavesand` (greyer than the beach, calm under a lantern),
  `shoal` (shallow water over sand, green-teal, set by hand at dusk or it glows), `deep` (the cave's
  sea, much darker than the shoal), `weed`, and the hides of things that live there (`fur`, `crab`,
  `feather`, `troll`, `goblin`) and `ember` (a lit fuse, never shifted). They are numbered apart
  from the town's materials, and the cave palettes (`CAVE_DUSK`, `CAVE_DAY`) are the town's with
  these added, so a figure looks the same in the cave as at dusk in town. Floors never use red or
  orange: warnings and loot must stand out on them.
- **Tiles are 24 × 24, textured from their place in the room**, not in the tile, so a room shows no
  grid. A tile told its neighbours joins them in curves: higher ground spills over lower (sand over
  wet sand, land over water with a broken line of foam, shallows over the deep), floors darken
  under a wall's foot and beside a deck. A wear's occasional detail (a shell, a pool, weed) keeps
  off the tile's edges, so every wear meets its neighbours as the plain tile does.
- **Doors in side walls** (B11, `door_side_open`, `door_side_barred`): every grotto door is in a
  side wall, which is seen from above, so a door there is the passage cut through the rock's top,
  the floor running out of the room into the dark beyond, the jamb above showing a sliver of dark
  face and the one below a lit lip, the frame's posts and lintel at the room's edge; barred, an iron
  grille along the lintel. It turns to face the room by its neighbours. A face's door
  (`door_open`, `door_barred`) is for a door in the wall the viewer faces. _Redrawn in B13, below._
- **Doors as the way onward** (B13, `dungeon2/doors.ts`, door `dungeonDoor2`; Cody: "Dungeon doors
  to new areas too small"). A door is a piece three tiles tall, so it stands a figure high, and
  reads at a glance on a phone held sideways:
  - It must be **lit or shut, never ambiguous**: an open way is lit from beyond (the far end of the
    passage or the doorway at the end of the portal's passage in the lamp's warm steps, a glow, and
    a light laid on the room's floor at its mouth like a lantern's) with a lit lantern beside it; a
    barred way is dark behind heavy iron (bars whose heads catch the light, bands across) with its
    lantern unlit.
  - **In a side wall** it is 2 x 3 tiles (the door's cell and the cells above and below it, and the
    passage running on through the cell beyond): an opening a metre and more across (40 pixels,
    splayed toward the room) between stone jambs seen from above, squared timber posts at its ends.
    Everything that names it (the light, the grille, the posts) is inside the door's own column, so
    it reads with the cell beyond off the map.
  - **In the wall you face** it is 3 x 3 tiles: a stone portal standing against the face and taller
    than the wall, its lintel stone's top lit, an arched opening 28 wide and 58 tall, a lantern
    either side.
  - Each single tile by the same id is the piece's slice over the door's own cell, so a room laid
    out with tiles alone still shows a lit or barred doorway.
- **Water against a wall**: where water runs into a bottom wall the shore beside it widens toward
  the rock so it curves round into the wall's foot, and a broken wash of foam lies along the foot
  (B11; it met the rock in a square 24-pixel step).
- **Walls stand two tiles tall** (B6's one-tile wall was a third of a person): the upper face
  rounds over from the rock's top at a ragged lip that catches a little light, the face is lumps
  of rock lit by the floor below, then the tide's mark (barnacles, weed in clumps) and a wet dark
  foot that whatever stands in front reads against. The rock's top, seen from above, is quiet:
  tumbled lumps each with a lit rim on its upper left, cracks between some; the eye should slide
  off it.
- **Light, not darkness.** Tiles are drawn as lit ground; a room is lit afterwards. Below each
  lantern (its pool lies about a metre and a half below the flame, flattened as the floor is seen)
  the ground is lifted a step at the heart and left as drawn in a ring; beyond every pool it is a
  step darker, and two past the far corners. Edges break in clumps. The lantern's warm glow is
  added as the town's lamps' are. So a cave is pools of its own colours in the dark, never a grey
  wash, and the same tiles serve a lit room and an unlit one. Planks are not lifted at a pool's
  heart (B11): warm wood under the warm glow read orange.
- **Foes stand as the hero's peers.** People are on the hero's 56 × 72 canvas and anchor, built on
  the figure engine and the H2 head, and walk and breathe on its rig; the powder monkey a head
  shorter, the goblin shorter still. Creatures and the captain have canvases of their own with
  their feet as data. Size carries threat: the rat and the sand crab below the knee, the gull and
  the parrot small, the boar and the wolf at the hip, the giant crab as wide as a rowing boat,
  the troll a head over the hero and three times as broad, the captain a head and more taller.
- **Creatures are silhouettes shaded as solids** (a shape given by its corners, lit by its bevel
  from the upper left), with fur in short strokes, a seam of shadow where a part lies over one of
  the same stuff (a troll's head on his shoulders, a boar's cheek on his neck), and features
  placed by hand: the boar's wedge, crest of bristles with brambles in it, snout disc and tusks;
  the wolf's pricked ears, long muzzle, ruff and low brush; the troll's hunch, knuckle-dragging
  fists, brow like a ledge and underbite. B11 added the detail a pixel artist would place on top:
  the crabs' eyes as white balls with pupils on thick stalks under hard lids (a pixel-wide stalk
  read as a hair), the M of grooves across a carapace, its lit front rim, teeth inside a pincer;
  the boar's glinting red-rimmed eye, the light along his hump, cloven hooves; the wolf lighter
  than the cave floor at dusk, on legs four pixels wide at the top, a pale throat; the wyrm's belly
  plates in segments, a brow over its slit eye, a nostril.
- **People turn into a blow** (B11; B10a's was an arm drawn over a standing body): winding up, the
  weight goes onto the back foot, the shoulders lean away and the free arm comes forward;
  striking, the lead foot steps out toward the one struck, its knee bent, the back heel up, the
  hips down and the body and head forward over the lead foot, the free arm flung back.
- **Every foe has the poses a fight shows**: standing (two breaths), walking, the wind-up a blow is
  telegraphed by (a weapon cocked back over the shoulder, claws or fists raised, the keg drawn back),
  the blow (the weapon driven out along the line of it, so it reaches toward whoever is struck),
  the recoil, the recoil in the flash of a blow (every step lifted three toward its glint, the
  outline kept: the figure blazes in its own colours rather than going white), and the fall:
  buckling, then down, on its back (crabs, birds), its belly (four-footed things, the wyrm) or its
  side (people). The troll is drawn lying on his back (B11; a turned standing troll read as a
  heap): head to the left, jaw and tusks to the sky, eyes shut, the belly a mound, a knee up, an
  arm flung out along the ground. Left is the mirror of right.
- **The powder monkey** is a small, wiry grown man, never a child: bald and stubbled, a gap-toothed
  grin with the brows up, an open vest over a bare chest, a red kerchief, ragged breeches, bare
  feet, the keg over his head in both hands with a painted skull and a lit fuse. **Brinebeard's
  coat is purple**, as the item says.

- **B17, a creature in parts of one stuff** (the troll down): draw each part on its own and lay
  it on with a dark seam where its edge meets what is already drawn, so a limb of the same green
  over the same green still has an edge. A **strike springs**: the wind-up gathers low, then the
  back feet stay planted while the body stretches and the front leaves the ground. Everything
  sliding forward together reads as a shuffle. Keep the reach: what goes furthest forward in the
  strike frame (the head) goes no further than before, as `FOE2_SIZES` holds.

##- **B17, what reads at 24 pixels**: a pair of things (greaves) stands apart, the far one higher
and a step darker, never overlapping, each with no more in it than reads (a silhouette, two
straps); overlapped, two plates run into one tangle. An icon that reads as something else (a
splat, a soup tin, a log, a loop of cord, a blob) is redrawn by what the thing is first known
by: a pelt by its head and legs, tea by its chest, leather by its laced edge and turned corner,
a charm by its fang, a cap by its band.

#### Tier 2: salt-iron (B19)

The knight's rung, the look the guide was built toward, drawn in a metal of its own:

- **Salt-iron** (`saltiron`, appended to `town2/ramps.ts` and to the icons' `palette.ts`) is a
  sea-worn steel leaning blue-green: a pale cream-grey salt bloom where the light strikes it
  (step 0), a clean sea-green light and field, slate-blue shadows, a deep blue line. It is **set by
  hand by day and at dusk** (`DAY_SET`, `DUSK_SET`): shifted, its near-white bloom went lime by day
  and the whole ramp went iron's plum-grey at dusk. At dusk it keeps its sea-green a step brighter
  than iron (it is polished). Tested (`tests/art/tier2.test.ts`) as bronze is: never within 12
  (CIE76) of iron, bronze, gold or any hair colour at the same step, by day or dusk, 20 on
  average; more chroma and more contrast from bloom to shadow than iron; its lit steps green-blue,
  never warm. The icons' steps are the figures' own, so an icon and its worn piece are one metal.
- **Polish, salt and pits**: each plate keeps the knight's white-hot specular (the bloom step) on
  its lit facet; a fleck of bloom in a light and a pit (step 5) in a shadow here and there, never a
  speckle.
- **Plate over mail**: the knight's breastplate, pauldrons, couters and fauld lie over a skirt of
  salt-iron rings to mid-thigh (`figure2/mail.ts`), a step darker than the plate so the plate reads
  as lying on it; the everyday tunic no longer shows below his belt.
- **The helm** (`knight_helm`) is a bascinet: a dome rounder, broader and as high as the guard's
  cone, the visor raised over the brow (a band with a row of breaths, a dark seam under it, a pivot
  at each temple), a gilt band at the brow above the brows, cheek plates framing the face to the
  jaw over the ears, and an aventail of rings over the neck onto the shoulders. Face, eyes and
  brows stay clear in every facing (tested). In profile the raised visor's snout is the furthest
  thing forward on the head; from behind, the dome and the aventail over the nape. The portrait
  draws the same parts (`heroFace.ts`); a beard below the jaw lies over the aventail.
- **The legs** (`knight_knees`): a cuisse on the thigh, a knee cop of two lames, a full greave with
  no strap showing, stopping short of the boot like the others; in profile, plate stretches from the
  thigh to the ankle with the cop riding the knee.
- **The war axe** (`saltiron_axe`): a long crescent bit (the edge rule's `out`, flipped point
  down), a short back beak, a gilt collar under the head on a dark haft; carried low like the
  guard's, its strike the swing.
- **The ladder at a glance**: linen (cloth), leather (tan, laces), bronze (olive, a few cast
  pieces), iron (grey mail, a cone), salt-iron (pale sea-green plate head to ankle, red, blue and
  gold). At true size the knight is the brightest, most coloured figure on the street, by day and
  at dusk.

#### Tier 2 beside the knight (B19)

- **The ranger** (the leather line's tier 2): the villager's hood cut deep in a dark green-brown
  thick leather (`ranger`) with a seam over the crown, the face in its shadow but never hidden;
  the captain's long coat in the same leather, split at the front, edged in leather, never brass;
  bracers laced to the elbow with a stitched guard on the bow arm. A rung of the hunter's line,
  so no metal and no gold.
- **The bows grow**: shortbow to longbow is a head of height, and each wood shows: driftwood
  bleached silver-grey bound in tarred cord, elm a warm brown, yew its orange heart on the belly
  and pale sapwood on the back with horn tips, the thornwood near-black with thorns along its
  back.
- **Jewellery is findable**: silver bright against any sleeve with a green stone; the amulet a gold
  disc with a pale blue glass on a gold chain; the briar charm a ring of thorns round one red berry
  on a dark cord.
- **What a monster drops wears its monster**: the ogre's maul a banded trunk hanging from the fist
  like the anchor; the mossback shield a rough slab of stone grown with moss and bound in roots;
  the cap-guard helm a broad red mushroom cap with white spots over pale gills, a strap down both
  cheeks, its gills above the brows.

#### Tier 2's monsters, faces and the tier badge (B19)

- **Size carries the threat**, as in the grotto: the brigand and the hobgoblin stand the hero's
  height, the briar hag a head shorter and bent; the black bear and the dire wolf are long and
  low, under the hero's shoulder but nearly twice his length (the dire wolf is the grey wolf's
  drawing at 1.3 times, darker and shaggier, so the two read as kin); the hill ogre and the moss
  golem stand half again over him (tested as data in `FOE2_SIZES`).
- **People are figures; beasts and giants are bones.** The brigand, the hobgoblin and the hag are
  `PEOPLE` rows (the figure in dyed gear with a head of their own) and so walk, wind up and
  strike like the grotto's folk, each with a blow of its own (`SwingKind`: the brigand the
  cutlass's sweep, the hobgoblin a `cleaver`, the hag a thorny `staff`). The bear and the wolf
  are four-footed `BEASTS` (`tier2Foes.ts`); the ogre and the golem stand on the troll's bones,
  the ogre's club on his shoulder, the golem stones held by moss and root.
- **A palette of its own for each**, on the cave's ramps: `bear` (warm black, brown muzzle),
  `direfur` (charcoal), `ogre` (grey-green), `hobgob` (orange-brown); the golem is the cave's
  stone and moss, its eyes the only glow.
- **Faces** (`tier2Faces.ts`, 72 × 72 like every portrait) are drawn by hand, each a character
  first: masks, tusks, muzzles and brambles are what name them, all inside the safe box. The new
  marks' faces are the person at their work (the merchant, the clerk, the noble, the guard at the
  coffer, the banker), never a building.
- **The tier badge** (`tierBadge(n)`, 14 × 16) is a small heater shield with its numeral: tier 1
  bronze on hide, tier 2 the knight's salt-iron round his blue with a gold numeral, tier 3 gilt on forest
  green (the warden), tier 4 gold on enamel with a numeral glowing like the forge (the champion);
  told apart by numeral first, colour second. It sits beside a name like an icon and is never the only
  thing that says the tier (its `aria-label` says it). **The padlock** (`lockIcon()`, 24 × 24) is
  an ordinary icon, an iron shackle over a gold body with its keyhole, for anything not yet
  open.

## Portraits at the C scale (B10a, redrawn in B11)

Cody, on B10a's faces: "Honestly the character portraits freak me out." They were one built head
for everyone (a tall, narrow egg), small evenly spaced features in it, a blank straight stare, a
neck like a column and beards of stippled noise: a mannequin. The first scale's 48-pixel faces,
simpler, had what they lacked: big chunky shapes filling the frame, strong brows, eyes that
said something, beards with a silhouette, a little caricature. B11 drew every face again to that.

- **72 × 72**, drawn at that size and never scaled from a sprite; a bust on a dark disc, each face
  in the colours of its figure. Shown at 2, 4/3 and 2/3 CSS pixels per art pixel (144, 96, 48):
  **never cropped**, whole in the dungeon's 48-pixel panel; everything that names a face above row
  56, inside its safe box (`PORTRAIT2_SAFE`, data, measured from the drawings).
- **Every person is their own head**, drawn by hand (`src/art/dungeon2/folkFaces.ts`): their own
  shape as a ring of hand-placed points (a broad dome for the smith, a heart for the trader, a
  square jaw for the docker, a cannonball for the powder monkey, a long face with high cheekbones
  for the market woman), their own eyes, brows, nose and mouth as rows of characters. The tools
  (`heads.ts`) only shade what was drawn: a rounded solid in clean bands, a cast shadow, a stroke.
  Nothing in them decides what a face looks like.
- **What makes a face appealing here:**
  - It **fills the frame** as the first scale's did: a head about 40 pixels across on the 72
    square, a face at least 30 across, the chin near row 52, shoulders filling the bottom.
  - **Broad, appealing head shapes**, a jaw and cheekbones with some width, never a tall oval.
  - **Eyes big enough to act**: about eight wide and three or four open, a dark lash line thicker
    at the outer corner, the iris centred (three wide) with a dark pupil and a white catch-light,
    whites either side, a crease above and a lid line below. Brows two to four rows thick, dark,
    shaped by the expression. A sideways glance only as a deliberate expression (the footpad
    sizing up a purse, the powder monkey eyeing his fuse).
  - **One expression a viewer can name**: the smith steady and proud, the trader's knowing smile
    with one brow up, the captain's gold-toothed grin, the alewife laughing with her eyes shut, the
    market woman's "well, are you buying?", the docker's lazy grin, the old man's crinkled smile,
    the footpad's sly glance, the smuggler's narrowed eye and smirk, the deckhand's snarl, the
    powder monkey's gap-toothed delight, Brinebeard's glower under his hat, the goblin's spite.
    Friendly people look friendly; rogues look roguish, never dead-eyed.
  - **Hair and beards are solid shaded masses** with a few deliberate locks: a parting, three or
    four strokes down a beard, lit tips. Stubble is one darker tone over the jaw with a broken
    edge, never a speckle.
  - A neck under the jaw in shadow, not a column; proper shoulders and collar.
  - Hats frame faces without burying them: brims and helm rims sit above the brows; a tricorn is
    cocked into three points, the front one a V over the brow.
- **Don't:** a stipple beard; a mannequin oval; a shared head with features swapped; dot eyes or a
  stare without lids; a face floating small in the frame; features evenly spaced on a blank.
- **Animals keep the silhouette that names them** and an expression in the brows and mouth (the
  boar's snout and tusks under a bristle crest, the wolf's ears and muzzle, the rat's round ears,
  whiskers, brows slanted in and crooked grin, the gull side-on with its stolen chip). Where the
  first scale's had more character it was restored (`beastFaces.ts`): the crabs' furious eyes on
  thick stalks under hard lids and their raised claws, the troll's great tusks, ears out like jug
  handles and weed for hair, the parrot's big ringed eye under a lowered brow.
- **The hero's** (`heroFace.ts`) is the H2 head at three times its size: round, a little wider than
  tall, open eyes with the iris centred and a catch-light, soft brows in the hair's colour at the
  step that stands clear of the skin, a broken fringe, a small easy smile. Eleven hairstyles (six
  since B13, `heroHair.ts`) and six beards, each with their own silhouette and volume, the hang (long hair's curtains, the braid) worn under helms
  and hoods, the hair at the temples under a brim; the head gear and the shirt and body garment
  worn. A likeable adventurer in every look.

### The tide-pool cave (B15)

The first dungeon a new player sees, so it is the friendliest place in the game: a shallow sea cave
open to daylight. It must never read as the grotto recoloured, so it differs in what things are,
not only their colour.

- **A theme, not a copy.** The same tile kinds, wears and footprints as the grotto (rooms are laid
  out in the same rows); its own textures, doors, light and palette behind the trailing `theme`
  argument (`'tidepool'`) or `dungeonTheme2('tidepool')`. The grotto's drawing is held byte for byte
  by a test; a new theme is a `TileLook` (`dungeon2/tidepool.ts`) and its own door painters.
- **Daylight palette** (`CAVE_TIDEPOOL`): the town's day colours, so the hero and foes are drawn as
  in the sun (`characterSprite2(look, worn, 'day')`), and its own ramps: `tiderock` (warm, pale,
  water-worn sandstone with a blush of ochre), `tidesand` (a beach's), `pool` (clear turquoise
  water), `tidedeep` (blue-green sea, bright but plainly deeper than a pool), `kelp` (olive-brown
  wrack, never the grotto's green weed), `anemone` (soft sea pink, props only). Floors still never
  use red or orange; its floor starfish are purple.
- **Rock in beds, not lumps.** The walls' faces are strata: beds of their own thickness and tone,
  some pale and hard standing proud, some dark and worn back under them, a broken shadow at each
  join, wide worn lumps within a bed, sea-worn pockets; at the tide's mark a band of green weed and
  a crust of blue-black mussels with barnacles, then a wet dark foot. B16: the beds dip gently
  across a room and wander along it, so no join runs level for long; no upright joints (with level
  joins they cut the face into blocks and read as coursed masonry); weed lodged in the deeper joins
  in broken lines, strands hanging over the bed below; barnacles freckling the beds, thicker toward
  the tide's mark.
  The rock's top is broad quiet masses in two tones with weed in its cracks. The floor's rock is
  broad smooth slabs, each with a lit rounded lip, green film in its hollows, barnacles in crusts.
- **Sand and water.** Sand is a beach's: bright, ripples only in patches and wavy, a little shell
  grit. Pools are clear: the sand shows through and the sun's caustics net their floor (a web of
  bright lines where two wandering waves meet), the sea a slow blue-green swell.
- **Light by day.** Nothing is darkened near a light (one step only past 3.2 pools, the far corners);
  each light lifts its heart a step. Its lights are shafts of sun through cracks above
  (`light_shaft`: a slit of sky at the top, motes, a chain of glows falling down and to the right, a
  pool on the floor, and from B16 a body of its own, a band widening as it falls, dithered in two
  densities so the rock shows through, so it reads where no glows are drawn), the cave's mouth
  (`cave_mouth`: a ragged opening three tiles tall in the back wall with the sky, a far headland
  and the bright sea, its rim lit on the sunward side, kelp hanging from its crown) and each open
  door. Its glows shine by day (`always`) and, from B16, in daylight's own cool near-white
  (`DAYLIGHT2_RGB`, carried on each glow and light as `rgb`), not the lamp's warm orange, which
  read as late-afternoon sun.
- **Doors by daylight.** An open way is lit from beyond by the day (bright sand and the sea's edge
  down a side passage; the sky and the sea through a natural arch in the face), a glass float in its
  net hanging by it; a barred way is driftwood stakes lashed with rope (and a net in the arch), dark
  behind. Same footprints, same lit-or-shut rule as the grotto's.
- **Props** belong on a shore: a rock pool with an anemone and a purple starfish under the water,
  a heap of kelp the tide left (a tangle of olive ribbons, strands trailing over the sand, bladders), starfish and limpets on a rock, anemones and mussels, a silvered
  driftwood log, an old rowing boat's ribs half buried (seen from above: the hull's line, ribs
  across, the stem post). Boulders are lumpy domes of the cave's rock with a wet band where they sit.

- **B17, walls, weed and the shaft.** The beds also bend over a long stretch (folded rock), and a
  few long upright joints wander down across several beds, lit on their right lip: never one in
  every bed, which is what made coursed masonry. A weed strand leans a pixel for each row it
  falls and darkens to its tip: a straight strand of one green is a drip. A shaft of light is
  streaks along its beam, each one-pixel lane cut into short dashes, thick in the heart and thin
  at the edges and ends; never a regular checker, which enlarged is a screen door. The open side
  door's lit rock runs out to a lumpy edge 4 to 11 rows off the passage.

### Old Snapper (B15)

The tide-pool cave's boss, the first boss of the game: a giant old snapping turtle, big, grumpy and
slow, plainer to read than the grotto's giant crab.

- **Silhouette first**: a high domed shell like a mossy rock, the keel a row of knobs, the back edge
  sawn into points; a big blunt head with a pale hooked beak under a heavy brow; thick scaly legs;
  a saw-crested tail. Two thirds of the hero's height, longer than a rowing boat is wide.
- **Character**: the shell's plates grooved and ringed with age, moss cushions in the sun, kelp
  hanging from the rim, barnacles low on the flank, a limpet and a purple starfish clinging on; a
  small cross gold eye, wattles under the chin, an old fishhook in the corner of his mouth with its
  snapped line.
- **He stands tight to his feet**: his feet point is a little behind his front feet, his shell and
  tail behind it, so his head is all that is ahead of it (27 columns) and a hero at the 36-pixel
  stand is never drawn over him. His body's middle is therefore 14 behind his feet: his sizes say
  so (`mid`, B16), and his tap box (head to tail) and contact shadow centre there.
- **The telegraph is the plainest in the game** (the fight teaches dodging and bracing): rearing,
  the front of the shell tipped up (the body layer sheared up at the front), front feet off the
  ground, the head drawn high and back, the jaws gaping pink. The snap is the neck out low, the beak
  shut 47 columns ahead. Struck, he pulls his head into his shell (drawn behind its front edge);
  beaten, he lies on his back, pale plastron up with its seams, legs in the air, head lolling.
- **His face** (B11 style): the big head pushed out in front of his mossy shell, gold eyes with a
  slot pupil under lids slanting to the middle and brows like ledges, the hooked beak turned down at
  its corners, the hook in his mouth.

### Thistlewood Burrow (B20)

The game's second real dungeon: a warren dug under the old forest, played dark. It must never read
as the grotto recoloured: earth, roots and fungus where the grotto has rock, sand and sea; warm
lantern light against a cold blue-green dark.

- **A theme** (`'burrow'`, `dungeonTheme2('burrow')`, `dungeon2/burrow.ts`, doors
  `dungeon2/burrowDoors.ts`) on the grotto's tile kinds and footprints, so lane C's rooms are
  data-compatible: lane C's `.` floor is earth; `:` (sand) is a deep carpet of leaf litter, `,`
  (wet sand) a bed of moss, `=` (planks) the badger's flagstones; water is still black seep.
  Higher spills over lower as everywhere (leaves over moss over earth).
- **Palette.** New ramps appended to `CAVE_BASE`: `soil` (warm umber lights, cool violet-brown
  shadows), `clay` (paler, greyer beds), `root` (pale, fibrous), `glowcap` (the fungus's cold
  light), `litter` (dun and olive leaves: floors are still never red or orange), `flag` (worn grey
  stone), and the cast's `puff`, `stalk`, `briar`, `mothwing`, `badger`. `CAVE_BURROW`, the palette
  in the light, is the dungeon's dusk, so figures are as at dusk in town.
- **Walls are dug earth**: beds of soil and clay dipping and bending across the room, a few
  stones lodged in them (each a dome with a dark pocket under it), a lattice of pale roots grown
  down through the face from the forest above (two leaning families, wandering, crossing in places,
  bare earth in others, a shadow on their right), and the older tunnels shored with worm-eaten oak:
  a pair of posts and a beam under the lip every few tiles. Fine roots hang over the lip. The top
  seen from above is the forest's floor: humped dark earth, a root across it, moss on the humps.
- **Floors**: trodden earth in soft patches, a few pebbles, surface roots, moss in cushions, leaves
  drifted into hollows; a deep carpet of leaves is drawn leaf by leaf (pointed blades lying their
  own ways, midrib, lit upper edge, a dark line on the lower where each lies on the next), never a
  noise; moss is soft cushions with no ruled cracks (with cracks it read as green cobbles);
  flagstones are wide worn flags, lit lips, earth and moss in the joints.
- **Fungus glows**: little caps of `glowcap` in clumps along the face's foot and at each shoring
  post's foot (and now and then on the floor); its glows are data on the face's tiles (`always`,
  `FUNGUS2_RGB`, a cool blue-green), and its colour is never dimmed by the dark. It is a second,
  colder light: it lets the walls be found in the dark without lighting the floor.
- **Doors**: in a side wall, a tunnel through the forest floor framed by two old root-stumps,
  roots lining its edges; open, the next room's lantern light down it and a lantern hung on a
  root; barred, a woven hurdle of hazel and withies with brambles through it, dark beyond. In the
  wall you face, a round badger-door: a ring of bent timbers with a stone sill; open, a tunnel to a
  round lit doorway; barred, a round door of planks, studded, barred, its ring hanging.
- **The night ramp** (`CAVE_BURROW_DARK`, `burrowNight(level)`, `burrowLevel2` in `cave.ts` and
  `light.ts`): the dark is a palette, not a wash. Every colour in the dark is desaturated by half,
  kept at a third of its brightness and lifted by a cold floor (`NIGHT`), so every material keeps
  its steps in order (its forms) and never goes black, while detail sinks together. Levels, in
  whole palette steps, by how far into a pool a pixel is: **0** in a pool, the light's own colours
  (a lantern still lifts its heart a step); **1** its edge band, the night ramp two steps up
  (twilight: the warm light's own lower steps read as a red stain round each pool); **2** the dark,
  the night ramp; **3** the far dark, a step further down. Lights (`fire`, `lamp`, `ember`,
  `glowcap`) keep their colour at every level. A figure is painted whole in the level at its feet.
  The Burrow's `lightGround2` darkens nothing beyond a pool: its dark is the ramp's.
- **The lantern on a post**: a crooked post of root-wood on a cairn of mossy stones, an iron lantern
  hanging from a crook at its top, one tile wide. Its states are frames on one canvas: out (dark
  `pane`s, never `glass`, which lights up at dusk), lighting (a spark, the flame catching, the panes
  warming), burning (four flame shapes), snuffed (a wisp of smoke leaning off the cap, the wick
  glowing a moment). Its pool is the rules', drawn to their numbers, never the other way round.
- **Spore clouds are never filled**: puffs of spores in clumps with the floor between them, denser
  at their rims, a low haze over the footprint, motes rising; the spores (`spore`, a sulphur green)
  glow faintly, so a cloud reads in the dark and never hides a mark drawn over it.
- **Props belong to the warren**: toadstools (tawny caps, one knot of three little glowing ones to
  one side), roots arching out of the floor, a bramble mound, a mossy stone, a fallen log with a
  shelf of ochre bracket fungus (unlit: two glows side by side on a prop read as a pair of eyes in
  the dark, so a prop has one glowing knot or none), the throne's woven root wall (a tile-wide segment that runs on from the next) and the whole
  throne (a chair grown of roots, a faded cushion, a moth-eaten fur), a mushroom-folk dwelling with
  a lit window, the larder dug under a root, the court's bench, the king's banner (a crowned badger's
  head on purple). Each is lit from the upper left, outlined in its own darkest steps, and stands on
  its own base.
- **The cast is built for the dark** (`dungeon2/burrowCast.ts`): each a silhouette that names it
  even dimmed (a round puffball, a shield of cap, a long spiny dog, spread wings) with one thing that
  keeps its own light in the dark: the puff's spore freckles, the guard's gill edge, the hound's ember
  eyes, the moth's eyes (all `NIGHT_EXEMPT` ramps). Their outlines stay darker than the dark floor
  (tested), so a dim shape still has an edge.
  - **The spore puff**, knee high: a warty pale puffball on two root feet, a vent on its crown,
    cross little eyes and a pursed mouth. Its telegraph is the swell (round, vent open and glowing,
    eyes wide); its fall bursts it to an empty skin.
  - **The cap guard**, a head under the hero: a pale stalk with a ring at its waist, its own brown
    cap for a head with a stern face under the brim, a great red shield-cap spotted white held close
    before it. Telegraph: the shield lifted over its head; block: braced low; turn: through
    three-quarters to front-on, the shield's disc turned to the viewer.
  - **The bramble hound**, long and low: strands of briar twisted along its body, each lit on top
    with a dark gap under it, thorns jutting from every edge of its silhouette (more with its
    hackles up), leaf tufts, a few dark berries, ember eyes. Telegraph: the crouch, back low, head
    down, thorns raised; it charges stretched and flat, and sticks nose-down in a heap of earth.
  - **The lantern moth**, seen from above as the floor is: a pale dusty moth a stride across, its
    forewings a delta cut square at the tips with an eye spot each, rounder hindwings, a furred
    thorax, feathered antennae. Its beat is the span of its wings foreshortening (spread, raised,
    lowered); telegraph: wings straight up over it, reared back; at a lantern its wings wrap forward
    over the flame, shedding glowing dust.
  - **The badger king** (`dungeon2/badgerKing.ts`), the boss, a head and more over the hero and
    broad: a grizzled grey badger standing upright in a violet robe with an ermine hem, front and
    collar, a crimson sash, a gold crown on a long white-striped head. His white face is the
    lightest thing on him, and his eyes shine back the light (`ember`), so in the dark he is a
    pale wedge with two sparks. Three phases, each its own look: earth on him once he has been
    under (phase 2), and in phase 3 his fur up in tufts, his hem torn, his teeth bared and his
    eyes red. Telegraph: both fists raised high over the crown (tested: 8 rows over his idle top);
    the strike brings them down before him. Moves: burrow (sinking through his own heap of earth),
    erupt (bursting up through it), stunned (reeling, dazzled, feet where they stand: a paw over
    his eyes across his face and sparks wheeling round his crown, B21; a paw under the head was lost).
- **A figure and its face are one creature** (B21): the same skin, hair and colours in both, checked
  side by side on a sheet (the briar hag's figure had a person's skin under a grey-green face).
- **Faces** (`dungeon2/burrowFaces.ts`): the puff puffed up and indignant, the guard grim on duty
  under its brim, the hound snarling with a slit-pupilled ember eye, the moth rapt with two great
  glowing eyes and its wings spread behind, the king crowned and haughty, his stripes running up
  past the crown.
- **On the chart**: the Burrow lands ashore west of the town (`thistlewood_burrow`), in a cove
  under the old forest: a wash of moss-green, close-set pines drawn tree by tree, a river running
  down out of it to the shore beside the landing. Its emblem is a crowned badger's head (black and
  white with a gold crown), its locked silhouette the same head in ink.
- **The gallery** has a Burrow section (`burrowGallery.ts`, drawn on a tap): lane C's rooms
  dressed and lit three ways, the grounds, props, lantern states, clouds, mound and eruption, the
  cast in every pose lit and dark, the king in his three phases, the faces and the chart.

### The house inside (S18)

- One picture, 360 x 418 art pixels at the C scale: the house on the hill cut open, loft, hall and
  cellar one above the other, drawn with the town's painters so the limewash, thatch and blue door
  match outside. Everything is where `src/art/house2/plan.ts` says, in numbers; taps and feet read
  the numbers, never the drawing.
- A room not opened up is dark but whole: its beams and stones show as edges, never as blotches.
- A piece is lit from the upper left, outlined, and throws a short shadow on what is behind it. It
  fills its box; only a flue, a cord or a hook may reach past.
- What is on show is the menus' own 24-pixel icon, at one pixel to an art pixel; the armour stand
  is the character's own figure turned to pine and dressed in the real layers.
- By evening each light stays in its own room: the fire does not shine through the floor.

### The harbour chart (B15)

The chart the rowing boat opens: a hand-drawn sea chart in the game's pixels, day only (paper).

- **Paper that stays quiet**: old paper, faint foxing, browned and torn at its edge, a double ink
  rule inset with squared corners. Sepia `ink`, `parchment`, the sea's `chartsea` wash
  (`town2/ramps.ts`).
- **Land and sea read apart at a glance**: the sea washed pale blue-green, deepest along the coast
  and fading out to paper; two broken wave lines offshore following every coast; the land warm
  paper with a green band behind the shore, an inked coast lit on its seaward lip, hachured hills
  and tiny inked pines.
- **Charts' furniture**: soundings in tiny figures over open water, rocks awash as little crosses,
  rhumb lines dotted faint from the compass rose (an eight-pointed star in a ring, each point split
  lit and dark, the north point red with a fleur over it, a gold hub), a sea serpent in the margin.
- **Home is drawn**: the town on its bay (red tile and slate roofs, the quay, the pier), a little
  lighthouse on the headland east of the bay. B16: home is half as big again and outlined like a
  town piece (the tavern, the smithy and its chimney, the thatched house up behind, windows and
  doors), so its pale walls hold on the paper. A landing never stands on land: each sits in open
  water by the shore it belongs to, clear of the islet's ink.
- **State goes on top, never in the picture**: markers (a red pennant open, gold with a seal
  cleared, furled grey with a padlock locked, a dotted ring of mist round a question unknown, a gold
  ring with ticks selected), each dungeon's emblem (or its ink silhouette while locked), the red
  dotted route, the rowing boat token. No words in the picture: names are the scene's.

### Dungeon replay pictures (B17)

S16's modifiers and challenges get icons by **kind**, not by id (`src/art/dungeonIcons.ts`): an id
or a modifier's effects name what it does, and each kind has one pictogram. The rules:

- **One object, lit from the upper left, filling the 22 x 22 inside its keyline**, in the town's
  seven-step ramps (they carry a bevel better than the icons' three steps), so they sit beside the
  item icons at the same size. A colour says whose it is: foes made worse are crimson (an
  armoured heart, claw rakes over a burst, a racing double chevron), the hero's gain is steel and
  gold (a raised sword with a spark), rewards gold (a heaped chest, coins, a book with a star),
  the world's change its own (rising water, a crescent moon behind cloud), and a die for a
  modifier never seen. Challenges: an hourglass, a bright heart sparkling (untouched), a fist, a
  crowned skull, crossed swords, a target for one never seen.
- **Forbidden is a red ring with a bar** from upper left to lower right over a smaller object
  (meat on the bone, the brace's shield, a flask), the ring and bar with their own dark rims so
  they hold over the object and off it.
- **Medals** hang on a V of ribbon: gold with a star on red when met, dull iron and hollow on grey
  when not; the first time, a glint sweeps the disc and a sparkle blooms once.
- **Seals** put the chart's own emblem on chart paper in a round frame: bronze for a clear, gold
  with a laurel, a star and red tails for every challenge. The chart's **daily pennant** is a
  midnight-blue swallowtail with a gold star, taller than a landing's marker and never red.
- **Rowing** (the idle dungeon run): the rower faces the stern, as rowers do; the blade's path is
  set by hand (in at the bow, swept aft through the water, carried forward clear of it) because
  side-on an oar is foreshortened and what reads is where the blade goes, not its length.

### Interaction markers in town (B15)

Cody: "make it more apparent we need to click the boat". The town must say what can be used
without looking like a menu.

- **Make the thing inviting first**: the rowing boat has its oars shipped (pale ash, red-tipped
  blades), a painted top strake, a coil of rope, and a lantern on a pole at its bow that lights at
  dusk; a painted sign on a post by the mooring (a rowing boat on blue water, a red border, its own
  lantern); and the ferryman in a yellow oilskin and sou'wester, his oar upright beside him,
  standing by the boat: the one person plainly waiting to take you somewhere. B16, for reading it
  from across the square: the strake white over a red line (blue was lost against the sea; white is
  the brightest thing on the water and draws the hull's shape), the lantern's pole a staff taller
  with a long red pennant at its head (the one thing standing up past the quay's edge), the
  mooring line two pixels thick, and the sign's boat bold (a dark hull filling the board, the
  boat's own white and red strake, thick raised oars, two rows of sea). From behind, the
  sou'wester is a rounded crown with its long back flap over the nape, never a peak (a peak reads
  as a cone).
- **Markers are few and quiet**: a small cream badge on a pointer with a dark keyline (so it reads
  over cobbles and over the sea), one pictogram in it (speech dots, a doorway, a leaf with a gold
  glint (B16; a hand axe was the least clear at true size), an anchor; a gold sparkle with no badge
  for something new), bobbing a pixel or two on a slow loop. One over each thing worth tapping near
  the hero, never one over everything at once.
- **The nearest thing gets a ring**: B16, a thin unbroken ellipse of gold held between two dark
  keylines, a brighter glint creeping round it by frame, so it reads on cobbles, grass, sand,
  planks and water alike. (B15's was a dashed ellipse of pale light with no outline; on the sea its
  dashes were taken for foam.)
- **The boat is seen from across the square (B16)**: a large marker, about twice the small (27 x 28
  before its keyline), a cream plaque in a two-step gold rim (lit above, shaded below) on a gold
  pointer, one bold pictogram filling it: for the boat a little sailing boat on a line of water (dark
  hull and sails, a red pennant), not the small anchor, so it says "set out from here" rather than
  "harbour". The rim's outer step is gold's kept light, so it holds at dusk. Every kind has a large
  form; only the boat's is meant to be seen from afar.
- **Off the screen, a gold chevron (B16)**: the edge pointer is the dungeon's way-onward arrow in the
  town's pixels, a notched gold arrowhead lit as a solid with a dark keyline, nudging two pixels
  toward what it points at. No pictogram on it: it points, the marker says what is there.

- **Three sizes (B17)**: small for things near the hero (the default), large for the boat from
  across the square, and between them a medium, half as big again as the small (20 x 21 before
  its keyline): the large one's rounded plaque with a one-pixel gold rim, its pictograms drawn by
  hand at 14 x 9. Judge a size over the real town, day and dusk, never on a plain ground.
- **The ring at dusk (B17)**: the ring carries small glows close round its line that shine only
  when the lights are on, so it holds against the dark ground; by day it is the plain gold line.
- **A line is tied to something (B17)**: the boat's painter ends in an iron ring where the quay
  wall's wet foot is, inside the boat's own picture; a line that runs off the top of a piece reads
  as cut. The lantern's pennant has two frames, the ripple run on down it.
- **What a figure carries upright never crosses his face (B17)**: walking across, the ferryman
  leans his oar about his fist, its head forward of his face and its blade back by his feet.

## Colour

_The first scale's palette (`src/art/palette.ts`), still the icons' and the menus' art; the C scale's
seven-step ramps are above._

- Every colour is a step on a named ramp of 3–4 steps (light, mid, dark). No one-off colours.
- **Day palette** = the base ramps with saturation ×1.05, lightness ×0.88, and a 7% mix toward deep
  violet (#2a1a4a) so shadows lean purple. Outline ink #1a1224.
- **Dusk palette** = the same ramps with saturation ×0.85, lightness ×0.62, and a 20% mix toward
  plum (#6a2a6a). Outline ink #150d20. Fire, lamp and window colours are exempt and stay bright.
- Dusk is the same drawing as day. Nothing is redrawn for evening; only the palette changes and
  lights switch on.
- Base ramps (before the day/dusk shift): grass #93d667 #74c256 #58a548 · sand #f6e2a8 #e7c781
  #c9a062 · sea #6fd6ee #3fb2e2 #2a86c9 · wood #d59a5a #b0703e #7a4a2c #52301e · red #d85a50 #b8323c
  #8a2432 · plaster #f3e6c8 #d9c49c · stone #b9c0cc #8b93a6 #626a80 · slate #8494b8 #5f6f94 #414d6e ·
  cobble #c2b9a6 #9d9484 #7a7268 · pine #4a9a62 #2f744e #1e523c · skin #f8cda4 #e0a27c · metal
  #eef3f8 #b9c6d6 #7f8ca3 · gold #ffd34d #d99a2b · navy #232a45 #38426a · fire #ffe27a #ff8a30
  #d8442a.
- In code (`src/art/palette.ts`, the only file that names a colour), steps are named ramp plus
  number, lightest first: `wood1` to `wood4`. Navy is stored lightest first (`navy1` #38426a,
  `navy2` #232a45). The mock-up's other colours (hair, tunic teal, cloak crimson, glass, lamp,
  foam, sail and so on) are ramps there too, some of only one or two steps.
- Dusk keeps the mock-up's hand-set values for lights and highlights: windows and lamps are lit
  (glass #fff2b0 #ffd34d, lamp #ffe08a), and foam, the sea's light step, gold, polished metal,
  white and sail light are set by hand so they still catch the light.

## Line and light

- One-pixel dark outline around every separate object, added automatically. Nobody draws outlines
  by hand.
- Light comes from the upper left: the left side of anything is its light step, the right side its
  dark step.
- Soft elliptical ground shadow under every standing thing.
- Evening lights (windows, lamps, forge, lanterns) are warm glows added on top of the dusk picture.

## Figures

These rules exist because the first drafts broke them.

1. **Posed, not assembled.** Every figure starts from a hand-placed body. Never build a person from
   rectangles.
2. **Arms always do something:** bend, cross, hold, rest on a hip. They overlap the torso rather
   than hanging beside it. Shoulders slope.
3. **Faces are symmetric by default.** The two eyes mirror each other (pupils toward the nose), so a
   figure looks straight out. A sideways glance is only ever a deliberate expression.
4. About five heads tall. Jaws, brows and mouths, no blush.
5. Gear shows: armour, cloak, weapon and shield are each readable at a glance, and each is a layer
   drawn to fit the posed body.
6. Villains get attitude from silhouette (hat, coat, hook), not from gore.

### The player's character (B3, rules that carried to the C scale)

Drawn in B3 and given a second pass in B3b after Cody's first look; the rules here are what it was
drawn to.

- **Looks are ramps, not repaints.** The body is drawn once in the `skin` and `hair` steps; a
  skin tone or hair colour swaps those steps for its own ramp (`skinpale`, `skindeep`,
  `hairblonde`, ...). A skin ramp is light, shadow and mouth; its shadow step leans warmer and more
  saturated than its light step so it never goes muddy. Brows are drawn in the hair's dark step
  and follow the hair colour.
- **Hair is a crown and what hangs.** The crown (top of the head, fringe) is what a helmet or hood
  covers; what hangs (locks beside the face, the mass behind the neck, a braid) still shows below
  one. Under head gear only what hangs is worn, so hair never pokes through, and the helmet is
  drawn over the top of the hanging hair so it seems to come out from under the rim. A braid falls
  over the hood's cape. Hair never covers an eye or a brow; faces stay symmetric.
- **Bronze is yellow-olive, iron is blue-grey.** Every skin tone is an orange; bronze sits away
  from all five of them (`bronze1`–`bronze4`, a pale cream highlight over an olive mid), duller
  and greener than gold. Its whole ramp is set by hand at dusk, or it drifts into the plum-brown
  that skin goes at dusk. Bronze is never laid bare against skin: it sits on dark `hide` leather
  with a visible edge, so a bronze piece always reads as something worn. (B3's copper bronze read
  as a bare head and a bare chest; this is why.) In the armour's steps alone a blade reads as
  yellow plastic, so bronze has a fifth step, `bronze5`, a polished glint brighter and cooler than
  `bronze1`, numbered out of order so the first four keep their meaning. It is only for what
  catches the light hardest: a blade's midrib, an axe's edge, the cap's ridge. A weapon is mostly
  the olive mid with that glint and a dark edge on the shadow side, never flat yellow.
- **Headgear changes the head's outline.** A helmet adds something a head does not have: a pixel
  proud of the skull with a rim, a point above the crown, a cape. A cap that only follows the
  skull in a skin-like colour reads as a scalp; one in a hair-like colour reads as a haircut. A
  close cap reads as metal by its shine: a bright ridge over the crown and a riveted rim on a dark
  liner. A wide flat brim reads as a sun hat (B3b's bronze cap leaned to a pith helmet).
- **Held things sit in the left fist**, by the hand rule below. A bow is held at the middle of its
  stave, string outward, so the whole stave shows beside the body; the three bows are one drawing
  in three woods.
- **A weapon reads by its shape before its colour.** A sword is straight along its centre line,
  even in its steps (a one-pixel step between longer ones reads as a bend), symmetric about a
  midrib, with a point, a guard wider than the blade and a grip in the fist. An axe's head sits at
  the very top of the haft with a little haft above it, much heavier than the haft is wide, with a
  curved bit, a bright edge and a dark socket where the wood goes in; a pale rectangle off the side
  of a stick reads as a flag. An axe head is a solid wedge, never an outline: narrow where the
  haft passes through it, filling out to a cutting edge about as tall as the head is long; a
  thin bar hooking off the haft reads as a hook or a pick (B4 redrew the hatchet for this).
- **An empty hand rests.** With nothing held, the character stands in `standard_at_ease`: the
  standard body with the weapon forearm bent up so the hand rests at the belt, instead of a closed
  fist hanging by the hip. Sleeves and the bracelet on that forearm have an at-ease version that
  follows it. The other hand rests on the hip in both poses (a shield covers it). The standard
  body itself, and so the approved hero, is unchanged.
- **Small things must be findable.** A necklace or bracelet sits over clothes, armour and a hood's
  cape, pale against a dark cord so it shows on any skin or sleeve. Shells are cream and rose,
  never peach (peach is skin), and set by hand at dusk like the other whites, or they go the
  orange of skin. They are few, larger than one pixel and of uneven sizes, hanging from the cord:
  a string of found things. Many regular ones read as a beaded cuff.

### How things are held

Written in B5, after Cody played wave 4: "weapons seem to be appearing behind the character's
hand". They were: the sleeve ran down to the wrist, the blade was one layer behind the arm, and
the guard and a grip as wide as a fist filled the rows where the hand should have been, so no hand
showed at all, and the weapon seemed to hang from the cuff with its blade tucked behind the arm.

A held thing reads as held when the grip passes **through** a fist, the fingers wrap **over** the
grip, and the rest of the weapon is clear of the fist and in front of the arm. So every held thing,
on every body and in every outfit, is layered round the hand in this order, back to front:

1. **Behind the body** (`HELD_BEHIND`): only what really passes behind it, a bowstring. Never a
   blade, a haft or a limb of the bow.
2. The body, clothes, armour, belt and a bracelet (`WRIST`).
3. **The grip** (`GRIP`): the part of the weapon the hand closes on. It runs down through the
   fist's columns and the fingers cover all of it.
4. **The fist** (`FIST`): four pixels wide and three deep, lit from the upper left, below the cuff
   and the wrist (`FIST2` in `figure2/body.ts`, 5 × 5 at the C scale). It is part of the standard body, so every weapon
   and the hero share one hand; the hand at rest (`standard_at_ease`) has none. It covers the grip
   and nothing else of the weapon.
5. **Everything else of the weapon** (`HELD_FRONT`), in front of forearm and body: the blade,
   guard or head above the fist, and the pommel or butt below it. A guard sits on the wrist row,
   directly above the fist; a haft or the bow's binding shows there instead. Something of the
   weapon always shows directly above the fist and directly below it.

The weapon keeps one line through the hand: blade or haft, grip and pommel lie on one straight
line that passes through the middle of the fist and leans out towards the top, as the approved
sword does. The fist is never wider than the line by more than the fingers' wrap, and a grip is
two pixels wide, never the width of a hand (a fist-wide grip reads as a wooden hand).

A shield is strapped to the forearm: the hand it is strapped to is wholly hidden behind it, with
or without something in the other hand.

Small things on the weapon arm keep clear of the line: the bracelet's shells hang on the side of
the cuff towards the body, where a blade passing in front of the forearm does not cover them.

At the C scale `tests/art/walk2.test.ts`, `layers2.test.ts` and `strike2.test.ts` hold the hand
rule in every frame of every facing, walking and striking.

The townsfolk keep their own approved poses: the pirate's hand rests on top of his cutlass's
guard with the blade point down in front of his coat, and the trader's hand is over her basket.
Both read as held at game scale, so they were left as approved.

### Gear ladder

Gear starts simple and climbs with the player's power, so how strong someone is reads at a glance
from across the town. One rung per stage of the game:

| Rung                                   | Who                     | What it is                                                                                                                                                                                                                   |
| -------------------------------------- | ----------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Linen (start of tier 1)                | A villager              | Undyed linen tunic, trousers and hood. No metal. Nothing held: the hand rests at the belt.                                                                                                                                   |
| Leather (tier 1, a side rung)          | A hunter or woodsman    | A snug tan cap with ear flaps and a stitched seam; a tan jerkin laced with linen cord, its skirt in tabs; laced cuffs on both forearms; a bow. No metal.                                                                     |
| Bronze (tier 1, early)                 | A militia volunteer     | A close bronze skullcap with a ridge and a riveted rim; a hide jerkin over the tunic with one bronze disc; a small round wooden shield with a bronze boss; a short leaf blade; a hatchet; shin plates on hide straps (B13).  |
| Iron (tier 1, late)                    | A town guard            | A conical helm with a nasal; a mail shirt to the thigh, sleeves to the elbow, no pauldrons; a plain iron heater; a straight arming sword; a bearded axe; ridged greaves with lamed knee cops (B13). One metal, no gold.      |
| Tier 2 (opened by Brinebeard's Grotto) | The knight              | Salt-iron (B19): a bascinet with its visor raised and a gilt brow band, plate over mail with pauldrons, greaves from thigh to ankle, the kite shield with its cross, the long sword or the war axe with gilt, the red cloak. |
| Tier 3 (opened by Thistlewood Burrow)  | A warden (words only)   | Plate with gilded edges, a crest or plume on a taller helm, a surcoat or cloak in a forest colour with a device, a larger heraldic shield, layered pauldrons.                                                                |
| Tier 4 (opened by the Wobbling Spire)  | A champion (words only) | Enamelled or tinted plate with trim that glows at dusk like the forge, a tall plume, a full cape, the largest blades and shields, a light of its own.                                                                        |

What grows from rung to rung, and the rules that hold it:

- **Metal on the body.** None, then a few cast pieces (cap, disc, boss) on leather, then mail over
  the torso and upper arms, then plate from head to knee. In tier 1 it is counted in pixels: each
  rung covers more than the one below. From the knight on, metal
  shares the body with paint and cloth (his shield is blue, his cloak red), so a higher rung
  shows heavier metal (plate over mail), not necessarily more of it.
- **The silhouette.** Shields grow (a 10-pixel buckler, an 11 x 15 heater, the 11 x 19 kite);
  blades reach higher (to the shoulder, above the head, to the top of the canvas); helms rise (a
  cap on the scalp, a point above the crown, a crest or plume); shoulders widen (nothing, mail,
  pauldrons, layered pauldrons); a cloak widens the base from tier 2.
- **Colours and trim.** Tier 1 is one metal with leather and the everyday tunic: no gold but the
  belt's buckle, no cloak, no painted device. Colour arrives with the knight (red cloak, blue
  shield, gold guard and cross), gilding and devices with tier 3, enamel and lights with tier 4.
- **Highlights.** Linen has none; bronze shines only at its edges (its polished step on a blade's
  midrib, an axe's edge and the cap's ridge); iron catches the light in rows
  (mail) and a few white points (the helm's crown); the knight's plate is polished, white
  specular on every plate; tier 4 adds glows at dusk.
- **A rung never borrows the next one's signature.** Pauldrons, a cloak and gold trim belong to
  tier 2 and above; plumes and devices to tier 3 and above; glows to tier 4.
- **Leather** (B5) sits beside linen and below bronze: the archer's rung, no metal at all, so it
  is not on the metal count; it covers more of the body than bronze covers in metal. It is the
  `tan` ramp, a yellow-leaning tan kept more than 12 (CIE76) from every skin step by day and
  dusk, with its dusk steps set by hand like bronze (shifted, it goes the plum-brown of brown and
  deep skin). It is laced with linen cord, which is how it reads as leather and not cloth.
- **Drops a shade finer than their tier** (B5): the smuggler's cutlass is iron's rung by its
  steel, finer by its polish (a white edge) and a knuckle bow, never by gold. The footpad's
  cudgel is a knotted length of oak in the `oakbark` ramp, its icon and worn layer alike.

- **The grotto's loot** (B6) sits between iron and the knight: a pirate's finery, salt-stained
  and a little showy. It may have colour (the captain's coat is purple, the tricorn black, a red
  feather) but its metal trim is brass (the `bronze` ramp), never gold, which stays the knight's.
  The cutlass is iron's steel, duller than the smuggler's and nicked along its edge, with a brass
  cup guard and knuckle bow; the boarding axe a long haft rising above the head with a broad bit
  and a spike; the anchor hangs from the fist by its shank, ring and stock up by the shoulder,
  crown and arms at the knee, read as an anchor at a glance (held crown up, it read as a
  grapnel); the spyglass is held closed in the off hand, the fingers round its middle.
- **Bounty hunting's things** (B6) are a hunter's, beside the ladder: a dark oak longbow a head
  taller than the shortbows, nearly straight, green-bound at the grip; a single great green
  scale rimmed in iron for a shield; a wolf's tooth at the collar; a broad felt hat with a red
  band and a cream plume; barbed arrows in the same quiver with dark red fletchings.

## Icons

Drawn in B4; not yet reviewed by Cody. The icons are the most-seen art in the game (every bank row,
every action card), so they follow the same hand as the town and the figures.

- **24 × 24 with the outline**: the object is drawn in the 22 × 22 inside and set in the middle;
  the automatic outline goes round it. It fills most of the square (at least 16 pixels in one
  direction, most 18 or more).
- **Shown at 32 CSS pixels**: 4 device pixels per art pixel on a 3x phone, the same pixel size as
  the town, and never a fraction (`iconScale` in `src/art/icons.ts`). At 24 CSS pixels they were
  crisp but too small to tell a herring from a cod at a glance.
- **Their own drawings**, never shrunken gear or scenery: an object alone, turned to show its best
  side (blades and arrows on the diagonal, point up and right; fish facing left; tools and
  vessels upright), lit from the upper left, three or four steps per ramp, no stray single pixels.
  Written as rows of characters with a legend, like every other sprite (`itemIcons.ts`,
  `gearIcons.ts`, `skillIcons.ts`).
- **Families are drawn together** so members read as kin and differ by design:
  - logs: one drawing; the three woods differ by bark (pine warm red-brown, oak grey-brown,
    willow grey-green) and by the cut end (yellow, tan, cream);
  - fish: raw is cool and silver with a dark eye; cooked is the same fish browned, two grill marks
    and the eye gone white (herring dark and crisp, cod pale and golden). Raw and cooked share no
    ramp;
  - ore is a faceted lump with what makes it ore set in it: copper's green crust and red-gold
    glints on warm grey, tin's pale crystals on cool grey, iron's rust nuggets on brown-grey;
  - bronze and iron follow the gear ladder: bronze is plain, leathery and olive (a hatchet, a
    leaf blade, a cap, a wooden buckler, a hide jerkin with one disc); iron is solid and grey (a
    bearded axe, a long sword, a nasal helm, a heater, mail). Neither uses the other's metal;
  - the three bows are one drawing in three woods; arrows are two, head up and right;
  - potions are the shell vial with the liquid showing through the thin shell, one hue each
    (green, amber, pale cyan, midnight), and each its own stopper: cork, red wax, a little
    glowcap, a lit wick.
- **An icon and its worn layer are the same object**: the hatchet's icon is the worn head's
  wedge, larger, with the same flat top, bright bit and socket round the haft.
- **Skills** are one clear object each: an axe in a stump, a fish on a line, a pick, a basket of
  greens, a pot over a fire, an anvil and hammer, a needle and spool, a feather, a mortar and
  pestle, crossed swords, a drawn bow, a shield, a heart. The defence shield is plain red with a
  boss: no cross or device, which belong to tier 2 and above.
- New ramps for icons only: `oakbark`, `willowbark`, `scales`, `herring`, `cod`, `shrimpraw`,
  `shrimp`, `cooked`, `verdigris`, `copper`, `rust`, `sage`, `glowcap`, `shelldark`, and the four
  potion liquids. No existing colour changed.
- **What monsters drop, and leather** (B5, `lootIcons.ts`): a raw pelt with four legs and a
  tail in the cool `hide` ramp, fur in strokes (raw, so not tan); two feathers, white over grey,
  each with a shaft; a pearl in an open oyster (a pearl alone reads as an egg or a ball); a tea
  tin with a red label and a leaf; a grey pebble on a thong; the cudgel; the cutlass. Leather is
  a tan roll tied with a thong; the cap, jerkin and laced cuffs are the worn ones as objects.
  Bracers were the hardest: a flat guard read as a pine cone and plain cuffs as barrels; a pair
  of cuffs laced up the front with the lace ends hanging is what read.

- **Bounty hunting and the grotto** (B6, `grottoIcons.ts`): each the worn thing as an object,
  or for what is not worn, the thing itself: a doubloon (gold, it is money) with another lying
  by it, the figurehead as a carved lady's bust in profile with her paint worn, a purse with its
  string cut for thieving. Brass is the `bronze` ramp, as on the worn layers.
- **The velvet cap** (B10b): soft plum velvet slouched to one side, a sheen along its crown, its
  band below, a gold pin at the front; a new icon ramp, `velvet`, the C-scale figure's plum.
- **A worn shell shows the body's shape** (B14, the greaves): two symmetric plates with a bulb on
  top and a flared foot read as vases. Leg armour is drawn in profile with the leg's own
  silhouette (the knee cop domed over the knee, the shin straight in front, the calf swelling
  behind, the ankle narrow, a small lip over the instep), round as a shin, its straps buckled
  behind the calf; the pair overlapped, the far one higher and a step darker.
- **Tab icons** (B10b, `tabArt.ts`, through `tabIcon`): one object each, in the item icons' hand
  and size (24 x 24, shown at the same whole-pixel scale), told apart by silhouette: crossed pick
  and axe (Skills), an iron-bound strongbox with a gold lock (Bank), the hero's head and shoulders
  in his teal tunic (Character), a limewashed house under a red roof with a smoking chimney
  (Town), a sealed scroll (Menu). Two states: lit for the open tab, and muted for the rest (every
  colour mostly its own lightness in a warm grey lifted toward the bar's muted text, a fifth of its
  hue kept), so the open tab reads at a glance as its gold label does; `art.css` shows one or the
  other by `.tab[aria-current='page']`.

- **Tier 2's icons** (B19, `tier2Icons.ts`, `tier2Items.ts`) are drawn beside their tier 1 kin
  and share a family's drawing where it has one: elm and yew are the logs in their own bark and
  cut end (yew's an orange heart in pale sapwood), the silver, gold and salt-iron bars the ingot,
  the potions the shell vial with a liquid and a stopper of their own, the longbows the
  poacher's, thick hide and leather the hide and the laced sheet. Salt-iron is its own five-step
  icon ramp, the figures' steps exactly. Raw fish stay cool and cooked fish warm, as tier 1's;
  the steaks are cut sections (the halibut's seen aslant with its white side and grey skin, the
  swordfish's round with its spine). A cloak is the back of a mantle hanging in folds with its
  clasps at the collar (open at the front it read as a tent, or trousers).

## Portraits

- A bust on a dark tinted disc, in a gold-edged frame (72 × 72 at the C scale, above).
- Iris centred in the eye; whites on both sides.
- One clear expression per portrait (a smirk, a glare, a raised eyebrow).

- **Monsters** keep to the silhouette that names them at true size (round ears and a snout, eyes
  on stalks and a raised claw, a hooked beak, tusks and a snout disc, pricked ears and a long
  muzzle, a hood, a knitted cap, a vast jaw with tusks). Expression is in the brows and the
  mouth: brows slanting in for menace, one raised for cheek. Animal eyes may be small and beady;
  people's mirror each other with the iris centred.
- **Funny, not cute**: the gull's stolen chip, the crab's furious stalks. Cute came from big
  round eyes and round heads; they were made smaller and harder.
- **People** are the town's own figures, recognisable from their sprites: the smith bald and
  bearded in his apron, the trader's auburn hair and purple dress, the pirate's tricorn and patch
  on the same eye as in town.
- **The grotto's cast** (B6) match their sprites: the deckhand's red bandana and striped
  jersey, the powder monkey bald and grinning with his lit keg (a grown man, stubbled), the giant
  crab's barnacled shell and stalk eyes, the parrot side-on with one eye and its beak open,
  Brinebeard's tricorn and skull, brows and beard, filling the frame.

## Scenery

- Buildings are timber, plaster, stone and slate with visible wear: patched roof tiles, uneven
  stones, shutters, signs.
- Roofs are shingled in staggered rows; walls show their beams or their blocks.
- Ground is textured (grass flecks, cobbles in offset rows, wheel ruts on roads), never flat fill.
- A little menace in the background is welcome: a black flag, a wreck, a rock with a face.

## Dungeons

Drawn in B6 for Brinebeard's Grotto at the first scale and redrawn at the C scale in B10a (above,
which supersedes the sizes here); what follows is what still holds of the look.

- **The same world, underground.** A dungeon is the town's stone, wood and sea in the dusk
  palette, lit by lanterns. Its own ramps are few: `cavesand` (greyer and cooler than the road's
  sand, so a cave floor stays calm under warm lantern light) and `shoal` (shallow water over
  sand, green-teal). Everything else is the town's: `stone` and `slate` for rock, `wood` for
  planks and frames, `sea` and `navy` for deep water, `metal` for iron.
- **Tiles join in any arrangement.** Nothing but a
  single grain touches a floor's edge, and every edge is mostly the kind's base step, so tiles
  show no seam or grid. A kind with a pattern that runs across tiles (the wall's ledges, the
  planks' boards) keeps that pattern at the same rows on every wear's left and right edges.
  Wears are chosen by a mixed number, so a run of neighbouring cells does not step through them
  in order; most wears are plain, and a shell, a pebble, a pool or a strand of weed turns up on
  one floor tile in six or so.
- **Floors are quieter than anything standing on them.** A floor is its base step, a few grains
  a step lighter and darker, and now and then one small thing. No floor uses red or orange: a
  warning circle is red and fire-edged, loot is a dark sack with gold, and both must stand out.
  Shadows on a floor are its own next step down.
- **Rooms read as hollowed out of rock.** The rock's top, seen from above, is dark slate with a
  crack and here and there a paler boss; its front face is a lit lip where the top rounds over,
  two ledges that wander a pixel, upright cracks lit on their right, the tide's mark with weed
  and barnacles, and a dark foot two rows deep that anything standing in front of it reads
  against. A face is one tile tall, under a top.
- **Water says whether you can stand in it.** Shallows are light green-teal with the sand's
  ripples showing through and glints on top; deep water is dark blue in a slow swell, much darker
  than the shallows (a test holds the gap). Wet sand is the dry sand a step darker with water
  shining on it, which is how the tide's coming shows.
- **Doors** are timber frames in the rock: open, the dark of the next cave with the floor going
  on into it; barred, iron bars and a band across.
- **The cast**, facing right, outlined, feet marked. Size carries
  threat: the rat is small, a deckhand and the smuggler the hero's height, the powder monkey a
  head shorter, the giant crab wider than the hero and low, Brinebeard a head taller and half as
  wide again. People are front-facing posed bodies like the townsfolk, eyes mirrored, with the
  action on the right (the side they face): what they hold is held by the hand rule. Each is told
  apart by silhouette before colour: the deckhand by his boathook taller than he is, the
  smuggler by his long coat and raised cutlass, the powder monkey by the keg held over his head
  with its fuse lit (a glow), Brinebeard by his great hat, beard and the anchor beside him. The
  powder monkey is a small grown man, stubbled and wiry, never a child.
- **Brinebeard is not the town's captain.** No patch, no peg leg, no red coat: a purple coat,
  a grey-green beard full of brine and shells, an anchor. Menace from his size, brows and anchor;
  the ridiculous from the beard and the hat.
- **Props** are the town's barrels and crates' kin: a powder keg with
  a painted skull and a fuse, a sea chest, the brig's bars, a ship's lantern on a post (lit at
  dusk), a spare anchor, a coil of rope, a cannon on its carriage.

## Menus

- Dark panel (#1e1a2a), cream text (#f0e6d0), gold border (#c9a24a), square corners.
- Pixel typeface (Pixelify Sans for body, a blockier face for headings is fine). Digits come from
  VT323 instead: Pixelify's 2, 5, 7 and 9 are too stylised to read at a glance (25 reads as "2S").
- Progress bars are flat with a dark track; gold for XP, green for the current action.

In code: the menu colours are the custom properties at the top of `src/ui/styles.css`, and nothing
else in the stylesheet names a colour.

## Keeping the art changeable

The art must be replaceable later without touching game rules:

- Game code refers to things by id ("iron_sword"), never by picture.
- Collision, hit areas and tap targets are data of their own, never measured from a sprite.
- Colours are named ramp steps, so a palette change is one file.
- All drawing lives in its own folder (`src/art/`) that nothing in the game rules imports. The
  linter enforces this: see `eslint.config.js`.
