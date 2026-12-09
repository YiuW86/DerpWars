// DERP KART — the kart racing mini game.
// A classic pseudo-3D road (a curving, hilly track drawn segment by segment), seen from behind your kart.
// 1 player: full screen. 2 players: split screen, top and bottom. CPU karts fill the grid.
// Controls: steer left/right, GAS = A / jump / up, BRAKE = B / block / down, NITRO = X / attack.
'use strict';

// ---------------------------------------------------------------------------
// Karts and their sprites (cut out by tools/kart_slicer.html into assets/sprites/kart_*.png)
// ---------------------------------------------------------------------------
const KART_IDS = ['frog', 'chicken', 'tanuki', 'sheep', 'cat', 'peacock', 'panda', 'fox', 'raccoon', 'hamster', 'duck'];
const KARTS = {
  frog: { name: 'SHIELD FROG', color: '#7fd34e' },
  chicken: { name: 'AXE CHICKEN', color: '#f4f0e6' },
  tanuki: { name: 'RONIN TANUKI', color: '#c9a25e' },
  sheep: { name: 'SWAT SHEEP', color: '#4a5568' },
  cat: { name: 'PAPER CAT', color: '#a56be0' },
  peacock: { name: 'PRETTY PEACOCK', color: '#1fb5a3' },
  panda: { name: 'BOXING PANDA', color: '#e23b3b' },
  fox: { name: 'ROCKET FOX', color: '#ff8a1f' },
  raccoon: { name: 'SIR RACCOON', color: '#3a6fd8' },
  hamster: { name: 'BAZOOKA HAMSTER', color: '#c87a3a' },
  duck: { name: 'COMMANDO DUCK', color: '#6b8e3a' },
};
const KART_VIEWS = ['front', 'back', 'left', 'right', 'boost'];
KART_VIEWS.forEach(v => loadImage('kart_' + v, `assets/sprites/kart_${v}.png`));

// Draw a kart so its wheels rest on (x, y). size = height of a typical kart in that view.
function drawKart(id, view, x, y, size, alpha = 1) {
  const M = window.KART_META && KART_META[view]; const img = IMG['kart_' + view];
  if (!M || !img) return;
  const f = M.frames[id]; if (!f) return;
  const ref = (view === 'boost' ? KART_META.back : M).medianH; // the boost sheet is drawn at the same scale as the back view
  const s = size / ref;
  ctx.save(); ctx.globalAlpha = alpha;
  ctx.drawImage(img, f[0], f[1], f[2], f[3], x - f[4] * s, y - f[5] * s, f[2] * s, f[3] * s);
  ctx.restore();
}

const RACE_MODES = [
  { id: 'race1', name: '1 PLAYER', desc: 'Race 5 CPU karts. 3 laps.' },
  { id: 'race2', name: '2 PLAYERS', desc: 'Split screen, plus 4 CPU karts. 3 laps.' },
];

// ---------------------------------------------------------------------------
// Tuning
// ---------------------------------------------------------------------------
const SEG = 200;              // length of one road segment
const ROAD_W = 2000;          // half the road width
const CAM_H = 1000;           // camera height
const CAM_DEPTH = 1 / Math.tan((100 / 2) * Math.PI / 180); // 100° field of view
const PLAYER_Z = CAM_H * CAM_DEPTH; // distance from the camera to your kart
const DRAW_DIST = 170;        // segments drawn ahead
const RUMBLE = 3;             // segments per stripe
const LAPS = 3;
const RACERS = 6;
const MAX_SPEED = SEG * 60;   // top speed: 60 segments a second
const ACCEL = MAX_SPEED / 3.2, BRAKING = -MAX_SPEED * 1.1, COAST = -MAX_SPEED / 5;
const OFFROAD_DECEL = -MAX_SPEED / 1.6, OFFROAD_LIMIT = MAX_SPEED / 3.5;
const CENTRIFUGAL = 0.3;
const NITRO_TIME = 2.2, NITRO_SPEED = 1.45, NITRO_MAX = 3;
const KART_WORLD_H = 430;     // kart height in world units
const ITEM_RESPAWN = 4;

// ---------------------------------------------------------------------------
// Tracks: a closed loop of points (also used for the minimap), turned into curving segments with hills.
// ---------------------------------------------------------------------------
const RACE_TRACKS = [
  { id: 'meadow', name: 'MEADOW RUN', segments: 1100,
    points: [[0, 0], [5, -1], [9, 0], [11, 3], [9, 6], [6, 5.5], [4, 7.5], [0, 7], [-2, 4], [-1.5, 1.5]],
    hills: [[0.6, 2, 0], [0.3, 5, 1]],
    sky: ['#4fa8ff', '#bfe6ff'], fog: '#cdeeff', hill: '#3f9a52', hill2: '#2d7a40',
    grass: ['#5cc45a', '#4fb04d'], rumble: ['#ffffff', '#e84040'], road: ['#6b6b74', '#64646d'], lane: '#ffffff',
    props: ['tree', 'tree', 'bush'] },
  { id: 'desert', name: 'DESERT DASH', segments: 1200,
    points: [[0, 0], [6, 0], [8, 2], [6, 4], [8, 6], [10, 8], [7, 10], [3, 8], [2, 5], [-1, 4], [-2, 1.5]],
    hills: [[1.0, 3, 0.5], [0.4, 7, 2]],
    sky: ['#ff9a4a', '#ffe0a8'], fog: '#ffe6bd', hill: '#c98a4a', hill2: '#a86c34',
    grass: ['#e8c27a', '#dcb36a'], rumble: ['#ffffff', '#2f6fd8'], road: ['#7a6a5a', '#736352'], lane: '#fff3c4',
    props: ['cactus', 'cactus', 'rock'] },
  { id: 'snow', name: 'SNOW SPIN', segments: 1150,
    points: [[0, 0], [4, -1.5], [8, 0], [8, 3], [5, 3.5], [5, 6], [9, 7], [8, 10], [3, 10], [0, 8], [1, 5], [-1.5, 3]],
    hills: [[0.8, 2, 1], [0.5, 6, 0]],
    sky: ['#5b7bb8', '#d6e4ff'], fog: '#e8f0ff', hill: '#dfe8f5', hill2: '#b9c7de',
    grass: ['#f4f8ff', '#e6eefa'], rumble: ['#ffffff', '#7a3ad8'], road: ['#5f6672', '#595f6a'], lane: '#cfe6ff',
    props: ['pine', 'pine', 'snowman'] },
];

function buildTrack(def) {
  // Closed Catmull-Rom spline through the points.
  const P = def.points, n = P.length, dense = [];
  for (let i = 0; i < n; i++) {
    const p0 = P[(i - 1 + n) % n], p1 = P[i], p2 = P[(i + 1) % n], p3 = P[(i + 2) % n];
    for (let k = 0; k < 40; k++) {
      const t = k / 40, t2 = t * t, t3 = t2 * t;
      const f = (a, b, c, d) => 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
      dense.push([f(p0[0], p1[0], p2[0], p3[0]), f(p0[1], p1[1], p2[1], p3[1])]);
    }
  }
  // Resample at equal distances: one point per segment.
  const cum = [0];
  for (let i = 1; i <= dense.length; i++) { const a = dense[i - 1], b = dense[i % dense.length]; cum.push(cum[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1])); }
  const total = cum[cum.length - 1], N = def.segments, pts = [];
  for (let k = 0, j = 0; k < N; k++) {
    const d = total * k / N; while (cum[j + 1] < d) j++;
    const a = dense[j], b = dense[(j + 1) % dense.length], u = (d - cum[j]) / (cum[j + 1] - cum[j] || 1);
    pts.push([a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u]);
  }
  // Curve of each segment = how much the direction turns there (right turns positive, y points down).
  const head = pts.map((p, k) => { const q = pts[(k + 1) % N]; return Math.atan2(q[1] - p[1], q[0] - p[0]); });
  let curve = head.map((h, k) => { let d = head[(k + 1) % N] - h; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return d; });
  const smooth = c => c.map((_, k) => { let s = 0; for (let j = -6; j <= 6; j++) s += c[(k + j + N) % N]; return s / 13; });
  curve = smooth(smooth(curve)).map(c => Math.max(-7, Math.min(7, c * 75)));
  // Hills: a few gentle waves that loop seamlessly.
  const hy = k => def.hills.reduce((s, [amp, f, ph]) => s + amp * 2600 * Math.sin(2 * Math.PI * f * k / N + ph), 0) - def.hills.reduce((s, [amp, f, ph]) => s + amp * 2600 * Math.sin(ph), 0);
  const segs = [];
  for (let k = 0; k < N; k++) {
    segs.push({
      index: k, curve: curve[k], dark: Math.floor(k / RUMBLE) % 2, props: [], clip: 0,
      p1: { world: { y: hy(k), z: k * SEG }, camera: {}, screen: {} },
      p2: { world: { y: hy(k + 1), z: (k + 1) * SEG }, camera: {}, screen: {} },
    });
  }
  // Roadside decorations (fixed pattern, so the track looks the same every race).
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let k = 20; k < N; k += 7) {
    const kind = def.props[Math.floor(rnd() * def.props.length)];
    segs[k].props.push({ kind, offset: (rnd() < 0.5 ? -1 : 1) * (1.5 + rnd() * 2.5) });
  }
  for (let k = 60; k < N; k += 150) { segs[k].props.push({ kind: 'sign', offset: -1.45 }); segs[k + 75 < N ? k + 75 : k].props.push({ kind: 'sign', offset: 1.45 }); }
  segs[3].props.push({ kind: 'arch', offset: 0 });
  // Nitro item boxes: rows of three across the road, three times a lap.
  const items = [];
  for (const at of [0.22, 0.52, 0.8]) {
    const k = Math.floor(N * at);
    for (const x of [-0.55, 0, 0.55]) items.push({ seg: k, x, taken: new Map() });
  }
  // Minimap: points scaled into a unit box.
  const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
  const minX = Math.min(...xs), minY = Math.min(...ys), span = Math.max(Math.max(...xs) - minX, Math.max(...ys) - minY);
  const map = pts.map(p => [(p[0] - minX) / span, (p[1] - minY) / span]);
  return { def, segs, N, length: N * SEG, items, map, mapW: (Math.max(...xs) - minX) / span, mapH: (Math.max(...ys) - minY) / span };
}

// ---------------------------------------------------------------------------
// Drawing helpers
// ---------------------------------------------------------------------------
function poly(x1, y1, x2, y2, x3, y3, x4, y4, color) {
  ctx.fillStyle = color; ctx.beginPath();
  ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.lineTo(x3, y3); ctx.lineTo(x4, y4); ctx.closePath(); ctx.fill();
}
function project(p, camX, camY, camZ, w, h, horizon) {
  p.camera.x = -camX; p.camera.y = p.world.y - camY; p.camera.z = p.world.z - camZ;
  const s = p.screen.scale = CAM_DEPTH / p.camera.z;
  p.screen.x = Math.round(w / 2 + s * p.camera.x * w / 2);
  p.screen.y = Math.round(horizon - s * p.camera.y * h / 2);
  p.screen.w = Math.round(s * ROAD_W * w / 2);
}
// Roadside props drawn with simple shapes. (x, y) = foot point, s = pixels per world unit.
function drawProp(kind, x, y, s) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  switch (kind) {
    case 'tree':
      ctx.fillStyle = '#6b4226'; ctx.fillRect(-45, -420, 90, 420);
      ctx.fillStyle = '#2f8f3a'; ctx.beginPath(); ctx.arc(0, -560, 260, 0, 7); ctx.fill();
      ctx.fillStyle = '#3fb04a'; ctx.beginPath(); ctx.arc(-70, -640, 150, 0, 7); ctx.fill(); break;
    case 'bush':
      ctx.fillStyle = '#2f8f3a'; ctx.beginPath(); ctx.ellipse(0, -120, 260, 140, 0, 0, 7); ctx.fill();
      ctx.fillStyle = '#ff6fa8'; for (const [a, b] of [[-90, -170], [60, -200], [140, -110]]) { ctx.beginPath(); ctx.arc(a, b, 26, 0, 7); ctx.fill(); } break;
    case 'cactus':
      ctx.fillStyle = '#3f9a4a'; ctx.strokeStyle = '#2a6e33'; ctx.lineWidth = 16;
      roundRect(-60, -620, 120, 620, 60); ctx.fill(); ctx.stroke();
      roundRect(-200, -430, 90, 230, 45); ctx.fill(); ctx.stroke(); ctx.fillRect(-150, -260, 120, 70);
      roundRect(110, -520, 90, 260, 45); ctx.fill(); ctx.stroke(); ctx.fillRect(30, -330, 120, 70); break;
    case 'rock':
      ctx.fillStyle = '#9a7656'; ctx.beginPath(); ctx.moveTo(-260, 0); ctx.lineTo(-180, -210); ctx.lineTo(40, -280); ctx.lineTo(240, -120); ctx.lineTo(270, 0); ctx.fill();
      ctx.fillStyle = '#b8916c'; ctx.beginPath(); ctx.moveTo(-180, -210); ctx.lineTo(40, -280); ctx.lineTo(-20, -120); ctx.fill(); break;
    case 'pine':
      ctx.fillStyle = '#5a3a22'; ctx.fillRect(-40, -180, 80, 180);
      for (const [yy, ww] of [[-180, 300], [-420, 240], [-640, 170]]) {
        ctx.fillStyle = '#1f6b46'; ctx.beginPath(); ctx.moveTo(-ww, yy); ctx.lineTo(0, yy - 330); ctx.lineTo(ww, yy); ctx.fill();
        ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.moveTo(-ww * 0.45, yy - 180); ctx.lineTo(0, yy - 330); ctx.lineTo(ww * 0.45, yy - 180); ctx.fill();
      } break;
    case 'snowman':
      ctx.fillStyle = '#ffffff'; ctx.strokeStyle = '#b9c7de'; ctx.lineWidth = 12;
      for (const [yy, r] of [[-150, 150], [-380, 110], [-550, 80]]) { ctx.beginPath(); ctx.arc(0, yy, r, 0, 7); ctx.fill(); ctx.stroke(); }
      ctx.fillStyle = '#ff8a1f'; ctx.beginPath(); ctx.moveTo(0, -550); ctx.lineTo(110, -535); ctx.lineTo(0, -520); ctx.fill();
      ctx.fillStyle = '#222'; ctx.fillRect(-90, -700, 180, 30); ctx.fillRect(-60, -820, 120, 120); break;
    case 'sign':
      ctx.fillStyle = '#4a3020'; ctx.fillRect(-260, -420, 40, 420); ctx.fillRect(220, -420, 40, 420);
      ctx.fillStyle = '#3a1260'; roundRect(-420, -820, 840, 420, 40); ctx.fill();
      ctx.strokeStyle = '#ffe066'; ctx.lineWidth = 24; ctx.stroke();
      ctx.fillStyle = '#ffe066'; ctx.font = 'bold 180px "Arial Black", sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('DERP', 0, -610); break;
    case 'arch': // start / finish banner across the road
      ctx.fillStyle = '#333'; ctx.fillRect(-2250, -1400, 110, 1400); ctx.fillRect(2140, -1400, 110, 1400);
      for (let i = 0; i < 24; i++) { ctx.fillStyle = i % 2 ? '#111' : '#fff'; ctx.fillRect(-2250 + i * 187.5, -1650, 187.5, 125); ctx.fillStyle = i % 2 ? '#fff' : '#111'; ctx.fillRect(-2250 + i * 187.5, -1525, 187.5, 125); }
      break;
  }
  ctx.restore();
}
function drawItemBox(x, y, size, t) {
  const s = size, bob = Math.sin(t * 4) * s * 0.08;
  ctx.save(); ctx.translate(x, y - s * 0.6 + bob); ctx.rotate(Math.sin(t * 2) * 0.25);
  const g = ctx.createLinearGradient(-s / 2, -s / 2, s / 2, s / 2);
  g.addColorStop(0, '#ff5ec8'); g.addColorStop(0.5, '#ffe066'); g.addColorStop(1, '#38d9ff');
  ctx.globalAlpha = 0.9; ctx.fillStyle = g; roundRect(-s / 2, -s / 2, s, s, s * 0.18); ctx.fill();
  ctx.globalAlpha = 1; ctx.lineWidth = Math.max(2, s * 0.06); ctx.strokeStyle = '#fff'; ctx.stroke();
  ctx.fillStyle = '#fff'; ctx.font = `bold ${Math.round(s * 0.7)}px "Arial Black", sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('?', 0, s * 0.04);
  ctx.restore();
}
const ordinal = n => n + (n === 1 ? 'st' : n === 2 ? 'nd' : n === 3 ? 'rd' : 'th');

// ---------------------------------------------------------------------------
// Racers
// ---------------------------------------------------------------------------
class Racer {
  constructor(id, human, slot) {
    this.id = id; this.human = human; this.p = human ? slot : -1; // p = player index for humans
    this.z = 0; this.x = 0; this.speed = 0; this.lap = -1;
    this.nitro = 0; this.boost = 0; this.steer = 0; this.finished = false; this.finishTime = 0;
    this.bump = 0; this.offroad = false; this.popT = 0; this.popText = '';
    // CPU personality.
    this.skill = 0.86 + Math.random() * 0.1; this.lane = (Math.random() * 2 - 1) * 0.55; this.laneT = 0; this.nitroWait = 1 + Math.random() * 4;
  }
  get dist() { return this.lap * RaceScene.track.length + this.z; }
}

// ---------------------------------------------------------------------------
// Kart select
// ---------------------------------------------------------------------------
const KartSelectScene = {
  padLayout: 'race',
  enter() {
    this.two = game.raceMode === 'race2';
    this.cursor = [KART_IDS.indexOf(game.kartPicks ? game.kartPicks[0] : 'frog'), KART_IDS.indexOf(game.kartPicks ? game.kartPicks[1] : 'fox')].map(i => Math.max(0, i));
    this.locked = [false, false]; this.joined = [true, !this.two ? false : phoneConnected(1)];
    this.t = 0; this.doneT = 0;
    playMusic('select', 0.7);
  },
  update(dt) {
    this.t += dt;
    for (let p = 0; p < 2; p++) {
      if (p === 1 && !this.two) continue;
      if (p === 1 && !this.joined[1]) {
        if (ACTIONS.some(a => pressed(1, a)) || phoneConnected(1)) { this.joined[1] = true; sfx('lock'); }
        continue;
      }
      const n = KART_IDS.length;
      if (!this.locked[p]) {
        if (pressed(p, 'left')) { this.cursor[p] = (this.cursor[p] + n - 1) % n; sfx('move'); }
        if (pressed(p, 'right')) { this.cursor[p] = (this.cursor[p] + 1) % n; sfx('move'); }
        if (pressed(p, 'up') || pressed(p, 'down')) { this.cursor[p] = (this.cursor[p] + 6) % 12; if (this.cursor[p] >= n) this.cursor[p] = n - 1; sfx('move'); }
        if (pressed(p, 'confirm') && this.t > 0.25) { this.locked[p] = true; sfx('lock'); }
        else if (pressed(p, 'back') && p === 0 && this.t > 0.25) { sfx('back'); go(MenuScene); return; }
      } else if (pressed(p, 'back')) { this.locked[p] = false; sfx('back'); }
    }
    const ready = this.locked[0] && (!this.two || this.locked[1]);
    if (ready) {
      this.doneT += dt;
      if (this.doneT > 0.7) { game.kartPicks = [KART_IDS[this.cursor[0]], KART_IDS[this.cursor[1]]]; go(TrackSelectScene); }
    } else this.doneT = 0;
  },
  draw() {
    drawCover(IMG.select); ctx.fillStyle = 'rgba(10,5,30,0.9)'; ctx.fillRect(0, 0, W, H);
    text('PICK YOUR KART', W / 2, 90, 84, '#ffe066', 'center', '#3a1260', 12);
    // Grid of karts: 6 on the top row, 5 below.
    const cw = 230, ch = 200;
    KART_IDS.forEach((id, i) => {
      const row = i < 6 ? 0 : 1, col = row ? i - 6 : i, cols = row ? 5 : 6;
      const x = W / 2 - (cols * cw) / 2 + col * cw, y = 600 + row * (ch + 16);
      ctx.fillStyle = 'rgba(40,20,80,0.85)'; roundRect(x + 6, y, cw - 12, ch, 20); ctx.fill();
      drawKart(id, 'front', x + cw / 2, y + ch - 12, 150);
      for (let p = 0; p < 2; p++) {
        if ((p === 1 && (!this.two || !this.joined[1])) || this.cursor[p] !== i) continue;
        ctx.save(); ctx.lineWidth = 8; ctx.strokeStyle = P_COLORS[p]; ctx.shadowColor = P_COLORS[p]; ctx.shadowBlur = 20;
        ctx.globalAlpha = this.locked[p] ? 1 : 0.6 + 0.4 * Math.sin(this.t * 8);
        roundRect(x + 6 + p * 8, y + p * 8, cw - 12 - p * 16, ch - p * 16, 20); ctx.stroke(); ctx.restore();
        text((p + 1) + 'P', x + (p ? cw - 36 : 36), y + 26, 30, P_COLORS[p]);
      }
    });
    // Big previews.
    for (let p = 0; p < 2; p++) {
      const px = p === 0 ? 480 : W - 480;
      if (p === 1 && !this.two) { text('+ 5 CPU KARTS', px, 360, 54, '#fff'); continue; }
      if (p === 1 && !this.joined[1]) { text('PRESS ANY BUTTON', px, 300, 46, '#fff'); text('TO JOIN', px, 360, 46, '#fff'); text('or scan the 2P code with a phone', px, 430, 30, '#ffe066'); continue; }
      const id = KART_IDS[this.cursor[p]];
      drawKart(id, 'front', px, 500 + Math.sin(this.t * 3 + p) * 6, 300);
      ctx.fillStyle = 'rgba(20,10,40,0.8)'; roundRect(px - 230, 515, 460, 56, 28); ctx.fill();
      text(KARTS[id].name, px, 544, 38, this.locked[p] ? '#ffe066' : '#fff');
      if (this.locked[p]) { ctx.save(); ctx.translate(px, 230); ctx.rotate(-0.1); text('READY!', 0, 0, 80, P_COLORS[p], 'center', '#fff', 12); ctx.restore(); }
    }
    drawPhonePanel(0, 100, 290);
    if (this.two) drawPhonePanel(1, W - 100, 290);
    text('DERP KART · ' + (this.two ? '2 PLAYERS' : '1 PLAYER') + '   ·   B / BACK: MENU', 30, H - 24, 26, 'rgba(255,255,255,0.75)', 'left');
  },
};

// ---------------------------------------------------------------------------
// Track select
// ---------------------------------------------------------------------------
const BUILT = {};
const getTrack = i => BUILT[i] || (BUILT[i] = buildTrack(RACE_TRACKS[i]));
function drawMinimap(track, x, y, size, racers, highlight) {
  const ox = x + (size - track.mapW * size) / 2, oy = y + (size - track.mapH * size) / 2;
  ctx.save();
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  const path = () => { ctx.beginPath(); track.map.forEach(([u, v], i) => (i ? ctx.lineTo : ctx.moveTo).call(ctx, ox + u * size, oy + v * size)); ctx.closePath(); };
  path(); ctx.strokeStyle = 'rgba(0,0,0,0.55)'; ctx.lineWidth = size * 0.07; ctx.stroke();
  path(); ctx.strokeStyle = '#e9e6ef'; ctx.lineWidth = size * 0.035; ctx.stroke();
  // Start line.
  const [su, sv] = track.map[0]; ctx.fillStyle = '#ffe066'; ctx.beginPath(); ctx.arc(ox + su * size, oy + sv * size, size * 0.03, 0, 7); ctx.fill();
  if (racers) {
    const sorted = [...racers].sort((a, b) => (a.human ? 1 : 0) - (b.human ? 1 : 0)); // humans on top
    for (const r of sorted) {
      const k = Math.floor(((r.z % track.length) + track.length) % track.length / SEG) % track.N;
      const [u, v] = track.map[k];
      const big = r.human ? size * 0.045 : size * 0.03;
      ctx.beginPath(); ctx.arc(ox + u * size, oy + v * size, big, 0, 7);
      ctx.fillStyle = r.human ? P_COLORS[r.p] : KARTS[r.id].color; ctx.fill();
      ctx.lineWidth = r === highlight ? 5 : 3; ctx.strokeStyle = r.human ? '#fff' : '#1a0f2e'; ctx.stroke();
    }
  }
  ctx.restore();
}
const TrackSelectScene = {
  padLayout: 'race',
  enter() { this.sel = game.track || 0; this.t = 0; },
  update(dt) {
    this.t += dt;
    if (anyPressed('left')) { this.sel = (this.sel + RACE_TRACKS.length - 1) % RACE_TRACKS.length; sfx('move'); }
    if (anyPressed('right')) { this.sel = (this.sel + 1) % RACE_TRACKS.length; sfx('move'); }
    if (anyPressed('confirm') && this.t > 0.25) { game.track = this.sel; sfx('lock'); go(RaceScene); }
    if (anyPressed('back') && this.t > 0.25) { sfx('back'); go(KartSelectScene); }
  },
  draw() {
    const def = RACE_TRACKS[this.sel];
    const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, def.sky[0]); g.addColorStop(1, def.grass[1]);
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); ctx.fillStyle = 'rgba(10,5,30,0.55)'; ctx.fillRect(0, 0, W, H);
    text('CHOOSE A TRACK', W / 2, 110, 90, '#ffe066', 'center', '#3a1260', 12);
    const cw = 500, gap = 60, x0 = (W - (cw * 3 + gap * 2)) / 2;
    RACE_TRACKS.forEach((t, i) => {
      const x = x0 + i * (cw + gap), y = 260, sel = i === this.sel, grow = sel ? 1.06 : 1;
      ctx.save(); ctx.translate(x + cw / 2, y + 260); ctx.scale(grow, grow); ctx.translate(-(x + cw / 2), -(y + 260));
      const cg = ctx.createLinearGradient(0, y, 0, y + 520); cg.addColorStop(0, t.sky[0]); cg.addColorStop(1, t.grass[0]);
      ctx.fillStyle = cg; roundRect(x, y, cw, 520, 26); ctx.fill();
      if (!sel) { ctx.fillStyle = 'rgba(0,0,0,0.45)'; roundRect(x, y, cw, 520, 26); ctx.fill(); }
      ctx.lineWidth = sel ? 12 : 5; ctx.strokeStyle = sel ? '#ffe066' : '#8a6a3a';
      if (sel) { ctx.shadowColor = '#ffe066'; ctx.shadowBlur = 30; }
      roundRect(x, y, cw, 520, 26); ctx.stroke(); ctx.restore();
      drawMinimap(getTrack(i), x + 70, y + 40, 360);
      text(t.name, x + cw / 2, y + 470, sel ? 44 : 36, '#fff', 'center', '#3a1260', 8);
    });
    text('LEFT / RIGHT: CHOOSE      A: RACE!      B: BACK', W / 2, 920, 36, '#ffe066');
  },
};

// ---------------------------------------------------------------------------
// The race
// ---------------------------------------------------------------------------
const RaceScene = {
  padLayout: 'race',
  enter() {
    this.track = getTrack(game.track || 0);
    this.two = game.raceMode === 'race2';
    const humans = this.two ? 2 : 1;
    // Field: the human karts plus CPU karts with other characters.
    const picks = game.kartPicks || ['frog', 'fox'];
    const others = KART_IDS.filter(id => id !== picks[0] && (!this.two || id !== picks[1])).sort(() => Math.random() - 0.5);
    this.racers = [];
    for (let p = 0; p < humans; p++) this.racers.push(new Racer(picks[p], true, p));
    while (this.racers.length < RACERS) this.racers.push(new Racer(others.shift(), false));
    // Starting grid: two per row behind the start line, humans at the back so they see the pack.
    const order = [...this.racers.filter(r => !r.human), ...this.racers.filter(r => r.human)];
    order.forEach((r, i) => { r.z = this.track.length - SEG * (3 + Math.floor(i / 2) * 5); r.x = i % 2 ? 0.45 : -0.45; r.lap = -1; });
    this.track.items.forEach(it => it.taken.clear());
    this.phase = 'count'; this.t = 0; this.raceT = 0; this.results = null; this.firstHumanDone = null;
    this.paused = false; this.skyOff = [0, 0];
    playMusic('battle', 0.55);
    this.startEngines();
  },
  leave() { this.stopEngines(); },
  // Engine hum for each human kart: a low sawtooth whose pitch follows the speed.
  startEngines() {
    this.engines = [];
    if (!actx) return;
    for (const r of this.racers.filter(r => r.human)) {
      const o = actx.createOscillator(), f = actx.createBiquadFilter(), g = actx.createGain();
      o.type = 'sawtooth'; o.frequency.value = 50; f.type = 'lowpass'; f.frequency.value = 600; g.gain.value = 0;
      o.connect(f); f.connect(g); g.connect(actx.destination); o.start();
      this.engines.push({ r, o, g });
    }
  },
  stopEngines() { (this.engines || []).forEach(e => { try { e.g.gain.value = 0; e.o.stop(); } catch (err) {} }); this.engines = []; },
  update(dt) {
    if (this.paused) {
      if (anyPressed('confirm') || anyPressed('start')) this.paused = false;
      else if (anyPressed('back')) { go(MenuScene); }
      this.engines.forEach(e => { e.g.gain.value = 0; });
      return;
    }
    if (anyPressed('start')) { this.paused = true; return; }
    if (!this.engines.length && actx) this.startEngines();
    this.t += dt;
    if (this.phase === 'count') {
      const before = Math.ceil(3 - (this.t - dt)), now = Math.ceil(3 - this.t);
      if (now !== before && now > 0) sfx('move');
      if (this.t >= 3) { this.phase = 'race'; this.t = 0; sfx('lock'); }
    } else if (this.phase === 'race' || this.phase === 'done') this.raceT += dt;
    const racing = this.phase !== 'count';
    const T = this.track;
    for (const r of this.racers) this.updateRacer(r, dt, racing);
    this.collide();
    // Boxes come back for a kart a few seconds after it took them.
    for (const it of T.items) for (const [r, w] of it.taken) { if (w - dt <= 0) it.taken.delete(r); else it.taken.set(r, w - dt); }
    // Engine sound.
    for (const e of this.engines) {
      const sp = e.r.speed / MAX_SPEED;
      e.o.frequency.value = 45 + sp * 120 + (e.r.boost > 0 ? 40 : 0);
      e.g.gain.value = 0.035 + sp * 0.03;
    }
    // Finish: when every human is done, or 15 s after the first human finishes.
    const humans = this.racers.filter(r => r.human);
    if (this.phase === 'race' && humans.some(r => r.finished)) {
      if (this.firstHumanDone === null) this.firstHumanDone = this.raceT;
      if (humans.every(r => r.finished) || this.raceT - this.firstHumanDone > 15) { this.phase = 'done'; this.t = 0; }
    }
    if (this.phase === 'done' && this.t > 3) this.showResults();
  },
  standings() {
    // Finished karts by finish time, then the rest by distance.
    return [...this.racers].sort((a, b) => {
      if (a.finished && b.finished) return a.finishTime - b.finishTime;
      if (a.finished !== b.finished) return a.finished ? -1 : 1;
      return b.dist - a.dist;
    });
  },
  showResults() {
    game.raceResults = this.standings().map(r => ({ id: r.id, human: r.human, p: r.p, time: r.finished ? r.finishTime : null }));
    go(PodiumScene);
  },
  updateRacer(r, dt, racing) {
    const T = this.track, seg = T.segs[Math.floor(r.z / SEG) % T.N];
    const sp = r.speed / MAX_SPEED;
    let gas = false, brake = false, steer = 0, useNitro = false;
    if (r.finished) { gas = !r.human; steer = 0; } // after the finish, humans coast, CPUs keep driving
    else if (r.human && racing) {
      gas = held(r.p, 'jump') || held(r.p, 'up');
      brake = held(r.p, 'block') || held(r.p, 'down');
      steer = (held(r.p, 'right') ? 1 : 0) - (held(r.p, 'left') ? 1 : 0);
      useNitro = pressed(r.p, 'attack');
    } else if (!r.human && racing) {
      // CPU: keep to a lane, steer against the curve ahead, use nitro now and then.
      gas = true;
      if ((r.laneT -= dt) <= 0) { r.lane = (Math.random() * 2 - 1) * 0.6; r.laneT = 2 + Math.random() * 3; }
      // Aim for a nitro box if one is near ahead.
      const ahead = T.items.find(it => !it.taken.has(r) && ((it.seg - Math.floor(r.z / SEG) + T.N) % T.N) < 25);
      const target = ahead ? ahead.x : r.lane;
      const comp = seg.curve * 0.06 * sp; // counter the push of the curve
      steer = Math.max(-1, Math.min(1, (target - r.x) * 3 + comp * 10));
      if (r.nitro > 0 && (r.nitroWait -= dt) <= 0 && Math.abs(seg.curve) < 2) { useNitro = true; r.nitroWait = 2 + Math.random() * 5; }
    }
    r.steer = steer;
    if (useNitro && r.nitro > 0 && r.boost <= 0) { r.nitro--; r.boost = NITRO_TIME; if (r.human) sfx('boom'); }
    r.boost = Math.max(0, r.boost - dt);
    // Top speed: CPUs have their own skill level, with a little catch-up help when far behind the humans.
    let top = MAX_SPEED;
    if (!r.human) {
      const lead = Math.max(...this.racers.filter(o => o.human).map(o => o.dist));
      const gap = (lead - r.dist) / T.length;
      top *= Math.max(0.8, Math.min(1.02, r.skill + gap * 0.25));
    }
    if (r.boost > 0) top *= NITRO_SPEED;
    // Speed.
    if (gas) r.speed += (r.boost > 0 ? ACCEL * 2.5 : ACCEL) * dt;
    else if (brake) r.speed += BRAKING * dt;
    else r.speed += COAST * dt;
    r.offroad = Math.abs(r.x) > 1.05;
    if (r.offroad && r.speed > OFFROAD_LIMIT) r.speed += OFFROAD_DECEL * dt;
    if (r.speed > top) r.speed = Math.max(top, r.speed - MAX_SPEED * 0.8 * dt); // ease down after a boost
    r.speed = Math.max(0, r.speed);
    // Steering and the outward push of curves (CPUs feel it less).
    const dx = dt * 2.2 * (r.speed / MAX_SPEED);
    r.x += dx * steer;
    r.x -= dx * (r.speed / MAX_SPEED) * seg.curve * CENTRIFUGAL * (r.human ? 1 : 0.35);
    r.x = Math.max(-2.4, Math.min(2.4, r.x));
    // Move along the track; count laps.
    const k0 = Math.floor(r.z / SEG) % T.N;
    r.z += r.speed * dt;
    while (r.z >= T.length) {
      r.z -= T.length; r.lap++;
      if (r.lap >= LAPS && !r.finished) { r.finished = true; r.finishTime = this.raceT; if (r.human) { sfx('ko'); r.popText = 'FINISH!'; r.popT = 2.5; } }
      else if (r.human && r.lap === LAPS - 1) { r.popText = 'FINAL LAP!'; r.popT = 2; sfx('lock'); }
      else if (r.human && r.lap > 0) { r.popText = 'LAP ' + (r.lap + 1); r.popT = 1.5; }
    }
    // Pick up nitro boxes.
    const k = Math.floor(r.z / SEG) % T.N;
    for (const it of T.items) {
      // Each kart has its own boxes: taking one only hides it for that kart.
      const passed = (it.seg - k0 + T.N) % T.N <= (k - k0 + T.N) % T.N; // crossed this frame
      if (it.taken.has(r) || !passed || Math.abs(it.x - r.x) > 0.3) continue;
      it.taken.set(r, ITEM_RESPAWN);
      if (r.nitro < NITRO_MAX) r.nitro++;
      if (r.human) { sfx('lock'); r.popText = '+ NITRO'; r.popT = 1.2; }
    }
    r.popT = Math.max(0, r.popT - dt);
    r.bump = Math.max(0, r.bump - dt);
  },
  collide() {
    const L = this.track.length;
    for (let i = 0; i < this.racers.length; i++) for (let j = i + 1; j < this.racers.length; j++) {
      const a = this.racers[i], b = this.racers[j];
      let dz = b.z - a.z; if (dz > L / 2) dz -= L; if (dz < -L / 2) dz += L;
      if (Math.abs(dz) > SEG * 1.4 || Math.abs(a.x - b.x) > 0.32) continue;
      const [back, front] = dz > 0 ? [a, b] : [b, a];
      // The kart behind bumps into the one in front: it slows down, both get nudged sideways.
      if (back.speed > front.speed) { back.speed = front.speed * 0.92; if (back.human && back.bump <= 0) { sfx('hit'); back.bump = 0.4; } }
      const push = (0.32 - Math.abs(a.x - b.x)) / 2 * (a.x < b.x ? -1 : 1);
      a.x += push * 0.5; b.x -= push * 0.5;
    }
  },

  // --- Drawing ---------------------------------------------------------------
  draw() {
    const humans = this.racers.filter(r => r.human);
    if (!this.two) this.drawView(humans[0], 0, 0, W, H, 0);
    else { this.drawView(humans[0], 0, 0, W, H / 2, 0); this.drawView(humans[1], 0, H / 2, W, H / 2, 1); ctx.fillStyle = '#1a0f2e'; ctx.fillRect(0, H / 2 - 4, W, 8); }
    // Minimap on the right.
    const ms = this.two ? 300 : 320, mx = W - ms - 40, my = this.two ? H / 2 - ms / 2 : 130;
    ctx.fillStyle = 'rgba(20,10,40,0.55)'; roundRect(mx - 20, my - 20, ms + 40, ms + 40, 24); ctx.fill();
    drawMinimap(this.track, mx, my, ms, this.racers);
    if (this.phase === 'count') {
      const n = Math.ceil(3 - this.t);
      text(String(n), W / 2, H / 2, 260 - (this.t % 1) * 80, '#ffe066', 'center', '#3a1260', 24);
    } else if (this.phase === 'race' && this.raceT < 1) text('GO!', W / 2, H / 2, 260, '#7dff6a', 'center', '#3a1260', 24);
    if (this.paused) {
      ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(0, 0, W, H);
      text('PAUSED', W / 2, H / 2 - 60, 130, '#ffe066');
      text('A / START: RESUME      B / BACK: QUIT TO MENU', W / 2, H / 2 + 60, 38, '#fff');
    }
  },
  drawView(me, vx, vy, w, h, slot) {
    const T = this.track, N = T.N;
    ctx.save(); ctx.beginPath(); ctx.rect(vx, vy, w, h); ctx.clip(); ctx.translate(vx, vy);
    const def = T.def, horizon = h * 0.42, spriteK = Math.min(w / 2, h);
    // Camera sits behind the kart.
    const camZ = me.z - PLAYER_Z;
    const camZw = ((camZ % T.length) + T.length) % T.length;
    const base = T.segs[Math.floor(camZw / SEG) % N], basePct = (camZw % SEG) / SEG;
    const pSeg = T.segs[Math.floor(me.z / SEG) % N], pPct = (me.z % SEG) / SEG;
    const playerY = pSeg.p1.world.y + (pSeg.p2.world.y - pSeg.p1.world.y) * pPct;
    // Sky and far hills (they slide sideways in curves).
    this.skyOff[slot] = (this.skyOff[slot] || 0) + pSeg.curve * (me.speed / MAX_SPEED) * 0.0016;
    const sg = ctx.createLinearGradient(0, 0, 0, horizon); sg.addColorStop(0, def.sky[0]); sg.addColorStop(1, def.sky[1]);
    ctx.fillStyle = sg; ctx.fillRect(0, 0, w, horizon + 2);
    for (const [col, amp, freq, yOff, par] of [[def.hill2, 0.16, 3, 0.0, 0.5], [def.hill, 0.11, 5, 0.04, 1]]) {
      ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(0, horizon + 2);
      const off = this.skyOff[slot] * par * w;
      for (let x = 0; x <= w; x += 24) {
        const u = (x + off) / w * Math.PI * 2;
        ctx.lineTo(x, horizon - h * (yOff + amp * (0.55 + 0.45 * Math.sin(u * freq / 2) * Math.cos(u * freq / 3.1))));
      }
      ctx.lineTo(w, horizon + 2); ctx.fill();
    }
    ctx.fillStyle = def.grass[0]; ctx.fillRect(0, horizon, w, h - horizon);
    // Road, segment by segment, near to far.
    let maxy = h, x = 0, dx = -(base.curve * basePct);
    const camX = me.x * ROAD_W, camY = playerY + CAM_H;
    for (let n = 0; n < DRAW_DIST; n++) {
      const seg = T.segs[(base.index + n) % N];
      const loop = seg.index < base.index ? T.length : 0;
      project(seg.p1, camX - x, camY, camZw - loop, w, h, horizon);
      project(seg.p2, camX - x - dx, camY, camZw - loop, w, h, horizon);
      x += dx; dx += seg.curve;
      seg.clip = maxy; seg.fog = n / DRAW_DIST;
      const p1 = seg.p1.screen, p2 = seg.p2.screen;
      if (seg.p1.camera.z <= CAM_DEPTH || p2.y >= p1.y || p2.y >= maxy) continue;
      const d = seg.dark;
      ctx.fillStyle = def.grass[d]; ctx.fillRect(0, p2.y, w, p1.y - p2.y);
      const r1 = p1.w / 6, r2 = p2.w / 6;
      poly(p1.x - p1.w - r1, p1.y, p1.x - p1.w, p1.y, p2.x - p2.w, p2.y, p2.x - p2.w - r2, p2.y, def.rumble[d]);
      poly(p1.x + p1.w + r1, p1.y, p1.x + p1.w, p1.y, p2.x + p2.w, p2.y, p2.x + p2.w + r2, p2.y, def.rumble[d]);
      poly(p1.x - p1.w, p1.y, p1.x + p1.w, p1.y, p2.x + p2.w, p2.y, p2.x - p2.w, p2.y, seg.index < 2 || seg.index === N - 1 ? (d ? '#111' : '#fff') : def.road[d]);
      if (!d && seg.index >= 2) {
        const l1 = p1.w / 40, l2 = p2.w / 40;
        for (const f of [-1 / 3, 1 / 3]) poly(p1.x + p1.w * 2 * f - l1, p1.y, p1.x + p1.w * 2 * f + l1, p1.y, p2.x + p2.w * 2 * f + l2, p2.y, p2.x + p2.w * 2 * f - l2, p2.y, def.lane);
      }
      if (seg.fog > 0.55) { ctx.globalAlpha = Math.min(0.85, (seg.fog - 0.55) * 2.2); ctx.fillStyle = def.fog; ctx.fillRect(0, p2.y, w, p1.y - p2.y); ctx.globalAlpha = 1; }
      maxy = p1.y;
    }
    // Sprites far to near: props, item boxes and other karts.
    const byseg = new Map();
    for (const r of this.racers) if (r !== me) {
      const k = Math.floor(((r.z % T.length) + T.length) % T.length / SEG) % N;
      if (!byseg.has(k)) byseg.set(k, []); byseg.get(k).push(r);
    }
    const itemsBySeg = new Map(); for (const it of T.items) if (!it.taken.has(me)) { if (!itemsBySeg.has(it.seg)) itemsBySeg.set(it.seg, []); itemsBySeg.get(it.seg).push(it); }
    for (let n = DRAW_DIST - 1; n > 0; n--) {
      const seg = T.segs[(base.index + n) % N], p1 = seg.p1.screen;
      if (seg.p1.camera.z <= CAM_DEPTH) continue;
      ctx.save(); ctx.beginPath(); ctx.rect(0, 0, w, seg.clip); ctx.clip();
      const s = p1.scale;
      for (const pr of seg.props) {
        const px = p1.x + s * pr.offset * ROAD_W * w / 2;
        drawProp(pr.kind, px, p1.y, s * spriteK);
      }
      for (const it of itemsBySeg.get(seg.index) || []) drawItemBox(p1.x + s * it.x * ROAD_W * w / 2, p1.y, 300 * s * spriteK, this.raceT + it.x);
      for (const r of byseg.get(seg.index) || []) {
        const pct = (r.z % SEG) / SEG, p2 = seg.p2.screen;
        const sx = p1.x + (p2.x - p1.x) * pct, sy = p1.y + (p2.y - p1.y) * pct, sc = s + (seg.p2.screen.scale - s) * pct;
        const view = r.boost > 0 ? 'boost' : r.steer < -0.3 ? 'left' : r.steer > 0.3 ? 'right' : 'back';
        drawKart(r.id, view, sx + sc * r.x * ROAD_W * w / 2, sy, KART_WORLD_H * sc * spriteK);
      }
      ctx.restore();
    }
    // Your kart.
    const bounce = me.speed > 100 ? Math.sin(this.raceT * 30) * (me.offroad ? 6 : 1.5) : 0;
    const view = me.boost > 0 ? 'boost' : me.steer < 0 ? 'left' : me.steer > 0 ? 'right' : 'back';
    const mySize = KART_WORLD_H * (1 / CAM_H) * spriteK;
    drawKart(me.id, view, w / 2, h - h * 0.035 + bounce, mySize);
    if (me.boost > 0) { // speed lines
      ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 4;
      for (let i = 0; i < 14; i++) { const a = (i / 14) * Math.PI * 2 + this.raceT * 3, r0 = h * 0.45, r1 = h * 0.7; ctx.beginPath(); ctx.moveTo(w / 2 + Math.cos(a) * r0 * 2, horizon + Math.sin(a) * r0); ctx.lineTo(w / 2 + Math.cos(a) * r1 * 2, horizon + Math.sin(a) * r1); ctx.stroke(); }
    }
    this.drawHud(me, w, h, slot);
    ctx.restore();
  },
  drawHud(me, w, h, slot) {
    const k = h / H < 0.75 ? 0.7 : 1; // smaller HUD in split screen
    const pos = this.standings().indexOf(me) + 1;
    const col = P_COLORS[me.p];
    // Position.
    text(ordinal(pos), 40, 95 * k, 120 * k, pos === 1 ? '#ffe066' : '#fff', 'left', '#1a0f2e', 14 * k);
    text('/ ' + RACERS, 40 + 250 * k, 95 * k, 50 * k, '#fff', 'left', '#1a0f2e', 8 * k);
    text((this.two ? (me.p + 1) + 'P · ' : '') + KARTS[me.id].name, 40, 165 * k, 34 * k, col, 'left', '#1a0f2e', 6 * k);
    // Lap.
    const lap = Math.min(LAPS, Math.max(1, me.lap + 1));
    text('LAP ' + lap + '/' + LAPS, w / 2, 70 * k, 64 * k, '#fff', 'center', '#1a0f2e', 10 * k);
    // Nitro charges and speed.
    const nx = 40, ny = h - 60 * k;
    text('NITRO', nx, ny - 56 * k, 30 * k, '#ffe066', 'left', '#1a0f2e', 6 * k);
    for (let i = 0; i < NITRO_MAX; i++) {
      const have = i < me.nitro;
      ctx.fillStyle = have ? '#ff8a1f' : 'rgba(255,255,255,0.18)'; roundRect(nx + i * 70 * k, ny - 34 * k, 58 * k, 58 * k, 12 * k); ctx.fill();
      ctx.lineWidth = 4; ctx.strokeStyle = have ? '#ffe066' : 'rgba(255,255,255,0.4)'; ctx.stroke();
      if (have) text('N', nx + i * 70 * k + 29 * k, ny - 4 * k, 36 * k, '#fff', 'center', '#7a2a00', 6 * k);
    }
    if (me.nitro > 0) text('X: USE NITRO', nx + 230 * k, ny - 4 * k, 28 * k, '#fff', 'left', '#1a0f2e', 6 * k);
    const sw = 300 * k, sx = w - sw - (this.two ? 420 : 400), sy = h - 70 * k;
    ctx.fillStyle = 'rgba(20,10,40,0.7)'; roundRect(sx, sy, sw, 34 * k, 17 * k); ctx.fill();
    ctx.fillStyle = me.boost > 0 ? '#ff8a1f' : '#38d9ff'; roundRect(sx, sy, sw * Math.min(1, me.speed / (MAX_SPEED * NITRO_SPEED)), 34 * k, 17 * k); ctx.fill();
    text(Math.round(me.speed / MAX_SPEED * 180) + ' km/h', sx + sw / 2, sy - 22 * k, 30 * k, '#fff', 'center', '#1a0f2e', 6 * k);
    if (me.popT > 0) text(me.popText, w / 2, h * 0.32, 90 * k, me.popText === 'FINISH!' ? '#ffe066' : '#fff', 'center', '#3a1260', 14 * k);
    if (me.finished && this.phase === 'race') text('WAITING FOR THE OTHERS…', w / 2, h * 0.45, 40 * k, '#fff');
    if (me.offroad && me.speed > 200) text('OFF ROAD!', w / 2, h * 0.6, 40 * k, '#ff6a3d');
  },
};

// ---------------------------------------------------------------------------
// Podium: 1st, 2nd and 3rd on the stands
// ---------------------------------------------------------------------------
const PodiumScene = {
  padLayout: 'race',
  enter() {
    this.t = 0; this.confetti = [];
    for (let i = 0; i < 160; i++) this.confetti.push({ x: Math.random() * W, y: -Math.random() * H, vy: 120 + Math.random() * 200, vx: -40 + Math.random() * 80, r: Math.random() * 6, c: ['#ff4d4d', '#ffe066', '#38b6ff', '#7dff6a', '#ff5ec8'][i % 5] });
    playMusic('select', 0.7);
    [0, 0.15, 0.3].forEach(d => setTimeout(() => sfx('lock'), d * 1000));
  },
  update(dt) {
    this.t += dt;
    for (const c of this.confetti) { c.y += c.vy * dt; c.x += c.vx * dt + Math.sin(this.t * 3 + c.r) * 0.6; if (c.y > H) { c.y = -20; c.x = Math.random() * W; } }
    if (this.t > 1.2 && anyPressed('confirm')) go(RaceScene);
    else if (this.t > 1.2 && anyPressed('back')) { go(MenuScene); }
  },
  label(r) { return r.human ? (r.p + 1) + 'P' : 'CPU'; },
  draw() {
    const g = ctx.createRadialGradient(W / 2, H * 0.4, 100, W / 2, H * 0.5, W * 0.7);
    g.addColorStop(0, '#5a2a9a'); g.addColorStop(1, '#140a28'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    // Spotlights.
    ctx.save(); ctx.globalAlpha = 0.12; ctx.fillStyle = '#fff';
    for (const [x0, x1] of [[W / 2 - 60, W / 2], [W / 2 - 560, W / 2 - 480], [W / 2 + 480, W / 2 + 560]]) { ctx.beginPath(); ctx.moveTo(x0 + 30, 0); ctx.lineTo(x1 - 300, 900); ctx.lineTo(x1 + 300, 900); ctx.closePath(); ctx.fill(); }
    ctx.restore();
    text('RACE RESULTS', W / 2, 100, 96, '#ffe066', 'center', '#3a1260', 14);
    const res = game.raceResults || [];
    // Stands: 2nd left, 1st middle (tallest), 3rd right.
    const stands = [{ place: 2, x: W / 2 - 460, hgt: 230, col: '#c9d3e0' }, { place: 1, x: W / 2, hgt: 330, col: '#ffd24a' }, { place: 3, x: W / 2 + 460, hgt: 160, col: '#d88a4a' }];
    const base = 940;
    for (const s of stands) {
      const r = res[s.place - 1]; if (!r) continue;
      const top = base - s.hgt, sw = 380;
      ctx.fillStyle = s.col; roundRect(s.x - sw / 2, top, sw, s.hgt, 18); ctx.fill();
      ctx.fillStyle = 'rgba(0,0,0,0.18)'; ctx.fillRect(s.x - sw / 2, top + 30, sw, 10);
      text(String(s.place), s.x, top + s.hgt / 2 + 20, 130, '#fff', 'center', 'rgba(0,0,0,0.35)', 12);
      // The winner bounces.
      const hop = s.place === 1 ? Math.abs(Math.sin(this.t * 4)) * 26 : Math.abs(Math.sin(this.t * 3 + s.place)) * 8;
      drawKart(r.id, 'front', s.x, top + 6 - hop, s.place === 1 ? 330 : 280);
      ctx.fillStyle = 'rgba(20,10,40,0.85)'; roundRect(s.x - 200, base + 14, 400, 50, 25); ctx.fill();
      text(this.label(r) + ' · ' + KARTS[r.id].name, s.x, base + 40, 26, r.human ? P_COLORS[r.p] : '#fff');
    }
    // Everyone else.
    res.slice(3).forEach((r, i) => text(ordinal(i + 4) + '  ' + this.label(r) + ' · ' + KARTS[r.id].name, 60, 300 + i * 50, 30, r.human ? P_COLORS[r.p] : '#c8b8ff', 'left'));
    for (const c of this.confetti) { ctx.fillStyle = c.c; ctx.fillRect(c.x, c.y, 10, 16); }
    if (this.t > 1.2) text('A: RACE AGAIN      B: MENU', W / 2, H - 22, 34, '#ffe066');
  },
};
