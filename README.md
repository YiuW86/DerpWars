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

On the menu, first pick the mini game (Derp Fight or Derp Kart), then its mode (up / down to choose, A or attack to confirm, B to go back).

Derp Fight:

- **Practice:** fight a training dummy that stands still. No timer and no KO; its health refills a moment after you stop hitting it.
- **VS PC:** one player against the computer, best of 3. The CPU picks a random fighter after you lock in.
- **Player vs Player:** two players, best of 3. Player 2 joins by pressing any button or scanning the 2P phone code.

- **Online VS:** two phones (or computers), each showing the fight on its own screen. See "Online VS" below.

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

`assets/audio/select_theme.mp3` plays on the menu and select screens, `assets/audio/battle_theme.mp3` during fights and races.

## Phones as gamepads

The character select screen shows a QR code for each player. Scan it with a phone and the phone becomes that player's controller (D-pad, HIT, JUMP, BACK, START). Turn the phone sideways. Once a phone is connected, the QR code changes to "PHONE CONNECTED". Scanning the P2 code also lets a second player join instead of the CPU.

- The QR codes only appear when the game is opened from a web address (GitHub Pages or a local server), not when `index.html` is opened as a file.
- The phone and the TV can be on any network. They connect through the free PeerJS service, so both need internet access.
- The pad opens with a "TAP TO PLAY" screen; that tap switches the phone to full screen (no browser bar). If the phone leaves full screen, the screen comes back so the next tap restores it.
- iPhone Safari can't make web pages full screen. Instead tap Share → "Add to Home Screen" and open the pad from the new icon; it then opens without the browser bar. Android can do the same for an app-like icon.
- The TV keeps the same room code across reloads (it is saved in the TV's browser), so phones and home-screen icons keep working. If that code is busy, for example because the game is open in two tabs, the TV makes a new one and you scan again.
- The music still starts with the first button press, from the phone, a key or a gamepad.
- Tap **⚙** at the top right of the phone controller to move, resize or fade its buttons. Each phone remembers its own layout.

## Fighters

| Fighter | Attack |
|---|---|
| Axe Chicken | slow, heavy axe chop |
| Boxing Panda | jab, cross, kick combo |
| Rocket Fox | fast slingshot rocks |
| Bazooka Hamster | slow firework rocket with recoil |
| Sir Raccoon | sword slash and thrust |
| Shield Frog | boomerang shield that hits going out and coming back |
| Paper Cat | wobbly paper airplane |

Best of 3 rounds, 60 seconds per round.

## Android app

- The APK holds the whole game (art, music, code), so it plays with no internet. It opens full screen in landscape and keeps the screen on.
- Phones and tablets show on-screen controls for player 1: D-pad on the left, X (hit / nitro), A (jump / gas) and B (block / brake) on the right, BACK and PAUSE at the top. You can slide your thumb around the D-pad. The same controls appear when the game is opened in a phone browser.
- Tap **⚙** (next to PAUSE) to move, resize or fade the on-screen buttons: drag a button to move it, tap it and use **Size**, use **Show** for transparency. **Reset** puts everything back. The layout is saved on that phone.
- A Bluetooth controller works too.
- Player 2 can join from another phone with the QR code, but only when both phones have internet; the QR opens the controller page on GitHub Pages, so Pages has to be turned on.
- Every push to `main` (or `main-yqef2t`) rebuilds the APK with GitHub Actions (`.github/workflows/android.yml`) and replaces the file on the Releases page. A new APK installs over the old one.
- `tools/android/debug.keystore` is the fixed signing key that lets new builds install over old ones. It's a debug key (password `android`), fine for family sideloading, not for the Play Store.
- To build it yourself: Node 24, JDK 21 and the Android SDK, then `npm ci`, `npm run android:setup`, `cd android && ./gradlew assembleDebug`.

## Project layout

- `index.html`, `js/game.js`: the game and the fight. `js/race.js`: the kart race. `js/online.js`: online VS (connection, lobby, rollback). `js/touch.js`: on-screen touch controls. `js/vendor/`: PeerJS and the QR code library, kept locally so the game loads offline.
- `package.json`, `capacitor.config.json`, `tools/build-www.js`, `tools/android-setup.sh`, `tools/android/`: the Android app wrapper.
- `assets/bg/`: title screen (`title.jpg`), select screen and arena backgrounds. `assets/audio/`: select-screen music. `assets/video/opening.mp4`: the opening movie (720p).
- `assets/src/`: the original sprite sheets and character art.
- `assets/sprites/`: transparent frame atlases, portraits and projectiles made from `assets/src` by `tools/slicer.html` (run it with the dev server and press "Slice and save" after you replace a sprite sheet). The kart sheets (`assets/src/kart_*.webp`) are cut by `tools/kart_slicer.html` into `assets/sprites/kart_*.png` and `karts.js`.
