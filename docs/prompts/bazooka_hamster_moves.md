# BAZOOKA HAMSTER: moves sheet

`hamster_ref.webp` faces LEFT: flip it horizontally first.
Upload 1) the flipped hamster art, 2) `docs/templates/hamster_game_ref.png`, 3) `docs/templates/hamster_moves_layout.png`. Save as `assets/src/hamster_moves.webp`.

```
The first attached image is the character. The second attached image shows exactly how the character looks in the game: match its colors, outfit and proportions. The third attached image is the empty layout: fill exactly that grid, keep the title and row labels, and draw nothing outside the cells.

Create a 2D game sprite sheet of the character: BAZOOKA HAMSTER, a derpy, chubby hamster carrying a bazooka. Copy the character exactly from the attached images: orange and white fur, round pink ears, whiskers, buck teeth, blue goggles resting on the head, red scarf with ragged ends, brown belt with pouches, tiny pink paws and feet, and the olive-green bazooka with yellow bands, a black octagonal muzzle and a small scope with a green lens. Draw only this one character. Do not mix in any other animal.

LAYOUT (exact)
- Landscape image, 3:2 ratio, solid pure black background.
- Title at the top center in white bold capitals: "BAZOOKA HAMSTER - MOVES".
- Below it, a grid of 4 rows x 6 columns of equal square cells, separated by thin, straight, dark gray lines (1-2 px). Every cell has a border.
- A narrow label column on the left, outside the grid, with one white bold label per row: LIGHT, SPECIAL 1, SPECIAL 2, ULTIMATE.
- Exactly one pose of the hamster per cell, centered, whole body and the whole bazooka visible, never touching or crossing the cell borders, with a clear black margin all around. Same hamster size in every cell. Feet on the same ground height in every cell, except the frames where the row says the hamster is in the air (then it is raised in the cell, at the same size).
- The hamster faces RIGHT in every cell. Unless a row says otherwise, the bazooka points to the right.

STYLE
High-polish painted cartoon look, soft shading, clean dark outline, cute chibi proportions with a big head. Expressive, goofy, derpy face. No background scenery, no floor, no shadows under the feet, no glow or aura anywhere, no text except the title and the row labels.
Effects stay small, stay close to the hamster, stay inside the cell and never cover or touch the face or head: small yellow impact stars, small grey smoke puffs, small dust puffs, short white speed lines, small orange flames with hard clean edges. Nothing flies away from the hamster in this sheet, except the seeds in row 2 frame 4.

ROW 1 - LIGHT: BAZOOKA BONK (swings the bazooka like a club)
1 ready pose, bazooka held in both arms pointing right.
2 lifting the bazooka up over its head with both paws, holding it by the back end.
3 wobbling under the heavy weight, bazooka high above the head, eyes wide, sweat drop.
4 bonk: the bazooka swung down in front at full extension, the muzzle end hitting low in front, one small yellow impact star at the muzzle.
5 the bazooka bouncing up off the hit, the hamster stumbling a little.
6 the bazooka back in both arms pointing right, out of breath, cheeks puffing.

ROW 2 - SPECIAL 1: SEED SPITTER (spits sunflower seeds like a machine gun)
The bazooka is tucked under the back arm, pointing right, in every frame of this row.
1 ready pose.
2 stuffing sunflower seeds into its mouth with the free front paw, cheeks starting to bulge.
3 cheeks hugely puffed out like two balloons, eyes watering.
4 spitting: a straight stream of 5 small black-and-white striped sunflower seeds shooting forward from the mouth, short speed lines, all inside the cell.
5 cheeks deflating, a last seed dribbling from the lips.
6 wiping its mouth with the back of the paw, satisfied.

ROW 3 - SPECIAL 2: RECOIL HOP (fires at the ground to blast itself up)
1 ready pose.
2 turning the bazooka to point straight down at the ground in front of its feet.
3 bracing, eyes squeezed shut, ears flat, holding the bazooka tight.
4 the bazooka fires down: a small burst of grey smoke and orange flame at the muzzle on the ground, the hamster flying up (raised in the cell).
5 high in the air (raised in the cell), fur blown back, holding the bazooka, surprised face.
6 falling down with flailing legs, bazooka held above its head, a few speed lines above it.

ROW 4 - ULTIMATE: BAZOOKA RIDE (rides its own bazooka like a rocket)
The most dramatic row, but the hamster keeps the same size as in the other rows. In frames 2 to 5 the bazooka points BACKWARD (to the left) and the hamster sits on top of it, riding it like a broomstick. Flames and smoke always stay inside the cell.
1 flipping the bazooka around so the muzzle points back to the left, a mischievous grin.
2 hopping on and sitting astride the bazooka, legs on both sides, both paws gripping the front of the tube, muzzle pointing back.
3 a fuse spark at the back end, the hamster grinning wildly, ears back.
4 riding the bazooka forward to the right through the air (raised in the cell): bright orange flames and grey smoke shooting out of the muzzle behind, white speed lines, scarf streaming back.
5 crash at the front: a big colorful firework burst in red, yellow and blue stars in front of the hamster, the hamster still on the bazooka, eyes wide.
6 standing again, fur scorched black and smoking, goggles crooked on the head, still grinning, bazooka in both arms pointing right.

ANATOMY RULES (very important)
- HEAD LOCK: the head keeps the same angle, the same size and the same 3/4 view facing right in every frame. Only the body, limbs and expression change. This keeps the ears and goggles identical in every frame.
- EYES: exactly 2 eyes. Each eye has exactly ONE small black pupil dot, never two dots in the same eye. Closed or squinting eyes have no pupils.
- Exactly 1 nose, 1 mouth with the two buck teeth.
- Exactly 2 round ears, 2 arms, 2 legs and a tiny tail, as in the reference: never an extra one, never a missing one.
- Exactly ONE bazooka per cell, always touching the hamster. Never two bazookas, never a second tube, never a separate rocket.
- Exactly 1 pair of goggles and 1 scarf in every cell.
- The seeds appear only in row 2 frame 4 (and one dribbling seed in frame 5); nowhere else.
- One solid hamster per cell: no ghosting, no motion trails of the body, no afterimages, no overlapping duplicate poses.

DO NOT (negative prompt)
Do not draw: more than one character in a cell, a second animal, a second hamster, a mouse or rat, character fusion or hybrids, changed colors or markings, extra eyes, two pupils in one eye, multiple pupils, mismatched pupils, a second mouth, extra ears, extra arms, extra legs, missing limbs, merged or floating limbs, two bazookas, a floating bazooka, a separate rocket or missile, seeds outside row 2, afterimages, ghost copies, motion-blur copies of the body, glow, aura, haze, soft glowing flames, flames or smoke leaving the cell, effects covering the face, stars or effects touching the head, stars above the head, a tilted or turned head that changes the ear shape, a back view, a hamster facing left, a hamster cut off by the cell border, a hamster or bazooka crossing into the next cell, inconsistent size between cells, a white, gray, gradient or scenic background, floor, ground shadows, watermark, signature, logo, extra text, frame numbers, captions, move names inside the grid, blurry or sketchy lines, 3D render, photo-realism, pixel art.
```
