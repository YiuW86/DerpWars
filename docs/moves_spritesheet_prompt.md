# DerpWars moves sprite sheet prompt

A second sheet per character with its new moves: an alternate light attack, two special attacks and an ultimate. It uses the same layout as the main sheet (`spritesheet_prompt.md`), so `tools/slicer.html` can slice it the same way.

How to use:

1. Each character gets **two sheets**: a MOVES sheet (the character doing the 4 moves) and an FX sheet (things that fly or travel on their own: thrown items, splats, shockwaves, small effects). The game moves FX on its own, so they must not be baked into the character frames.
2. Open a **new chat** in the image generator for each sheet.
3. Upload **only that character's art** (`assets/src/<name>_ref.webp`). If it faces left (chicken, panda, fox, hamster, frog, cat), flip it horizontally first so it faces right.
4. Fill in the `[BRACKETS]` from that character's block in "Moves per character" below, and paste the whole block.
5. Save the results as `assets/src/<name>_moves.webp` and `assets/src/<name>_fx.webp`.

Bracket tips:
- `[LIMBS]`: what holds things. "paws" for most, "wings" for the chicken, "boxing gloves" for the panda.
- `[BODY PARTS]`: the parts that must stay identical, e.g. "ears", "comb and wattle", "crest", "helmet".
- `[LIMB COUNT]`: e.g. "2 arms with paws, 2 legs, 1 tail" or "2 wings and 2 legs with feet".
- Each row description lists the 6 frames one by one. Say in every row where the weapon is (held, put away, thrown), and for thrown items say in which frames they appear.
- `[THROWN ITEMS]`: one line per thrown item with its row and the frames it may appear in, or "This character throws nothing in this sheet."

Lessons from the earlier sheets, already built into the template:
- The head lock keeps ears, crests and combs from changing shape. Spins are drawn by twisting the body, never by showing the back.
- Dizzy stars, feathers and effects must never touch the head, or the slicer cuts them into the head.
- Name the exact number of limbs and say what holds the weapon, or the generator adds hands or a third arm.
- A thrown item must be explicitly gone after release, or it stays in the paw too.
- Air frames are described as "raised in the cell", so the character keeps its size.

---

## Template 1: moves sheet

```
Create a 2D game sprite sheet of the character in the attached image: [CHARACTER NAME], a derpy [ANIMAL] holding [WEAPON]. Copy the character exactly from the attached image: same species, colors, markings, [BODY PARTS], outfit, proportions and weapon. Draw only this one character. Do not mix in any other animal.

LAYOUT (exact)
- Landscape image, 3:2 ratio, solid pure black background.
- Title at the top center in white bold capitals: "[CHARACTER NAME] - MOVES".
- Below it, a grid of 4 rows x 6 columns of equal square cells, separated by thin, straight, dark gray lines (1-2 px). Every cell has a border.
- A narrow label column on the left, outside the grid, with one white bold label per row: LIGHT, SPECIAL 1, SPECIAL 2, ULTIMATE.
- Exactly one pose of the character per cell, centered, whole body visible, never touching or crossing the cell borders. Same character size in every cell. Feet on the same ground height in every cell, except the frames where the row says the character is in the air (then it is raised in the cell, at the same size).
- The character faces RIGHT in every cell.

STYLE
High-polish painted cartoon look, soft shading, clean dark outline, cute chibi proportions with a big head. Expressive, goofy, derpy face. No background scenery, no floor, no shadows under the feet, no text except the title and the row labels.
Effects in this sheet stay small, stay close to the character, stay inside the cell and never cover or touch the face or head: small yellow impact stars, small dust puffs at the feet, small sparks, a soft glow. Nothing flies away from the character in this sheet: thrown items in flight, splats, projectiles and shockwaves are drawn on a separate sheet.

ROW 1 - LIGHT: [LIGHT NAME] ([SHORT DESCRIPTION])
[WHERE THE WEAPON IS IN THIS ROW]
1 ...
2 ...
3 ...
4 the hit at full extension, one small impact star at the point of contact.
5 ...
6 ...

ROW 2 - SPECIAL 1: [SPECIAL 1 NAME] ([SHORT DESCRIPTION])
[WHERE THE WEAPON IS IN THIS ROW]
1 ... 6 ...

ROW 3 - SPECIAL 2: [SPECIAL 2 NAME] ([SHORT DESCRIPTION])
[WHERE THE WEAPON IS IN THIS ROW]
1 ... 6 ...

ROW 4 - ULTIMATE: [ULTIMATE NAME] ([SHORT DESCRIPTION])
The most dramatic row: fierce faces, a soft [AURA COLOR] glow around the character in frames 1-4, but the character keeps the same size as in the other rows.
1 ... 6 ...

THROWN OBJECTS
[THROWN ITEMS]
A thrown item leaves the [LIMBS] at frame 4, still just touching. From frame 5 on it does not appear in that cell again. [WEAPON] is in the character's [LIMBS] in every cell unless a row says otherwise.

ANATOMY RULES (very important)
- HEAD LOCK: the head keeps the same angle, the same size and the same 3/4 view facing right in every frame. Only the body, limbs and expression change. This keeps the [BODY PARTS] identical in every frame. Spins are shown by twisting the body and swinging the weapon around it, never by showing the back.
- Exactly 2 eyes, each with exactly 1 pupil. Exactly 1 mouth, 1 nose or beak.
- Exactly [LIMB COUNT], as in the reference: never an extra one, never a missing one, never a duplicated limb. The [LIMBS] hold [WEAPON].
- Exactly ONE [WEAPON] per cell, unless a row says it is put away or thrown. Never two, never a second copy floating nearby.
- A thrown item appears only in the frames its row names; nowhere else on the sheet.
- One solid character per cell: no ghosting, no motion trails of the body, no afterimages, no overlapping duplicate poses.

DO NOT (negative prompt)
Do not draw: more than one character in a cell, a second animal, a baby or second copy of the character, character fusion or hybrids, a different species, changed colors or markings, extra eyes, multiple pupils in one eye, mismatched pupils, a second mouth, nose or beak, extra ears, a changed [BODY PARTS], extra arms, hands or wings, extra legs, extra feet, extra tails, missing limbs, merged or floating limbs, two weapons, a duplicated weapon, the thrown item still in the [LIMBS] after frame 4, thrown items flying away from the character, splats, big shockwaves leaving the cell, afterimages, ghost copies, motion-blur copies of the body, effects covering the face, stars or effects touching the head, a tilted or turned head that changes the [BODY PARTS], a back view, a character facing left, a character cut off by the cell border, a character crossing into the next cell, inconsistent size between cells, a white, gray, gradient or scenic background, floor, ground shadows, watermark, signature, logo, extra text, frame numbers, captions, move names inside the grid, blurry or sketchy lines, 3D render, photo-realism, pixel art.
```

---

## Template 2: FX sheet

Everything the game moves on its own. Pick up to 4 rows from the list under "FX rows per character". If a character needs fewer, use BITS for the rest.

```
Create a 2D game effects sprite sheet for the character in the attached image, [CHARACTER NAME]. Do NOT draw the character itself anywhere: this sheet contains only the items and effects listed below, in the same painted cartoon style as the character.

LAYOUT (exact)
- Landscape image, 3:2 ratio, solid pure black background.
- Title at the top center in white bold capitals: "[CHARACTER NAME] - FX".
- Below it, a grid of 4 rows x 6 columns of equal square cells, separated by thin, straight, dark gray lines (1-2 px). Every cell has a border.
- A narrow label column on the left, outside the grid, with one white bold label per row: [ROW 1 LABEL], [ROW 2 LABEL], [ROW 3 LABEL], BITS.
- Exactly one item or effect per cell, centered, never touching or crossing the cell borders.

STYLE
High-polish painted cartoon look, soft shading, clean dark outline, bright saturated colors, matching the attached character. No background scenery, no floor, no shadows, no text except the title and the row labels.

ROW 1 - [ROW 1 LABEL]
[6 frames. A flying item is a loop: the same item at the same size in every cell, rotated 60 degrees more in each cell (0, 60, 120, 180, 240, 300), no motion lines.]

ROW 2 - [ROW 2 LABEL]
[6 frames in order. An impact goes: squash, burst, widest, sliding or fading, small leftover.]

ROW 3 - [ROW 3 LABEL]
[6 frames in order. A ground effect has its bottom edge on the same line in every cell, seen from the side.]

ROW 4 - BITS (small effects)
1 small yellow impact star, 4 points.
2 big yellow-white impact burst, spiky, white center.
3 [A SMALL LOOSE BIT OF THE CHARACTER: a feather, a tuft of fur, a leaf].
4 the same bit turned the other way, drifting.
5 a small round brown dust puff.
6 a soft [AURA COLOR] glow ring, the ultimate aura, empty in the middle.

DO NOT (negative prompt)
Do not draw: [CHARACTER NAME], any animal, any character, faces on the items or effects, hands, paws, [WEAPON] unless a row asks for it, more than one item per cell, items of different sizes within a loop row, a white, gray, gradient or scenic background, floor, shadows, items cut off by the cell border, items crossing into the next cell, watermark, signature, logo, extra text, frame numbers, captions, blurry or sketchy lines, 3D render, photo-realism, pixel art.
```

### FX rows per character

| Character | Row 1 | Row 2 | Row 3 | BITS 3-4 | Aura |
|---|---|---|---|---|---|
| Axe Chicken | EGG (tumbling) | SPLAT (egg breaks into yolk) | SHOCKWAVE (dust wave) | white feather | orange |
| Boxing Panda | HEAL (green sparkles and a plus rising, for the snack) | PUNCH (impact bursts for the flurry) | LAUNCH (upward blast for the uppercut) | tuft of black and white fur | red |
| Rocket Fox | PEBBLE (small grey rock) | DIRT (burst from the pounce landing) | SWOOSH (speed streak of the cannonball) | tuft of orange fur | yellow |
| Bazooka Hamster | SEED (sunflower seed) | BLAST (ground blast for the recoil hop) | FIREWORK (colorful explosion) | tuft of fur | rainbow |
| Sir Raccoon | BANANA (peel, flat on the floor then squashed) | COIN (stolen coin spinning) | WAVE (golden crescent slash) | grey fur tuft | gold |
| Shield Frog | TONGUE (tongue tip, stretching lengths) | SPLASH (belly-flop dust splash) | CROAK (round sound rings growing) | small green leaf | green |
| Paper Cat | HAIRBALL (tumbling) | CRANE (paper crane flapping) | GOO (hairball sticking, then fading) | grey fur tuft | purple |

---

## Moves per character

The bold line under each move is a game-design note (what it does in a fight). It is not part of the prompt.

### AXE CHICKEN (chicken, a big axe)
Slow and heavy. The new moves add a fast beak, eggs and a sky dive, so it is no longer only "the slow axe".

- **LIGHT: PECK PECK PECK** — Holds the axe low in one wing and pecks forward three times fast with the beak, head bobbing like a real chicken. 1 ready, 2 neck pulled back, 3 first peck, 4 second peck at full stretch with a small impact star, 5 third peck, 6 shakes the head, dazed.
  **Fast 3-hit poke, short range, tiny knockback. The chicken's quick option.**
- **SPECIAL 1: EGG LOB** — Squats, strains with a red face, and an egg pops out from under it; it grabs the egg and lobs it forward in a high arc. 1 ready, 2 squat and strain, 3 egg pops out, 4 lobs the egg forward (egg leaves the wing), 5 wing empty and stretched out, 6 proud chest puff.
  **Arcing projectile; on hit the yolk splats on the opponent's face and slows them for 2 s.**
- **SPECIAL 2: FEATHER TORNADO** — Spins in place with the axe held straight out, loose feathers flying off. 1 ready, 2 crouches and leans back, 3 starts turning, 4 mid-spin with the axe blade out front and feathers flying, 5 spin finishing, 6 dizzy wobble, a few feathers floating down.
  **Multi-hit spin that drifts forward; hits on both sides.**
- **ULTIMATE: TIMBERRR!** — Flaps its tiny wings like mad to get airborne, then drops axe-first onto the ground. 1 crouch with a fierce glare, 2 frantic flapping just off the ground, 3 high in the air with the axe raised over its head, 4 slamming the axe into the ground with a big crack and a shockwave of dust, 5 stuck pulling the axe out of the ground, 6 yanks it free and falls on its bottom.
  **Huge damage, a ground shockwave on both sides, long recovery if it misses.**

### BOXING PANDA (panda, red boxing gloves)
Fast fists. The new moves lean on panda traits: round, lazy, always hungry.

- **LIGHT: BELLY BUMP** — Puffs up the round belly and bumps forward with it, gloves held back. 1 ready, 2 leans back with the belly sticking out, 3 deep breath, cheeks puffed, 4 big belly bump forward with an impact star, 5 belly wobbling, 6 pats the belly, pleased.
  **Short-range shove with high knockback, to make space.**
- **SPECIAL 1: PANDA ROLL** — Curls into a black-and-white ball and rolls forward. 1 ready, 2 crouches and tucks the head, 3 curled into a ball, 4 rolling ball with dust kicked up, 5 bounces out of the roll, 6 sits up dizzy with tongue out.
  **Rolling dash that goes through projectiles and knocks the opponent down.**
- **SPECIAL 2: SNACK BREAK** — Pulls a stalk of bamboo out of nowhere and munches it happily, gloves still on. 1 ready, 2 pulls out the bamboo, 3 big first bite, 4 chewing with eyes closed in bliss, little green hearts popping, 5 last bite, 6 burps and raises the gloves again.
  **Heals 12 HP. Can't move or block while eating, so it is a risky choice.**
- **ULTIMATE: HUNDRED PAW PUNCH** — An unstoppable flurry of punches finished with a huge uppercut. 1 fighting stance with a red aura, 2 rapid left jab, 3 rapid right jab with impact stars, 4 both gloves blurring forward in a punch flurry, 5 huge rising uppercut with the whole body stretched upward, 6 lands and flexes.
  **Multi-hit combo that ends by launching the opponent sky-high.**

### ROCKET FOX (fox, a slingshot)
Fast with the highest jump. The new moves use the bushy tail and the way real foxes pounce on mice.

- **LIGHT: TAIL WHIP** — Spins halfway and slaps forward with its big bushy tail. 1 ready, 2 turns the hips, 3 tail swinging around, 4 tail slap at full extension with a puff of fur, 5 tail swinging back, 6 smug grin.
  **Fast, wide hit with a bit more reach than a punch.**
- **SPECIAL 1: TRIPLE SHOT** — Loads three pebbles into the slingshot at once and fires them in a spread. 1 ready, 2 grabs three pebbles, 3 pulls the band far back, tongue out in focus, 4 release: three pebbles fly out in a fan, 5 slingshot band snapping back, 6 blows on the slingshot like a gun.
  **Three rocks in a spread: up, straight and down. Good against jumpers.**
- **SPECIAL 2: MOUSE POUNCE** — The classic fox hunting leap: a high arcing jump that dives nose-first into the ground. 1 crouches with ears perked, listening, 2 wiggles the bottom, 3 leaps high, body arched, 4 diving down nose-first, 5 head stuck in the ground with legs kicking in the air, 6 pops out with a mouthful of dirt.
  **Arcing dive that hits hard on landing. Stuck for a moment if it misses.**
- **ULTIMATE: FOX CANNONBALL** — Hooks the slingshot band around its own feet and launches itself across the screen. 1 hooks the band on its feet, 2 leans far back stretching the band, 3 fully stretched, eyes wide, 4 launched forward horizontally like a rocket with speed lines, 5 crashes through with impact stars, 6 tumbles upright and waves.
  **Full-screen dash that bulldozes the opponent and anything in the way.**

### BAZOOKA HAMSTER (hamster, a bazooka on the shoulder)
The slowest fighter with the strongest shot. The new moves use the cheek pouches and the recoil.

- **LIGHT: BAZOOKA BONK** — Swings the bazooka down like a club. 1 ready with the bazooka on the shoulder, 2 lifts the bazooka over its head, 3 wobbling under the weight, 4 bonks it down at full extension with an impact star, 5 bazooka bounces off, 6 puts it back on the shoulder, out of breath.
  **Close-range hit for when the opponent is too close to shoot.**
- **SPECIAL 1: SEED SPITTER** — Stuffs its cheeks until they are huge, then spits sunflower seeds like a machine gun. 1 ready, 2 stuffing seeds into the cheeks, 3 cheeks hugely puffed, 4 spitting a stream of seeds forward, 5 cheeks deflating, 6 wipes the mouth.
  **Rapid stream of tiny projectiles: low damage each, keeps the opponent away.**
- **SPECIAL 2: RECOIL HOP** — Points the bazooka at the ground and fires, blasting itself into the air. 1 ready, 2 points the bazooka down, 3 braces with eyes squeezed shut, 4 blast at the ground with smoke, the hamster flying up, 5 high in the air, fur blown back, 6 falling with flailing legs.
  **Escape move: a big jump up and back, with a small blast that hurts anyone close.**
- **ULTIMATE: RIDE THE ROCKET** — Loads a giant firework rocket, climbs on top of it and rides it across the screen. 1 loads a huge rocket, 2 climbs on top, 3 lights the fuse, grinning, 4 flying forward on the rocket with sparks and flame, 5 rocket explodes in a colorful firework burst, 6 lands charred black with smoking fur, still grinning.
  **Full-screen flying explosion, the biggest damage in the game; the hamster also takes a little damage.**

### SIR RACCOON (raccoon in a knight outfit, a sword)
A noble knight who is still a trash bandit underneath. The new moves mix chivalry and thievery.

- **LIGHT: ANKLE SLICER** — Drops low and sweeps the sword at ankle height. 1 ready, 2 bends the knees, 3 drops into a crouch, 4 low sword sweep at full extension with a small spark, 5 follow-through, 6 stands up and twirls its whiskers.
  **Low hit that trips the opponent. Can't be blocked standing.**
- **SPECIAL 1: STICKY PAWS** — The masked bandit dashes past the opponent and steals something. 1 ready, 2 sneaky tiptoe crouch, 3 dashes forward, 4 snatches with the free paw, 5 skids to a stop, 6 holds up a shiny stolen coin with a cheeky grin.
  **Dash through the opponent that steals part of their ultimate meter.**
- **SPECIAL 2: BANANA PEEL** — Rummages in the knight's helmet like a trash can and tosses a banana peel on the floor. 1 ready, 2 takes off the helmet, 3 digs inside it, 4 tosses a banana peel forward (it leaves the paw), 5 puts the helmet back on, 6 snickers behind a paw.
  **Places a trap on the floor; the opponent who steps on it slips and falls.**
- **ULTIMATE: EXCALI-BIN** — Raises the sword to the sky, it glows gold, and he unleashes a giant heroic slash. 1 kneels like a knight, 2 raises the sword with both paws, 3 sword glowing gold with sparkles, 4 huge slash forward with a golden crescent wave, 5 follow-through, cape flowing, 6 noble pose with the sword planted in the ground.
  **A golden wave that travels across the whole screen.**

### SHIELD FROG (frog, a round shield)
Jumps the highest. The new moves use the sticky tongue, the throat sac and big belly flops.

- **LIGHT: SHIELD SHOVE** — Shoves the shield forward with both hands. 1 ready behind the shield, 2 pulls the shield back, 3 squats, 4 shoves the shield forward at full extension with an impact star, 5 pulls it back, 6 peeks over the shield, blinking.
  **Quick shove that also blocks projectiles during the hit.**
- **SPECIAL 1: TONGUE GRAB** — Shoots its long sticky tongue forward to grab the opponent and pull them in. 1 ready, 2 mouth opening wide, 3 aiming, eyes crossed in focus, 4 tongue stretched far forward with a sticky tip, 5 tongue reeling back in, 6 licks its lips.
  **Long-range grab that pulls the opponent next to the frog.**
- **SPECIAL 2: BELLY FLOP** — Jumps sky-high and lands on its belly on top of the shield like a sled. 1 crouch, 2 huge leap, 3 at the top of the jump, shield under the belly, 4 slams down belly-first on the shield with a splash of dust, 5 slides forward, 6 gets up rubbing its belly.
  **High jump with a ground pound, then a short slide that hits too.**
- **ULTIMATE: MEGA CROAK** — Inflates its throat sac until it is bigger than its head, then lets out a giant CROAK. 1 deep breath, 2 throat sac swelling, 3 throat sac huge, eyes bulging, 4 mouth wide open, big round sound rings blasting outward, 5 throat sac deflated, flopping, 6 coughs, eyes watering.
  **Sound waves on both sides that hit and stun the opponent (dizzy) for 2 s.**

### PAPER CAT (grey tabby cat, a white paper airplane)
Ranged paper attacks. The new moves add claws, hairballs and 3 a.m. zoomies.

- **LIGHT: CLAW SWIPE** — Quick scratch with the free paw, claws out, paper airplane held in the other paw. 1 ready, 2 raises the paw, claws pop out, 3 hisses with ears flat, 4 swipe at full extension with three white claw marks, 5 follow-through, 6 licks the paw innocently.
  **Very fast, short range, low damage.**
- **SPECIAL 1: HAIRBALL** — Hacks and coughs, then spits out a fluffy hairball. 1 ready, 2 neck stretched, gagging, 3 hunched over coughing, 4 spits out a grey hairball forward (it leaves the mouth), 5 relieved face, 6 shakes the head with a disgusted look.
  **Slow, arcing projectile that sticks to the opponent and makes them slower.**
- **SPECIAL 2: ORIGAMI CRANE** — Quickly folds a paper crane and lets it fly; it chases the opponent. 1 ready, 2 holds up a sheet of paper, 3 folding fast with tongue out, 4 releases a white paper crane forward (it leaves the paws), 5 paws empty, watching it fly, 6 picks up the paper airplane again.
  **Slow homing projectile that follows the opponent.**
- **ULTIMATE: 3 A.M. ZOOMIES** — Pupils go huge, fur puffs up, and the cat dashes wildly back and forth across the whole screen. 1 frozen, pupils huge, 2 fur puffing up, tail fluffed, 3 low crouch, bottom wiggling, 4 sprinting forward with speed lines and the airplane flying loose in the air behind it, 5 skids and bounces off with impact stars, 6 sits down calmly and grooms itself as if nothing happened.
  **Several full-screen dashes that each hit; very hard to dodge.**

---

## How these could work in the game

A suggestion, for when the moves are added:

| Move | Input |
|---|---|
| Light (alternate) | Down + Attack |
| Special 1 | Forward + Attack |
| Special 2 | Up + Attack |
| Ultimate | Attack + Block together, when the meter is full |

- On the keyboard, Down (S) is also Block and Up (W) is also Jump, so pressing Attack together with them must count as the move, not as a block or a jump.
- Specials have a cooldown of about 3 s each.
- The ultimate meter fills as you deal and take damage; when full, the HUD bar flashes.
- On the phone pad the same combos work, so no new buttons are needed.
