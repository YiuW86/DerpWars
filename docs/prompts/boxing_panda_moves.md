# BOXING PANDA: moves sheet

Before you start: `panda_ref.webp` faces LEFT. Flip it horizontally so the panda faces right.
Upload 1) the flipped panda art, 2) `docs/templates/panda_moves_layout.png`. Save the result as `assets/src/panda_moves.webp`.

```
The first attached image is the character. The second attached image is the empty layout: fill exactly that grid, keep the title and row labels, and draw nothing outside the cells.

Create a 2D game sprite sheet of the character in the first attached image: BOXING PANDA, a derpy panda wearing red boxing gloves. Copy the character exactly from the attached image: same species, colors, black eye patches, round black ears, buck teeth, red headband with its two long trailing tails, red belt tied in a bow, proportions and red boxing gloves. Draw only this one character. Do not mix in any other animal.

LAYOUT (exact)
- Landscape image, 3:2 ratio, solid pure black background.
- Title at the top center in white bold capitals: "BOXING PANDA - MOVES".
- Below it, a grid of 4 rows x 6 columns of equal square cells, separated by thin, straight, dark gray lines (1-2 px). Every cell has a border.
- A narrow label column on the left, outside the grid, with one white bold label per row: LIGHT, SPECIAL 1, SPECIAL 2, ULTIMATE.
- Exactly one pose of the panda per cell, centered, whole body visible, never touching or crossing the cell borders, with a clear black margin all around. Same panda size in every cell. Feet on the same ground height in every cell, except the frames where the row says the panda is in the air (then it is raised in the cell, at the same size).
- The panda faces RIGHT in every cell.

STYLE
High-polish painted cartoon look, soft shading, clean dark outline, cute chibi proportions with a big head. Expressive, goofy, derpy face. No background scenery, no floor, no shadows under the feet, no glow or aura anywhere, no text except the title and the row labels.
Effects stay small, stay close to the panda, stay inside the cell and never cover or touch the face or head: small yellow impact stars, small dust puffs at the feet, short white speed lines. Nothing flies away from the panda in this sheet.

ROW 1 - LIGHT: BELLY BUMP (a shove with the round belly)
1 ready pose, gloves up in a boxing guard.
2 leaning back, round belly sticking out, gloves pulled back.
3 deep breath in, cheeks puffed, belly even rounder.
4 belly bump forward at full extension, body leaning forward, gloves pulled back behind, one small yellow impact star in front of the belly.
5 belly wobbling, two small curved wobble lines beside the belly, surprised face.
6 patting its belly with one glove, pleased smile, the other glove back in guard.

ROW 2 - SPECIAL 1: PANDA ROLL (curls into a ball and rolls)
1 ready pose, gloves up.
2 crouching low, chin tucked, gloves hugging the knees.
3 curled into a tight round black-and-white ball, gloves and feet tucked in, the face peeking out at the front of the ball, headband tails trailing.
4 the same ball rolling forward, a small dust puff behind it, face still visible at the front.
5 bouncing out of the roll, uncurling in the air (raised in the cell), arms and legs spreading.
6 sitting on its bottom, dizzy, eyes spiraled, tongue out. No stars.

ROW 3 - SPECIAL 2: SNACK BREAK (eats bamboo to heal)
The gloves stay on in every frame. A single green bamboo stalk with two leaves appears only in frames 2 to 5.
1 ready pose, gloves up.
2 pulling one bamboo stalk out from behind its back, holding it between both gloves, excited face.
3 big first bite of the bamboo, cheeks bulging.
4 chewing with eyes closed in bliss, cheeks full, the bamboo half eaten, two small pink hearts beside the body at chest height (not near the head).
5 last bite: only a short bamboo stub left between the gloves, happy face.
6 the bamboo is gone, a small round burp puff in front of the mouth, gloves back up in guard.

ROW 4 - ULTIMATE: HUNDRED PAW PUNCH (punch flurry and launching uppercut)
The most dramatic row: fierce faces, headband tails whipping, but the panda keeps the same size as in the other rows. Only TWO gloves in every cell: show speed with white speed lines, never with extra copies of gloves or arms.
1 fighting stance, fierce frown, gloves up, headband tails flying.
2 fast left jab at full extension, white speed lines behind the glove.
3 fast right jab at full extension, one small impact star at the glove.
4 punch flurry: both gloves forward one above the other, many short white speed lines around them, a few small impact stars in front (still exactly two gloves).
5 huge rising uppercut: the whole body stretched upward, one glove high above the head, the other low, feet off the ground (raised in the cell), mouth open in a battle cry.
6 landed, flexing both arms, proud grin, buck teeth showing.

ANATOMY RULES (very important)
- HEAD LOCK: the head keeps the same angle, the same size and the same 3/4 view facing right in every frame. Only the body, limbs and expression change. This keeps the ears and the headband identical in every frame. Only in row 2 frames 3 and 4 the panda is curled into a ball.
- EYES: exactly 2 eyes. Each eye has exactly ONE small black pupil dot, never two dots in the same eye. The near eye's pupil looks slightly up-left, the far eye's pupil looks right, like the reference. Closed, squinting or spiral eyes have no pupils.
- Exactly 1 nose, 1 mouth with the two buck teeth.
- Exactly 2 round black ears, 2 arms, 2 legs, as in the reference: never an extra one, never a missing one.
- Exactly TWO red boxing gloves per cell, one on each paw, always worn. Never a third glove, never a glove floating loose, never bare paws.
- Exactly 1 headband with 2 tails and 1 belt with a bow in every cell.
- The bamboo appears only in row 3 frames 2-5, one stalk at a time; nowhere else on the sheet.
- One solid panda per cell: no ghosting, no motion trails of the body, no afterimages, no overlapping duplicate poses.

DO NOT (negative prompt)
Do not draw: more than one character in a cell, a second animal, a baby panda or a second panda, character fusion or hybrids, a different bear, changed colors or markings, extra eyes, two pupils in one eye, multiple pupils, mismatched pupils, a second mouth, extra ears, a third ear, a changed headband, extra arms, extra gloves, more than two gloves, loose floating gloves, bare paws, extra legs, missing limbs, merged or floating limbs, copies of fists or arms for speed, bamboo outside row 3, afterimages, ghost copies, motion-blur copies of the body, glow, aura, haze, effects covering the face, stars or effects touching the head, stars above the head, a tilted or turned head that changes the ear shape, a back view, a panda facing left, a panda cut off by the cell border, a panda crossing into the next cell, inconsistent size between cells, a white, gray, gradient or scenic background, floor, ground shadows, watermark, signature, logo, extra text, frame numbers, captions, move names inside the grid, blurry or sketchy lines, 3D render, photo-realism, pixel art.
```
