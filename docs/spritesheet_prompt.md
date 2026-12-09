# DerpWars sprite sheet prompt

How to use:

1. Open a **new chat** in the image generator for each character, so one animal can't leak into another.
2. Upload **only that character's art**: no other sheet and no style reference. If the art faces left, flip it horizontally first so the character faces right.
3. Fill in the four `[BRACKETS]` below and paste the whole block. The "DO NOT" section at the end is the negative prompt, already included.
4. Save the result as `assets/src/<name>_sheet.webp`, then run `tools/slicer.html` and press "Slice and save".

---

```
Create a 2D game sprite sheet of the character in the attached image: [CHARACTER NAME], a derpy [ANIMAL] holding [WEAPON]. Copy the character exactly from the attached image: same species, colors, markings, outfit, proportions and weapon. Draw only this one character. Do not mix in any other animal.

LAYOUT (exact)
- Landscape image, 3:2 ratio, solid pure black background.
- Title at the top center in white bold capitals: "[CHARACTER NAME] - SPRITESHEET".
- Below it, a grid of 4 rows x 6 columns of equal square cells, separated by thin, straight, dark gray lines (1-2 px). Every cell has a border.
- A narrow label column on the left, outside the grid, with one white bold label per row: IDLE, WALK, ATTACK, SPECIAL.
- Exactly one pose of the character per cell, centered, whole body visible, never touching or crossing the cell borders. Same character size in every cell. Feet on the same ground height in every cell (except jump and KO frames).
- The character faces RIGHT in every cell.

STYLE
High-polish painted cartoon look, soft shading, clean dark outline, cute chibi proportions with a big head. Expressive, goofy, derpy face. No background scenery, no floor, no shadows under the feet, no text except the title and the row labels.

ROW 1 - IDLE (6 frames, a loop)
Standing in place holding [WEAPON]. Small breathing bob, a blink in one frame, a goofy derpy expression in one or two frames. Feet do not move.

ROW 2 - WALK (6 frames, a loop)
A bouncy walk cycle to the right: left foot forward, passing, right foot forward, passing. [WEAPON] stays held the same way in every frame.

ROW 3 - ATTACK (6 frames, in order)
[ATTACK DESCRIPTION]
1 ready pose, 2 wind-up, 3 big wind-up / anticipation, 4 the strike or release at full extension, 5 follow-through, 6 recovery back toward the ready pose.
If the weapon is thrown or fired, it leaves the paw at frame 4: from frame 5 on the paw is EMPTY and open, and the thrown object does not appear in that cell again. If the weapon is held, it stays in the same paw in all 6 frames.

ROW 4 - SPECIAL (6 different reactions, in order)
1 DIZZY: swaying, spiral eyes, tongue out, a ring of 3-4 small yellow stars floating clearly ABOVE the head with a gap between the stars and the head (the stars never touch or overlap the head or ears).
2 VICTORY: happy cheer, eyes closed in joy, holding [WEAPON] up, a few small sparkles around.
3 KO: lying flat on the back on the ground, X eyes, limbs splayed; [WEAPON] dropped on the ground beside it.
4 HURT: flinching backward, eyes wide, body squashed.
5 JUMP: in the air, legs tucked, arms up, a few small speed lines below.
6 LAND: landing in a squat, small dust puffs at the feet.

ANATOMY RULES (very important)
- HEAD LOCK: keep the head at the same angle, the same size and the same 3/4 view facing right in every frame except KO. Only the body, limbs and expression change. This keeps the ears, horns or crest identical in every frame.
- Exactly 2 eyes, each with exactly 1 pupil. Exactly 1 mouth, 1 nose or beak.
- Exactly the ears, arms, legs, wings and tail the character has in the attached image: never an extra one, never a missing one, never a duplicated ear or arm.
- Exactly ONE [WEAPON] per cell (zero once it has been thrown). Never two weapons, never a second copy floating nearby.
- One solid character per cell: no ghosting, no motion trails of the body, no afterimages, no overlapping duplicate poses.

DO NOT (negative prompt)
Do not draw: more than one character in a cell, a second animal, character fusion or hybrids, a different species, changed colors or markings, extra eyes, multiple pupils in one eye, cross-eyed or mismatched pupils, extra ears, a third ear, extra arms, extra legs, extra paws, extra tails, missing limbs, merged or floating limbs, two weapons, a duplicated weapon, the thrown object still in the paw after release, afterimages, ghost copies, motion-blur copies of the body, stars or effects touching the head, a tilted or turned head that changes the ear shape, a character facing left, a character cut off by the cell border, a character crossing into the next cell, inconsistent size between cells, a white, gray, gradient or scenic background, floor, ground shadows, watermark, signature, logo, extra text, frame numbers, captions, blurry or sketchy lines, 3D render, photo-realism, pixel art.
```

---

## Filled-in values used so far

| Character | ANIMAL | WEAPON | ATTACK DESCRIPTION |
|---|---|---|---|
| PAPER CAT | grey tabby cat | a white paper airplane | throws the paper airplane forward with one paw |
| AXE CHICKEN | chicken | a big axe | a slow, heavy overhead axe chop |
| BOXING PANDA | panda | red boxing gloves | a jab, a cross and a kick |
| ROCKET FOX | fox | a slingshot | pulls the slingshot back and fires a rock |
| BAZOOKA HAMSTER | hamster | a bazooka on the shoulder | fires a firework rocket and gets pushed back by the recoil |
| SIR RACCOON | raccoon in a knight outfit | a sword | a sword slash and a thrust |
| SHIELD FROG | frog | a round shield | throws the shield like a boomerang |

Still to make: the **duck** and the **peacock**.
