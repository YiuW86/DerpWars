# ROCKET FOX: moves sheet

`fox_ref.webp` faces LEFT: flip it horizontally first.
Upload 1) the flipped fox art, 2) `docs/templates/fox_game_ref.png` (how it looks in the game), 3) `docs/templates/fox_moves_layout.png`. Save the result as `assets/src/fox_moves.webp`.

```
The first attached image is the character. The second attached image shows exactly how the character looks in the game: match its colors, outfit and proportions. The third attached image is the empty layout: fill exactly that grid, keep the title and row labels, and draw nothing outside the cells.

Create a 2D game sprite sheet of the character: ROCKET FOX, a derpy fox holding a wooden slingshot. Copy the character exactly from the attached images: orange fox with white cheeks, chest and tail tip, tall ears with dark tips, buck teeth, blue goggles resting on the forehead, red scarf, brown gloves and boots, brown belt and straps with small blue lights, a small silver rocket jetpack on the back with two thrusters, a big bushy orange tail with a white tip, and the wooden Y-shaped slingshot with a yellow band. Draw only this one character. Do not mix in any other animal.

LAYOUT (exact)
- Landscape image, 3:2 ratio, solid pure black background.
- Title at the top center in white bold capitals: "ROCKET FOX - MOVES".
- Below it, a grid of 4 rows x 6 columns of equal square cells, separated by thin, straight, dark gray lines (1-2 px). Every cell has a border.
- A narrow label column on the left, outside the grid, with one white bold label per row: LIGHT, SPECIAL 1, SPECIAL 2, ULTIMATE.
- Exactly one pose of the fox per cell, centered, whole body visible including the ears and the whole tail, never touching or crossing the cell borders, with a clear black margin all around. Same fox size in every cell. Feet on the same ground height in every cell, except the frames where the row says the fox is in the air (then it is raised in the cell, at the same size).
- The fox faces RIGHT in every cell.

STYLE
High-polish painted cartoon look, soft shading, clean dark outline, cute chibi proportions with a big head. Expressive, goofy, derpy face. No background scenery, no floor, no shadows under the feet, no glow or aura anywhere, no text except the title and the row labels.
Effects stay small, stay close to the fox, stay inside the cell and never cover or touch the face or head: small yellow impact stars, small dust puffs, short white speed lines, small orange thruster flames with hard edges. Nothing flies away from the fox in this sheet, except the three pebbles in row 2 frame 4.

ROW 1 - LIGHT: TAIL WHIP (slaps with the bushy tail)
The slingshot stays in the front paw, held still, in every frame of this row. The head keeps facing right; only the hips and tail move.
1 ready pose, slingshot raised.
2 hips twisting back, the tail swinging down and behind.
3 the tail swinging around low under the body, fur puffing.
4 the big tail swung forward in front of the fox at full extension, a small puff of orange fur and one small impact star at the tail tip.
5 the tail swinging back behind, a couple of loose fur bits.
6 smug grin, tail curled up behind, slingshot raised.

ROW 2 - SPECIAL 1: TRIPLE SHOT (fires three pebbles in a fan)
1 ready pose, slingshot raised.
2 taking three small grey pebbles from the belt pouch with the back paw.
3 pulling the band far back with the three pebbles in the pouch, tongue out in focus, one eye squinting.
4 release: the band snaps forward, three small grey pebbles just leaving the slingshot in a fan (one aiming up, one straight, one down), short speed lines behind them, all inside the cell.
5 the band vibrating with two short curved lines, no pebbles anywhere.
6 blowing on the slingshot like a cowboy blowing a gun, a tiny puff of smoke; no pebbles.

ROW 3 - SPECIAL 2: MOUSE POUNCE (a fox hunting dive)
The slingshot is tucked in the belt in frames 2-5 and back in the paw in frame 6. Only in frames 4 and 5 the head may point downward with the dive.
1 crouching low, ears perked up, listening, slingshot in paw.
2 wiggling its bottom, tail high, slingshot tucked in the belt.
3 leaping up in a high arc (raised in the cell), body arched, front paws together above the head.
4 diving down nose-first at a steep angle, front paws together in front of the nose, tail streaming up behind, a few speed lines.
5 landed face-first: snout pressed into a small dust puff on the ground, bottom and tail sticking up in the air, legs kicking.
6 sitting up with a dirty nose and a mouthful of dust, slightly dazed but proud, slingshot back in paw.

ROW 4 - ULTIMATE: ROCKET RAM (jetpack full blast, rams forward)
The most dramatic row, but the fox keeps the same size as in the other rows. Thruster flames are bright orange-yellow with hard clean edges, never a soft glow, and they always stay inside the cell. The slingshot is tucked in the belt in frames 2-5.
1 low crouch, fierce grin, goggles pulled down over the eyes, thrusters sputtering small flames.
2 thrusters roaring, the fox lifting just off the ground (a visible gap below the feet), both fists clenched.
3 leaning far forward, almost horizontal, big flames from both thrusters.
4 flying forward horizontally like a rocket (raised in the cell), body stretched out, both fists pointing forward, scarf and tail streaming back, white speed lines behind, long flames.
5 crash: fists forward with a big yellow impact star at the front, body crumpled a little from the hit.
6 standing again, fur smudged with soot, goggles back up on the forehead, dazed grin, thumbs up, a small smoke puff from the thrusters.

ANATOMY RULES (very important)
- HEAD LOCK: the head keeps the same angle, the same size and the same 3/4 view facing right in every frame, except row 3 frames 4 and 5. Only the body, limbs, tail and expression change. This keeps the ears and goggles identical in every frame.
- EYES: exactly 2 eyes. Each eye has exactly ONE small black pupil dot, never two dots in the same eye. When the goggles are pulled down (row 4 frames 1-5) the eyes are seen through the blue goggle lenses, still one pupil each. Closed or squinting eyes have no pupils.
- Exactly 1 nose, 1 mouth with the two buck teeth.
- Exactly 2 ears, 2 arms, 2 legs and exactly ONE big bushy tail, as in the reference: never an extra one, never a missing one, never a second tail.
- Exactly ONE slingshot per cell (in the paw or tucked in the belt). Never two slingshots.
- Exactly 1 pair of goggles, 1 scarf and 1 jetpack with 2 thrusters in every cell.
- The pebbles appear only in row 2: three pebbles in frame 4 and none anywhere else.
- One solid fox per cell: no ghosting, no motion trails of the body, no afterimages, no overlapping duplicate poses.

DO NOT (negative prompt)
Do not draw: more than one character in a cell, a second animal, a second fox, character fusion or hybrids, a different animal, changed colors or markings, extra eyes, two pupils in one eye, multiple pupils, mismatched pupils, a second mouth, extra ears, a third ear, two tails, extra arms, extra legs, missing limbs, merged or floating limbs, two slingshots, a floating slingshot, pebbles outside row 2 frame 4, afterimages, ghost copies, motion-blur copies of the body, glow, aura, haze, soft glowing flames, flames leaving the cell, effects covering the face, stars or effects touching the head, stars above the head, a tilted or turned head that changes the ear shape (except row 3 frames 4-5), a back view, a fox facing left, a fox cut off by the cell border, a fox crossing into the next cell, inconsistent size between cells, a white, gray, gradient or scenic background, floor, ground shadows, watermark, signature, logo, extra text, frame numbers, captions, move names inside the grid, blurry or sketchy lines, 3D render, photo-realism, pixel art.
```
