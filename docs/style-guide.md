# Art Style Guide: Hearth & Harbour

Status: the whole game is printed in **Ink and ember** (next section; proposed December 2026 at
Cody's ask for "a complete graphic overhaul … based on how you feel it should look based on the
gameplay", waiting on Cody's yes). The rules for how each thing is _drawn_ (sizes, poses, faces,
shapes, what covers what) are the sections after it and still hold. Where they speak of colours,
ramps, dither, outlines, scaling, glows, fonts or menu panels, Ink and ember has replaced them.
The first reference picture was the town mock-up, `docs/art-reference/town-mockup.html`.

## Ink and ember

**In one line:** a harbour almanac, printed by hand and read by firelight.

**Why, from the play.** Most of an evening with the game is spent reading it: levels, logs, counts,
what is nearly done. So the menus are pages, made to be read: dark ink on cream paper in a book
face, bound in night-blue cloth. The town and the dungeons are the book's plates, hand-coloured
prints with few inks and clean edges, so that a foe, a drop or a mark on the ground is seen at once
on a small screen. And the game is about keeping a fire going while something slow gets done, so
there is one hot ink, and it is spent only on what is burning, working or ready.

### The press (`src/art/print/press.ts`)

- Drawings are still grids of cells, a material at a step of light. The press reads the grid as a
  printmaker reads a sketch: it cuts the stairs along every edge into curves, and lays whole flat
  inks between them. Nothing about a drawing's size, place or shape changes, so no game rule does.
- **Four flat inks a material** (`ramps.ts`, `cave.ts`): paper, light, shade, deep. The seven steps
  painters use are gathered into them. No gradients and no per-pixel dither.
- **One key line** for everything, a blue-black (`KEY`), the way a woodcut has one block of line. It
  swells at joins and thins at ends. This is what makes a crab, a crate and a captain look like
  pages of one book.
- **Big plain stuffs are cut in strokes** (`MARK`): shade on ground, walls and rock is slanting
  graver's strokes, water is long level ripples. The lit side is left clear, and small things
  (skin, metal, icons, cobbles) are always flat: strokes on something small are noise.
- **Detail**: scenes keep everything at `DETAIL` (2) dots an art pixel and draw it at its size in art
  pixels (`lay`, `artW`, `artH`; never `image.width`). Menus print at the size they are shown
  (`menuDetail`). Pictures are smooth, so they are drawn with smoothing on.
- A sheet printed in strips is given its neighbours' edge rows (`from`), so strokes and curves run
  on across the joins.

### The knife (`src/art/print/cut.ts`)

- People, creatures and faces are not pressed but **cut** (`cut: true` on a picture;
  `figurePicture`). The press rounds each cell into its neighbours: right for ground and walls, but
  it closed mouths and put a kink in every slanting blade. The knife follows each ink's edge, cuts a
  run of steps as one straight stroke and leaves corners as corners.
- Never hatched. Strokes are for scenery; a figure is told from it by having none.
- **Eyes** are two cells by three, dark, with one catch-light on the lit side of each. A face is an
  expression first: the alewife laughs, the ferryman winks, a foe scowls.
- **Each person is one shape** you would know from its shadow (an apron, a basket on the head, an
  oar, a stoop). If two townsfolk could swap shadows, redraw one.
- Thread and smoke (the `smoke` stuff) carry no key line: a line each side of one makes it a rope.

### Colour

The rules are under Ink and ember. In code there are three files that name colours, and no others:
`src/art/palette.ts` (the icons', steps named ramp plus number, lightest first: `wood1` to `wood4`),
`src/art/town2/ramps.ts` (the town's and the figures') and `src/art/dungeon2/cave.ts` (what the
dungeons add). The menus' are at the top of `src/ui/styles.css`.

## Line and light

- One-pixel dark outline around every separate object, added automatically. Nobody draws outlines
  by hand.
- Light comes from the upper left: the left side of anything is its light step, the right side its
  dark step.
- Soft elliptical ground shadow under every standing thing.
- Evening lights (windows, lamps, forge, lanterns) are rings of warm ink over the dusk picture.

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

### The title screen (B14)

Cody chose direction A of the title study, "but clean it up. House on hill is wider than hill": the
harbour as the lamps come on, the town seen across the water. Code: `src/art/title/`, door
`src/art/title.ts`. In Ink and ember it was first a poster (a black ship in a ringed sunset); Cody
found it had "a generic AI styling", and it did: a ringed sun, a sticker of arched letters and a
lone figure could front any game. So the title is **this** town, and **this** player.

- **The blue hour**: one deep blue block, wiped thinner toward the hills, prints sky, water and
  land. The only warm inks are lit windows, lamps, the forge and the cut edge of the name.
- **The player is in it**: on a jetty in front, twice the town's scale, their own character in what
  they wear, fishing while they wait (`jetty.ts`, `fisher`). With no game yet the jetty is empty:
  a lantern, a crate, a bucket.
- **Printed as the town is**, `DOTS` (2) dots a cell: land and buildings by the press, whatever
  stands or moves on its own by the knife.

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
- **The sky is bands**: sixteen flat bands from the zenith's blue to a last pale light, deep at the
  top, thinner toward the hills, meeting along long level reaches that step a row up or down.
  Never a gradient, never clumped noise (it read as mud), never a row of teeth.
- **The last light is behind the town**: the sky's last bands end just above the far ridges, so the
  pale shows between the peaks behind the house and comes back in the water below the town's
  reflection. The zenith's bands always reach below the logotype, however short the screen, so the
  name sits on the dark.
- **Stars are placed**: a jittered grid (never clumped, never in lines), thinning toward the
  afterglow and absent where the sky is warm, kept off the logotype and the moon; four bright
  crosses where the eye rests between the words and the edges; the Plough low on the left. A star
  twinkles as a short dip once in a few seconds, not a constant flicker.
- **Halos are rings**: a light adds warm light in flat rings (`print/light.ts`); never a soft
  radial gradient. The near lantern lights the wood round it and only a little of the air.
- **The water is a mirror**: water row d shows the row d above the waterline (k = 1, column by
  column), the sky a step darker and everything else two, cooled toward the sea and leaning
  further toward the depth toward the viewer; nearer things (the pier, the ship) are mirrored
  about their own waterlines. A lit window mirrors as one patch of light (its bars lost in the
  blur) drawn out downward in dashes; lamps leave pools. Ripples are bands of long level strokes,
  drawn to a point at both ends, dark ones and here and there a pale one, thin by the quay and
  thicker toward the viewer. In the menu's band they are few.
- **Motion is quiet and comes from the time passed in**: ripples drift and shift, smoke rises and
  thins, lamps gutter rarely, the forge breathes, stars dip, clouds drift a dot every 0.9 s
  round a strip wider than the screen, two gulls glide and flap, the flag streams, the buoy bobs
  a dot, and the rod nods at a bite. Nothing crosses the logotype. 8 frames a second is enough.
- **The logotype** is Roman capitals from the title study with a broad-nib ampersand between them,
  printed flat: one paper ink, the cut's thickness under it lit ember by the town, no rim, no
  shadow, no rule and no arch. Every stem is 7 cells, every hairline and bar 3; letters are spaced
  by their shapes (the tightest gap 2 cells, about 5 on average down their facing sides). It is
  drawn by `logoDraw.ts` and baked into `logoData.ts`; change the drawing, then run the title test
  with `UPDATE_LOGO=1`.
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

Under Ink and ember, "Pages".

## Keeping the art changeable

The art must be replaceable later without touching game rules:

- Game code refers to things by id ("iron_sword"), never by picture.
- Collision, hit areas and tap targets are data of their own, never measured from a sprite.
- Colours are named ramp steps, so a palette change is one file.
- All drawing lives in its own folder (`src/art/`) that nothing in the game rules imports. The
  linter enforces this: see `eslint.config.js`.
