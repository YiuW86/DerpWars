# DerpWars

A 2-player couch brawler with derpy animals, made for the big screen. It runs in any browser, with no install and no build step.

## Play

- **On GitHub Pages:** push this folder to the `DerpWars` repo, then open **Settings → Pages → Deploy from branch → main / root**. The game will be at `https://<your-username>.github.io/DerpWars/`. Open that link in the TV's browser, or cast a browser tab to the TV.
- **Locally:** double-click `index.html`, or for development run `powershell -ExecutionPolicy Bypass -File tools\server.ps1` and open http://localhost:8765/.

Press **P** for fullscreen. Browsers only allow music after the first key press or click, so the game starts with "press any button".

## Controls

| | Player 1 | Player 2 |
|---|---|---|
| Gamepad | 1st connected controller | 2nd connected controller |
| Move | stick / D-pad | stick / D-pad |
| Jump | A, Y or up | A, Y or up |
| Attack | X, B or right trigger | X, B or right trigger |
| Menu confirm / back | A / B | A / B |
| Pause | Start | Start |
| Keyboard move / jump | A D / W | ← → / ↑ |
| Keyboard attack + confirm | F or Space | Enter, L or Numpad 0 |
| Keyboard back | G | Backspace or K |
| Keyboard pause | Esc | Esc |

**Playing alone:** lock in your fighter, then press attack again to fight the CPU.

## Phones as gamepads

The character select screen shows a QR code for each player. Scan it with a phone and the phone becomes that player's controller (D-pad, HIT, JUMP, BACK, START). Turn the phone sideways. Once a phone is connected, the QR code changes to "PHONE CONNECTED". Scanning the P2 code also lets a second player join instead of the CPU.

- The QR codes only appear when the game is opened from a web address (GitHub Pages or a local server), not when `index.html` is opened as a file.
- The phone and the TV can be on any network. They connect through the free PeerJS service, so both need internet access.
- A new room code is made each time the game page loads. If you reload the TV, scan again.
- The music still starts with the first button press, from the phone, a key or a gamepad.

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

## Project layout

- `index.html`, `js/game.js`: the game.
- `assets/bg/`: select screen and arena backgrounds. `assets/audio/`: select-screen music.
- `assets/src/`: the original sprite sheets and character art.
- `assets/sprites/`: transparent frame atlases, portraits and projectiles made from `assets/src` by `tools/slicer.html` (run it with the dev server and press "Slice and save" after you replace a sprite sheet).
