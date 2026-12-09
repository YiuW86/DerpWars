// DerpWars — Derpedia (character library + move list with live demos) and the Jukebox.
// Loaded after game.js and uses its globals (CHARS, Fighter, FightScene, input, text, …).
'use strict';

// ---------------------------------------------------------------------------
// Character profiles and move names
// ---------------------------------------------------------------------------
// style: one line about how the fighter plays. moves: names and words for the signature attack and the smash.
const PROFILES = {
  chicken: {
    title: 'THE FEATHERED LUMBERJACK',
    bio: 'Crossed the road once. The road never recovered. Carries a fire axe "for emergencies", and to Axe Chicken everything is an emergency. Has never laid an egg, only beatdowns.',
    style: 'Slow, but every chop lands like a falling tree.',
    likes: 'Corn, chopping, yelling TIMBER', dislikes: 'Drumstick jokes, early mornings (ironic)',
    attack: { name: 'TIMBERRR!', desc: 'One huge overhead axe chop. Slow to swing, hits hard and pushes the foe far away.' },
    smash: { name: 'RUNNING LUMBERJACK', desc: 'Sprint in and bring the axe down: launches the foe off the walls and breaks any guard.' },
    air: { name: 'HELICOPTER CHOP', desc: 'Chop in mid-air: the chicken flaps and hangs there, so it can chop again and again.' },
  },
  panda: {
    title: 'THE BAMBOO BRUISER',
    bio: 'Trained for years on a punching bag. The bag was a bamboo tree. The tree lost. Eats 40 kilos of bamboo a day and still makes weight. Black eyes are natural, thank you very much.',
    style: 'Fast three-punch combos, but has to get up close.',
    likes: 'Bamboo, jump rope, naps between rounds', dislikes: 'Being called "big teddy"',
    attack: { name: 'BAMBOO 1-2-3', desc: 'Jab, jab, uppercut: three quick punches in a row. Short reach, the last punch knocks back.' },
    smash: { name: 'RUNNING HAYMAKER', desc: 'Charge in and throw the combo with your whole weight behind it: the first punch launches.' },
    air: { name: 'FLYING FISTS', desc: 'Punch in mid-air to float and keep the combo going over and over.' },
  },
  fox: {
    title: 'THE SPEEDY SLINGER',
    bio: 'Calls himself a rocket scientist. Has never built a rocket. Has thrown a lot of rocks very, very fast. Thinks the tail makes him aerodynamic. It does not.',
    style: 'Fastest runner in the game. Quick, light rock shots from far away.',
    likes: 'Speed, pockets full of rocks, his own reflection', dislikes: 'Slow walkers, physics homework',
    attack: { name: 'ROCK-ET LAUNCHER', desc: 'Flings a rock straight ahead. It flies fast and far, but does little damage. Keep them coming!' },
    smash: { name: 'FASTBALL SPECIAL', desc: 'Throw on the run: the rock flies even faster and launches whoever it hits.' },
    air: { name: 'SKY PEBBLES', desc: 'Throw in mid-air to hang there and rain rocks down.' },
  },
  hamster: {
    title: 'THE POCKET ARTILLERY',
    bio: 'Stuffs its cheeks with seeds and rockets. Mostly rockets. Tiny body, big boom, even bigger recoil. Runs on a wheel at night to charge the bazooka (it is not electric).',
    style: 'Slowest fighter. Huge rockets that also push the hamster backwards.',
    likes: 'Sunflower seeds, explosions, cozy tubes', dislikes: 'Cats, vacuum cleaners, "aww, so cute"',
    attack: { name: 'CHEEK ROCKET', desc: 'Fires a big rocket. Hits very hard, but reloading is slow and the recoil shoves you back.' },
    smash: { name: 'MEGA ROCKET', desc: 'Fire on the run: a faster rocket that launches the foe across the stage.' },
    air: { name: 'AIR STRIKE', desc: 'Fire in mid-air to hover for a moment (the recoil still pushes you back).' },
  },
  raccoon: {
    title: 'KNIGHT OF THE BIN TABLE',
    bio: 'Was knighted by a garbage can and took it very, very seriously. Defends the weak, then steals their snacks. The mask is not a disguise. Probably.',
    style: 'All-rounder: good reach and a two-hit sword combo.',
    likes: 'Shiny coins, honor, leftover pizza', dislikes: 'Bin lids that lock, bath time',
    attack: { name: 'TRASH SLASH', desc: 'Two sword slashes in a row. Good reach; the second slash pushes harder.' },
    smash: { name: 'CHARGING KNIGHT', desc: 'Charge in like a true knight: the first slash launches the foe into the walls.' },
    air: { name: 'FALLING STAR', desc: 'Slash in mid-air to hover and chain slashes.' },
  },
  frog: {
    title: 'THE HOPPING WALL',
    bio: 'Jumps higher than anyone and throws its shield like a frisbee. Nobody ever taught it to catch, so it just licks the shield back. Ribbit is its war cry. And its only word.',
    style: 'Best jumper. The shield is a boomerang that can hit going out and coming back.',
    likes: 'Flies, frisbee, rainy days', dislikes: 'Salt, being kissed by strangers',
    attack: { name: 'FRISBEE OF JUSTICE', desc: 'Throws the shield like a boomerang. It can hit on the way out AND on the way back, but you must wait until it returns.' },
    smash: { name: 'SUPER FRISBEE', desc: 'Throw on the run: a faster shield that launches the first foe it hits.' },
    air: { name: 'LILY PAD TOSS', desc: 'Throw in mid-air to hover while the shield flies.' },
  },
  cat: {
    title: 'THE ORIGAMI MENACE',
    bio: 'Folds paper planes out of homework, receipts and your tax forms. Knocks things off tables for fun and does not feel sorry. Has nine lives and spent eight of them napping.',
    style: 'Slow, wavy paper planes that are hard to jump over.',
    likes: 'Boxes, paper, knocking cups over', dislikes: 'Water, Mondays, closed doors',
    attack: { name: 'HOMEWORK AIRLINES', desc: 'Folds and throws a paper plane. It flies slowly in waves, so it is hard to dodge.' },
    smash: { name: 'FIRST CLASS', desc: 'Throw on the run: a faster plane that launches the foe on impact.' },
    air: { name: 'PAPER SKIES', desc: 'Throw in mid-air to hover and send planes from above.' },
  },
};

// The moves every fighter has. combo: what to press (X = attack, A = jump, B = block; ◀▶ = a direction).
// demo: a script for the live animation. Each step lasts `d` seconds, holds `hold` and presses `press` at its start.
// Steps with `foe` drive the training partner instead.
function movesFor(id) {
  const P = PROFILES[id], c = CHAR_BY_ID[id];
  const shoots = !!c.atk.shoot;
  const hits = c.atk.hits ? Object.values(c.atk.hits) : [];
  const shot = shoots ? PROJ[Object.values(c.atk.shoot)[0]] : null;
  const dmg = shoots ? shot.dmg : hits.reduce((s, h) => s + h.dmg, 0);
  const reach = shoots ? 'FAR (SHOT)' : Math.max(...hits.map(h => h.range)) + ' PX';
  return [
    { name: P.attack.name, kind: 'ATTACK', combo: ['X'], desc: P.attack.desc, info: `DAMAGE ${dmg}${hits.length > 1 ? ' (' + hits.map(h => h.dmg).join('+') + ')' : ''} · REACH ${reach}`,
      demo: { me: 560, foe: shoots ? 1450 : 820, steps: [{ d: 0.5 }, { d: 1.6, press: ['attack'] }] } },
    { name: P.smash.name, kind: 'SMASH', combo: ['HOLD ◀/▶', 'X'], desc: P.smash.desc + ' Hold a direction until you run and start to glow, then press X.', info: `DAMAGE ×1.5 · LAUNCHES · BREAKS BLOCK`,
      demo: { me: 250, foe: shoots ? 1500 : 1050, steps: [{ d: 0.4 }, { d: 0.55, hold: ['right'] }, { d: 2.4, hold: ['right'], press: ['attack'] }] } },
    { name: P.air.name, kind: 'AIR ATTACK', combo: ['A', 'X', 'X', 'X'], desc: P.air.desc + ' The hang time runs out after about a second and a half per jump.', info: 'AIR ATTACKS RECOVER FASTER',
      demo: { me: 600, foe: shoots ? 1450 : 860, steps: [{ d: 0.4 }, { d: 0.3, press: ['jump'] }, { d: 0.45, press: ['attack'] }, { d: 0.45, press: ['attack'] }, { d: 1.6, press: ['attack'] }] } },
    { name: 'DOUBLE JUMP', kind: 'MOVE', combo: ['A', 'A'], desc: 'Jump, then jump again in mid-air to go even higher (the second jump is a bit lower).', info: `JUMP POWER ${c.jump}`,
      demo: { me: 760, foe: 1500, steps: [{ d: 0.4 }, { d: 0.35, press: ['jump'] }, { d: 1.6, press: ['jump'] }] } },
    { name: 'WALK & RUN', kind: 'MOVE', combo: ['HOLD ◀/▶'], desc: 'Hold a direction to walk. Keep holding and you break into a run (3.5× faster). A running jump keeps its speed.', info: `SPEED ${c.speed}`,
      demo: { me: 250, foe: 1700, steps: [{ d: 0.4 }, { d: 1.3, hold: ['right'] }, { d: 0.5 }, { d: 1.3, hold: ['left'] }, { d: 0.6 }] } },
    { name: 'BLOCK', kind: 'DEFENSE', combo: ['HOLD B'], desc: 'Hold B on the ground to raise your guard: blocks hits from the front. A running smash breaks it (GUARD BREAK!).', info: 'NO DAMAGE FROM THE FRONT',
      demo: { me: 640, foe: shoots ? 1450 : 900, steps: [{ d: 0.3, hold: ['block'] }, { d: 1.8, hold: ['block'], foe: ['attack'] }, { d: 0.4 }] } },
  ];
}

// Stats shown as 1-5 pips, computed from the real numbers so they stay true after balance changes.
function statsFor(id) {
  const c = CHAR_BY_ID[id];
  const cycle = c.atk.times.reduce((s, v) => s + v, 0) + c.atk.cooldown;
  // Damage of one attack: the whole combo for melee; the boomerang shield counts 1.5x (it can hit twice).
  const kind = c.atk.shoot && Object.values(c.atk.shoot)[0];
  const one = kind ? PROJ[kind].dmg * (kind === 'shield' ? 1.5 : 1) : Object.values(c.atk.hits).reduce((s, h) => s + h.dmg, 0);
  const reach = c.atk.shoot ? 5 : Math.max(...Object.values(c.atk.hits).map(h => h.range));
  const pip = (v, lo, hi) => Math.max(1, Math.min(5, Math.round(1 + 4 * (v - lo) / (hi - lo))));
  return [
    ['SPEED', pip(c.speed, 340, 480)],
    ['POWER', pip(one, 6, 16)],
    ['ATK SPEED', pip(1 / cycle, 1 / 1.15, 1 / 0.75)],
    ['REACH', c.atk.shoot ? 5 : pip(reach, 190, 260)],
    ['JUMP', pip(c.jump, 1150, 1500)],
  ];
}

// ---------------------------------------------------------------------------
// Drawing helpers
// ---------------------------------------------------------------------------
function wrapLines(str, maxW, size) {
  ctx.font = `${size}px ${FONT}`;
  const out = []; let line = '';
  for (const w of str.split(' ')) {
    const t = line ? line + ' ' + w : w;
    if (ctx.measureText(t).width > maxW && line) { out.push(line); line = w; } else line = t;
  }
  if (line) out.push(line);
  return out;
}
function wrapText(str, x, y, maxW, size, color = '#fff', lineH = size * 1.3, maxLines = 99) {
  wrapLines(str, maxW, size).slice(0, maxLines).forEach((l, i) => text(l, x, y + i * lineH, size, color, 'left', 'rgba(10,5,30,0.8)', Math.max(3, size * 0.12)));
}
// Button chips: X red, A green, B blue; anything else is a rounded box (a direction to hold).
const BTN_COLORS = { X: '#d4333b', A: '#23a34a', B: '#2f6fb0' };
function drawCombo(combo, x, y, size, align = 'left') {
  ctx.font = `${size * 0.6}px ${FONT}`;
  const widths = combo.map(k => (BTN_COLORS[k] ? size : ctx.measureText(k).width + size * 0.7));
  const gap = size * 0.55, total = widths.reduce((s, w) => s + w, 0) + gap * (combo.length - 1);
  let cx = align === 'right' ? x - total : x;
  combo.forEach((k, i) => {
    const w = widths[i];
    if (BTN_COLORS[k]) {
      ctx.fillStyle = BTN_COLORS[k]; ctx.strokeStyle = '#fff'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(cx + w / 2, y, size / 2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      text(k, cx + w / 2, y + 1, size * 0.58, '#fff', 'center', 'rgba(0,0,0,0.3)', 3);
    } else {
      ctx.fillStyle = 'rgba(80,60,140,0.95)'; ctx.strokeStyle = '#c8b8ff'; ctx.lineWidth = 3;
      roundRect(cx, y - size / 2, w, size, size / 2); ctx.fill(); ctx.stroke();
      text(k, cx + w / 2, y + 1, size * 0.5, '#fff', 'center', 'rgba(0,0,0,0.3)', 3);
    }
    if (i < combo.length - 1) text('+', cx + w + gap / 2, y, size * 0.5, '#ffe066', 'center', 'rgba(0,0,0,0.5)', 3);
    cx += w + gap;
  });
  return total;
}

// ---------------------------------------------------------------------------
// Live move demo: two real fighters in a tiny sandbox, driven by a script.
// ---------------------------------------------------------------------------
const Demo = {
  start(id, move) {
    this.id = id; this.move = move;
    this.w = Object.create(FightScene); // borrows hit / spawn / burst / projectiles from the real fight
    const w = this.w;
    w.f = [new Fighter(id, 0, move.demo.me), new Fighter(id, 1, move.demo.foe)];
    w.proj = []; w.fx = []; w.popups = []; w.shake = 0; w.phase = 'fight'; w.winner = null;
    this.keys = [{ cur: {}, prev: {} }, { cur: {}, prev: {} }];
    this.step = -1; this.stepT = 0; this.t = 0;
  },
  update(dt) {
    const m = this.move.demo;
    // Next step of the script.
    this.stepT -= dt;
    if (this.stepT <= 0) {
      this.step++;
      if (this.step >= m.steps.length) { this.start(this.id, this.move); return; } // loop
      this.stepT = m.steps[this.step].d;
      this.fresh = true;
    }
    const s = m.steps[this.step];
    const mine = {}, foe = {};
    (s.hold || []).forEach(a => { mine[a] = true; });
    if (this.fresh) { (s.press || []).forEach(a => { mine[a] = true; }); }
    (s.foe || []).forEach(a => { foe[a] = (this.t * 2.2) % 1 < 0.1; }); // the partner attacks again and again
    this.fresh = false;
    for (let p = 0; p < 2; p++) { this.keys[p].prev = this.keys[p].cur; this.keys[p].cur = p === 0 ? mine : foe; }
    // Run the fighters with the scripted buttons in place of the real ones.
    const real = input.map(i => ({ cur: i.cur, prev: i.prev, cpu: i.cpu }));
    for (let p = 0; p < 2; p++) { input[p].cur = this.keys[p].cur; input[p].prev = this.keys[p].prev; }
    const muted = sfxMuted; sfxMuted = true;
    const w = this.w, [a, b] = w.f;
    a.update(dt, w, b); b.update(dt, w, a);
    w.updateProjectiles(dt);
    for (const e of w.fx) { e.t += dt; e.x += e.vx * dt; e.y += e.vy * dt; e.vy += 1400 * dt; }
    w.fx = w.fx.filter(e => e.t < e.life);
    for (const pu of w.popups) { pu.t += dt; pu.y -= 120 * dt; }
    w.popups = w.popups.filter(pu => pu.t < 0.9);
    w.shake = Math.max(0, w.shake - dt * 60);
    sfxMuted = muted;
    for (let p = 0; p < 2; p++) Object.assign(input[p], real[p]);
    // Nobody gets knocked out in a demo.
    for (const f of w.f) { if (f.hp < 100 && f.state !== 'launched') f.hp = 100; f.shownHp = f.hp; }
    this.t += dt;
  },
  // Draw the sandbox into a screen rectangle; the camera shows the floor and a bit above the fighters.
  draw(x, y, w, h, bg) {
    const k = w / W, top = GROUND - h / k + 70;
    ctx.save(); roundRect(x, y, w, h, 20); ctx.clip();
    ctx.translate(x, y); ctx.scale(k, k); ctx.translate(0, -top);
    if (this.w.shake > 0) ctx.translate((Math.random() - 0.5) * this.w.shake, 0);
    drawCover(IMG[bg]);
    ctx.fillStyle = 'rgba(0,0,0,0.15)'; ctx.fillRect(0, top, W, h / k);
    const wd = this.w;
    wd.f.forEach(f => f.draw());
    wd.proj.forEach(pr => wd.drawProjectile(pr));
    for (const e of wd.fx) { ctx.globalAlpha = 1 - e.t / e.life; ctx.fillStyle = e.color; ctx.beginPath(); ctx.arc(e.x, e.y, e.r, 0, Math.PI * 2); ctx.fill(); }
    ctx.globalAlpha = 1;
    for (const pu of wd.popups) { ctx.globalAlpha = Math.min(1, (0.9 - pu.t) * 4); text(pu.text, Math.max(300, Math.min(W - 300, pu.x)), pu.y, 110, '#ff8a1f', 'center', '#3a1260', 14); }
    ctx.globalAlpha = 1;
    ctx.restore();
  },
};

// ---------------------------------------------------------------------------
// Derpedia: ◀ ▶ picks a fighter, ▲ ▼ picks a move (the demo plays on the right).
// ---------------------------------------------------------------------------
const LibraryScene = {
  from: 'top', // 'top' = main menu, 'fight' = the fight's mode list
  enter() { this.i = this.i || 0; this.m = 0; this.t = 0; this.load(); playMusic('select', 0.6); input[1].cpu = null; },
  load() { const id = CHARS[this.i].id; this.moves = movesFor(id); this.m = Math.min(this.m, this.moves.length - 1); Demo.start(id, this.moves[this.m]); this.swap = 0.25; },
  update(dt) {
    this.t += dt; this.swap = Math.max(0, this.swap - dt);
    const n = CHARS.length;
    if (anyPressed('left')) { this.i = (this.i + n - 1) % n; sfx('move'); this.load(); }
    else if (anyPressed('right')) { this.i = (this.i + 1) % n; sfx('move'); this.load(); }
    else if (anyPressed('up')) { this.m = (this.m + this.moves.length - 1) % this.moves.length; sfx('move'); Demo.start(CHARS[this.i].id, this.moves[this.m]); }
    else if (anyPressed('down')) { this.m = (this.m + 1) % this.moves.length; sfx('move'); Demo.start(CHARS[this.i].id, this.moves[this.m]); }
    else if (anyPressed('back') && this.t > 0.25) { sfx('back'); if (this.from === 'top') game.game = null; go(MenuScene); return; }
    Demo.update(dt);
  },
  draw() {
    drawCover(IMG.select);
    ctx.fillStyle = 'rgba(10,5,30,0.82)'; ctx.fillRect(0, 0, W, H);
    const c = CHARS[this.i], P = PROFILES[c.id];
    // Header.
    text('DERPEDIA', W / 2, 46, 52, '#ffe066', 'center', '#3a1260', 8);
    text((this.i + 1) + ' / ' + CHARS.length, W - 40, 46, 30, '#c8b8ff', 'right');
    // Left: name, portrait, stats, bio.
    const lx = 60;
    text('◀', 30, 150, 44, '#fff'); text('▶', 860, 150, 44, '#fff');
    text(c.name, lx + 10, 150, 66, '#fff', 'left', '#3a1260', 10);
    text(P.title, lx + 12, 210, 30, '#ffe066', 'left');
    const bob = Math.sin(this.t * 2.4) * 6, a = 1 - this.swap / 0.25;
    // Fit the portrait in a box left of the stats (some carry wide weapons).
    const img = IMG[c.id + '_portrait'];
    if (img) { const ph = Math.min(470, 400 * img.height / img.width); drawPortrait(c.id, 225, 740 + bob, ph, 'R', a); }
    const sx = 450;
    text('STATS', sx, 290, 30, '#c8b8ff', 'left');
    statsFor(c.id).forEach(([label, v], k) => {
      const y = 340 + k * 58;
      text(label, sx, y, 24, '#fff', 'left');
      for (let q = 0; q < 5; q++) {
        ctx.fillStyle = q < v ? '#ffb020' : 'rgba(255,255,255,0.18)';
        roundRect(sx + 175 + q * 44, y - 13, 36, 26, 8); ctx.fill();
      }
    });
    wrapText(P.style, sx, 650, 400, 24, '#9fe6ff', 32, 3);
    ctx.fillStyle = 'rgba(40,20,80,0.85)'; roundRect(40, 770, 820, 270, 24); ctx.fill();
    wrapText(P.bio, 66, 808, 770, 25, '#fff', 33, 5);
    text('♥ ' + P.likes, 66, 985, 22, '#ffb3c8', 'left');
    text('✖ ' + P.dislikes, 66, 1017, 22, '#c8b8ff', 'left');
    // Right: live demo + move list.
    const rx = 900, rw = 980, dh = Math.round(rw * 0.42);
    Demo.draw(rx, 90, rw, dh, MAPS[this.i % MAPS.length].id);
    ctx.save(); ctx.lineWidth = 6; ctx.strokeStyle = '#ffe066'; roundRect(rx, 90, rw, dh, 20); ctx.stroke(); ctx.restore();
    const mv = this.moves[this.m];
    ctx.fillStyle = 'rgba(20,10,40,0.8)'; roundRect(rx + 16, 104, 300, 44, 22); ctx.fill();
    text('▶ LIVE DEMO', rx + 166, 127, 24, '#ff8a1f');
    const ly = 90 + dh + 20, rowH = 56;
    this.moves.forEach((m, k) => {
      const y = ly + k * rowH, sel = k === this.m;
      ctx.fillStyle = sel ? 'rgba(255,138,31,0.95)' : 'rgba(40,20,80,0.85)';
      roundRect(rx, y, rw, rowH - 8, 16); ctx.fill();
      text(m.kind, rx + 20, y + 24, 18, sel ? '#fff3c0' : '#9a8acc', 'left');
      text(m.name, rx + 170, y + 24, sel ? 30 : 27, '#fff', 'left');
      drawCombo(m.combo, rx + rw - 20, y + 24, 34, 'right');
    });
    const dy = ly + this.moves.length * rowH + 4;
    ctx.fillStyle = 'rgba(40,20,80,0.85)'; roundRect(rx, dy, rw, H - 40 - dy, 20); ctx.fill();
    wrapText(mv.desc, rx + 22, dy + 30, rw - 44, 24, '#fff', 31, 3);
    text(mv.info, rx + 22, H - 64, 22, '#ffe066', 'left');
    // Footer.
    text('◀ ▶ FIGHTER    ▲ ▼ MOVE    B: BACK      KEYBOARD: X = F / ENTER · A = W / ↑ · B = G / BACKSPACE', W / 2, H - 16, 20, 'rgba(255,255,255,0.7)');
  },
};

// ---------------------------------------------------------------------------
// Jukebox: listen to the songs.
// ---------------------------------------------------------------------------
const fmtTime = s => (isFinite(s) ? Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0') : '-:--');
const JukeboxScene = {
  enter() {
    this.t = 0; this.sel = Math.max(0, SONGS.findIndex(s => TRACKS[s.id] === music));
    this.playing = !music.paused; this.dance = CHARS.map((c, i) => i);
  },
  leave() { TRACKS[SONGS[this.sel].id].loop = true; },
  play(i) {
    const id = SONGS[i].id;
    if (music === TRACKS[id] && !music.paused) { music.pause(); wantMusic = false; this.playing = false; return; }
    if (music !== TRACKS[id]) { music.pause(); music = TRACKS[id]; music.currentTime = 0; }
    music.volume = 0.8; wantMusic = true; this.playing = true;
    music.play().catch(() => {});
  },
  update(dt) {
    this.t += dt;
    const n = SONGS.length;
    if (anyPressed('up')) { this.sel = (this.sel + n - 1) % n; sfx('move'); }
    if (anyPressed('down')) { this.sel = (this.sel + 1) % n; sfx('move'); }
    if (anyPressed('confirm') && this.t > 0.2) this.play(this.sel);
    const nowId = SONGS.find(s => TRACKS[s.id] === music);
    if (nowId && (anyPressed('left') || anyPressed('right'))) {
      const d = anyPressed('left') ? -10 : 10;
      try { music.currentTime = Math.max(0, Math.min((music.duration || 0) - 1, music.currentTime + d)); } catch (e) {}
    }
    if (anyPressed('back') && this.t > 0.25) { sfx('back'); game.game = null; wantMusic = true; go(MenuScene); }
    this.playing = !music.paused;
  },
  draw() {
    drawCover(IMG.select);
    ctx.fillStyle = 'rgba(10,5,30,0.8)'; ctx.fillRect(0, 0, W, H);
    text('JUKEBOX', W / 2, 90, 100, '#ffe066', 'center', '#3a1260', 14);
    const now = SONGS.find(s => TRACKS[s.id] === music);
    // Equalizer bars (just for show), bouncing while a song plays.
    const bars = 40, bw = 30, gap = 10, ex = W / 2 - (bars * (bw + gap) - gap) / 2, ey = 470;
    const tt = this.t;
    for (let i = 0; i < bars; i++) {
      const v = this.playing ? 0.25 + 0.75 * Math.abs(Math.sin(tt * (2.1 + (i % 7) * 0.6) + i * 1.7) * Math.sin(tt * 1.3 + i * 0.4)) : 0.05;
      const h = 20 + v * 190;
      const g = ctx.createLinearGradient(0, ey - h, 0, ey);
      g.addColorStop(0, '#ff4d6a'); g.addColorStop(0.5, '#ffb020'); g.addColorStop(1, '#7dff6a');
      ctx.fillStyle = g; roundRect(ex + i * (bw + gap), ey - h, bw, h, 8); ctx.fill();
    }
    // Now playing + progress.
    text(now ? (this.playing ? '♪ NOW PLAYING' : '❚❚ PAUSED') : '', W / 2, 190, 34, '#c8b8ff');
    if (now) {
      text(now.name, W / 2, 245, 56, '#fff');
      const px = W / 2 - 500, py = 515, pw = 1000;
      const dur = music.duration, cur = music.currentTime;
      ctx.fillStyle = 'rgba(255,255,255,0.18)'; roundRect(px, py, pw, 14, 7); ctx.fill();
      if (isFinite(dur) && dur > 0) { ctx.fillStyle = '#ffe066'; roundRect(px, py, pw * cur / dur, 14, 7); ctx.fill(); }
      text(fmtTime(cur), px - 20, py + 7, 26, '#fff', 'right'); text(fmtTime(dur), px + pw + 20, py + 7, 26, '#fff', 'left');
    }
    // Song list.
    SONGS.forEach((s, i) => {
      const y = 590 + i * 110, sel = i === this.sel, isNow = now === s;
      ctx.save(); if (sel) { ctx.shadowColor = '#ffe066'; ctx.shadowBlur = 24; }
      ctx.fillStyle = sel ? '#ff8a1f' : 'rgba(40,20,80,0.92)'; roundRect(W / 2 - 470, y, 940, 92, 26); ctx.fill();
      ctx.lineWidth = sel ? 8 : 4; ctx.strokeStyle = sel ? '#ffe066' : '#8a6aff'; ctx.stroke(); ctx.restore();
      text((isNow ? (this.playing ? '♪ ' : '❚❚ ') : '') + s.name, W / 2 - 440, y + 34, 38, '#fff', 'left');
      text(s.desc, W / 2 - 440, y + 70, 22, sel ? '#fff7d0' : '#c8b8ff', 'left', 'rgba(0,0,0,0.5)', 4);
      const a = TRACKS[s.id]; text(fmtTime(a.duration), W / 2 + 440, y + 46, 30, '#fff', 'right');
    });
    // Two fighters dancing to the beat on the sides.
    const beat = this.playing ? Math.abs(Math.sin(this.t * Math.PI * 2.1)) : 0;
    const k = Math.floor(this.t / 6);
    const fit = id => { const img = IMG[id + '_portrait']; return img ? Math.min(400, 330 * img.height / img.width) : 400; };
    const l = CHARS[k % CHARS.length].id, r = CHARS[(k + 3) % CHARS.length].id;
    drawPortrait(l, 230, 1010 - beat * 40, fit(l) + beat * 16, Math.floor(this.t * 1.05) % 2 ? 'R' : 'L');
    drawPortrait(r, W - 230, 1010 - (1 - beat) * 40 * (this.playing ? 1 : 0), fit(r), Math.floor(this.t * 1.05 + 1) % 2 ? 'R' : 'L');
    text('▲ ▼ CHOOSE    A: PLAY / PAUSE    ◀ ▶: −10 s / +10 s    B: BACK', W / 2, H - 30, 30, '#ffe066');
  },
};
