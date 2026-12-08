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
// Sprite sheets all face left. Attack frame times are in seconds for the 6 attack frames.
// hits: attack frame index -> melee hit. shoot: attack frame index where the projectile leaves.
const CHARS = [
  { id: 'chicken', name: 'AXE CHICKEN', refFacing: 'L', speed: 380, jump: 1250,
    atk: { times: [0.08, 0.13, 0.13, 0.07, 0.18, 0.2], cooldown: 0.25,
           hits: { 3: { dmg: 13, range: 240, kb: 650 } } } },
  { id: 'panda', name: 'BOXING PANDA', refFacing: 'L', speed: 460, jump: 1300,
    atk: { times: [0.05, 0.08, 0.08, 0.08, 0.11, 0.13], cooldown: 0.15,
           hits: { 1: { dmg: 5, range: 200, kb: 250 }, 3: { dmg: 6, range: 210, kb: 330 }, 4: { dmg: 8, range: 220, kb: 620 } } } },
  { id: 'fox', name: 'ROCKET FOX', refFacing: 'L', speed: 480, jump: 1400,
    atk: { times: [0.05, 0.08, 0.1, 0.06, 0.1, 0.1], cooldown: 0.2, shoot: { 3: 'rock' } } },
  { id: 'hamster', name: 'BAZOOKA HAMSTER', refFacing: 'L', speed: 330, jump: 1150,
    atk: { times: [0.08, 0.16, 0.06, 0.12, 0.2, 0.16], cooldown: 0.45, shoot: { 2: 'rocket' } } },
  { id: 'raccoon', name: 'SIR RACCOON', refFacing: 'R', speed: 440, jump: 1300,
    atk: { times: [0.05, 0.1, 0.09, 0.1, 0.1, 0.14], cooldown: 0.2,
           hits: { 2: { dmg: 8, range: 230, kb: 380 }, 4: { dmg: 8, range: 250, kb: 540 } } } },
  { id: 'frog', name: 'SHIELD FROG', refFacing: 'L', speed: 420, jump: 1500,
    atk: { times: [0.06, 0.1, 0.08, 0.1, 0.1, 0.14], cooldown: 0.2, shoot: { 2: 'shield' }, holdFrame: 3 } },
  { id: 'cat', name: 'PAPER CAT', refFacing: 'R', speed: 430, jump: 1350,
    atk: { times: [0.06, 0.09, 0.09, 0.07, 0.1, 0.14], cooldown: 0.2, shoot: { 3: 'plane' } } },
];
const CHAR_BY_ID = Object.fromEntries(CHARS.map(c => [c.id, c]));

const PROJ = {
  rock:   { speed: 1350, dmg: 7,  kb: 300, r: 16, y: 0.62 },
  rocket: { speed: 1000, dmg: 16, kb: 800, r: 22, y: 0.55 },
  plane:  { speed: 780,  dmg: 9,  kb: 280, r: 30, y: 0.8 },
  shield: { speed: 1100, dmg: 7, kb: 450, r: 45, y: 0.55, range: 760 }, // can hit going out and coming back
};

const MAPS = [
  { id: 'supermarket', name: 'SUPERMARKET SMACKDOWN' },
  { id: 'school', name: 'SCHOOLYARD SCUFFLE' },
  { id: 'livingroom', name: 'LIVING ROOM RUMBLE' },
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
const music = new Audio('assets/audio/select_theme.mp3');
music.loop = true;
music.volume = 0.7;

// Short synthesized sound effects (no files needed).
let actx = null;
function sfx(kind) {
  if (!actx) return;
  const t = actx.currentTime;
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
    attack: ['KeyF', 'Space'], confirm: ['KeyF', 'Space'], back: ['KeyG'], start: ['Escape'] },
  { left: ['ArrowLeft'], right: ['ArrowRight'], up: ['ArrowUp'], down: ['ArrowDown'], jump: ['ArrowUp'],
    attack: ['Enter', 'NumpadEnter', 'Numpad0', 'KeyL', 'Slash'], confirm: ['Enter', 'NumpadEnter', 'Numpad0', 'KeyL', 'Slash'],
    back: ['Backspace', 'KeyK', 'Period'], start: ['Escape'] },
];
// Standard gamepad layout: 0=A 1=B 2=X 3=Y 4/5=bumpers 6/7=triggers 9=Start 12-15=D-pad
const PAD = { confirm: [0, 9], back: [1, 8], jump: [0, 3], attack: [2, 1, 5, 7], start: [9],
              up: [12], down: [13], left: [14], right: [15] };
const ACTIONS = ['left', 'right', 'up', 'down', 'jump', 'attack', 'confirm', 'back', 'start'];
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
window.addEventListener('pointerdown', () => unlockAudio());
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

function startPhoneHost() {
  if (typeof Peer === 'undefined' || typeof qrcode === 'undefined' || location.protocol === 'file:') { phoneNet = 'unavailable'; return; }
  const room = phoneRoom = 'derpwars-' + Math.random().toString(36).slice(2, 8);
  const peer = new Peer(room);
  phoneNet = 'starting';
  peer.on('open', () => { phoneNet = 'ready'; makeQrCodes(room); });
  peer.on('connection', conn => {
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
  peer.on('error', e => { console.warn('phone controllers:', e.type || e); if (e.type === 'unavailable-id' || e.type === 'network' || e.type === 'server-error') phoneNet = 'error'; });
}

function makeQrCodes(room) {
  for (let p = 0; p < 2; p++) {
    const url = new URL(`pad.html?room=${room}&p=${p + 1}`, location.href).href;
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

// QR panel (or "connected" badge) for one player, centred at x, top at y.
function drawPhonePanel(p, x, y) {
  const size = 190;
  if (phoneConnected(p)) {
    ctx.fillStyle = 'rgba(20,10,40,0.8)'; roundRect(x - 110, y, 220, 90, 18); ctx.fill();
    text('PHONE', x, y + 28, 30, P_COLORS[p]); text('CONNECTED', x, y + 64, 26, '#7dff6a');
    return;
  }
  if (!qrCanvas[p]) return;
  ctx.fillStyle = 'rgba(20,10,40,0.85)'; roundRect(x - size / 2 - 12, y - 12, size + 24, size + 92, 18); ctx.fill();
  ctx.imageSmoothingEnabled = false; ctx.drawImage(qrCanvas[p], x - size / 2, y, size, size); ctx.imageSmoothingEnabled = true;
  text('SCAN TO PLAY', x, y + size + 24, 24, '#fff'); text((p + 1) + 'P PHONE', x, y + size + 56, 26, P_COLORS[p]);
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
function text(str, x, y, size, color = '#fff', align = 'center', stroke = '#1a0f2e', sw = 0) {
  ctx.font = `${size}px ${FONT}`;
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
function drawFrame(id, index, x, y, height, facing, flash = 0, alpha = 1) {
  const m = META.chars[id]; const f = m.frames[index]; const img = IMG[id];
  if (!f || !img) return;
  const [sx, sy, w, h, ax, ay] = f;
  const s = height / m.bodyH;
  ctx.save(); ctx.globalAlpha = alpha; ctx.translate(x, y);
  if (facing > 0) ctx.scale(-1, 1);
  ctx.drawImage(img, sx, sy, w, h, -ax * s, -ay * s, w * s, h * s);
  ctx.restore();
  if (flash > 0) { // white hit flash drawn as an additive copy
    ctx.save(); ctx.globalAlpha = Math.min(1, flash) * 0.6; ctx.globalCompositeOperation = 'lighter';
    ctx.translate(x, y); if (facing > 0) ctx.scale(-1, 1);
    ctx.drawImage(img, sx, sy, w, h, -ax * s, -ay * s, w * s, h * s);
    ctx.restore();
  }
}

// ---------------------------------------------------------------------------
// Scenes
// ---------------------------------------------------------------------------
let scene = null;
function go(next) { scene = next; scene.enter && scene.enter(); }

// Remember choices between scenes.
const game = { picks: [null, null], cpu: false, map: 0 };

// --- Character select ------------------------------------------------------
const SelectScene = {
  enter() {
    this.cursor = [0, 6];
    this.locked = [false, false];
    this.joined = [true, false];   // player 2 joins by pressing a button
    this.cpu = false;
    this.t = 0; this.doneT = 0;
    this.randomShow = [0, 0];
    wantMusic = true; music.volume = 0.7;
    if (anyInputSeen && music.paused) music.play().catch(() => {});
    input[1].cpu = null;
  },
  pickFor(p) { return this.cursor[p] === 7 ? CHARS[this.randomShow[p]].id : CHARS[this.cursor[p]].id; },
  update(dt) {
    this.t += dt;
    for (let p = 0; p < 2; p++) {
      if (this.cursor[p] === 7 && !this.locked[p]) this.randomShow[p] = Math.floor(this.t * 12 + p * 3) % CHARS.length;
      if (p === 1 && !this.joined[1]) {
        if (ACTIONS.some(a => pressed(1, a)) || phoneConnected(1)) {
          this.joined[1] = true; this.cpu = false; this.locked[1] = false; sfx('lock');
        }
        continue;
      }
      // A phone that connects for player 2 replaces the CPU.
      if (p === 1 && this.cpu && phoneConnected(1)) { this.cpu = false; this.locked[1] = false; this.cursor[1] = 6; }
      if (p === 1 && this.cpu) continue;
      if (!this.locked[p]) {
        if (pressed(p, 'left')) { this.cursor[p] = (this.cursor[p] + 7) % 8; sfx('move'); }
        if (pressed(p, 'right')) { this.cursor[p] = (this.cursor[p] + 1) % 8; sfx('move'); }
        if (pressed(p, 'confirm')) {
          if (this.cursor[p] === 7) this.randomShow[p] = Math.floor(Math.random() * CHARS.length);
          this.locked[p] = true; sfx('lock');
        }
      } else if (pressed(p, 'back')) {
        this.locked[p] = false; sfx('back');
        if (p === 0 && this.cpu) { this.cpu = false; this.joined[1] = false; this.locked[1] = false; this.cursor[1] = 6; }
      }
    }
    // Solo play: after locking in, player 1 presses confirm again to fight the CPU.
    if (this.locked[0] && !this.joined[1] && pressed(0, 'confirm') && this.lockedAt0 !== undefined && this.t - this.lockedAt0 > 0.2) {
      this.cpu = true; this.joined[1] = true; this.locked[1] = true;
      this.cursor[1] = 7; this.randomShow[1] = Math.floor(Math.random() * CHARS.length); sfx('lock');
    }
    if (this.locked[0] && this.lockedAt0 === undefined) this.lockedAt0 = this.t;
    if (!this.locked[0]) this.lockedAt0 = undefined;

    if (this.locked[0] && this.locked[1]) {
      this.doneT += dt;
      if (this.doneT > 0.9) {
        game.picks = [this.pickFor(0), this.pickFor(1)];
        game.cpu = this.cpu;
        go(MapScene);
      }
    } else this.doneT = 0;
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
      const i = this.cursor[p];
      const x = CARD_X[i] * S, y = CARD_Y * S, w = CARD_W * S, h = CARD_H * S;
      const pulse = this.locked[p] ? 1 : 0.6 + 0.4 * Math.sin(this.t * 8);
      ctx.save();
      ctx.lineWidth = 10; ctx.strokeStyle = P_COLORS[p]; ctx.globalAlpha = pulse;
      ctx.shadowColor = P_COLORS[p]; ctx.shadowBlur = 25;
      roundRect(x - 4 + p * 8, y - 4 + p * 8, w + 8 - p * 16, h + 8 - p * 16, 16); ctx.stroke();
      ctx.restore();
      const label = p === 1 && this.cpu ? 'CPU' : (p + 1) + 'P';
      text(label, x + (p ? w - 34 : 34), y - 26, 40, P_COLORS[p]);
    }
    // Big characters on the platforms, facing each other.
    for (let p = 0; p < 2; p++) {
      const pl = PLATFORM[p];
      const px = pl.x * S, py = pl.y * S;
      if (p === 1 && !this.joined[1]) {
        text('PRESS ANY BUTTON', px, py - 230, 46, '#fff');
        text('TO JOIN', px, py - 175, 46, '#fff');
        if (this.locked[0]) text('or 1P: press ATTACK again for CPU', px, py - 100, 30, '#ffe066');
        continue;
      }
      const id = this.pickFor(p);
      const bob = Math.sin(this.t * 3 + p) * 6;
      drawPortrait(id, px, py + 10 + bob, 420, p === 0 ? 'R' : 'L', this.cursor[p] === 7 && !this.locked[p] ? 0.55 : 1);
      const nm = this.cursor[p] === 7 && !this.locked[p] ? 'RANDOM' : CHAR_BY_ID[id].name;
      ctx.fillStyle = 'rgba(20,10,40,0.75)'; roundRect(px - 230, py + 8, 460, 56, 28); ctx.fill();
      text(nm, px, py + 37, 40, this.locked[p] ? '#ffe066' : '#fff');
      if (this.locked[p]) {
        ctx.save(); ctx.translate(px, py - 190); ctx.rotate(-0.12);
        text(p === 1 && this.cpu ? 'CPU READY!' : 'READY!', 0, 0, 80, P_COLORS[p], 'center', '#fff', 12);
        ctx.restore();
      }
    }
    drawPhonePanel(0, 100, 290);
    drawPhonePanel(1, W - 100, 290);
    if (!anyInputSeen) {
      ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(0, H / 2 - 90, W, 180);
      text('DERPWARS', W / 2, H / 2 - 30, 90, '#ffe066');
      text('PRESS ANY BUTTON TO START', W / 2, H / 2 + 45, 44, '#fff');
    }
    text('P: FULLSCREEN', W - 20, H - 24, 22, 'rgba(255,255,255,0.6)', 'right');
  },
};

// --- Map select ------------------------------------------------------------
const MapScene = {
  enter() { this.sel = game.map; this.t = 0; },
  update(dt) {
    this.t += dt;
    if (anyPressed('left')) { this.sel = (this.sel + MAPS.length - 1) % MAPS.length; sfx('move'); }
    if (anyPressed('right')) { this.sel = (this.sel + 1) % MAPS.length; sfx('move'); }
    if (anyPressed('confirm') && this.t > 0.25) { game.map = this.sel; sfx('lock'); go(FightScene); }
    if (anyPressed('back')) { sfx('back'); go(SelectScene); }
  },
  draw() {
    drawCover(IMG[MAPS[this.sel].id]);
    ctx.fillStyle = 'rgba(10,5,30,0.55)'; ctx.fillRect(0, 0, W, H);
    text('CHOOSE YOUR ARENA', W / 2, 120, 96, '#ffe066');
    const cw = 520, ch = 292, gap = 60, x0 = (W - (cw * 3 + gap * 2)) / 2, y0 = 360;
    MAPS.forEach((m, i) => {
      const x = x0 + i * (cw + gap), sel = i === this.sel;
      const grow = sel ? 1.08 + Math.sin(this.t * 5) * 0.01 : 1;
      const w = cw * grow, h = ch * grow, cx = x + cw / 2, cy = y0 + ch / 2;
      ctx.save();
      roundRect(cx - w / 2, cy - h / 2, w, h, 22); ctx.clip();
      const img = IMG[m.id]; if (img) ctx.drawImage(img, cx - w / 2, cy - h / 2, w, h);
      if (!sel) { ctx.fillStyle = 'rgba(0,0,0,0.45)'; ctx.fillRect(cx - w / 2, cy - h / 2, w, h); }
      ctx.restore();
      ctx.save(); ctx.lineWidth = sel ? 12 : 6; ctx.strokeStyle = sel ? '#ffe066' : '#8a6a3a';
      if (sel) { ctx.shadowColor = '#ffe066'; ctx.shadowBlur = 30; }
      roundRect(cx - w / 2, cy - h / 2, w, h, 22); ctx.stroke(); ctx.restore();
      text(m.name, cx, cy + h / 2 + 50, sel ? 40 : 32, sel ? '#fff' : '#bbb');
    });
    // The two fighters preview at the bottom, facing each other.
    drawPortrait(game.picks[0], 330, H - 30, 330, 'R');
    drawPortrait(game.picks[1], W - 330, H - 30, 330, 'L');
    text('VS', W / 2, H - 170, 110, '#ff9a2e');
    text('◀ ▶ CHOOSE    A / ATTACK: FIGHT!    B: BACK', W / 2, H - 50, 34, '#fff');
  },
};

// --- Fight -----------------------------------------------------------------
const GROUND = 950, LEFT = 90, RIGHT = W - 90, GRAVITY = 3400, BODY_H = 300;
const ROUND_TIME = 60, WINS_NEEDED = 2;

class Fighter {
  constructor(id, p, x) {
    this.c = CHAR_BY_ID[id]; this.id = id; this.p = p;
    this.spawnX = x; this.wins = 0;
    this.reset();
  }
  reset() {
    this.x = this.spawnX; this.y = GROUND; this.vx = 0; this.vy = 0;
    this.hp = 100; this.shownHp = 100;
    this.state = 'idle'; this.t = 0; this.animT = 0;
    this.facing = this.p === 0 ? 1 : -1;
    this.cool = 0; this.flash = 0; this.firedSet = new Set(); this.shieldOut = false;
  }
  get grounded() { return this.y >= GROUND - 0.5; }
  box() { return { x: this.x - BODY_H * 0.22, y: this.y - BODY_H * 0.85, w: BODY_H * 0.44, h: BODY_H * 0.85 }; }
  set(state) { this.state = state; this.t = 0; this.animT = 0; }

  update(dt, fight, opp) {
    const p = this.p;
    this.t += dt; this.animT += dt;
    this.cool = Math.max(0, this.cool - dt);
    this.flash = Math.max(0, this.flash - dt * 4);
    const canAct = fight.phase === 'fight';
    const free = ['idle', 'walk', 'air', 'land'].includes(this.state);

    if (free && ['idle', 'walk', 'land'].includes(this.state)) this.facing = opp.x > this.x ? 1 : -1;

    if (canAct && free) {
      let dir = (held(p, 'right') ? 1 : 0) - (held(p, 'left') ? 1 : 0);
      const sp = this.c.speed * (this.state === 'air' ? 0.9 : 1);
      this.vx = dir * sp;
      if (this.grounded) {
        const next = dir ? 'walk' : (this.state === 'land' ? 'land' : 'idle');
        if (next !== this.state) this.set(next);
      }
      if (pressed(p, 'jump') && this.grounded) { this.set('jumpStart'); this.vx *= 0.5; }
      else if (pressed(p, 'attack') && this.cool <= 0 && !(this.c.atk.shoot && this.shieldOut)) {
        this.set('attack'); this.firedSet.clear(); this.atkFrame = 0; if (this.grounded) this.vx = 0;
      }
    } else if (!canAct && free) this.vx = 0;

    switch (this.state) {
      case 'jumpStart':
        if (this.t > 0.08) { this.vy = -this.c.jump; this.y -= 1; this.set('air'); sfx('jump'); }
        break;
      case 'attack': this.updateAttack(dt, fight, opp); break;
      case 'hurt':
        this.vx *= Math.pow(0.02, dt);
        if (this.t > 0.38 && this.grounded) this.set('idle');
        break;
      case 'ko': this.vx *= Math.pow(0.05, dt); break;
    }

    // Physics.
    if (!this.grounded || this.vy < 0) {
      this.vy += GRAVITY * dt;
      this.y += this.vy * dt;
      if (this.y >= GROUND) {
        this.y = GROUND; this.vy = 0;
        if (this.state === 'air') this.set('land');
      }
    }
    this.x = Math.max(LEFT, Math.min(RIGHT, this.x + this.vx * dt));
    if (this.state === 'land' && this.t > 0.12) this.set('idle');
    this.shownHp += (this.hp - this.shownHp) * Math.min(1, dt * 6);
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
        if (overlap(hb, opp.box())) fight.hit(this, opp, hit.dmg, hit.kb * this.facing, opp.x, this.y - BODY_H * 0.5);
      }
      const shot = a.shoot && a.shoot[idx];
      if (shot) fight.spawn(this, shot);
    }
    if (idx >= 6) { this.set(this.grounded ? 'idle' : 'air'); this.cool = a.cooldown; }
  }

  frameIndex() {
    const fps = (n, rate) => Math.floor(this.animT * rate) % n;
    switch (this.state) {
      case 'idle': return fps(6, 8);
      case 'walk': return 6 + fps(6, 12);
      case 'attack': return 12 + (this.atkFrame || 0);
      case 'hurt': return 18;
      case 'victory': return 19;
      case 'ko': return 20;
      case 'jumpStart': return 21;
      case 'air': return 22;
      case 'land': return 23;
    }
    return 0;
  }

  draw() {
    // Shadow.
    const lift = Math.max(0, GROUND - this.y);
    ctx.save(); ctx.globalAlpha = 0.35 * Math.max(0.3, 1 - lift / 500); ctx.fillStyle = '#000';
    ctx.beginPath(); ctx.ellipse(this.x, GROUND + 6, 95 * Math.max(0.5, 1 - lift / 800), 18, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    drawFrame(this.id, this.frameIndex(), this.x, this.y, BODY_H, this.facing, this.flash);
  }
}

function overlap(a, b) { return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y; }

const FightScene = {
  enter() {
    this.f = [new Fighter(game.picks[0], 0, 520), new Fighter(game.picks[1], 1, W - 520)];
    input[1].cpu = game.cpu ? {} : null;
    this.cpuState = { t: 0, retreat: 0 };
    this.round = 1; this.startRound();
    music.volume = 0.3; wantMusic = true;
    if (anyInputSeen && music.paused) music.play().catch(() => {});
    this.paused = false;
  },
  startRound() {
    this.f.forEach(f => f.reset());
    this.proj = []; this.fx = []; this.shake = 0;
    this.phase = 'intro'; this.pt = 0; this.timer = ROUND_TIME; this.banner = '';
  },
  spawn(owner, kind) {
    const P = PROJ[kind];
    const x = owner.x + owner.facing * BODY_H * 0.35, y = owner.y - BODY_H * P.y;
    this.proj.push({ kind, owner, x, y, vx: P.speed * owner.facing, vy: 0, t: 0, dist: 0, hitDone: false, returning: false, spin: 0 });
    if (kind === 'shield') owner.shieldOut = true;
    sfx(kind === 'rocket' ? 'boom' : 'shoot');
    if (kind === 'rocket') { owner.vx = -owner.facing * 380; this.burst(x, y, '#ffcc33', 10); }
  },
  hit(att, def, dmg, kb, x, y) {
    if (def.state === 'ko') return;
    def.hp = Math.max(0, def.hp - dmg);
    def.flash = 1; def.vx = kb; def.vy = -380; def.y -= 1;
    def.facing = kb > 0 ? -1 : 1;
    def.set('hurt');
    this.burst(x, y, '#fff3a0', 14);
    this.shake = Math.min(18, 6 + dmg);
    sfx('hit');
    if (def.hp <= 0) this.ko(att, def);
  },
  ko(winner, loser) {
    loser.set('ko'); loser.vx = (loser.x < winner.x ? -1 : 1) * 700; loser.vy = -700; loser.y -= 1;
    winner.wins++; this.phase = 'ko'; this.pt = 0; this.banner = 'K.O.!';
    this.winner = winner; sfx('ko'); this.shake = 24;
  },
  burst(x, y, color, n) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, s = 250 + Math.random() * 650;
      this.fx.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, t: 0, life: 0.3 + Math.random() * 0.3, color, r: 6 + Math.random() * 8 });
    }
  },
  cpu(dt) {
    const me = this.f[1], op = this.f[0], c = me.c, cs = this.cpuState;
    const out = { left: false, right: false, jump: false, attack: false };
    cs.t -= dt; cs.retreat -= dt;
    const dx = op.x - me.x, ad = Math.abs(dx), toward = dx > 0 ? 'right' : 'left', away = dx > 0 ? 'left' : 'right';
    const ranged = !!c.atk.shoot;
    const reach = ranged ? 1500 : Math.max(...Object.values(c.atk.hits).map(h => h.range)) - 30;
    const want = ranged ? 560 : reach * 0.8;
    if (cs.retreat > 0) out[away] = true;
    else if (ad > want + 40) out[toward] = true;
    else if (ranged && ad < 300) { cs.retreat = 0.6; }
    if (ad < reach && Math.abs(op.y - me.y) < 160 && Math.random() < dt * (ranged ? 2 : 6)) out.attack = true;
    const danger = this.proj.some(pr => pr.owner === op && Math.abs(pr.x - me.x) < 360 && Math.sign(me.x - pr.x) === Math.sign(pr.vx));
    if ((danger && Math.random() < dt * 6) || Math.random() < dt * 0.25) out.jump = true;
    if (op.state === 'ko') return {};
    return out;
  },
  update(dt) {
    if (this.paused) {
      if (anyPressed('confirm') || anyPressed('start')) this.paused = false;
      else if (anyPressed('back')) { go(SelectScene); }
      return;
    }
    if (anyPressed('start')) { this.paused = true; return; }
    if (input[1].cpu) input[1].cpu = this.phase === 'fight' ? this.cpu(dt) : {};
    this.pt += dt;
    const [a, b] = this.f;
    if (this.phase === 'intro') {
      this.banner = this.pt < 1.1 ? 'ROUND ' + this.round : 'FIGHT!';
      if (this.pt > 1.7) { this.phase = 'fight'; this.banner = ''; }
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
      else if (this.pt > 1 && anyPressed('back')) go(SelectScene);
    }
    a.update(dt, this, b); b.update(dt, this, a);
    // Fighters push each other apart.
    const gap = a.x - b.x, minGap = BODY_H * 0.38;
    if (Math.abs(gap) < minGap && Math.abs(a.y - b.y) < BODY_H * 0.6 && a.state !== 'ko' && b.state !== 'ko') {
      const push = (minGap - Math.abs(gap)) / 2 * (gap >= 0 ? 1 : -1);
      a.x = Math.max(LEFT, Math.min(RIGHT, a.x + push)); b.x = Math.max(LEFT, Math.min(RIGHT, b.x - push));
    }
    this.updateProjectiles(dt);
    for (const e of this.fx) { e.t += dt; e.x += e.vx * dt; e.y += e.vy * dt; e.vy += 1400 * dt; }
    this.fx = this.fx.filter(e => e.t < e.life);
    this.shake = Math.max(0, this.shake - dt * 60);
  },
  updateProjectiles(dt) {
    for (const pr of this.proj) {
      const P = PROJ[pr.kind], target = this.f[1 - pr.owner.p];
      pr.t += dt; pr.spin += dt * 18;
      if (pr.kind === 'shield') {
        if (!pr.returning && (pr.dist > P.range || pr.x < LEFT - 40 || pr.x > RIGHT + 40)) { pr.returning = true; pr.hitDone = false; }
        if (pr.returning) {
          const hx = pr.owner.x, hy = pr.owner.y - BODY_H * P.y;
          const dx = hx - pr.x, dy = hy - pr.y, d = Math.hypot(dx, dy) || 1;
          pr.vx = dx / d * P.speed; pr.vy = dy / d * P.speed;
          if (d < 60) { pr.dead = true; pr.owner.shieldOut = false; continue; }
        }
      }
      if (pr.kind === 'plane') pr.vy = Math.sin(pr.t * 7) * 120;
      pr.x += pr.vx * dt; pr.y += pr.vy * dt; pr.dist += Math.abs(pr.vx * dt);
      if (pr.kind === 'rocket' && pr.t % 0.03 < dt) this.fx.push({ x: pr.x - Math.sign(pr.vx) * 30, y: pr.y, vx: -pr.vx * 0.1, vy: -40, t: 0, life: 0.35, color: '#bbbbbb', r: 10 });
      const tb = target.box();
      if (!pr.hitDone && target.state !== 'ko' && this.phase === 'fight' &&
          pr.x + P.r > tb.x && pr.x - P.r < tb.x + tb.w && pr.y + P.r > tb.y && pr.y - P.r < tb.y + tb.h) {
        pr.hitDone = true;
        this.hit(pr.owner, target, P.dmg, P.kb * Math.sign(pr.vx || 1), pr.x, pr.y);
        if (pr.kind === 'rocket') { this.burst(pr.x, pr.y, '#ff8a1f', 26); sfx('boom'); }
        if (pr.kind !== 'shield') pr.dead = true;
      }
      if (pr.kind !== 'shield' && (pr.x < -100 || pr.x > W + 100)) pr.dead = true;
      if (pr.kind === 'shield' && pr.t > 4) { pr.dead = true; pr.owner.shieldOut = false; }
    }
    this.proj = this.proj.filter(p => !p.dead);
  },
  drawProjectile(pr) {
    ctx.save(); ctx.translate(pr.x, pr.y);
    const dir = Math.sign(pr.vx) || 1;
    if (pr.kind === 'rock') {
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
      const label = (i === 1 && game.cpu ? 'CPU · ' : (i + 1) + 'P · ') + f.c.name;
      text(label, i === 0 ? x : x + barW, y + barH + 40, 34, P_COLORS[i], i === 0 ? 'left' : 'right');
      for (let k = 0; k < WINS_NEEDED; k++) {
        const cx = i === 0 ? x + barW - 20 - k * 40 : x + 20 + k * 40;
        ctx.fillStyle = k < f.wins ? '#ffe066' : 'rgba(255,255,255,0.25)';
        ctx.beginPath(); ctx.arc(cx, y + barH + 40, 14, 0, Math.PI * 2); ctx.fill();
      }
    });
    ctx.fillStyle = 'rgba(20,10,40,0.8)'; roundRect(W / 2 - 70, 40, 140, 100, 18); ctx.fill();
    text(String(Math.ceil(this.timer)), W / 2, 92, 66, this.timer < 10 ? '#ff6a3d' : '#fff');
  },
  draw() {
    ctx.save();
    if (this.shake > 0) ctx.translate((Math.random() - 0.5) * this.shake, (Math.random() - 0.5) * this.shake);
    drawCover(IMG[MAPS[game.map].id]);
    ctx.fillStyle = 'rgba(0,0,0,0.12)'; ctx.fillRect(-50, -50, W + 100, H + 100);
    const order = [...this.f].sort((a, b) => (a.state === 'ko') - (b.state === 'ko'));
    order.forEach(f => f.draw());
    this.proj.forEach(pr => this.drawProjectile(pr));
    for (const e of this.fx) {
      ctx.globalAlpha = 1 - e.t / e.life; ctx.fillStyle = e.color;
      ctx.beginPath(); ctx.arc(e.x, e.y, e.r, 0, Math.PI * 2); ctx.fill();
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
      text((w.p === 1 && game.cpu ? 'CPU' : 'PLAYER ' + (w.p + 1)) + ' WINS!', W / 2, H / 2 - 90, 130, P_COLORS[w.p]);
      text(w.c.name + ' IS THE DERPIEST!', W / 2, H / 2 + 10, 48, '#fff');
      text('A / ATTACK: REMATCH      B / BACK: CHARACTER SELECT', W / 2, H / 2 + 85, 36, '#ffe066');
    }
    if (this.paused) {
      ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(0, 0, W, H);
      text('PAUSED', W / 2, H / 2 - 60, 130, '#ffe066');
      text('A / START: RESUME      B / BACK: QUIT TO CHARACTER SELECT', W / 2, H / 2 + 60, 38, '#fff');
    }
  },
};

// ---------------------------------------------------------------------------
// Main loop
// ---------------------------------------------------------------------------
let last = 0;
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000 || 0);
  last = now;
  pollInput();
  scene.update(dt);
  ctx.clearRect(0, 0, W, H);
  scene.draw();
  requestAnimationFrame(frame);
}

async function boot() {
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
  text('LOADING DERPWARS…', W / 2, H / 2, 64, '#ffe066');
  const jobs = [loadImage('select', 'assets/bg/select.jpg'), loadImage('proj_plane', 'assets/sprites/proj_plane.png'),
                loadImage('proj_shield', 'assets/sprites/proj_shield.png')];
  MAPS.forEach(m => jobs.push(loadImage(m.id, `assets/bg/${m.id}.jpg`)));
  CHARS.forEach(c => { jobs.push(loadImage(c.id, `assets/sprites/${c.id}.png`)); jobs.push(loadImage(c.id + '_portrait', `assets/sprites/${c.id}_portrait.png`)); });
  await Promise.all(jobs);
  try { startPhoneHost(); } catch (e) { console.warn('phone controllers unavailable', e); phoneNet = 'unavailable'; }
  go(SelectScene);
  requestAnimationFrame(frame);
}
boot();
