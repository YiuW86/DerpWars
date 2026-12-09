# AXE CHICKEN: moves sheet + effects sheet

Before you start: `chicken_ref.webp` faces LEFT. Flip it horizontally so the chicken faces right, then upload only that image. Use a new chat for each of the two prompts.

- Sheet 1 → `assets/src/chicken_moves.webp`
- Sheet 2 → `assets/src/chicken_fx.webp`

---

## Prompt 1: moves sheet

```
Create a 2D game sprite sheet of the character in the attached image: AXE CHICKEN, a derpy chicken holding a big axe. Copy the character exactly from the attached image: same species, colors, markings, comb, wattle, beak, proportions and axe. Draw only this one character. Do not mix in any other animal.

LAYOUT (exact)
- Landscape image, 3:2 ratio, solid pure black background.
- Title at the top center in white bold capitals: "AXE CHICKEN - MOVES".
- Below it, a grid of 4 rows x 6 columns of equal square cells, separated by thin, straight, dark gray lines (1-2 px). Every cell has a border.
- A narrow label column on the left, outside the grid, with one white bold label per row: LIGHT, SPECIAL 1, SPECIAL 2, ULTIMATE.
- Exactly one pose of the chicken per cell, centered, whole body visible, never touching or crossing the cell borders. Same chicken size in every cell. Feet on the same ground height in every cell, except the frames where the row says the chicken is in the air.
- The chicken faces RIGHT in every cell.

STYLE
High-polish painted cartoon look, soft shading, clean dark outline, cute chibi proportions with a big head. Expressive, goofy, derpy face. No background scenery, no floor, no shadows under the feet, no text except the title and the row labels.
Effects in this sheet stay small, stay close to the chicken, stay inside the cell and never cover the face: small yellow impact stars, small dust puffs at the feet, a few loose white feathers. Nothing flies away from the chicken in this sheet: eggs in flight, splats and shockwaves are drawn on a separate sheet.

ROW 1 - LIGHT: PECK PECK PECK (fast beak jabs)
The axe is held low and still in the back wing for the whole row; the attack is the beak, the neck stretches like a real chicken pecking.
1 ready pose, axe low.
2 neck pulled back, eyes locked forward, beak closed.
3 first peck: neck half stretched forward.
4 second peck: neck at full stretch, beak wide open, one small yellow impact star at the beak tip.
5 third peck: neck stretched again, a tiny feather popping off the head.
6 neck back, shaking the head, eyes dazed and crossed, small sweat drop.

ROW 2 - SPECIAL 1: EGG LOB (lays an egg and throws it)
The axe stays in the back wing for the whole row. The front wing does the egg.
1 ready pose.
2 squatting low, straining, face red, eyes squeezed shut, small sweat drops.
3 a single white egg pops out under the chicken; the chicken looks down at it, surprised; the egg sits on the ground between the feet.
4 the front wing swings forward and up and releases the egg in a high lob: the egg is just leaving the wing tip, still touching it.
5 the front wing is empty and stretched forward; no egg anywhere in the cell.
6 proud pose, chest puffed out, beak up; no egg in the cell.

ROW 3 - SPECIAL 2: FEATHER TORNADO (axe spin)
The head stays at the same 3/4 view facing right in every frame; the body twists and the axe swings around it.
1 ready pose.
2 crouching and leaning back, axe pulled far behind.
3 body twisting, axe swinging around at hip height, 2 loose feathers popping off.
4 full spin: axe blade straight out in front at full extension, a curved white swoosh line around the chicken at axe height, 3-4 loose feathers flying.
5 spin finishing, axe swinging behind, a couple of feathers drifting.
6 dizzy wobble, eyes spiraled, 2 feathers floating down near the feet (not above the head).

ROW 4 - ULTIMATE: TIMBERRR! (sky dive axe slam)
The most dramatic row: fierce faces, a soft orange glow around the chicken in frames 1-4, but the chicken keeps the same size as in the other rows.
1 low crouch, fierce glare, axe gripped with both wings, soft orange glow.
2 frantic flapping just above the ground, wings a blur of 2 clear wing shapes (still only 2 wings), small speed lines below the feet, axe held up.
3 high in the air (raised in the cell), axe raised over the head with both wings, mouth open in a battle cry, glow strongest.
4 slamming down: axe blade buried in the ground at the chicken's feet level, a jagged crack and a burst of dust and small rocks at the blade, eyes wide.
5 stuck: tugging at the axe handle with both wings, axe blade still in the ground, feet braced, struggling face.
6 the axe pops free and the chicken falls on its bottom, sitting on the ground, axe in its lap, a dazed grin.

THROWN OBJECTS
Only row 2 throws something (the egg). It leaves the wing at frame 4. From frame 5 on the egg does not appear in that cell again. The axe is never thrown and is in the chicken's wings in every cell.

ANATOMY RULES (very important)
- HEAD LOCK: the head keeps the same angle, the same size and the same 3/4 view facing right in every frame. Only the neck, body, wings, legs and expression change. This keeps the comb and wattle identical in every frame.
- Exactly 2 eyes, each with exactly 1 pupil. Exactly 1 beak. Exactly 1 comb and 1 wattle, the same shape and color as the reference.
- Exactly 2 wings and 2 legs with feet, as in the reference: never an extra one, never a missing one, never a duplicated wing. No hands or arms: the wings hold the axe.
- Exactly ONE axe per cell, always held. Never two axes, never a second copy floating nearby.
- Exactly ONE egg in frames 3 and 4 of row 2 only; no egg anywhere else on the sheet.
- One solid chicken per cell: no ghosting, no motion trails of the body, no afterimages, no overlapping duplicate poses.

DO NOT (negative prompt)
Do not draw: more than one character in a cell, a second animal, a chick or a second chicken, character fusion or hybrids, a different bird, changed colors or markings, extra eyes, multiple pupils in one eye, mismatched pupils, a second beak, a second comb, extra wings, arms or hands, extra legs, extra feet, missing limbs, merged or floating limbs, two axes, a duplicated axe, a thrown axe, more than one egg, the egg in the wing after frame 4, a flying egg away from the chicken, egg splats, big shockwaves leaving the cell, afterimages, ghost copies, motion-blur copies of the body, effects covering the face, stars touching the head, a tilted or turned head that changes the comb shape, a back view, a chicken facing left, a chicken cut off by the cell border, a chicken crossing into the next cell, inconsistent size between cells, a white, gray, gradient or scenic background, floor, ground shadows, watermark, signature, logo, extra text, frame numbers, captions, move names inside the grid, blurry or sketchy lines, 3D render, photo-realism, pixel art.
```

---

## Prompt 2: effects and throwable items sheet

The things the game moves around on its own: the flying egg, the splat, the shockwave and the small bits. Upload the same flipped reference so the colors match.

```
Create a 2D game effects sprite sheet for the character in the attached image, AXE CHICKEN. Do NOT draw the chicken itself anywhere: this sheet contains only the items and effects listed below, in the same painted cartoon style as the character.

LAYOUT (exact)
- Landscape image, 3:2 ratio, solid pure black background.
- Title at the top center in white bold capitals: "AXE CHICKEN - FX".
- Below it, a grid of 4 rows x 6 columns of equal square cells, separated by thin, straight, dark gray lines (1-2 px). Every cell has a border.
- A narrow label column on the left, outside the grid, with one white bold label per row: EGG, SPLAT, SHOCKWAVE, BITS.
- Exactly one item or effect per cell, centered, never touching or crossing the cell borders.

STYLE
High-polish painted cartoon look, soft shading, clean dark outline, bright saturated colors, matching the attached character. No background scenery, no floor, no shadows, no text except the title and the row labels.

ROW 1 - EGG (flying egg, a loop)
One plain white chicken egg with a soft shine, the same size in every cell, filling about half the cell, tumbling end over end. Rotated by 60 degrees more in each cell: 0, 60, 120, 180, 240, 300 degrees. No face, no cracks, no motion lines.

ROW 2 - SPLAT (egg hits, 6 frames in order)
1 the egg squashing flat on impact, a first crack.
2 the shell bursting into 4-5 white shell pieces, yolk starting to come out.
3 a big round yellow yolk splash with white egg-white around it, shell bits flying outward.
4 the splash at its widest, drips flying.
5 the splat sliding down as a dripping blob of yolk and egg white with 2 shell pieces.
6 a small yellow puddle with one shell piece, fading drips.

ROW 3 - SHOCKWAVE (ground slam, 6 frames in order, seen from the side)
A ground-level effect, its bottom edge on the same line in every cell.
1 a small jagged crack with a tiny orange flash at the center.
2 the crack wider, chunks of rock popping up, a dust burst starting.
3 a big dome of brown dust and small rocks, an orange flash in the middle.
4 the dust wave spreading wide to both sides, low and long, rocks flying.
5 the dust thinning out, a few rocks falling.
6 a few faint dust wisps and small pebbles.

ROW 4 - BITS (small effects)
1 small yellow impact star, 4 points, small.
2 big yellow-white impact burst, spiky, with a white center.
3 a single loose white chicken feather, slightly curved.
4 the same feather turned the other way, drifting.
5 a small round brown dust puff.
6 a soft orange glow ring, the ultimate aura, empty in the middle.

DO NOT (negative prompt)
Do not draw: the chicken, any animal, any character, faces on the egg or effects, hands, the axe, more than one item per cell, eggs of different sizes in row 1, a cracked egg in row 1, a white, gray, gradient or scenic background, floor, shadows, items cut off by the cell border, items crossing into the next cell, watermark, signature, logo, extra text, frame numbers, captions, blurry or sketchy lines, 3D render, photo-realism, pixel art.
```

---

## What the game uses where (for me, when wiring it up)

| Move | Character sheet | FX sheet |
|---|---|---|
| Peck Peck Peck | row 1 (hits on frames 3, 4, 5) | BITS 1 on each hit |
| Egg Lob | row 2 (egg released on frame 4) | EGG loop in flight, SPLAT on hit or on the floor |
| Feather Tornado | row 3 (hits on frames 3, 4, 5, both sides) | BITS 3-4 as loose feathers |
| TIMBERRR! | row 4 (slam on frame 4) | SHOCKWAVE travelling both ways, BITS 2 on hit, BITS 6 as aura |
