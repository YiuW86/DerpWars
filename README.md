# DerpWars

A couch party game with derpy animals, made for the big screen, with two mini games: **Derp Fight** (a 2-player brawler) and **Derp Kart** (a kart race). It runs in any browser, with no install and no build step.

## Play

- **On GitHub Pages:** push this folder to the `DerpWars` repo, then open **Settings → Pages → Deploy from branch → main / root**. The game will be at `https://<your-username>.github.io/DerpWars/`. Open that link in the TV's browser, or cast a browser tab to the TV.
- **Locally:** double-click `index.html`, or for development run `powershell -ExecutionPolicy Bypass -File tools\server.ps1` and open http://localhost:8765/.

- **On an Android phone (offline app):** open the repo's **Releases** page on the phone, download `DerpWars.apk` from "DerpWars APK (latest)" and open it. Android asks once to allow installs from your browser or files app; allow it, then tap Install. See "Android app" below.

Press **P** for fullscreen. Browsers only allow music after the first key press or click, so the game starts with "press any button".

## Controls

| | Player 1 | Player 2 |
|---|---|---|
| Gamepad | 1st connected controller | 2nd connected controller |
| Move | stick / D-pad | stick / D-pad |
| Jump | A, Y or up | A, Y or up |
| Attack | X or right bumper / trigger | X or right bumper / trigger |
| Block (hold) | B, left bumper / trigger or down | B, left bumper / trigger or down |
| Menu confirm / back | A / B | A / B |
| Pause | Start | Start |
| Phone | ◀ ▶ move, ▲ or A jump, X hit, B block | same |
| Keyboard move / jump | A D / W | ← → / ↑ |
| Keyboard attack + confirm | F or Space | Enter, L or Numpad 0 |
| Keyboard block (hold) | G or S | Backspace, K or ↓ |
| Keyboard back | G | Backspace or K |
| Keyboard pause | Esc | Esc |

## Modes

The game opens on an arcade-style title screen ("PRESS ANY BUTTON TO BRAWL!", the white text fades in and out). Any button, key or a tap on the screen plays the 30-second opening movie (once per launch; any button skips it), then goes to the menu; B / back on the first menu returns to the title. On the TV the title screen already shows the 1P and 2P phone QR codes (top left), so the phones can be connected before anything else; in the app the title stays clean.

On the menu, first pick the mini game (Derp Fight or Derp Kart), then its mode (up / down to choose, A or attack to confirm, B to go back). The same first menu also has **Derpedia** (who the fighters are: their stories, likes, dislikes and stats) and the **Jukebox** (listen to the songs).

Derp Fight:

- **Practice:** fight a training dummy that stands still. No timer and no KO; its health refills a moment after you stop hitting it. After your fighter you also pick which fighter the dummy is.
- **VS PC:** one player against the computer, best of 3. Three steps: pick your fighter, pick the CPU's fighter (or RANDOM), then the difficulty: **Easy** (sleepy, never blocks, stands around now and then), **Normal**, **Hard** (blocks, dodges, smashes on the run) or **Derp Lord** (punishes missed attacks). B steps back.
- **Player vs Player:** two players, best of 3. Player 2 joins by pressing any button or scanning the 2P phone code.

- **Online VS:** two phones (or computers), each showing the fight on its own screen. See "Online VS" below.
- **Move List:** every move of every fighter, specials included: its name, what it does, which buttons to press, and a live demo where the fighter does it to a training partner (always a different fighter).

After the fighters, pick the arena (6: Supermarket, Schoolyard, Living Room, Park, Funfair, Space Station) and, on the row under them (▼), the fight music: Derp Wars, Duck's Rocket Punch, The Grandiose Brawler or Random. Changing the song plays a preview. Online, the host's arena and song are used on both phones.

The pause screen (Start / Esc) lists both fighters' moves and their buttons (specials in orange).

Press B / back on the character select screen to return to the menu.

## Online VS

1. Phone 1: Derp Fight → **ONLINE VS** → **HOST A GAME**. It shows a 4-letter code and a QR code.
2. Phone 2: Derp Fight → **ONLINE VS** → **JOIN A GAME** and type the code (▲ ▼ change a letter, ◀ ▶ move, A joins). Or scan the QR code with the camera: it opens the game in the phone's browser and joins straight away, so the second player doesn't need the app.
3. Both pick a fighter on their own phone; the host picks the arena. After the match, A = rematch, B = back to fighter select (both phones go together).

- Both phones need internet (Wi-Fi or mobile data) while playing online. They connect through the free PeerJS service; the rest of the game stays offline.
- Only button presses are sent. Both phones run the same fight frame by frame (fixed 60 steps a second, same random numbers).
- **Rollback netcode:** your own buttons react straight away (after a 2-frame delay, about 33 ms). The other player's buttons are guessed until they arrive; if a guess was wrong, the fight is rewound a few frames and replayed with the real buttons, so you may now and then see a small jump.
- Every second the two phones compare a fingerprint of the fight. If they ever differ, the host's version is copied to the guest ("RE-SYNCED" in the corner).
- The ping (round trip time) shows in the bottom-right corner. Up to about 150 ms feels smooth; on a slower line the game may briefly wait ("WAITING FOR THE OTHER PLAYER…").
- There's no pause in online play. If the other player leaves or the internet drops, "CONNECTION LOST" shows and you go back to the menu.
- Testing on one computer: open the game in two browsers. Optional address extras: `?netlag=150&netloss=0.05` simulate a bad line; `?peer=127.0.0.1:9000` uses your own PeerJS server.

## Moves

- **Run:** hold a direction for a quarter of a second and you break into a run, 3.5 times faster than walking. A running jump keeps that speed while you hold the direction.
- **Block:** hold B on the ground. A faint whitish-blue half circle shows in front of you; blocked hits and shots do no damage, flash the half circle and make a low thud. You can't move or attack while blocking. A smash breaks the guard ("GUARD BREAK!"). The CPU blocks now and then too.
- **Double jump:** press jump again in the air.
- **Air combo:** attack in the air. While attacking you fall very slowly (about 1.4 seconds of hang time per jump), and air attacks recover faster, so you can chain them.
- **Smash:** run in one direction for a moment (a yellow glow and dust show it's charged), then attack. The hit launches the other player across the stage, where they bounce off the walls, floor and ceiling, losing speed with each bounce. Ranged fighters' shots launch too.

### Special moves

Axe Chicken, Boxing Panda, Rocket Fox, Bazooka Hamster and Sir Raccoon each have four special moves. Shield Frog and Paper Cat don't have theirs yet (their sprite sheets aren't drawn), so they have no specials and no ULT meter; their opponent still has all of theirs.

| Input | Move | Notes |
|---|---|---|
| ▼ + X | Light alt | A second quick attack, on the ground. |
| Toward the foe + X | Special 1 | Press it while walking, before the run charges a smash. 3 s cooldown (shared with special 2; "SP 3" under the meter counts down). |
| ▲ + X | Special 2 | Also works right after a jump. 3 s cooldown. |
| B + X | Ultimate | Only with a full ULT meter ("ULT READY!"). The meter, under the health bar, fills as you hit (and a bit when you get hit) and is kept between rounds. An ultimate can't be interrupted: hits only do damage. In Practice the meter refills by itself in 4 s. |

On a keyboard S is both ▼ and block, so S + F is the light alt; use G + F for the ultimate. On a gamepad the D-pad ▼ also blocks, so use the B button (or a bumper) + X for the ultimate.

| Fighter | ▼ + X | Toward + X | ▲ + X | B + X (ultimate) |
|---|---|---|---|---|
| Axe Chicken | Peck Peck Peck (3 fast pecks) | Egg Lob (arcing egg; a hit slows the foe for 3 s) | Feather Tornado (spinning multi-hit, front and back) | TIMBERRR! (jumps up, axe slam, shockwave on both sides launches) |
| Boxing Panda | Belly Bump (big knockback) | Panda Roll (rolls through shots, knocks down) | Snack Break (heals 12 HP, can't move or block) | Hundred Paw Punch (punch flurry, then a launching uppercut) |
| Rocket Fox | Tail Whip (hits in front and behind) | Triple Shot (3 rocks: up, straight, down) | Mouse Pounce (dive that knocks down; stuck in the dirt if it misses) | Rocket Ram (dash across the whole stage, launches) |
| Bazooka Hamster | Bazooka Bonk (bazooka as a club) | Seed Spitter (rapid tiny seeds) | Recoil Hop (blast at your feet launches you up and back) | Bazooka Ride (rides the bazooka, huge explosion, singes the hamster too) |
| Sir Raccoon | Ankle Slicer (low, can't be blocked, trips) | Sticky Paws (dashes through and steals 25 ULT meter) | Banana Peel (floor trap, the foe slips) | Excali-bin (golden wave across the stage, launches) |

The CPU uses specials and its ultimate too (more often on harder levels).

## Derp Kart

- **1 Player:** race 5 CPU karts. **2 Players:** split screen (1P top, 2P bottom) plus 4 CPU karts. 3 laps.
- Pick a kart (11 karts), then a track: Meadow Run, Desert Dash or Snow Spin.
- **Gas:** A, ▲ or W / ↑. **Brake:** B, ▼ or S / ↓. **Steer:** ◀ ▶. **Nitro:** X (F / Enter on the keyboard).
- Drive through the **?** boxes to collect nitro (up to 3). Each kart has its own boxes, so a CPU ahead never takes yours. Nitro gives about 2 seconds of extra speed.
- Leaving the road slows you down; bumping into a kart from behind slows you too.
- The minimap on the right shows the track with a dot for every kart (big dots with a white ring are the players).
- After the race the top 3 stand on a 1-2-3 podium. A races again, B goes to the menu. Start pauses the race.
- Phones relabel their buttons during races: X = NITRO, A = GAS, B = BRAKE.

## Music

- `select_theme.mp3` (The Grandiose Brawler) plays on the menus and select screens.
- Fights play the song picked on the arena screen: `derp_wars.mp3` (Derp Wars), `battle_theme.mp3` (Duck's Rocket Punch), `select_theme.mp3`, or a random one.
- Races play `battle_theme.mp3`.
- **Jukebox** (main menu): ▲ ▼ pick a song, A plays / pauses, ◀ ▶ skip back / forward 10 seconds.

## Phones as gamepads

The character select screen shows a QR code for each player. Scan it with a phone and the phone becomes that player's controller (D-pad, HIT, JUMP, BACK, START). Turn the phone sideways. Once a phone is connected, the QR code changes to "PHONE CONNECTED". Scanning the P2 code also lets a second player join instead of the CPU.

- The QR codes only appear when the game is opened from a web address (GitHub Pages or a local server), not when `index.html` is opened as a file.
- The phone and the TV can be on any network. They connect through the free PeerJS service, so both need internet access.
- The pad opens with a "TAP TO PLAY" screen; that tap switches the phone to full screen (no browser bar). If the phone leaves full screen, the screen comes back so the next tap restores it.
- iPhone Safari can't make web pages full screen. Instead tap Share → "Add to Home Screen" and open the pad from the new icon; it then opens without the browser bar. Android can do the same for an app-like icon.
- The TV keeps the same room code across reloads (it is saved in the TV's browser), so phones and home-screen icons keep working. If that code is busy, for example because the game is open in two tabs, the TV makes a new one and you scan again.
- The music still starts with the first button press, from the phone, a key or a gamepad.
- Tap **⚙** at the top right of the phone controller to change its buttons (the same options as the app's on-screen controls, see "Android app"). Each phone remembers its own layout.

## Fighters

| Fighter | Attack | Style |
|---|---|---|
| Axe Chicken | TIMBERRR!: one heavy axe chop (14) | slow, hits hardest up close, long knockback |
| Boxing Panda | BAMBOO 1-2-3: three punches (4+4+6) | fastest attacks, shortest reach |
| Rocket Fox | ROCK-ET LAUNCHER: fast rock (7) | fastest runner, quick weak shots |
| Bazooka Hamster | CHEEK ROCKET: big rocket (15) with recoil | slowest, slow reload |
| Sir Raccoon | TRASH SLASH: two slashes (6+8) | all-rounder, good reach |
| Shield Frog | FRISBEE OF JUSTICE: boomerang shield (7, can hit twice) | best jumper |
| Paper Cat | HOMEWORK AIRLINES: slow wavy plane (9) | hard to dodge |

Best of 3 rounds, 60 seconds per round.

**Balance:** the close-range fighters (chicken, panda, raccoon) do about 15-18 damage per second when they connect; the shooters do about 9-13, because they can hit from safety. Changes: panda 5+6+8 → 4+4+6 with a longer recovery; raccoon's first slash 8 → 6; chicken a bit faster (walk 380 → 400, quicker swing, 14 damage); fox's reload a bit slower; hamster's rocket 16 → 15 but it reloads faster and walks/jumps a little better; cat a bit slower to reload. A blocked boomerang shield is now also blocked on its way back (it used to hit the blocker from behind).

## Android app

- The APK holds the whole game (art, music, code), so it plays with no internet. It opens full screen in landscape and keeps the screen on.
- Phones and tablets show on-screen controls for player 1: D-pad on the left, X (hit / nitro), A (jump / gas) and B (block / brake) on the right, BACK and PAUSE at the top. You can slide your thumb around the D-pad. The same controls appear when the game is opened in a phone browser.
- Tap **⚙** (next to PAUSE) to change the on-screen controls. The layout is saved on that phone. **Reset** puts everything back.
  - Drag a button to move it; tap it and use **Size**; **Show** sets transparency.
  - **Move with:** **D-PAD (4 buttons)** or **STICK (360°)**. With the stick, put your thumb on it and push in any direction (8 directions; the knob follows your thumb).
  - D-pad: every arrow is its own button, so each can be dragged and sized separately. Dragging the middle of the D-pad moves all four. **Arrow spacing** pushes the arrows apart.
  - **Up also jumps:** turn off if you jump by accident when pushing up. **Vibrate:** a short buzz on each press.
- A Bluetooth controller works too.
- Player 2 can join from another phone with the QR code, but only when both phones have internet; the QR opens the controller page on GitHub Pages, so Pages has to be turned on.
- Every push to `main` (or `main-yqef2t`) rebuilds the APK with GitHub Actions (`.github/workflows/android.yml`) and replaces the file on the Releases page. A new APK installs over the old one.
- `tools/android/debug.keystore` is the fixed signing key that lets new builds install over old ones. It's a debug key (password `android`), fine for family sideloading, not for the Play Store.
- To build it yourself: Node 24, JDK 21 and the Android SDK, then `npm ci`, `npm run android:setup`, `cd android && ./gradlew assembleDebug`.

## Project layout

- `index.html`, `js/game.js`: the game and the fight. `js/specials.js`: the special moves, ULT meter and their effects. `js/library.js`: Derpedia (bios), the fight's Move List (live demos) and the Jukebox. `js/race.js`: the kart race. `js/pad-layout.js`: the on-screen controls editor (shared by the app and the phone controller). `js/online.js`: online VS (connection, lobby, rollback). `js/touch.js`: on-screen touch controls. `js/vendor/`: PeerJS and the QR code library, kept locally so the game loads offline.
- `package.json`, `capacitor.config.json`, `tools/build-www.js`, `tools/android-setup.sh`, `tools/android/`: the Android app wrapper.
- `assets/bg/`: title screen (`title.jpg`), select screen and arena backgrounds. `assets/audio/`: the songs. `assets/video/opening.mp4`: the opening movie (720p).
- `assets/src/`: the original sprite sheets and character art.
- `assets/sprites/`: transparent frame atlases, portraits and projectiles made from `assets/src` by `tools/slicer.html` (run it with the dev server and press "Slice and save" after you replace a sprite sheet). The special-move sheets (`assets/src/<fighter>_moves.webp` and `<fighter>_fx.webp`) are cut by `python3 tools/slice_moves.py` into `assets/sprites/<fighter>_moves.png`, `<fighter>_fx.png` and `moves.js`; when the frog's or cat's sheets are added, run it again and add their moves to `js/specials.js`. The kart sheets (`assets/src/kart_*.webp`) are cut by `tools/kart_slicer.html` into `assets/sprites/kart_*.png` and `karts.js`.
