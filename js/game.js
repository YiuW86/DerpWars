// DerpWars — a 2-player couch brawler with derpy animals.
// Runs in any browser (TV, laptop). Gamepads and keyboard. No build step.
'use strict';

// ---------------------------------------------------------------------------
// Setup
// ---------------------------------------------------------------------------
const W = 1920, H = 1080;
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const META = window.SPRITE_META;

function fitCanvas() {
  const s = Math.min(window.innerWidth / W, window.innerHeight / H);
  canvas.style.width = Math.floor(W * s) + 'px';
  canvas.style.height = Math.floor(H * s) + 'px';
}
window.addEventListener('resize', fitCanvas);
fitCanvas();

const FONT = '"Arial Black", "Trebuchet MS", Impact, sans-serif';
const P_COLORS = ['#ff4d4d', '#38b6ff'];

// Characters. refFacing = which way the reference portrait looks ('L' or 'R').
// size = drawing scale so every fighter's head top (not ears, combs or weapons) is at the same height.
// Sprite sheets all face left. Attack frame times are in seconds for the 6 attack frames.
// hits: attack frame index -> melee hit. shoot: attack frame index where the projectile leaves.
// Balance: every fighter does about the same damage per second against a target in reach. Close-range
// fighters (panda, raccoon, chicken) hit harder than the shooters, who are safer but deal less.
// Each keeps its trait: chicken = slow, heavy hits; panda = fast combos, short reach; fox = fastest runner,
// quick weak shots; hamster = slowest, huge rockets; raccoon = all-rounder; frog = best jumper, boomerang;
// cat = slow floaty planes that are hard to dodge.
const CHARS = [
  { id: 'chicken', size: 1.04, name: 'AXE CHICKEN', refFacing: 'L', speed: 400, jump: 1250,
    atk: { times: [0.08, 0.12, 0.12, 0.07, 0.16, 0.18], cooldown: 0.2,
           hits: { 3: { dmg: 14, range: 245, kb: 700 } } } },
  { id: 'panda', size: 0.94, name: 'BOXING PANDA', refFacing: 'L', speed: 450, jump: 1300,
    atk: { times: [0.05, 0.08, 0.08, 0.08, 0.11, 0.13], cooldown: 0.24,
           hits: { 1: { dmg: 4, range: 200, kb: 250 }, 3: { dmg: 4, range: 210, kb: 330 }, 4: { dmg: 6, range: 220, kb: 620 } } } },
  { id: 'fox', size: 1.19, name: 'ROCKET FOX', refFacing: 'L', speed: 480, jump: 1400,
    atk: { times: [0.05, 0.08, 0.1, 0.06, 0.1, 0.1], cooldown: 0.27, shoot: { 3: 'rock' } } },
  { id: 'hamster', size: 0.98, name: 'BAZOOKA HAMSTER', refFacing: 'L', speed: 350, jump: 1200,
    atk: { times: [0.08, 0.14, 0.06, 0.12, 0.18, 0.14], cooldown: 0.4, shoot: { 2: 'rocket' } } },
  { id: 'raccoon', size: 1.19, name: 'SIR RACCOON', refFacing: 'R', speed: 440, jump: 1300,
    atk: { times: [0.05, 0.1, 0.09, 0.1, 0.1, 0.14], cooldown: 0.22,
           hits: { 2: { dmg: 6, range: 230, kb: 380 }, 4: { dmg: 8, range: 250, kb: 540 } } } },
  { id: 'frog', size: 0.94, name: 'SHIELD FROG', refFacing: 'L', speed: 420, jump: 1500,
    atk: { times: [0.06, 0.1, 0.08, 0.1, 0.1, 0.14], cooldown: 0.2, shoot: { 2: 'shield' }, holdFrame: 3 } },
  { id: 'cat', size: 1.0, name: 'PAPER CAT', refFacing: 'L', speed: 430, jump: 1350,
    atk: { times: [0.06, 0.09, 0.09, 0.07, 0.1, 0.14], cooldown: 0.22, shoot: { 3: 'plane' } } },
];
const CHAR_BY_ID = Object.fromEntries(CHARS.map(c => [c.id, c]));

const PROJ = {
  rock:   { speed: 1350, dmg: 7,  kb: 300, r: 16, y: 0.62 },
  rocket: { speed: 1000, dmg: 15, kb: 800, r: 22, y: 0.55 },
  plane:  { speed: 780,  dmg: 9,  kb: 280, r: 30, y: 0.8 },
  shield: { speed: 1100, dmg: 7, kb: 450, r: 45, y: 0.55, range: 760 }, // can hit going out and coming back
};

const MAPS = [
  { id: 'supermarket', name: 'SUPERMARKET SMACKDOWN' },
  { id: 'school', name: 'SCHOOLYARD SCUFFLE' },
  { id: 'livingroom', name: 'LIVING ROOM RUMBLE' },
  { id: 'park', name: 'PARK PANDEMONIUM' },
  { id: 'funfair', name: 'FUNFAIR FRENZY' },
  { id: 'space', name: 'SPACE STATION SLAPDOWN' },
];
// Songs. 'select' plays in the menus, the fight plays the one picked on the arena screen.
const SONGS = [
  { id: 'derpwars', name: 'DERP WARS', file: 'derp_wars.mp3', desc: 'The official anthem. Hum it while you lose.' },
  { id: 'battle', name: "DUCK'S ROCKET PUNCH", file: 'battle_theme.mp3', desc: 'No duck was harmed. A rocket was.' },
  { id: 'select', name: 'THE GRANDIOSE BRAWLER', file: 'select_theme.mp3', desc: 'Very grand. Very brawly. Plays in the menus.' },
];
const FIGHT_SONGS = [...SONGS.map(s => s.id), 'random'];
const songName = id => id === 'random' ? 'RANDOM' : SONGS.find(s => s.id === id).name;
// Computer opponent strength (VS PC).
const DIFFICULTY = [
  { id: 'easy', name: 'EASY', desc: 'Sleepy. Forgets to block. Wanders off.', atk: 0.35, block: 0, dodge: 1.2, nap: 0.9, color: '#7dff6a' },
  { id: 'normal', name: 'NORMAL', desc: 'A fair fight. Blocks now and then.', atk: 1, block: 3, dodge: 6, nap: 0, color: '#ffe066' },
  { id: 'hard', name: 'HARD', desc: 'Blocks, dodges, and smashes on the run.', atk: 1.6, block: 6, dodge: 10, nap: 0, color: '#ff8a1f' },
  { id: 'derp', name: 'DERP LORD', desc: 'Has read the move list. Twice.', atk: 2.4, block: 10, dodge: 16, nap: 0, color: '#ff4d6a' },
];

// Positions on the character select background (measured on the 1344x756 picture, scaled to 1920x1080).
const SEL_SCALE = W / 1344;
const CARD_X = [88, 228, 385, 538, 683, 820, 958, 1128];
const CARD_W = 128, CARD_Y = 522, CARD_H = 160;
const PLATFORM = [{ x: 290, y: 470 }, { x: 1058, y: 470 }];

// ---------------------------------------------------------------------------
// Assets
// ---------------------------------------------------------------------------
const IMG = {};
function loadImage(key, src) {
  return new Promise(resolve => {
    const i = new Image();
    i.onload = () => { IMG[key] = i; resolve(); };
    i.onerror = () => { console.warn('missing image', src); resolve(); };
    i.src = src;
  });
}
const TRACKS = Object.fromEntries(SONGS.map(s => [s.id, new Audio('assets/audio/' + s.file)]));
Object.values(TRACKS).forEach(a => { a.loop = true; a.preload = 'auto'; });
let music = TRACKS.select;
music.volume = 0.7;
// Switch to another song (starts it from the top) or just change the volume of the current one.
function playMusic(name, volume) {
  if (music !== TRACKS[name]) { music.pause(); music = TRACKS[name]; music.currentTime = 0; }
  music.volume = volume; wantMusic = true;
  if (anyInputSeen && music.paused) music.play().catch(() => {});
}

// Seeded random numbers for everything the fight rules use (mulberry32). Online, both phones start with the
// same seed, so they compute exactly the same fight. Pure visuals (screen shake, rocket flame) still use Math.random.
const rng = {
  s: 1,
  next() {
    this.s = (this.s + 0x6D2B79F5) | 0;
    let t = this.s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  },
};
const rand = () => rng.next();

// Short synthesized sound effects (no files needed).
let actx = null;
let sfxMuted = false; // set while online play replays frames after a correction, so sounds don't repeat
function sfx(kind) {
  if (!actx || sfxMuted) return;
  const t = actx.currentTime;
  if (kind === 'block') {
    // A low, muffled thud, like a punch landing on a guard: a deep falling tone plus a short dull noise burst.
    const o1 = actx.createOscillator(), g1 = actx.createGain();
    o1.type = 'sine'; o1.frequency.setValueAtTime(130, t); o1.frequency.exponentialRampToValueAtTime(48, t + 0.16);
    g1.gain.setValueAtTime(0.45, t); g1.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
    o1.connect(g1); g1.connect(actx.destination); o1.start(t); o1.stop(t + 0.2);
    const len = Math.floor(actx.sampleRate * 0.08), buf = actx.createBuffer(1, len, actx.sampleRate), ch = buf.getChannelData(0);
    for (let i = 0; i < len; i++) ch[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const n = actx.createBufferSource(), lp = actx.createBiquadFilter(), g2 = actx.createGain();
    n.buffer = buf; lp.type = 'lowpass'; lp.frequency.value = 420; g2.gain.value = 0.5;
    n.connect(lp); lp.connect(g2); g2.connect(actx.destination); n.start(t);
    return;
  }
  const o = actx.createOscillator(), g = actx.createGain();
  o.connect(g); g.connect(actx.destination);
  const set = (type, f0, f1, dur, vol) => {
    o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.start(t); o.stop(t + dur);
  };
  switch (kind) {
    case 'move': set('square', 660, 880, 0.06, 0.05); break;
    case 'lock': set('square', 440, 1320, 0.18, 0.08); break;
    case 'back': set('square', 500, 200, 0.12, 0.06); break;
    case 'jump': set('sine', 300, 700, 0.15, 0.12); break;
    case 'swing': set('triangle', 900, 200, 0.12, 0.08); break;
    case 'shoot': set('sawtooth', 500, 120, 0.15, 0.07); break;
    case 'hit': set('square', 220, 50, 0.18, 0.18); break;
    case 'boom': set('sawtooth', 160, 30, 0.45, 0.22); break;
    case 'ko': set('sawtooth', 600, 40, 0.9, 0.2); break;
  }
}

// ---------------------------------------------------------------------------
// Input: keyboard + gamepads, two players
// ---------------------------------------------------------------------------
const KEYS = [
  { left: ['KeyA'], right: ['KeyD'], up: ['KeyW'], down: ['KeyS'], jump: ['KeyW'],
    attack: ['KeyF', 'Space'], confirm: ['KeyF', 'Space'], back: ['KeyG'], block: ['KeyG', 'KeyS'], start: ['Escape'] },
  { left: ['ArrowLeft'], right: ['ArrowRight'], up: ['ArrowUp'], down: ['ArrowDown'], jump: ['ArrowUp'],
    attack: ['Enter', 'NumpadEnter', 'Numpad0', 'KeyL', 'Slash'], confirm: ['Enter', 'NumpadEnter', 'Numpad0', 'KeyL', 'Slash'],
    back: ['Backspace', 'KeyK', 'Period'], block: ['Backspace', 'KeyK', 'Period', 'ArrowDown'], start: ['Escape'] },
];
// Standard gamepad layout: 0=A 1=B 2=X 3=Y 4/5=bumpers 6/7=triggers 9=Start 12-15=D-pad
const PAD = { confirm: [0, 9], back: [1, 8], jump: [0, 3], attack: [2, 5, 7], block: [1, 4, 6, 13], start: [9],
              up: [12], down: [13], left: [14], right: [15] };
const ACTIONS = ['left', 'right', 'up', 'down', 'jump', 'attack', 'block', 'confirm', 'back', 'start'];
const keysDown = new Set();
let anyInputSeen = false;

const keysTapped = new Set(); // keys pressed since the last poll, so very quick taps still count
window.addEventListener('keydown', e => {
  keysDown.add(e.code); if (!e.repeat) keysTapped.add(e.code);
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'Backspace'].includes(e.code)) e.preventDefault();
  if (e.code === 'KeyP') toggleFullscreen();
  unlockAudio();
});
window.addEventListener('keyup', e => keysDown.delete(e.code));
let screenTaps = 0; // taps anywhere on the screen, so the title screen starts on a tap too
window.addEventListener('pointerdown', () => { screenTaps++; unlockAudio(); });
window.addEventListener('blur', () => keysDown.clear());

function toggleFullscreen() {
  if (!document.fullscreenElement) document.documentElement.requestFullscreen?.().catch(() => {});
  else document.exitFullscreen?.();
}

function unlockAudio() {
  anyInputSeen = true;
  if (!actx) { try { actx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) {} }
  if (actx && actx.state === 'suspended') actx.resume();
  if (music.paused && wantMusic) music.play().catch(() => {});
}
let wantMusic = true;

// ---------------------------------------------------------------------------
// Phone controllers: the TV hosts a PeerJS room; each phone opens pad.html from a QR code
// and streams its button states here.
// ---------------------------------------------------------------------------
// state = buttons held now; counts = presses per action (from the phone); seen = presses already used.
const phone = [0, 1].map(() => ({ state: {}, counts: {}, seen: null, conn: null, last: 0 }));
const qrCanvas = [null, null];
let phoneNet = 'off', phoneRoom = null;

// The phones show button labels for the current game ('fight' or 'race'); the TV tells them which.
let phoneLayout = 'fight';
function setPhoneLayout(layout) {
  phoneLayout = layout;
  if (window.touchPad) window.touchPad.setLayout(layout);
  for (const ph of phone) if (ph.conn && ph.conn.open) { try { ph.conn.send({ layout }); } catch (e) {} }
}
// Inside the Android app the game runs from https://localhost, which a phone can't open,
// so the QR codes point at the copy of the controller page on GitHub Pages instead.
const IN_APP = !!window.Capacitor;
const PAD_BASE = IN_APP ? 'https://yiuw86.github.io/DerpWars/' : location.href;
let roomRetries = 0;
function startPhoneHost(fresh = false) {
  if (typeof Peer === 'undefined' || typeof qrcode === 'undefined' || location.protocol === 'file:') { phoneNet = 'unavailable'; return; }
  // Keep the same room code across reloads, so phones (and home-screen pad icons) keep working.
  let saved = null;
  try { saved = !fresh && localStorage.getItem('derpwars-room'); } catch (e) {}
  const room = phoneRoom = saved || 'derpwars-' + Math.random().toString(36).slice(2, 8);
  try { localStorage.setItem('derpwars-room', room); } catch (e) {}
  const peer = new Peer(room);
  phoneNet = 'starting';
  peer.on('open', () => { phoneNet = 'ready'; makeQrCodes(room); });
  peer.on('connection', conn => {
    conn.on('open', () => { try { conn.send({ layout: phoneLayout }); } catch (e) {} });
    conn.on('data', d => {
      if (!d || typeof d.p !== 'number' || !d.s) return;
      const p = d.p === 1 ? 1 : 0;
      if (phone[p].conn !== conn) { phone[p].conn = conn; phone[p].seen = null; } // a newer phone for the same player takes over
      phone[p].state = d.s; phone[p].counts = d.c || {}; phone[p].last = performance.now();
      if (!phone[p].seen) phone[p].seen = { ...phone[p].counts }; // don't replay presses from before connecting
      conn._player = p;
    });
    conn.on('close', () => { const p = conn._player; if (p !== undefined && phone[p].conn === conn) { phone[p].conn = null; phone[p].state = {}; } });
  });
  peer.on('disconnected', () => { try { peer.reconnect(); } catch (e) {} });
  peer.on('error', e => {
    console.warn('phone controllers:', e.type || e);
    // The saved code is still in use (e.g. the game is open in another tab): make a new one.
    // Right after a reload the old page can still hold it for a few seconds, so retry a few times first.
    if (e.type === 'unavailable-id' && !fresh) {
      peer.destroy();
      if (++roomRetries <= 4) setTimeout(() => startPhoneHost(false), 3000);
      else startPhoneHost(true);
      return;
    }
    if (e.type === 'unavailable-id' || e.type === 'network' || e.type === 'server-error') phoneNet = 'error';
  });
}

function makeQrCodes(room) {
  for (let p = 0; p < 2; p++) {
    const url = new URL(`pad.html?room=${room}&p=${p + 1}`, PAD_BASE).href;
    const qr = qrcode(0, 'M'); qr.addData(url); qr.make();
    const n = qr.getModuleCount(), cell = 8, pad = 3;
    const c = document.createElement('canvas'); c.width = c.height = (n + pad * 2) * cell;
    const g = c.getContext('2d');
    g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.fillStyle = '#000';
    for (let r = 0; r < n; r++) for (let k = 0; k < n; k++) if (qr.isDark(r, k)) g.fillRect((k + pad) * cell, (r + pad) * cell, cell, cell);
    qrCanvas[p] = c;
  }
}
const phoneConnected = p => !!phone[p].conn && performance.now() - phone[p].last < 3000;

// QR panel (or "connected" badge) for one player, centred at x, top at y. size = width of the QR code.
function drawPhonePanel(p, x, y, size = 190) {
  // On a phone (the app or a phone browser) player 1 already has on-screen controls: no 1P code.
  if (p === 0 && window.touchPad && window.touchPad.enabled) return;
  const k = size / 190;
  if (phoneConnected(p)) {
    ctx.fillStyle = 'rgba(20,10,40,0.8)'; roundRect(x - 110 * k, y, 220 * k, 90 * k, 18 * k); ctx.fill();
    text('PHONE', x, y + 28 * k, 30 * k, P_COLORS[p]); text('CONNECTED', x, y + 64 * k, 26 * k, '#7dff6a');
    return;
  }
  if (!qrCanvas[p]) return;
  ctx.fillStyle = 'rgba(20,10,40,0.85)'; roundRect(x - size / 2 - 12 * k, y - 12 * k, size + 24 * k, size + 92 * k, 18 * k); ctx.fill();
  ctx.imageSmoothingEnabled = false; ctx.drawImage(qrCanvas[p], x - size / 2, y, size, size); ctx.imageSmoothingEnabled = true;
  text('SCAN TO PLAY', x, y + size + 24 * k, 24 * k, '#fff'); text((p + 1) + 'P PHONE', x, y + size + 56 * k, 26 * k, P_COLORS[p]);
}

const input = [0, 1].map(() => ({ cur: {}, prev: {}, cpu: null }));
function pollInput() {
  const pads = [...(navigator.getGamepads ? navigator.getGamepads() : [])].filter(p => p && p.connected);
  for (let p = 0; p < 2; p++) {
    const st = input[p];
    st.prev = st.cur;
    const cur = {};
    for (const a of ACTIONS) cur[a] = KEYS[p][a].some(k => keysDown.has(k) || keysTapped.has(k));
    const pad = pads[p];
    if (pad) {
      const b = i => pad.buttons[i] && pad.buttons[i].pressed;
      for (const a of ACTIONS) if (PAD[a].some(b)) cur[a] = true;
      const ax = pad.axes[0] || 0, ay = pad.axes[1] || 0;
      if (ax < -0.5) cur.left = true;
      if (ax > 0.5) cur.right = true;
      if (ay < -0.6) cur.up = true;
      if (ay > 0.5) cur.down = true;
      if (cur.up) cur.jump = true; // pushing up also jumps
      if (ACTIONS.some(a => cur[a])) unlockAudio();
    }
    if (phoneConnected(p)) {
      const ph = phone[p];
      let any = false;
      for (const a of ACTIONS) {
        const tapped = (ph.counts[a] || 0) > (ph.seen[a] || 0);
        if (ph.state[a] || tapped) { cur[a] = true; any = true; }
        ph.seen[a] = ph.counts[a] || 0;
      }
      if (any) unlockAudio();
    }
    if (p === 0 && window.touchPad) {
      const t = window.touchPad.read();
      if (t) { for (const a of ACTIONS) if (t[a]) cur[a] = true; unlockAudio(); }
    }
    if (st.cpu) Object.assign(cur, st.cpu);
    st.cur = cur;
  }
  keysTapped.clear();
}
const held = (p, a) => !!input[p].cur[a];
const pressed = (p, a) => !!input[p].cur[a] && !input[p].prev[a];
const anyPressed = a => pressed(0, a) || pressed(1, a);

// ---------------------------------------------------------------------------
// Drawing helpers
// ---------------------------------------------------------------------------
let fontWeight = ''; // 'bold ' while drawing the title screen
function text(str, x, y, size, color = '#fff', align = 'center', stroke = '#1a0f2e', sw = 0) {
  ctx.font = `${fontWeight}${size}px ${FONT}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.lineWidth = sw || Math.max(4, size * 0.14);
  ctx.strokeStyle = stroke;
  ctx.strokeText(str, x, y);
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}
function roundRect(x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
function drawCover(img, alpha = 1) {
  if (!img) return;
  const s = Math.max(W / img.width, H / img.height);
  ctx.globalAlpha = alpha;
  ctx.drawImage(img, (W - img.width * s) / 2, (H - img.height * s) / 2, img.width * s, img.height * s);
  ctx.globalAlpha = 1;
}
// Draw a portrait so its feet stand at (x, y), height h, facing 'L' or 'R'.
function drawPortrait(id, x, y, h, facing, alpha = 1) {
  const img = IMG[id + '_portrait']; if (!img) return;
  const s = h / img.height, w = img.width * s;
  const flip = facing !== CHAR_BY_ID[id].refFacing;
  ctx.save(); ctx.globalAlpha = alpha; ctx.translate(x, y);
  if (flip) ctx.scale(-1, 1);
  ctx.drawImage(img, -w / 2, -h, w, h);
  ctx.restore();
}
// Draw one sprite-sheet frame. Sheets face left; facing 1 = right (flipped).
// squash > 0 stretches up and thins a little (breathing in), < 0 the opposite; the feet stay put.
function drawFrame(id, index, x, y, height, facing, flash = 0, alpha = 1, squash = 0) {
  const m = META.chars[id]; const f = m.frames[index]; const img = IMG[id];
  if (!f || !img) return;
  const [sx, sy, w, h, ax, ay] = f;
  const s = height * (CHAR_BY_ID[id].size || 1) / m.bodyH, kx = s * (1 - squash / 2), ky = s * (1 + squash);
  ctx.save(); ctx.globalAlpha = alpha; ctx.translate(x, y);
  if (facing > 0) ctx.scale(-1, 1);
  ctx.drawImage(img, sx, sy, w, h, -ax * kx, -ay * ky, w * kx, h * ky);
  ctx.restore();
  if (flash > 0) { // white hit flash drawn as an additive copy
    ctx.save(); ctx.globalAlpha = Math.min(1, flash) * 0.6 * alpha; ctx.globalCompositeOperation = 'lighter';
    ctx.translate(x, y); if (facing > 0) ctx.scale(-1, 1);
    ctx.drawImage(img, sx, sy, w, h, -ax * kx, -ay * ky, w * kx, h * ky);
    ctx.restore();
  }
}

// ---------------------------------------------------------------------------
// Scenes
// ---------------------------------------------------------------------------
let scene = null;
function go(next) {
  if (scene && scene.leave) scene.leave();
  scene = next; scene.enter && scene.enter();
  setPhoneLayout(scene.padLayout || 'fight');
}

// Remember choices between scenes.
const game = { picks: [null, null], cpu: false, map: 0, mode: 'cpu', game: null, raceMode: 'race1', music: 'derpwars', difficulty: 1 };

// --- Character select ------------------------------------------------------
const SelectScene = {
  enter() {
    this.cursor = [0, 6];
    this.locked = [false, false];
    // In VS PC and practice the right side is the computer: a CPU or a training dummy.
    this.cpu = game.mode !== 'pvp';
    this.joined = [true, this.cpu];   // in player vs player, player 2 joins by pressing a button
    this.t = 0; this.doneT = 0;
    this.randomShow = [0, 0];
    this.step = 'me';
    playMusic('select', 0.7);
    input[1].cpu = null;
  },
  pickFor(p) { return this.cursor[p] === 7 ? CHARS[this.randomShow[p]].id : CHARS[this.cursor[p]].id; },
  update(dt) {
    this.t += dt;
    for (let p = 0; p < 2; p++) if (this.cursor[p] === 7 && !this.locked[p]) this.randomShow[p] = Math.floor(this.t * 12 + p * 3) % CHARS.length;
    if (this.cpu) { this.updateVsComputer(); return; }
    for (let p = 0; p < 2; p++) {
      if (p === 1 && !this.joined[1]) {
        if (ACTIONS.some(a => pressed(1, a)) || phoneConnected(1)) { this.joined[1] = true; this.locked[1] = false; sfx('lock'); }
        continue;
      }
      if (!this.locked[p]) {
        if (this.moveCursor(p, p)) return;
      } else if (pressed(p, 'back')) {
        this.locked[p] = false; sfx('back');
      }
    }
    if (this.locked[0] && this.locked[1]) {
      this.doneT += dt;
      if (this.doneT > 0.9) this.finish();
    } else this.doneT = 0;
  },
  // Player `p` moves the cursor of side `side` (in VS PC player 1 also picks the computer's fighter).
  // Returns true when the scene was left.
  moveCursor(p, side) {
    if (pressed(p, 'left')) { this.cursor[side] = (this.cursor[side] + 7) % 8; sfx('move'); }
    if (pressed(p, 'right')) { this.cursor[side] = (this.cursor[side] + 1) % 8; sfx('move'); }
    if (pressed(p, 'confirm') && this.t > 0.2) {
      if (this.cursor[side] === 7) this.randomShow[side] = Math.floor(Math.random() * CHARS.length);
      this.locked[side] = true; sfx('lock');
    } else if (pressed(p, 'back') && side === 0) { sfx('back'); go(MenuScene); return true; }
    return false;
  },
  // VS PC / practice: 1) pick your fighter, 2) pick the computer's fighter, 3) (VS PC) pick the difficulty.
  updateVsComputer() {
    const back = pressed(0, 'back');
    if (this.step === 'me') {
      if (this.moveCursor(0, 0)) return;
      if (this.locked[0]) { this.step = 'opp'; this.t = 0; }
    } else if (this.step === 'opp') {
      if (back) { this.locked[0] = false; this.step = 'me'; sfx('back'); return; }
      this.moveCursor(0, 1);
      if (this.locked[1]) { this.step = game.mode === 'cpu' ? 'diff' : 'done'; this.t = 0; }
    } else if (this.step === 'diff') {
      const n = DIFFICULTY.length;
      if (pressed(0, 'left')) { game.difficulty = (game.difficulty + n - 1) % n; sfx('move'); }
      if (pressed(0, 'right')) { game.difficulty = (game.difficulty + 1) % n; sfx('move'); }
      if (back) { this.locked[1] = false; this.step = 'opp'; sfx('back'); return; }
      if (pressed(0, 'confirm') && this.t > 0.2) { sfx('lock'); this.step = 'done'; this.doneT = 0; }
    } else if (this.step === 'done') {
      if (back) { this.step = game.mode === 'cpu' ? 'diff' : 'opp'; if (this.step === 'opp') this.locked[1] = false; sfx('back'); return; }
      if ((this.doneT += STEP) > 0.6) this.finish();
    }
  },
  finish() {
    game.picks = [this.pickFor(0), this.pickFor(1)];
    game.cpu = game.mode === 'cpu';
    go(MapScene);
  },
  draw() {
    drawCover(IMG.select);
    const S = SEL_SCALE;
    // Portraits inside the cards.
    for (let i = 0; i < 8; i++) {
      const x = CARD_X[i] * S, y = CARD_Y * S, w = CARD_W * S, h = CARD_H * S;
      if (i < 7) {
        ctx.save(); roundRect(x + 6, y + 6, w - 12, h - 12, 14); ctx.clip();
        drawPortrait(CHARS[i].id, x + w / 2, y + h - 2, h * 0.95, 'R');
        ctx.restore();
      }
    }
    // Player cursors.
    for (let p = 0; p < 2; p++) {
      if (p === 1 && !this.joined[1]) continue;
      if (p === 1 && this.cpu && this.step === 'me') continue;
      const i = this.cursor[p];
      const x = CARD_X[i] * S, y = CARD_Y * S, w = CARD_W * S, h = CARD_H * S;
      const pulse = this.locked[p] ? 1 : 0.6 + 0.4 * Math.sin(this.t * 8);
      ctx.save();
      ctx.lineWidth = 10; ctx.strokeStyle = P_COLORS[p]; ctx.globalAlpha = pulse;
      ctx.shadowColor = P_COLORS[p]; ctx.shadowBlur = 25;
      roundRect(x - 4 + p * 8, y - 4 + p * 8, w + 8 - p * 16, h + 8 - p * 16, 16); ctx.stroke();
      ctx.restore();
      const label = p === 1 && this.cpu ? CPU_NAME() : (p + 1) + 'P';
      text(label, x + (p ? w - 34 : 34), y - 26, 40, P_COLORS[p]);
    }
    // Big characters on the platforms, facing each other.
    for (let p = 0; p < 2; p++) {
      const pl = PLATFORM[p];
      const px = pl.x * S, py = pl.y * S;
      if (p === 1 && !this.joined[1]) {
        text('PRESS ANY BUTTON', px, py - 230, 46, '#fff');
        text('TO JOIN', px, py - 175, 46, '#fff');
        text('or scan the 2P code with a phone', px, py - 100, 30, '#ffe066');
        continue;
      }
      if (p === 1 && this.cpu && this.step === 'me') {
        text(game.mode === 'practice' ? 'TRAINING DUMMY' : 'CPU', px, py - 230, 56, '#fff');
        text('you pick it next', px, py - 170, 36, '#ffe066');
        continue;
      }
      const id = this.pickFor(p);
      const bob = Math.sin(this.t * 3 + p) * 6;
      drawPortrait(id, px, py + 10 + bob, 420, p === 0 ? 'R' : 'L', this.cursor[p] === 7 && !this.locked[p] ? 0.55 : 1);
      const nm = this.cursor[p] === 7 && !this.locked[p] ? 'RANDOM' : CHAR_BY_ID[id].name;
      ctx.fillStyle = 'rgba(20,10,40,0.75)'; roundRect(px - 230, py + 8, 460, 56, 28); ctx.fill();
      text(nm, px, py + 37, 40, this.locked[p] ? '#ffe066' : '#fff');
      if (this.locked[p] && !(this.cpu && (this.step === 'diff' || this.step === 'done'))) {
        ctx.save(); ctx.translate(px, py - 190); ctx.rotate(-0.12);
        text(p === 1 && this.cpu ? CPU_NAME() + ' READY!' : 'READY!', 0, 0, 80, P_COLORS[p], 'center', '#fff', 12);
        ctx.restore();
      }
    }
    if (this.cpu) this.drawVsComputerHint();
    drawPhonePanel(0, 100, 290);
    if (game.mode === 'pvp') drawPhonePanel(1, W - 100, 290);
    text(MODES.find(m => m.id === game.mode).name + '   ·   B / BACK: MENU', 30, H - 24, 26, 'rgba(255,255,255,0.75)', 'left');
    if (!window.touchPad || !window.touchPad.enabled) text('P: FULLSCREEN', W - 20, H - 24, 22, 'rgba(255,255,255,0.6)', 'right');
  },
};

SelectScene.drawVsComputerHint = function () {
  const who = game.mode === 'practice' ? 'DUMMY' : 'CPU';
  const msg = { me: 'STEP 1 · PICK YOUR FIGHTER', opp: 'STEP 2 · PICK THE ' + who + "'S FIGHTER   (B: BACK)", diff: 'STEP 3 · HOW TOUGH?', done: '' }[this.step];
  if (msg) { ctx.fillStyle = 'rgba(20,10,40,0.8)'; roundRect(W / 2 - 560, 20, 1120, 70, 30); ctx.fill(); text(msg, W / 2, 56, 38, '#ffe066'); }
  if (game.mode !== 'cpu' || (this.step !== 'diff' && this.step !== 'done')) return;
  // Difficulty picker in the middle of the screen.
  const d = DIFFICULTY[game.difficulty], bw = 900, bh = 230, x = W / 2 - bw / 2, y = 250;
  ctx.save(); ctx.shadowColor = d.color; ctx.shadowBlur = 30;
  ctx.fillStyle = 'rgba(20,10,40,0.92)'; roundRect(x, y, bw, bh, 30); ctx.fill();
  ctx.lineWidth = 8; ctx.strokeStyle = d.color; ctx.stroke(); ctx.restore();
  text('CPU DIFFICULTY', W / 2, y + 40, 34, '#fff');
  const pulse = this.step === 'diff' ? 1 + 0.04 * Math.sin(this.t * 6) : 1;
  text(d.name, W / 2, y + 108, 80 * pulse, d.color, 'center', '#1a0f2e', 12);
  if (this.step === 'diff') { text('◀', x + 70, y + 108, 70, '#fff'); text('▶', x + bw - 70, y + 108, 70, '#fff'); }
  // Strength pips.
  for (let i = 0; i < DIFFICULTY.length; i++) {
    ctx.fillStyle = i <= game.difficulty ? d.color : 'rgba(255,255,255,0.2)';
    ctx.beginPath(); ctx.arc(W / 2 + (i - 1.5) * 44, y + 158, 13, 0, Math.PI * 2); ctx.fill();
  }
  text(this.step === 'diff' ? d.desc + '   ·   A: OK' : 'READY!', W / 2, y + 200, 28, '#c8b8ff');
};

// --- Main menu: pick a mode ---------------------------------------------------
const MODES = [
  { id: 'practice', name: 'PRACTICE', desc: 'Try your moves on a dummy. No timer, no KO.' },
  { id: 'cpu', name: 'VS PC', desc: 'One player against the computer. Best of 3.' },
  { id: 'pvp', name: 'PLAYER VS PLAYER', desc: 'Two players on one screen. Best of 3.' },
  { id: 'online', name: 'ONLINE VS', desc: 'Two phones, each with its own screen. Needs internet.' },
  { id: 'moves', name: 'MOVE LIST', desc: 'Every move and special, how to do it, and a live demo.' },
];
// Which side this phone plays online (0 = host / left, 1 = guest / right). Set by js/online.js.
const onlineMe = () => (window.Net ? Net.me : 0);
const CPU_NAME = () => (game.mode === 'practice' ? 'DUMMY' : 'CPU');
// The mini games. Each has its own list of modes; the kart game lives in js/race.js.
const GAMES = [
  { id: 'fight', name: 'DERP FIGHT', desc: 'Brawl it out with derpy fighters.' },
  { id: 'race', name: 'DERP KART', desc: 'Race karts, grab nitro, win the podium.' },
  { id: 'library', name: 'DERPEDIA', desc: 'Meet the fighters: their stories, likes and stats.' },
  { id: 'jukebox', name: 'JUKEBOX', desc: 'Listen to the DerpWars soundtrack.' },
];
const gameModes = id => (id === 'fight' ? MODES : RACE_MODES);
const MenuScene = {
  // Level 0 picks the mini game, level 1 its mode. Coming back from a game lands on that game's modes.
  enter() {
    this.level = game.game ? 1 : 0; this.t = 0; this.pickSel();
    playMusic('select', 0.7); input[1].cpu = null;
  },
  items() { return this.level === 0 ? GAMES : gameModes(game.game); },
  pickSel() {
    const cur = this.level === 0 ? (game.game || this.lastTop) : (game.game === 'fight' ? game.mode : game.raceMode);
    this.sel = Math.max(0, this.items().findIndex(m => m.id === cur));
  },
  update(dt) {
    this.t += dt;
    const items = this.items();
    if (anyPressed('up')) { this.sel = (this.sel + items.length - 1) % items.length; sfx('move'); }
    if (anyPressed('down')) { this.sel = (this.sel + 1) % items.length; sfx('move'); }
    // The very first button press only wakes the game up (music); it doesn't pick anything.
    const awake = this.awake; this.awake = anyInputSeen;
    if (anyPressed('confirm') && this.t > 0.25 && awake) {
      sfx('lock');
      const id = items[this.sel].id;
      if (this.level === 0 && id === 'library') { this.lastTop = id; go(LibraryScene); }
      else if (this.level === 0 && id === 'jukebox') { this.lastTop = id; go(JukeboxScene); }
      else if (this.level === 0) { game.game = id; this.level = 1; this.t = 0; this.pickSel(); }
      else if (game.game === 'fight' && id === 'moves') go(MoveListScene);
      else if (game.game === 'fight') { game.mode = id; go(game.mode === 'online' ? OnlineScene : SelectScene); }
      else { game.raceMode = items[this.sel].id; go(KartSelectScene); }
    } else if (anyPressed('back') && this.level === 1) { sfx('back'); this.level = 0; this.pickSel(); }
    else if (anyPressed('back') && this.level === 0 && this.t > 0.25) { sfx('back'); go(TitleScene); }
  },
  draw() {
    drawCover(IMG.select);
    ctx.fillStyle = 'rgba(10,5,30,0.72)'; ctx.fillRect(0, 0, W, H);
    const bob = Math.sin(this.t * 2) * 8;
    text('DERPWARS', W / 2, 190 + bob, 170, '#ffe066', 'center', '#3a1260', 22);
    const items = this.items();
    const showRace = this.level === 0 ? items[this.sel].id === 'race' : game.game === 'race';
    if (showRace && typeof drawKart === 'function') {
      // Two cheering karts on the sides.
      const ids = KART_IDS, k = Math.floor(this.t / 3);
      drawKart(ids[k % ids.length], 'front', 300, 960, 380);
      drawKart(ids[(k + 5) % ids.length], 'front', W - 300, 960, 380);
    } else {
      // Two fighters on the sides, facing each other.
      drawPortrait(CHARS[Math.floor(this.t / 3) % CHARS.length].id, 300, 980, 520, 'R');
      drawPortrait(CHARS[(Math.floor(this.t / 3) + 3) % CHARS.length].id, W - 300, 980, 520, 'L');
    }
    if (this.level === 1) text(GAMES.find(g => g.id === game.game).name, W / 2, 300, 50, '#fff', 'center', '#3a1260', 8);
    // Buttons shrink a little when there are many of them, so they all fit above the hint line.
    const n = items.length, bw = 760, bh = n <= 3 ? 120 : Math.min(120, Math.floor((540 - (n - 1) * 14) / n));
    const step = n <= 3 ? 165 : bh + 14, top = n <= 3 ? 360 : 340, x = W / 2 - bw / 2, big = bh / 120;
    items.forEach((m, i) => {
      const y = top + i * step, sel = i === this.sel;
      ctx.save();
      if (sel) { ctx.shadowColor = '#ffe066'; ctx.shadowBlur = 30; }
      ctx.fillStyle = sel ? '#ff8a1f' : 'rgba(40,20,80,0.9)'; roundRect(x, y, bw, bh, 28 * big); ctx.fill();
      ctx.lineWidth = sel ? 10 : 5; ctx.strokeStyle = sel ? '#ffe066' : '#8a6aff'; ctx.stroke();
      ctx.restore();
      text(m.name, W / 2, y + 52 * big, (sel ? 62 : 54) * big, '#fff', 'center', '#3a1260', 10 * big);
      text(m.desc, W / 2, y + 98 * big, 26 * Math.max(0.9, big), sel ? '#fff7d0' : '#c8b8ff', 'center', 'rgba(0,0,0,0.5)', 4);
    });
    text(this.level === 0 ? 'UP / DOWN: CHOOSE      A / ATTACK: OK' : 'UP / DOWN: CHOOSE      A / ATTACK: START      B: BACK', W / 2, 910, 34, '#ffe066');
    drawPhonePanel(0, 100, 290);
    drawPhonePanel(1, W - 100, 290);
    if (!anyInputSeen) {
      ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(0, H / 2 - 90, W, 180);
      text('PRESS ANY BUTTON TO START', W / 2, H / 2 + 15, 60, '#fff');
    }
    if (!window.touchPad || !window.touchPad.enabled) text('P: FULLSCREEN', W - 20, H - 24, 22, 'rgba(255,255,255,0.6)', 'right');
  },
};

// --- Title screen ----------------------------------------------------------
// Arcade style: the picture with white text that slowly fades in and out. Any button (or a tap) starts.
const TitleScene = {
  enter() { this.t = 0; this.taps = screenTaps; playMusic('select', 0.7); input[1].cpu = null; },
  update(dt) {
    this.t += dt;
    const tapped = screenTaps !== this.taps; this.taps = screenTaps;
    if (this.t > 0.4 && (tapped || ACTIONS.some(a => anyPressed(a)))) { sfx('lock'); game.game = null; go(openingSeen ? MenuScene : OpeningScene); }
  },
  draw() {
    drawCover(IMG.title);
    // Bottom band so the text reads well on the busy picture.
    const g = ctx.createLinearGradient(0, H - 190, 0, H);
    g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,0.55)');
    ctx.fillStyle = g; ctx.fillRect(0, H - 190, W, 190);
    const pulse = (speed, lo, phase = 0) => lo + (1 - lo) * (0.5 + 0.5 * Math.sin(this.t * speed + phase));
    const white = a => `rgba(255,255,255,${a})`, dark = a => `rgba(20,10,40,${a})`;
    fontWeight = 'bold ';
    const small = pulse(1.6, 0.35, 1);
    text('VER. 1.0.42 (BETA-ISH)', 26, 36, 24, white(small), 'left', dark(small * 0.8), 5);
    text('INSERT COIN OR SNACK', W - 26, 36, 24, white(small), 'right', dark(small * 0.8), 5);
    // On the TV the phones are the controllers, so their QR codes are needed right away (top left, under the version).
    // On a phone (the app) player 1 has on-screen buttons and the title stays clean.
    if (!(window.touchPad && window.touchPad.enabled)) {
      fontWeight = '';
      drawPhonePanel(0, 100, 84, 130); drawPhonePanel(1, 274, 84, 130);
      fontWeight = 'bold ';
    }
    const big = pulse(3.2, 0.12);
    text('→  PRESS ANY BUTTON TO BRAWL!', W / 2 - 34, 972, 50, white(big), 'center', dark(big * 0.9), 10);
    drawPadIcon(W / 2 + 452, 970, 46, big);
    const menu = pulse(1.6, 0.35, 2.6);
    ['[ START GAME ]', '[ VERSUS ]', '[ OPTIONS ]', '[ QUIT (DON\'T DO IT!) ]'].forEach((m, i) =>
      text(m, [530, 800, 1032, 1344][i], 1040, 30, white(menu), 'center', dark(menu * 0.8), 6));
    fontWeight = '';
  },
};
// --- Opening movie ---------------------------------------------------------
// Plays once per launch, after the title screen. Any button (or a tap) skips it.
const OPENING = document.createElement('video');
OPENING.src = 'assets/video/opening.mp4'; OPENING.preload = 'auto';
OPENING.playsInline = true; OPENING.setAttribute('playsinline', '');
let openingSeen = false;
const OpeningScene = {
  enter() {
    this.t = 0; this.taps = screenTaps; this.done = false;
    wantMusic = false; music.pause();
    const v = OPENING;
    v.onended = v.onerror = () => { this.done = true; };
    try { v.currentTime = 0; } catch (e) {}
    v.muted = false; v.volume = 1;
    // Browsers may refuse sound before the page was clicked (e.g. a TV driven only by phones): then play it muted.
    v.play().catch(() => { v.muted = true; v.play().catch(() => { this.done = true; }); });
  },
  leave() { OPENING.pause(); OPENING.onended = OPENING.onerror = null; openingSeen = true; },
  update(dt) {
    this.t += dt;
    const tapped = screenTaps !== this.taps; this.taps = screenTaps;
    if (this.t > 5 && OPENING.currentTime === 0) this.done = true; // never started (still loading or blocked)
    if (this.done || (this.t > 0.6 && (tapped || ACTIONS.some(a => anyPressed(a))))) { sfx('lock'); go(MenuScene); }
  },
  draw() {
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
    const v = OPENING;
    if (v.readyState >= 2 && v.videoWidth) {
      const s = Math.max(W / v.videoWidth, H / v.videoHeight), w = v.videoWidth * s, h = v.videoHeight * s;
      ctx.drawImage(v, (W - w) / 2, (H - h) / 2, w, h);
    }
    // Skip hint, bottom right (it also covers the corner mark of the video).
    const a = 0.8 + 0.2 * Math.sin(this.t * 3);
    ctx.fillStyle = 'rgba(20,10,40,0.85)'; roundRect(W - 410, H - 92, 386, 64, 32); ctx.fill();
    fontWeight = 'bold ';
    text('SKIP: ANY BUTTON  ▶▶', W - 217, H - 60, 28, `rgba(255,255,255,${a})`, 'center', 'rgba(20,10,40,0)', 1);
    fontWeight = '';
  },
};

// A small white gamepad icon (drawn, so it looks the same on every device).
function drawPadIcon(x, y, w, alpha) {
  const h = w * 0.62;
  ctx.save(); ctx.globalAlpha = alpha; ctx.translate(x, y);
  ctx.fillStyle = '#fff'; ctx.strokeStyle = '#140a28'; ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(-w * 0.32, -h / 2); ctx.lineTo(w * 0.32, -h / 2);
  ctx.quadraticCurveTo(w * 0.55, -h / 2, w * 0.5, h * 0.35); ctx.quadraticCurveTo(w * 0.45, h * 0.6, w * 0.25, h * 0.2);
  ctx.lineTo(-w * 0.25, h * 0.2); ctx.quadraticCurveTo(-w * 0.45, h * 0.6, -w * 0.5, h * 0.35);
  ctx.quadraticCurveTo(-w * 0.55, -h / 2, -w * 0.32, -h / 2); ctx.closePath();
  ctx.stroke(); ctx.fill();
  ctx.fillStyle = '#140a28'; const u = w * 0.07;
  ctx.fillRect(-w * 0.3 - u * 1.5, -u / 2, u * 3, u); ctx.fillRect(-w * 0.3 - u / 2, -u * 1.5, u, u * 3);
  ctx.fillStyle = '#e8343f'; ctx.beginPath(); ctx.arc(w * 0.22, -u * 0.7, u * 0.75, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#23a34a'; ctx.beginPath(); ctx.arc(w * 0.34, u * 0.5, u * 0.75, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

// --- Map select ------------------------------------------------------------
// A 3 x 2 grid of arenas, and a music row under it. Up / down moves between the rows.
const MAP_COLS = 3;
const pickSong = id => (id === 'random' ? SONGS[Math.floor(Math.random() * SONGS.length)].id : id);
const MapScene = {
  enter() { this.sel = game.map; this.row = Math.floor(this.sel / MAP_COLS); this.t = 0; this.song = FIGHT_SONGS.indexOf(game.music); if (this.song < 0) this.song = 0; },
  get onMusic() { return this.row === Math.ceil(MAPS.length / MAP_COLS); },
  // Shared by the online version: `press` tells if an action was just pressed. Returns 'fight', 'back' or nothing.
  nav(press) {
    const rows = Math.ceil(MAPS.length / MAP_COLS);
    if (press('up') && this.row > 0) { this.row--; if (!this.onMusic) this.sel = Math.min(MAPS.length - 1, this.row * MAP_COLS + this.sel % MAP_COLS); sfx('move'); }
    else if (press('down') && this.row < rows) { this.row++; if (!this.onMusic) this.sel = Math.min(MAPS.length - 1, this.row * MAP_COLS + this.sel % MAP_COLS); sfx('move'); }
    const lr = (press('left') ? -1 : 0) + (press('right') ? 1 : 0);
    if (lr && this.onMusic) {
      this.song = (this.song + FIGHT_SONGS.length + lr) % FIGHT_SONGS.length; sfx('move');
      const id = FIGHT_SONGS[this.song];
      if (id !== 'random') playMusic(id, 0.6); // a preview of the song
    } else if (lr) {
      this.sel = (this.sel + MAPS.length + lr) % MAPS.length; this.row = Math.floor(this.sel / MAP_COLS); sfx('move');
    }
    if (press('confirm') && this.t > 0.25) {
      game.map = this.sel; game.music = FIGHT_SONGS[this.song]; game.fightSong = pickSong(game.music);
      sfx('lock'); return 'fight';
    }
    if (press('back')) { sfx('back'); return 'back'; }
  },
  update(dt) {
    this.t += dt;
    const r = this.nav(anyPressed);
    if (r === 'fight') go(FightScene); else if (r === 'back') go(SelectScene);
  },
  draw() {
    drawCover(IMG[MAPS[this.sel].id]);
    ctx.fillStyle = 'rgba(10,5,30,0.6)'; ctx.fillRect(0, 0, W, H);
    text('CHOOSE YOUR ARENA', W / 2, 80, 80, '#ffe066');
    const cw = 440, ch = 248, gx = 56, gy = 96, x0 = (W - (cw * MAP_COLS + gx * (MAP_COLS - 1))) / 2, y0 = 160;
    MAPS.forEach((m, i) => {
      const x = x0 + (i % MAP_COLS) * (cw + gx), y = y0 + Math.floor(i / MAP_COLS) * (ch + gy);
      const sel = i === this.sel, active = sel && !this.onMusic;
      const grow = active ? 1.06 + Math.sin(this.t * 5) * 0.01 : 1;
      const w = cw * grow, h = ch * grow, cx = x + cw / 2, cy = y + ch / 2;
      ctx.save();
      roundRect(cx - w / 2, cy - h / 2, w, h, 22); ctx.clip();
      const img = IMG[m.id]; if (img) ctx.drawImage(img, cx - w / 2, cy - h / 2, w, h);
      if (!sel) { ctx.fillStyle = 'rgba(0,0,0,0.45)'; ctx.fillRect(cx - w / 2, cy - h / 2, w, h); }
      ctx.restore();
      ctx.save(); ctx.lineWidth = sel ? 12 : 6; ctx.strokeStyle = active ? '#ffe066' : sel ? '#c9a23a' : '#8a6a3a';
      if (active) { ctx.shadowColor = '#ffe066'; ctx.shadowBlur = 30; }
      roundRect(cx - w / 2, cy - h / 2, w, h, 22); ctx.stroke(); ctx.restore();
      text(m.name, cx, cy + h / 2 + 34, sel ? 34 : 28, sel ? '#fff' : '#bbb');
    });
    // Music row.
    const my = 912, on = this.onMusic, mw = 900;
    ctx.save(); if (on) { ctx.shadowColor = '#ffe066'; ctx.shadowBlur = 30; }
    ctx.fillStyle = on ? 'rgba(255,138,31,0.95)' : 'rgba(40,20,80,0.9)'; roundRect(W / 2 - mw / 2, my - 52, mw, 104, 52); ctx.fill();
    ctx.lineWidth = on ? 8 : 5; ctx.strokeStyle = on ? '#ffe066' : '#8a6aff'; ctx.stroke(); ctx.restore();
    text('♪ MUSIC', W / 2 - mw / 2 + 120, my, 34, '#fff');
    text(songName(FIGHT_SONGS[this.song]), W / 2 + 70, my, on ? 44 : 38, '#fff');
    if (on) { text('◀', W / 2 - 200, my, 44, '#fff'); text('▶', W / 2 + mw / 2 - 50, my, 44, '#fff'); }
    // The two fighters at the bottom corners, facing each other.
    drawPortrait(game.picks[0], 150, H - 20, 300, 'R');
    drawPortrait(game.picks[1], W - 150, H - 20, 300, 'L');
    text('◀ ▶ ▲ ▼ CHOOSE    A / ATTACK: FIGHT!    B: BACK', W / 2, H - 34, 30, '#fff');
  },
};

// --- Fight -----------------------------------------------------------------
const GROUND = 950, LEFT = 90, RIGHT = W - 90, GRAVITY = 3400, BODY_H = 300;
const ROUND_TIME = 60, WINS_NEEDED = 2;
// Movement tuning.
const DOUBLE_JUMP = 0.85;     // second jump height, as a share of the first
const AIR_HANG = 1.4;         // seconds of slowed falling per airborne trip while attacking in the air
const AIR_COOL = 0.35;        // air attacks recover this much faster, so you can chain them
const RUN_DELAY = 0.25;       // hold a direction this long and walking turns into running
const RUN_SPEED = 3.5;        // running speed, times walking speed
const SMASH_RUN = 0.45;       // seconds of holding one way (walk + run) before the next attack becomes a smash
const KO_SINK = 22;           // how far the KO picture is lowered so the body lies on the floor
// Idle animation: hold the first pose and breathe; now and then play the derpy idle poses once.
const IDLE_BREATH = 0.02;     // breathing squash amount
const IDLE_BREATH_SPEED = 2.4;// breathing speed (radians per second, about 2.6 s per breath)
const FIDGET_EVERY = [2.5, 5.5]; // seconds between fidgets (random in this range)
const FIDGET_FPS = 6;         // speed of the fidget poses
const WALK_FPS = 10;          // walk cycle speed
const FRAME_FADE = 0.09;      // seconds of crossfade when the idle/walk picture changes
const SMASH_SPEED = 2900;     // launch speed of a smash
const BOUNCE_KEEP = 0.62;     // share of speed kept after each wall / floor / ceiling bounce
const CEILING = 140;

class Fighter {
  constructor(id, p, x) {
    this.c = CHAR_BY_ID[id]; this.id = id; this.p = p;
    this.spawnX = x; this.wins = 0;
    this.reset();
    this.meter = 0; // ULT meter (js/specials.js), kept between rounds
  }
  reset() {
    this.x = this.spawnX; this.y = GROUND; this.vx = 0; this.vy = 0;
    this.hp = 100; this.shownHp = 100;
    this.state = 'idle'; this.t = 0; this.animT = 0;
    this.facing = this.p === 0 ? 1 : -1;
    this.cool = 0; this.flash = 0; this.firedSet = new Set(); this.shieldOut = false;
    this.airJumps = 0; this.hang = AIR_HANG; this.runT = 0; this.runDir = 0;
    this.smash = false; this.spin = 0; this.bounces = 0; this.tumbling = false;
    this.fidget = -1; this.nextFidget = this.randomFidgetWait();
    this.curFrame = 0; this.prevFrame = -1; this.fade = 0; this.breathT = rand() * 6;
    this.blockFlash = 0; this.atkFrame = 0; this.refill = 0;
    // Special moves (js/specials.js): current move, its frame and timers, slowdown from an egg.
    this.spCool = 0; this.slow = 0; this.move = null; this.mf = 0; this.mft = 0; this.mtick = 0; this.mhold = 0; this.mdone = false;
    this.ghost = false; this.armor = false; this.dodgeProj = false; this.atkBuf = 0;
  }
  randomFidgetWait() { return FIDGET_EVERY[0] + rand() * (FIDGET_EVERY[1] - FIDGET_EVERY[0]); }
  get smashReady() { return this.runT >= SMASH_RUN && this.grounded; }
  get grounded() { return this.y >= GROUND - 0.5; }
  box() { return { x: this.x - BODY_H * 0.22, y: this.y - BODY_H * 0.85, w: BODY_H * 0.44, h: BODY_H * 0.85 }; }
  set(state) {
    this.state = state; this.t = 0; this.animT = 0;
    if (state !== 'special') { this.move = null; this.ghost = false; this.armor = false; this.dodgeProj = false; }
  }

  update(dt, fight, opp) {
    const p = this.p;
    this.t += dt; this.animT += dt;
    this.cool = Math.max(0, this.cool - dt);
    this.flash = Math.max(0, this.flash - dt * 4);
    this.blockFlash = Math.max(0, this.blockFlash - dt * 3.5);
    const canAct = fight.phase === 'fight';
    let free = ['idle', 'walk', 'air', 'land'].includes(this.state);

    if (free && ['idle', 'walk', 'land'].includes(this.state)) this.facing = opp.x > this.x ? 1 : -1;

    // Special moves come first (▼/▲/toward + X, B + X), so they win over block, jump and the normal attack.
    // A normal attack that started a moment ago can still turn into a special (the direction came just after X).
    if (this.trySpecial) {
      this.atkBuf = pressed(p, 'attack') ? SP_BUFFER : Math.max(0, this.atkBuf - dt); // time left to add the direction after X
      const cancel = this.state === 'attack' && this.t < SP_BUFFER && !this.smash;
      if (canAct && (free || cancel || this.state === 'block' || this.state === 'jumpStart') && this.trySpecial(fight, opp)) free = false;
    }

    // Block: hold B on the ground. You can't move or attack while blocking.
    if (canAct && free && this.grounded && held(p, 'block')) {
      this.set('block'); this.vx = 0; this.runT = 0; free = false;
    }

    if (canAct && free) {
      let dir = (held(p, 'right') ? 1 : 0) - (held(p, 'left') ? 1 : 0);
      const sp = this.c.speed * (this.state === 'air' ? 0.9 : 1) * (this.slow > 0 ? SLOW_SPEED : 1);
      // Holding one direction: walk, then run (3.5x faster). Running a moment longer charges a smash.
      // A running jump keeps its speed as long as the same direction is held.
      if (dir && dir === this.runDir) { if (this.grounded) this.runT += dt; }
      else if (this.grounded || dir) this.runT = 0;
      this.runDir = dir;
      const running = dir && this.runT >= RUN_DELAY;
      this.vx = dir * sp * (running ? RUN_SPEED : 1);
      if (running) this.animT += dt; // legs move twice as fast
      if (this.smashReady && rand() < dt * 30) fight.fx.push({ x: this.x - dir * 60, y: GROUND - 10, vx: -dir * 200, vy: -150 - rand() * 150, t: 0, life: 0.3, color: '#e8dcc0', r: 8 + rand() * 8 });
      if (this.grounded) {
        const next = dir ? 'walk' : (this.state === 'land' ? 'land' : 'idle');
        if (next !== this.state) this.set(next);
      }
      if (pressed(p, 'jump') && this.grounded) { this.set('jumpStart'); this.vx *= 0.5; }
      else if (pressed(p, 'jump') && this.state === 'air' && this.airJumps < 1) {
        // Double jump.
        this.airJumps++; this.vy = -this.c.jump * DOUBLE_JUMP; this.set('air'); sfx('jump');
        fight.burst(this.x, this.y, '#ffffff', 8);
      }
      else if (pressed(p, 'attack') && this.cool <= 0 && !(this.c.atk.shoot && this.shieldOut)) {
        this.smash = this.smashReady;
        if (this.smash) { this.facing = dir || this.facing; sfx('lock'); }
        this.set('attack'); this.firedSet.clear(); this.atkFrame = 0;
        if (this.smash) this.vx = this.facing * this.c.speed * RUN_SPEED * 0.7; // lunge forward with the run's momentum
        else if (this.grounded) this.vx = 0;
        this.runT = 0;
      }
    } else if (!canAct && free) this.vx = 0;

    switch (this.state) {
      case 'jumpStart':
        if (this.t > 0.08) { this.vy = -this.c.jump; this.y -= 1; this.set('air'); sfx('jump'); }
        break;
      case 'attack':
        if (this.smash) this.vx *= Math.pow(0.08, dt);
        this.updateAttack(dt, fight, opp); break;
      case 'special': updateSpecial(this, dt, fight, opp); break;
      case 'block':
        this.vx *= Math.pow(0.003, dt); // slide back a little after a blocked hit
        this.facing = opp.x > this.x ? 1 : -1;
        if ((!held(p, 'block') || !canAct) && this.t > 0.12) this.set('idle');
        break;
      case 'hurt':
        this.vx *= Math.pow(0.02, dt);
        if (this.t > 0.38 && this.grounded) this.set('idle');
        break;
      case 'launched':
        this.spin += this.vx * dt / 90;
        if (this.grounded) this.vx *= Math.pow(0.15, dt); // floor friction
        if (this.grounded && Math.abs(this.vx) < 160 && this.t > 0.4) { this.spin = 0; this.tumbling = false; this.set('idle'); }
        break;
      case 'ko':
        if (this.tumbling) this.spin += this.vx * dt / 90;
        if (this.grounded) this.vx *= Math.pow(0.002, dt); // stop quickly once down
        // Smashed out: once it has slowed down on the floor, lie flat instead of staying tilted.
        if (this.tumbling && this.grounded && Math.abs(this.vx) < 220) { this.tumbling = false; this.spin = 0; }
        break;
    }

    // Physics. Attacking in the air slows the fall (hang time), for a limited time per jump.
    const flying = this.state === 'launched' || (this.state === 'ko' && this.tumbling);
    let g = GRAVITY;
    if (this.state === 'attack' && !this.grounded && this.hang > 0) {
      this.hang -= dt;
      g = GRAVITY * 0.12;
      if (this.vy > 120) this.vy *= Math.pow(0.002, dt);
    } else if (flying) g = GRAVITY * 0.7;
    if (!this.grounded || this.vy < 0) {
      this.vy += g * dt;
      this.y += this.vy * dt;
      if (flying && this.y < CEILING && this.vy < 0) { this.y = CEILING; this.vy = -this.vy * BOUNCE_KEEP; this.bounce(fight, this.x, CEILING - 40); }
      if (this.y >= GROUND) {
        this.y = GROUND;
        if (flying && this.vy > 500) { this.vy = -this.vy * BOUNCE_KEEP * 0.7; this.y -= 1; this.bounce(fight, this.x, GROUND); }
        else this.vy = 0;
        if (this.grounded) {
          this.airJumps = 0; this.hang = AIR_HANG;
          if (this.state === 'air') this.set('land');
        }
      }
    }
    this.x += this.vx * dt;
    if (flying && (this.x < LEFT || this.x > RIGHT)) {
      // Wall bounce: lose some speed each time.
      this.x = this.x < LEFT ? LEFT : RIGHT;
      this.vx = -this.vx * BOUNCE_KEEP; this.vy *= BOUNCE_KEEP;
      this.bounce(fight, this.x + (this.x === LEFT ? -50 : 50), this.y - BODY_H * 0.5);
    }
    this.x = Math.max(LEFT, Math.min(RIGHT, this.x));
    if (this.state === 'land' && this.t > 0.12) this.set('idle');
    this.shownHp += (this.hp - this.shownHp) * Math.min(1, dt * 6);

    // Idle: breathe, and once in a while play the fidget poses once.
    this.breathT += dt;
    if (this.state === 'idle') {
      if (this.fidget < 0) { if ((this.nextFidget -= dt) <= 0) this.fidget = 0; }
      else if ((this.fidget += dt) >= 5 / FIDGET_FPS) { this.fidget = -1; this.nextFidget = this.randomFidgetWait(); }
    } else this.fidget = -1;
    // Crossfade from the previous picture when the idle/walk picture changes.
    const fi = this.frameIndex();
    if (fi !== this.curFrame) {
      this.fade = fi < 12 && this.curFrame < 12 ? FRAME_FADE : 0;
      this.prevFrame = this.curFrame; this.curFrame = fi;
    } else this.fade = Math.max(0, this.fade - dt);
  }

  updateAttack(dt, fight, opp) {
    const a = this.c.atk;
    // Find the current attack frame from the elapsed time.
    let acc = 0, idx = 0;
    for (; idx < 6; idx++) { acc += a.times[idx]; if (this.t < acc) break; }
    // The frog waits on its "watching" frame until the shield comes back.
    if (a.holdFrame !== undefined && idx >= a.holdFrame && this.shieldOut) {
      const before = a.times.slice(0, a.holdFrame).reduce((s, v) => s + v, 0);
      this.t = Math.min(this.t, before + a.times[a.holdFrame] * 0.99);
      idx = a.holdFrame;
    }
    this.atkFrame = Math.min(idx, 5);
    if (!this.firedSet.has(idx)) {
      this.firedSet.add(idx);
      const hit = a.hits && a.hits[idx];
      if (hit) {
        sfx('swing');
        const hb = { x: this.facing > 0 ? this.x : this.x - hit.range, y: this.y - BODY_H * 0.85, w: hit.range, h: BODY_H * 0.8 };
        if (this.smash) hb.w += 60, hb.x -= this.facing > 0 ? 0 : 60; // a little extra reach for the lunge
        if (overlap(hb, opp.box())) {
          fight.hit(this, opp, hit.dmg * (this.smash ? 1.5 : 1), hit.kb * this.facing, opp.x, this.y - BODY_H * 0.5, this.smash);
          if (this.smash) this.smash = false; // only the first hit of the combo launches
        }
      }
      const shot = a.shoot && a.shoot[idx];
      if (shot) { fight.spawn(this, shot, this.smash); this.smash = false; }
    }
    if (idx >= 6) {
      const inAir = !this.grounded;
      this.set(inAir ? 'air' : 'idle'); this.smash = false;
      this.cool = a.cooldown * (inAir ? AIR_COOL : 1);
    }
  }

  bounce(fight, x, y) {
    this.bounces++;
    const speed = Math.hypot(this.vx, this.vy);
    fight.burst(x, y, '#ffe066', Math.min(20, 6 + speed / 150));
    fight.shake = Math.min(26, speed / 110);
    sfx('hit');
  }

  frameIndex() {
    const fps = (n, rate) => Math.floor(this.animT * rate) % n;
    switch (this.state) {
      case 'idle': return this.fidget >= 0 ? 1 + Math.min(4, Math.floor(this.fidget * FIDGET_FPS)) : 0;
      case 'walk': return 6 + fps(6, WALK_FPS);
      case 'attack': return 12 + (this.atkFrame || 0);
      case 'hurt': return 18;
      case 'launched': return 18;
      case 'block': return 0;
      case 'victory': return 19;
      case 'ko': return 20;
      case 'jumpStart': return 21;
      case 'air': return 22;
      case 'land': return 23;
      case 'special': return 100; // drawn from the moves sheet
    }
    return 0;
  }

  draw() {
    // Shadow.
    const lift = Math.max(0, GROUND - this.y);
    ctx.save(); ctx.globalAlpha = 0.35 * Math.max(0.3, 1 - lift / 500); ctx.fillStyle = '#000';
    ctx.beginPath(); ctx.ellipse(this.x, GROUND + 6, 95 * Math.max(0.5, 1 - lift / 800), 18, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    // Glow while a smash is charged.
    if (this.smashReady && ['walk', 'idle'].includes(this.state)) {
      ctx.save(); ctx.globalAlpha = 0.35 + 0.2 * Math.sin(performance.now() / 60);
      ctx.fillStyle = '#ffcc33'; ctx.beginPath(); ctx.ellipse(this.x, this.y - BODY_H * 0.45, BODY_H * 0.42, BODY_H * 0.55, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    }
    // The KO picture's lowest pixels are the dropped weapon, so sink it a little to rest the body on the floor.
    const y = this.y + (this.state === 'ko' && !this.spin ? KO_SINK : 0);
    if (this.spin) {
      // Tumble around the body's middle while flying.
      const cy = y - BODY_H * 0.45;
      ctx.save(); ctx.translate(this.x, cy); ctx.rotate(this.spin); ctx.translate(-this.x, -cy);
      drawFrame(this.id, this.frameIndex(), this.x, y, BODY_H, this.facing, this.flash);
      ctx.restore();
    } else if (this.state === 'special') {
      drawSpecial(this);
    } else {
      const fi = this.curFrame;
      let squash = fi === 0 && this.state === 'idle' ? IDLE_BREATH * Math.sin(this.breathT * IDLE_BREATH_SPEED) : 0;
      if (this.state === 'block') squash = -0.06; // hunker down behind the guard
      drawFrame(this.id, fi, this.x, y, BODY_H, this.facing, this.flash, 1, squash);
      // The previous picture fades out on top, so pose changes blend instead of snapping.
      if (this.fade > 0 && this.prevFrame >= 0) drawFrame(this.id, this.prevFrame, this.x, y, BODY_H, this.facing, 0, this.fade / FRAME_FADE);
    }
    this.drawGuard();
  }

  // Block guard: a faint whitish-blue half circle in front while blocking, flaring up when a hit is blocked.
  drawGuard() {
    const holding = this.state === 'block';
    if (!holding && this.blockFlash <= 0) return;
    const f = this.blockFlash;
    const cx = this.x + this.facing * BODY_H * 0.12, cy = this.y - BODY_H * 0.45;
    const r = BODY_H * (0.34 + 0.05 * (1 - f) * (f > 0 ? 1 : 0)); // grows a little as the flash fades
    const start = this.facing > 0 ? -Math.PI / 2 : Math.PI / 2; // the half facing the opponent
    ctx.save();
    ctx.shadowColor = '#9fdcff'; ctx.shadowBlur = 20 + 30 * f;
    ctx.globalAlpha = (holding ? 0.35 : 0) + 0.65 * f;
    ctx.strokeStyle = '#e6f6ff'; ctx.lineWidth = 7 + 9 * f; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(cx, cy, r, start, start + Math.PI); ctx.stroke();
    ctx.globalAlpha *= 0.5; ctx.strokeStyle = '#7cc8ff'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(cx, cy, r - 14, start + 0.25, start + Math.PI - 0.25); ctx.stroke();
    ctx.restore();
  }
}

function overlap(a, b) { return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y; }

const FightScene = {
  enter() {
    // Online both phones use the seed the host sent; otherwise any seed will do.
    rng.s = game.mode === 'online' ? game.seed | 0 : (Math.random() * 2147483647) | 0;
    this.exit = false;
    this.f = [new Fighter(game.picks[0], 0, 520), new Fighter(game.picks[1], 1, W - 520)];
    // Special moves for every fighter that has them (frog and cat don't have their sheets yet, so they have none).
    this.specialsOn = typeof hasSpecials === 'function' && game.picks.some(hasSpecials);
    // VS PC: the CPU drives player 2. Practice: the dummy gets "nothing pressed", so it stands still.
    input[1].cpu = game.mode === 'pvp' || game.mode === 'online' ? null : Object.fromEntries(ACTIONS.map(a => [a, false]));
    this.cpuState = { t: 0, retreat: 0, block: 0, nap: 0 };
    this.round = 1; this.startRound();
    playMusic(game.fightSong || pickSong(game.music), 0.6);
    this.paused = false;
  },
  startRound() {
    this.f.forEach(f => f.reset());
    this.proj = []; this.fx = []; this.popups = []; this.shake = 0; this.anims = []; this.traps = [];
    this.phase = 'intro'; this.pt = 0; this.timer = ROUND_TIME; this.banner = '';
  },
  // The whole fight as plain data, so online play can rewind (rollback) and compare the two phones.
  saveState() {
    return {
      f: this.f.map(f => { const o = { ...f }; delete o.c; o.firedSet = [...f.firedSet]; return o; }),
      proj: this.proj.map(p => ({ ...p })), fx: this.fx.map(e => ({ ...e })), popups: this.popups.map(p => ({ ...p })),
      anims: this.anims.map(a => ({ ...a })), traps: this.traps.map(t => ({ ...t })),
      phase: this.phase, pt: this.pt, timer: this.timer, banner: this.banner, round: this.round,
      winner: this.winner ? this.winner.p : -1, shake: this.shake, exit: this.exit, rng: rng.s,
    };
  },
  loadState(st) {
    st.f.forEach((o, i) => { const f = this.f[i]; Object.assign(f, o); f.firedSet = new Set(o.firedSet); f.c = CHAR_BY_ID[o.id]; });
    this.proj = st.proj.map(p => ({ ...p })); this.fx = st.fx.map(e => ({ ...e })); this.popups = st.popups.map(p => ({ ...p }));
    this.anims = st.anims.map(a => ({ ...a })); this.traps = st.traps.map(t => ({ ...t }));
    this.phase = st.phase; this.pt = st.pt; this.timer = st.timer; this.banner = st.banner; this.round = st.round;
    this.winner = st.winner >= 0 ? this.f[st.winner] : null; this.shake = st.shake; this.exit = st.exit; rng.s = st.rng;
  },
  // o: vy (start falling/rising speed) and dmg (other damage than PROJ's), for special moves.
  spawn(owner, kind, smash = false, o = {}) {
    const P = PROJ[kind];
    const x = owner.x + owner.facing * BODY_H * 0.35, y = owner.y - BODY_H * P.y;
    this.proj.push({ kind, op: owner.p, x, y, vx: P.speed * owner.facing * (smash && !P.smash ? 1.3 : 1), vy: o.vy || 0, t: 0, dist: 0, hitDone: false, returning: false, spin: 0, smash: smash || !!P.smash, dmg: o.dmg || 0 });
    if (kind === 'shield') owner.shieldOut = true;
    sfx(P.sound || (kind === 'rocket' ? 'boom' : 'shoot'));
    if (kind === 'rocket') { owner.vx = -owner.facing * 380; this.burst(x, y, '#ffcc33', 10); }
  },
  // o: extra effects of special moves: unblock (goes through a guard), trip (knocks down), slow (seconds of slowdown).
  hit(att, def, dmg, kb, x, y, smash = false, o = {}) {
    if (def.state === 'ko') return;
    const meter = this.specialsOn && att !== def;
    // Blocked: the hit comes from the side the defender is facing.
    if (def.state === 'block' && !o.unblock && (Math.sign(kb) || -def.facing) === -def.facing) {
      if (!smash) {
        if (meter) def.meter = Math.min(METER_MAX, def.meter + 2);
        def.vx = Math.sign(kb) * Math.min(320, Math.abs(kb) * 0.4);
        def.blockFlash = 1;
        this.burst(def.x + def.facing * BODY_H * 0.35, def.y - BODY_H * 0.5, '#d8f0ff', 6);
        this.shake = Math.max(this.shake, 4);
        sfx('block');
        return;
      }
      // A smash breaks the guard and goes through.
      this.popups.push({ text: 'GUARD BREAK!', x: def.x, y: def.y - BODY_H - 40, t: 0 });
    }
    def.hp = Math.max(0, Math.round(def.hp - dmg));
    if (meter) { att.meter = Math.min(METER_MAX, att.meter + dmg * METER_DEAL); def.meter = Math.min(METER_MAX, def.meter + dmg * METER_TAKE); }
    if (o.slow) { def.slow = o.slow; this.popups.push({ text: 'SLOWED!', x: def.x, y: def.y - BODY_H - 30, t: 0, size: 60, color: '#ffd23f' }); }
    if (def.armor && def.state === 'special') {
      // An ultimate doesn't stop for hits: it only takes the damage.
      def.flash = 1; this.burst(x, y, '#fff3a0', 10); sfx('hit');
      if (game.mode === 'practice') { def.refill = 1.5; return; }
      if (def.hp <= 0) this.ko(att, def, smash);
      return;
    }
    const prevVx = def.vx;
    def.flash = 1; def.y -= 1;
    def.facing = kb > 0 ? -1 : 1;
    def.smash = false; def.runT = 0;
    if (smash) {
      // Smash: fly across the stage and bounce off the walls.
      def.vx = Math.sign(kb) * SMASH_SPEED; def.vy = -1250;
      def.bounces = 0; def.spin = 0.01; def.tumbling = true;
      def.set('launched');
      this.burst(x, y, '#ff8a1f', 30); this.burst(x, y, '#ffffff', 14);
      this.shake = 30; this.popups.push({ text: 'SMASH!', x, y: y - 80, t: 0 });
      sfx('boom');
    } else if (o.trip) {
      // Knocked off the feet: a short tumble on the floor.
      def.vx = Math.sign(kb) * 300; def.vy = -900; def.spin = 0.01; def.tumbling = true; def.bounces = 0;
      def.set('launched');
      this.burst(x, y, '#fff3a0', 14); this.shake = Math.max(this.shake, 12); sfx('hit');
    } else {
      def.vx = kb; def.vy = -380;
      if (def.state !== 'launched') def.set('hurt'); // a hit mid-flight keeps the tumble going
      else def.vx = (prevVx + kb) * 0.5;
      this.burst(x, y, '#fff3a0', 14);
      this.shake = Math.min(18, 6 + dmg);
      sfx('hit');
    }
    if (game.mode === 'practice') { def.refill = 1.5; return; } // no KO in practice
    if (def.hp <= 0) this.ko(att, def, smash);
  },
  ko(winner, loser, smashed = false) {
    loser.set('ko');
    // A small hop back, so the loser drops near where they stood.
    if (!smashed) { loser.vx = (loser.x < winner.x ? -1 : 1) * 220; loser.vy = -520; loser.y -= 1; loser.tumbling = false; loser.spin = 0; }
    winner.wins++; this.phase = 'ko'; this.pt = 0; this.banner = 'K.O.!';
    this.winner = winner; sfx('ko'); this.shake = 24;
  },
  burst(x, y, color, n) {
    for (let i = 0; i < n; i++) {
      const a = rand() * Math.PI * 2, s = 250 + rand() * 650;
      this.fx.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, t: 0, life: 0.3 + rand() * 0.3, color, r: 6 + rand() * 8 });
    }
  },
  cpu(dt) {
    const me = this.f[1], op = this.f[0], c = me.c, cs = this.cpuState, D = DIFFICULTY[game.difficulty] || DIFFICULTY[1];
    const out = { left: false, right: false, jump: false, attack: false };
    cs.t -= dt; cs.retreat -= dt; cs.nap -= dt;
    const dx = op.x - me.x, ad = Math.abs(dx), toward = dx > 0 ? 'right' : 'left', away = dx > 0 ? 'left' : 'right';
    const ranged = !!c.atk.shoot;
    const reach = ranged ? 1500 : Math.max(...Object.values(c.atk.hits).map(h => h.range)) - 30;
    const want = ranged ? 560 : reach * 0.8;
    // Easy: now and then it just stands around for a moment.
    if (D.nap && cs.nap <= -1.5 && rand() < dt * D.nap) cs.nap = 0.6 + rand() * 0.9;
    if (cs.nap > 0) return op.state === 'ko' ? {} : out;
    if (cs.retreat > 0) out[away] = true;
    else if (ad > want + 40) out[toward] = true;
    else if (ranged && ad < 300) { cs.retreat = 0.6; }
    if (ad < reach && Math.abs(op.y - me.y) < 160 && rand() < dt * (ranged ? 2 : 6) * D.atk) out.attack = true;
    // Harder levels punish a whiff: attack right after the player's attack ends nearby.
    if (D.atk > 1.2 && !ranged && ad < reach && op.state === 'attack' && op.t > 0.3 && rand() < dt * 8) out.attack = true;
    const danger = this.proj.some(pr => pr.op === op.p && Math.abs(pr.x - me.x) < 360 && Math.sign(me.x - pr.x) === Math.sign(pr.vx));
    if ((danger && rand() < dt * D.dodge) || rand() < dt * 0.25) out.jump = true;
    // Sometimes raise a guard when the player attacks up close or a shot is coming.
    if (D.block && cs.block <= 0 && me.grounded && ((op.state === 'attack' && ad < 420) || danger) && rand() < dt * D.block) cs.block = 0.35 + rand() * 0.4;
    if (cs.block > 0) { cs.block -= dt; return { block: true }; }
    if (op.state === 'ko') return {};
    return cpuSpecial(this, me, op, D, dt, ad) || out;
  },
  update(dt) {
    if (game.mode === 'online') this.paused = false; // no pausing online: the other player's game can't wait
    if (this.paused) {
      if (anyPressed('confirm') || anyPressed('start')) this.paused = false;
      else if (anyPressed('back')) { go(SelectScene); }
      return;
    }
    if (anyPressed('start') && game.mode !== 'online') { this.paused = true; return; }
    if (game.mode === 'cpu') input[1].cpu = this.phase === 'fight' ? this.cpu(dt) : {};
    this.pt += dt;
    const [a, b] = this.f;
    const practice = game.mode === 'practice';
    if (this.phase === 'intro') {
      this.banner = this.pt < 1.1 ? (practice ? 'PRACTICE' : 'ROUND ' + this.round) : (practice ? 'GO!' : 'FIGHT!');
      if (this.pt > 1.7) { this.phase = 'fight'; this.banner = ''; }
    } else if (practice) {
      // Health refills a moment after the last hit.
      for (const f of this.f) if (f.refill > 0 && (f.refill -= dt) <= 0) f.hp = 100;
    } else if (this.phase === 'fight') {
      this.timer -= dt;
      if (this.timer <= 0) {
        this.timer = 0;
        if (a.hp === b.hp) { this.phase = 'ko'; this.pt = 0; this.banner = 'DRAW!'; this.winner = null; }
        else this.ko(a.hp > b.hp ? a : b, a.hp > b.hp ? b : a);
      }
    } else if (this.phase === 'ko') {
      if (this.pt > 1.2 && this.winner && this.winner.state !== 'victory' && this.winner.grounded) { this.winner.set('victory'); this.winner.vx = 0; }
      if (this.pt > 3.2) {
        if (this.winner && this.winner.wins >= WINS_NEEDED) { this.phase = 'over'; this.pt = 0; }
        else { this.round++; this.startRound(); }
      }
    } else if (this.phase === 'over') {
      if (this.pt > 1 && anyPressed('confirm')) { this.f.forEach(f => { f.wins = 0; }); this.round = 1; this.startRound(); }
      else if (this.pt > 1 && anyPressed('back')) {
        if (game.mode === 'online') this.exit = true; // online play leaves once both phones agree (js/online.js)
        else go(SelectScene);
      }
    }
    a.update(dt, this, b); b.update(dt, this, a);
    // Fighters push each other apart.
    const gap = a.x - b.x, minGap = BODY_H * 0.38;
    if (Math.abs(gap) < minGap && Math.abs(a.y - b.y) < BODY_H * 0.6 && !a.ghost && !b.ghost && ![a.state, b.state].some(s => s === 'ko' || s === 'launched')) {
      const push = (minGap - Math.abs(gap)) / 2 * (gap >= 0 ? 1 : -1);
      a.x = Math.max(LEFT, Math.min(RIGHT, a.x + push)); b.x = Math.max(LEFT, Math.min(RIGHT, b.x - push));
    }
    this.updateProjectiles(dt);
    this.updateExtras(dt);
    for (const e of this.fx) { e.t += dt; e.x += e.vx * dt; e.y += e.vy * dt; e.vy += 1400 * dt; }
    this.fx = this.fx.filter(e => e.t < e.life);
    for (const pu of this.popups) { pu.t += dt; pu.y -= 120 * dt; }
    this.popups = this.popups.filter(pu => pu.t < 0.9);
    this.shake = Math.max(0, this.shake - dt * 60);
  },
  updateProjectiles(dt) {
    for (const pr of this.proj) {
      const P = PROJ[pr.kind], owner = this.f[pr.op], target = this.f[1 - pr.op];
      pr.t += dt; pr.spin += dt * 18;
      if (pr.kind === 'shield') {
        if (!pr.returning && (pr.dist > P.range || pr.x < LEFT - 40 || pr.x > RIGHT + 40)) { pr.returning = true; pr.hitDone = false; }
        if (pr.returning) {
          const hx = owner.x, hy = owner.y - BODY_H * P.y;
          const dx = hx - pr.x, dy = hy - pr.y, d = Math.hypot(dx, dy) || 1;
          pr.vx = dx / d * P.speed; pr.vy = dy / d * P.speed;
          if (d < 60) { pr.dead = true; owner.shieldOut = false; continue; }
        }
      }
      if (pr.kind === 'plane') pr.vy = Math.sin(pr.t * 7) * 120;
      if (P.grav) pr.vy += P.grav * dt;
      pr.x += pr.vx * dt; pr.y += pr.vy * dt; pr.dist += Math.abs(pr.vx * dt);
      if (pr.vy > 0 && pr.y >= GROUND - 12) { this.landProjectile(pr); continue; } // falling shots land on the floor
      if (pr.kind === 'rocket' && pr.t % 0.03 < dt) this.fx.push({ x: pr.x - Math.sign(pr.vx) * 30, y: pr.y, vx: -pr.vx * 0.1, vy: -40, t: 0, life: 0.35, color: '#bbbbbb', r: 10 });
      const tb = target.box();
      if (!pr.hitDone && !P.harmless && !target.dodgeProj && target.state !== 'ko' && this.phase === 'fight' &&
          pr.x + P.r > tb.x && pr.x - P.r < tb.x + tb.w && pr.y + P.r > tb.y && pr.y - P.r < tb.y + tb.h) {
        pr.hitDone = true;
        // The push goes away from the projectile. (For the returning boomerang shield this means a guard that
        // blocked it going out also blocks it coming back, since it is still in front.)
        const dir = pr.kind === 'shield' ? Math.sign(target.x - pr.x) || Math.sign(pr.vx) || 1 : Math.sign(pr.vx || 1);
        const dmg = pr.dmg || P.dmg;
        this.hit(owner, target, P.smash ? dmg : dmg * (pr.smash ? 1.5 : 1), P.kb * dir, pr.x, pr.y, pr.smash, { slow: P.slow });
        if (!P.smash) pr.smash = false;
        if (pr.kind === 'rocket') { this.burst(pr.x, pr.y, '#ff8a1f', 26); sfx('boom'); }
        if (this.projectileHitFx) this.projectileHitFx(pr);
        if (pr.kind !== 'shield' && !P.pierce) pr.dead = true;
      }
      if (pr.kind !== 'shield' && (pr.x < -100 || pr.x > W + 100)) pr.dead = true;
      if (pr.kind === 'shield' && pr.t > 4) { pr.dead = true; owner.shieldOut = false; }
    }
    this.proj = this.proj.filter(p => !p.dead);
  },
  drawProjectile(pr) {
    ctx.save(); ctx.translate(pr.x, pr.y);
    const dir = Math.sign(pr.vx) || 1;
    if (PROJ[pr.kind].draw) PROJ[pr.kind].draw(pr);
    else if (pr.kind === 'rock') {
      ctx.fillStyle = '#8a8792'; ctx.strokeStyle = '#3b3842'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.ellipse(0, 0, 17, 14, pr.spin * 0.3, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#b9b6c2'; ctx.beginPath(); ctx.arc(-5, -5, 5, 0, Math.PI * 2); ctx.fill();
    } else if (pr.kind === 'rocket') {
      ctx.scale(dir, 1);
      ctx.fillStyle = '#ffb020'; ctx.beginPath(); ctx.moveTo(-34, -8); ctx.lineTo(-62 - Math.random() * 18, 0); ctx.lineTo(-34, 8); ctx.fill();
      ctx.fillStyle = '#e9e6ef'; ctx.strokeStyle = '#2a2433'; ctx.lineWidth = 4;
      roundRect(-36, -12, 54, 24, 10); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#e63a3a'; ctx.beginPath(); ctx.moveTo(16, -12); ctx.quadraticCurveTo(46, 0, 16, 12); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#e63a3a'; ctx.fillRect(-36, -20, 12, 8); ctx.fillRect(-36, 12, 12, 8);
    } else if (pr.kind === 'plane') {
      const img = IMG.proj_plane;
      if (img) {
        // The picture's nose points up-left; rotate it to the flight direction.
        const base = Math.atan2(-0.53, -1), ang = Math.atan2(pr.vy, pr.vx);
        ctx.rotate(ang - base);
        const s = 150 / img.width; ctx.drawImage(img, -img.width * s / 2, -img.height * s / 2, img.width * s, img.height * s);
      }
    } else if (pr.kind === 'shield') {
      const img = IMG.proj_shield;
      if (img) {
        ctx.rotate(pr.spin); const s = 105 / img.height;
        ctx.drawImage(img, -img.width * s / 2, -img.height * s / 2, img.width * s, img.height * s);
      }
      ctx.rotate(-pr.spin);
      ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(0, 0, 70, pr.spin, pr.spin + 1.2); ctx.stroke();
      ctx.beginPath(); ctx.arc(0, 0, 70, pr.spin + Math.PI, pr.spin + Math.PI + 1.2); ctx.stroke();
    }
    ctx.restore();
  },
  drawHud() {
    const barW = 720, barH = 46, y = 60;
    this.f.forEach((f, i) => {
      const x = i === 0 ? 70 : W - 70 - barW;
      ctx.fillStyle = 'rgba(20,10,40,0.75)'; roundRect(x - 8, y - 8, barW + 16, barH + 16, 14); ctx.fill();
      ctx.fillStyle = '#5a1020'; roundRect(x, y, barW, barH, 10); ctx.fill();
      const ws = barW * f.shownHp / 100, w = barW * f.hp / 100;
      ctx.fillStyle = '#ffffff'; const lx = i === 0 ? x : x + barW - ws; roundRect(lx, y, Math.max(0, ws), barH, 10); ctx.fill();
      const grad = ctx.createLinearGradient(0, y, 0, y + barH);
      grad.addColorStop(0, f.hp > 30 ? '#7dff6a' : '#ff6a3d'); grad.addColorStop(1, f.hp > 30 ? '#24b84a' : '#c4261a');
      ctx.fillStyle = grad; const hx = i === 0 ? x : x + barW - w; if (w > 0) { roundRect(hx, y, w, barH, 10); ctx.fill(); }
      const who = game.mode === 'online' ? (i === onlineMe() ? 'YOU' : 'RIVAL') : (i === 1 && game.mode !== 'pvp' ? CPU_NAME() : (i + 1) + 'P');
      const label = who + ' · ' + f.c.name;
      text(label, i === 0 ? x : x + barW, y + barH + 40, 34, P_COLORS[i], i === 0 ? 'left' : 'right');
      if (this.specialsOn && hasSpecials(f.id)) this.drawMeter(f, i === 0 ? x : x + barW - 360, y + barH + 76, 360, i === 1);
      for (let k = 0; k < WINS_NEEDED; k++) {
        const cx = i === 0 ? x + barW - 20 - k * 40 : x + 20 + k * 40;
        ctx.fillStyle = k < f.wins ? '#ffe066' : 'rgba(255,255,255,0.25)';
        ctx.beginPath(); ctx.arc(cx, y + barH + 40, 14, 0, Math.PI * 2); ctx.fill();
      }
    });
    ctx.fillStyle = 'rgba(20,10,40,0.8)'; roundRect(W / 2 - 70, 40, 140, 100, 18); ctx.fill();
    if (game.mode === 'practice') {
      text('∞', W / 2, 92, 80, '#fff');
      ctx.fillStyle = 'rgba(20,10,40,0.7)'; roundRect(W / 2 - 860, H - 82, 1720, 60, 20); ctx.fill();
      text(this.specialsOn && hasSpecials(this.f[0].id) ? 'SPECIALS:  ▼ + X   ·   ▶ (TOWARD) + X   ·   ▲ + X   ·   ULTIMATE (FULL METER): B + X   ·   RUN, THEN X: SMASH!'
        : 'JUMP TWICE: DOUBLE JUMP   ·   ATTACK IN THE AIR: HANG + COMBO   ·   RUN, THEN ATTACK: SMASH!   ·   HOLD B: BLOCK', W / 2, H - 52, 26, '#ffe066');
    } else text(String(Math.ceil(this.timer)), W / 2, 92, 66, this.timer < 10 ? '#ff6a3d' : '#fff');
  },
  draw() {
    ctx.save();
    if (this.shake > 0) ctx.translate((Math.random() - 0.5) * this.shake, (Math.random() - 0.5) * this.shake);
    drawCover(IMG[MAPS[game.map].id]);
    ctx.fillStyle = 'rgba(0,0,0,0.12)'; ctx.fillRect(-50, -50, W + 100, H + 100);
    this.drawTraps();
    const order = [...this.f].sort((a, b) => (a.state === 'ko') - (b.state === 'ko'));
    order.forEach(f => f.draw());
    this.proj.forEach(pr => this.drawProjectile(pr));
    this.drawAnims();
    for (const e of this.fx) {
      ctx.globalAlpha = 1 - e.t / e.life; ctx.fillStyle = e.color;
      ctx.beginPath(); ctx.arc(e.x, e.y, e.r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
    for (const pu of this.popups) {
      ctx.globalAlpha = Math.min(1, (0.9 - pu.t) * 4);
      const size = pu.size || 110;
      text(pu.text, Math.max(200, Math.min(W - 200, pu.x)), pu.y, size + Math.max(0, size * 0.45 - pu.t * 250), pu.color || '#ff8a1f', 'center', '#3a1260', size * 0.13);
    }
    ctx.globalAlpha = 1;
    ctx.restore();
    this.drawHud();
    if (this.banner) {
      const s = this.phase === 'intro' ? 150 : 180;
      text(this.banner, W / 2, H / 2 - 60, s + Math.max(0, 40 - this.pt * 120), '#ffe066', 'center', '#3a1260', s * 0.12);
    }
    if (this.phase === 'over') {
      ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.fillRect(0, H / 2 - 180, W, 300);
      const w = this.winner;
      const title = game.mode === 'online' ? (w.p === onlineMe() ? 'YOU WIN!' : 'YOU LOSE!') : (w.p === 1 && game.cpu ? 'CPU' : 'PLAYER ' + (w.p + 1)) + ' WINS!';
      text(title, W / 2, H / 2 - 90, 130, P_COLORS[w.p]);
      text(w.c.name + ' IS THE DERPIEST!', W / 2, H / 2 + 10, 48, '#fff');
      text('A / ATTACK: REMATCH      B / BACK: CHARACTER SELECT', W / 2, H / 2 + 85, 36, '#ffe066');
    }
    if (this.paused) {
      ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(0, 0, W, H);
      text('PAUSED', W / 2, 150, 130, '#ffe066');
      text('A / START: RESUME      B / BACK: QUIT TO CHARACTER SELECT', W / 2, 260, 38, '#fff');
      // Quick move list for both fighters (the full list with live demos is in MOVE LIST). Specials only when they're on.
      if (typeof movesFor === 'function') this.f.forEach((f, i) => {
        const bx = i === 0 ? 80 : W / 2 + 20, bw = W / 2 - 100, by = 340;
        ctx.fillStyle = 'rgba(40,20,80,0.9)'; roundRect(bx, by, bw, 560, 26); ctx.fill();
        ctx.lineWidth = 5; ctx.strokeStyle = P_COLORS[i]; ctx.stroke();
        text(f.c.name, bx + 30, by + 50, 46, P_COLORS[i], 'left');
        const list = movesFor(f.id, this.specialsOn), rh = Math.min(72, 470 / list.length);
        list.forEach((m, k) => {
          const y = by + 110 + k * rh;
          text(m.name, bx + 30, y, Math.min(30, rh * 0.62), m.special ? '#ffb020' : '#fff', 'left');
          drawCombo(m.combo, bx + bw - 30, y, Math.min(44, rh * 0.8), 'right');
        });
      });
    }
  },
};

// ---------------------------------------------------------------------------
// Main loop
// ---------------------------------------------------------------------------
// The game always advances in fixed steps of 1/60 s, whatever the screen's refresh rate, so the same buttons
// always give the same result (needed for online play, and it keeps jumps identical on fast and slow phones).
const STEP = 1 / 60;
let last = 0, acc = 0;
function frame(now) {
  acc += Math.min(0.1, (now - last) / 1000 || 0);
  last = now;
  let n = 0;
  // A step is taken a hair early (2 ms) so a 60 Hz screen doesn't alternate between 0 and 2 steps per frame.
  while (acc >= STEP - 0.002 && n < 4) { pollInput(); scene.update(STEP); acc -= STEP; n++; }
  if (n === 4) acc = 0; // far behind (tab was hidden): don't try to catch up
  ctx.clearRect(0, 0, W, H);
  scene.draw();
  requestAnimationFrame(frame);
}

async function boot() {
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
  text('LOADING DERPWARS…', W / 2, H / 2, 64, '#ffe066');
  const jobs = [loadImage('select', 'assets/bg/select.jpg'), loadImage('title', 'assets/bg/title.jpg'), loadImage('proj_plane', 'assets/sprites/proj_plane.png'),
                loadImage('proj_shield', 'assets/sprites/proj_shield.png')];
  MAPS.forEach(m => jobs.push(loadImage(m.id, `assets/bg/${m.id}.jpg`)));
  CHARS.forEach(c => { jobs.push(loadImage(c.id, `assets/sprites/${c.id}.png`)); jobs.push(loadImage(c.id + '_portrait', `assets/sprites/${c.id}_portrait.png`)); });
  // Special moves + their effects, for the fighters that have the sheets (js/specials.js).
  Object.keys((window.MOVES_META || { chars: {} }).chars).forEach(id => { jobs.push(loadImage(id + '_moves', `assets/sprites/${id}_moves.png`)); jobs.push(loadImage(id + '_fx', `assets/sprites/${id}_fx.png`)); });
  await Promise.all(jobs);
  try { startPhoneHost(); } catch (e) { console.warn('phone controllers unavailable', e); phoneNet = 'unavailable'; }
  // A link like ...?join=ABCD (from an online game's QR code) goes straight to joining that game.
  const joinCode = new URLSearchParams(location.search).get('join');
  if (joinCode && window.OnlineScene) { game.game = 'fight'; game.mode = 'online'; OnlineScene.autoJoin = joinCode; go(OnlineScene); }
  else go(TitleScene);
  requestAnimationFrame(frame);
}
boot();
