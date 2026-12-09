// Online Derp Fight: two phones (the app or a browser), each running the whole game on its own screen.
// Only button presses travel over the internet. Both phones compute the same fight frame by frame:
// same rules, fixed 1/60 s steps and the same random numbers (game.js).
//
// Rollback ("GGPO style"): your own buttons are used at once (after a tiny fixed delay). The other player's
// buttons for a frame are guessed (same as their last known buttons) until the real ones arrive. If the guess
// was wrong, the fight is rewound to that frame and quickly replayed with the real buttons.
//
// Safety net: every second both phones compare a fingerprint of the fight. If they ever differ, the host sends
// its copy of the fight and the guest continues from it.
'use strict';

const NETCFG = {
  INPUT_DELAY: 2,     // frames between pressing a button and it taking effect (about 33 ms); makes rollbacks rarer
  MAX_ROLLBACK: 8,    // how many frames we may run ahead of the other player's last known buttons
  SEND_FRAMES: 12,    // every packet repeats the last 12 frames of buttons, so a lost packet doesn't matter
  CHECK_EVERY: 60,    // compare fingerprints once a second
  KEEP_STATES: 300,   // frames of saved fight kept for rewinding and re-syncing (5 s)
  LOST_AFTER: 6000,   // ms without any message: the connection is gone
  CODE_LEN: 4,
  CODE_CHARS: 'ACDEFHJKMNPRTUVWXY3479', // no look-alikes (O/0, I/1, B/8, S/5, Z/2, G/6)
  PEER_PREFIX: 'derpwars-vs-',
};

// Test options in the address: ?peer=host:port (own PeerJS server), ?netlag=ms and ?netloss=0.1 (simulate a bad line).
const NETOPT = (() => {
  const q = new URLSearchParams(location.search), o = {};
  const ph = q.get('peer');
  if (ph) { const [host, port] = ph.split(':'); o.peer = { host, port: +port || 9000, path: '/', secure: false }; }
  o.lag = +q.get('netlag') || 0; o.loss = +q.get('netloss') || 0;
  return o;
})();

// Bits <-> button sets.
const encodeButtons = cur => ACTIONS.reduce((b, a, i) => b | (cur[a] ? 1 << i : 0), 0);
const decodeButtons = b => Object.fromEntries(ACTIONS.map((a, i) => [a, !!(b & (1 << i))]));
// Any local device counts for the local player (touch buttons, keyboard, gamepad, phone pad).
const localButtons = () => { const o = {}; for (const a of ACTIONS) o[a] = !!(input[0].cur[a] || input[1].cur[a]); return o; };
const localPressed = a => pressed(0, a) || pressed(1, a);

// FNV-1a fingerprint of a saved fight.
function fingerprint(st) {
  const s = JSON.stringify(st); let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193); }
  return h >>> 0;
}

// ---------------------------------------------------------------------------
// Connection (PeerJS). The host's peer id is derived from the 4-letter code.
// Two channels: "ctl" (reliable, in order) for menus and checks, "inp" (unreliable) for buttons.
// ---------------------------------------------------------------------------
const Net = window.Net = {
  status: 'idle', // idle | starting | hosting | joining | connected | lost | error
  me: 0, code: '', error: '', rtt: 80, lastHeard: 0,
  peer: null, ctl: null, inp: null,

  available() { return typeof Peer !== 'undefined'; },
  makeCode() { let c = ''; for (let i = 0; i < NETCFG.CODE_LEN; i++) c += NETCFG.CODE_CHARS[Math.floor(Math.random() * NETCFG.CODE_CHARS.length)]; return c; },
  newPeer(id) { return id ? new Peer(id, { debug: 0, ...(NETOPT.peer || {}) }) : new Peer({ debug: 0, ...(NETOPT.peer || {}) }); },

  host() {
    this.leave(true);
    this.me = 0; this.code = this.makeCode(); this.status = 'starting'; this.error = '';
    const peer = this.peer = this.newPeer(NETCFG.PEER_PREFIX + this.code);
    peer.on('open', () => { if (this.peer === peer) this.status = 'hosting'; });
    peer.on('connection', conn => {
      if (this.peer !== peer) return;
      if (this.status === 'connected' || (conn.label === 'ctl' ? this.ctl : this.inp)) { conn.on('open', () => conn.close()); return; }
      if (conn.label === 'ctl') this.ctl = conn; else this.inp = conn;
      this.wire(conn);
    });
    peer.on('error', e => {
      if (this.peer !== peer) return;
      if (e.type === 'unavailable-id') { this.host(); return; } // code taken: pick another
      this.fail(e);
    });
    peer.on('disconnected', () => { try { peer.reconnect(); } catch (e) {} });
  },

  join(code) {
    this.leave(true);
    this.me = 1; this.code = code.toUpperCase(); this.status = 'joining'; this.error = '';
    const peer = this.peer = this.newPeer();
    peer.on('open', () => {
      if (this.peer !== peer) return;
      const id = NETCFG.PEER_PREFIX + this.code;
      this.ctl = peer.connect(id, { label: 'ctl', reliable: true, serialization: 'json' });
      this.inp = peer.connect(id, { label: 'inp', reliable: false, serialization: 'json' });
      this.wire(this.ctl); this.wire(this.inp);
    });
    peer.on('error', e => {
      if (this.peer !== peer) return;
      if (e.type === 'peer-unavailable') { this.status = 'error'; this.error = 'NO GAME WITH CODE ' + this.code; return; }
      this.fail(e);
    });
  },

  fail(e) {
    console.warn('online:', e.type || e);
    if (this.status === 'connected') { this.status = 'lost'; return; }
    this.status = 'error';
    this.error = e.type === 'network' || e.type === 'server-error' || e.type === 'socket-error' ? 'NO INTERNET CONNECTION' : 'COULD NOT CONNECT';
  },

  wire(conn) {
    conn.on('open', () => {
      if (this.ctl && this.inp && this.ctl.open && this.inp.open && this.status !== 'connected') {
        this.status = 'connected'; this.lastHeard = performance.now();
        this.send({ t: 'hello' });
      }
    });
    conn.on('data', d => this.receive(d));
    conn.on('close', () => { if (this.status === 'connected') this.status = 'lost'; });
    conn.on('error', () => {});
  },

  // Messages go out through a simulated bad line when testing (?netlag / ?netloss).
  rawSend(conn, msg, lossy) {
    if (!conn || !conn.open) return;
    if (lossy && NETOPT.loss && Math.random() < NETOPT.loss) return;
    if (NETOPT.lag) setTimeout(() => { try { conn.open && conn.send(msg); } catch (e) {} }, NETOPT.lag / 2);
    else try { conn.send(msg); } catch (e) {}
  },
  send(msg) { this.rawSend(this.ctl, msg, false); },
  sendInput(msg) { this.rawSend(this.inp, msg, true); },

  receive(d) {
    if (!d || typeof d !== 'object') return;
    this.lastHeard = performance.now();
    switch (d.t) {
      case 'ping': this.send({ t: 'pong', ts: d.ts }); return;
      case 'pong': { const r = performance.now() - d.ts; this.rtt = this.rtt * 0.8 + r * 0.2; return; }
      case 'bye': this.status = 'lost'; return;
      case 'in': Rollback.receive(d); return;
      case 'sum': case 'needsync': case 'resync': Rollback.control(d); return;
    }
    if (scene && scene.onNet) scene.onNet(d);
  },

  // Called every step while connected: keep-alive and round-trip time.
  tick() {
    if (this.status !== 'connected') return;
    const now = performance.now();
    if (!this.lastPing || now - this.lastPing > 1000) { this.lastPing = now; this.send({ t: 'ping', ts: now }); }
    if (now - this.lastHeard > NETCFG.LOST_AFTER) this.status = 'lost';
  },

  leave(quiet) {
    if (!quiet && this.ctl && this.ctl.open) { try { this.ctl.send({ t: 'bye' }); } catch (e) {} }
    const peer = this.peer;
    this.peer = this.ctl = this.inp = null; this.status = 'idle'; this.lastPing = 0;
    if (peer) setTimeout(() => { try { peer.destroy(); } catch (e) {} }, quiet ? 0 : 300);
  },

  joinUrl() {
    const base = typeof IN_APP !== 'undefined' && IN_APP ? 'https://yiuw86.github.io/DerpWars/' : location.origin + location.pathname;
    return base + '?join=' + this.code;
  },
};
window.addEventListener('beforeunload', () => Net.leave());

// ---------------------------------------------------------------------------
// Rollback engine for the fight.
// ---------------------------------------------------------------------------
const Rollback = {
  start() {
    const D = NETCFG.INPUT_DELAY;
    this.frame = 0;            // next frame to simulate
    this.local = [];           // my buttons per frame (never changed once sent)
    this.remote = [];          // the other player's real buttons per frame, as they arrive
    this.used = [];            // the other player's buttons used when the frame was simulated (real or guessed)
    this.states = [];          // saved fight at the start of each frame
    for (let i = 0; i < D; i++) { this.local[i] = 0; this.remote[i] = 0; }
    this.lastRemote = D - 1;   // all of the other player's buttons up to here are known
    this.rollTo = Infinity;    // earliest frame whose guess turned out wrong
    this.heldTaps = 0;         // buttons pressed while we had to wait
    this.remoteCur = 0;        // the other phone's current frame (from its last packet)
    this.mySums = {}; this.theirSums = {}; this.sentSum = 0;
    this.stalls = 0; this.waitT = 0; this.rollbacks = 0; this.resyncs = 0; this.desync = false; this.note = '';
    this.queue = []; this.syncReq = undefined;
  },

  receive(d) { if (this.queue) this.queue.push(d); },

  control(d) {
    if (d.t === 'sum') { this.theirSums[d.f] = d.h; this.compare(d.f); }
    else if (d.t === 'needsync' && Net.me === 0) this.syncReq = d.f; // answered in tick() once that frame is final here
    else if (d.t === 'resync' && Net.me === 1 && this.states[d.f] !== undefined) {
      this.states[d.f] = d.st;
      this.rollTo = Math.min(this.rollTo, d.f);
      this.resyncs++; this.note = 'RE-SYNCED'; this.noteT = 2;
      delete this.mySums[d.f]; this.desync = false;
    }
  },

  compare(f) {
    if (this.mySums[f] === undefined || this.theirSums[f] === undefined) return;
    if (this.mySums[f] === this.theirSums[f]) { this.desync = false; return; }
    {
      console.warn('online: fights differ at frame', f);
      this.desync = true;
      if (Net.me === 1) Net.send({ t: 'needsync', f });
    }
  },

  // One step of real time. Returns false while waiting for the other player.
  tick(dt) {
    const D = NETCFG.INPUT_DELAY;
    // 1. Take in the other player's buttons.
    for (const d of this.queue.splice(0)) {
      this.remoteCur = Math.max(this.remoteCur, d.c);
      d.b.forEach((bits, i) => {
        const k = d.s + i;
        if (this.remote[k] !== undefined) return;
        this.remote[k] = bits;
        if (k < this.frame && this.used[k] !== bits) this.rollTo = Math.min(this.rollTo, k);
      });
    }
    while (this.remote[this.lastRemote + 1] !== undefined) this.lastRemote++;

    // 2. A guess was wrong (or the host sent its copy): rewind and replay up to now, without sounds.
    if (this.rollTo < this.frame) {
      const from = this.rollTo, to = this.frame;
      if (this.states[from]) {
        sfxMuted = true;
        FightScene.loadState(this.states[from]);
        for (let k = from; k < to; k++) this.simulate(k);
        sfxMuted = false;
        this.rollbacks++;
      }
      this.rollTo = Infinity;
    }

    // 3. Fingerprints of frames that can no longer change.
    const C = NETCFG.CHECK_EVERY;
    for (let f = this.sentSum + C; f <= Math.min(this.frame - 1, this.lastRemote + 1); f += C) {
      if (!this.states[f]) { this.sentSum = f; continue; }
      this.mySums[f] = fingerprint(this.states[f]); this.sentSum = f;
      Net.send({ t: 'sum', f, h: this.mySums[f] }); this.compare(f);
    }

    // The guest asked for our copy of the fight: send it once that frame is final on this phone.
    if (this.syncReq !== undefined && this.syncReq <= this.lastRemote + 1 && this.syncReq < this.frame) {
      if (this.states[this.syncReq]) Net.send({ t: 'resync', f: this.syncReq, st: this.states[this.syncReq] });
      this.syncReq = undefined;
    }

    // 4. Advance one frame, unless we're too far ahead of the other player.
    const bits = encodeButtons(localButtons());
    const ahead = this.frame - this.lastRemote;
    // Time sync: if this phone runs ahead of the other (frames, allowing for the line's delay), hold back a little.
    const lagFrames = Net.rtt / 2 / (1000 / 60);
    const lead = this.frame - (this.remoteCur + lagFrames);
    const slowDown = lead > 2 && this.frame % 3 === 0;
    let advanced = false;
    if (ahead <= NETCFG.MAX_ROLLBACK && !slowDown) {
      this.local[this.frame + D] = bits | this.heldTaps; this.heldTaps = 0;
      this.simulate(this.frame);
      this.frame++;
      advanced = true;
      this.waitT = 0;
    } else {
      this.heldTaps |= bits; // keep quick taps made while waiting
      if (!slowDown) { this.stalls++; this.waitT += dt; }
    }

    // 5. Send my recent buttons (repeated, in case packets get lost).
    const last = this.frame - 1 + D, first = Math.max(0, last - NETCFG.SEND_FRAMES + 1);
    Net.sendInput({ t: 'in', s: first, b: this.local.slice(first, last + 1), c: this.frame });

    // 6. Forget old frames.
    const old = this.frame - NETCFG.KEEP_STATES;
    if (old > 0) { delete this.states[old]; delete this.used[old - 1]; }
    if (this.noteT > 0) this.noteT -= dt;
    return advanced;
  },

  // Simulate frame k with my buttons and the other player's (real or guessed) buttons.
  simulate(k) {
    const me = Net.me, them = 1 - me;
    const guess = this.remote[k] !== undefined ? this.remote[k] : this.remote[this.lastRemote];
    this.used[k] = guess;
    this.states[k] = FightScene.saveState();
    input[me].cur = decodeButtons(this.local[k]); input[me].prev = decodeButtons(k > 0 ? this.local[k - 1] : 0);
    input[them].cur = decodeButtons(guess); input[them].prev = decodeButtons(k > 0 ? this.used[k - 1] || 0 : 0);
    input[0].cpu = input[1].cpu = null;
    FightScene.update(STEP);
  },

  // Someone chose "back" after the match, in a part of the fight that can no longer change
  // (the latest saved fight for which both players' real buttons are known).
  exitConfirmed() {
    const j = Math.min(this.lastRemote + 1, this.frame);
    const st = j === this.frame ? FightScene : this.states[j];
    return !!(st && st.exit);
  },
};

// ---------------------------------------------------------------------------
// Scenes: lobby (host / join), fighter select, arena pick (host), the fight.
// ---------------------------------------------------------------------------
function drawPanel(x, y, w, h) { ctx.fillStyle = 'rgba(20,10,40,0.88)'; roundRect(x, y, w, h, 26); ctx.fill(); ctx.lineWidth = 5; ctx.strokeStyle = '#8a6aff'; ctx.stroke(); }
let onlineQr = null, onlineQrFor = '';
function makeOnlineQr(url) {
  if (typeof qrcode === 'undefined') return null;
  const qr = qrcode(0, 'M'); qr.addData(url); qr.make();
  const n = qr.getModuleCount(), cell = 8, pad = 3;
  const c = document.createElement('canvas'); c.width = c.height = (n + pad * 2) * cell;
  const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.fillStyle = '#000';
  for (let r = 0; r < n; r++) for (let k = 0; k < n; k++) if (qr.isDark(r, k)) g.fillRect((k + pad) * cell, (r + pad) * cell, cell, cell);
  return c;
}

const OnlineScene = window.OnlineScene = {
  padLayout: 'fight',
  enter() {
    this.t = 0; this.sel = 0; this.view = 'choose';
    this.code = Array(NETCFG.CODE_LEN).fill(0); this.slot = 0;
    playMusic('select', 0.7); input[1].cpu = null;
    if (!Net.available()) { this.view = 'error'; Net.error = 'ONLINE PLAY NEEDS INTERNET'; }
    if (this.autoJoin) {
      const c = this.autoJoin.toUpperCase(); this.autoJoin = null;
      this.code = [...c.slice(0, NETCFG.CODE_LEN)].map(ch => Math.max(0, NETCFG.CODE_CHARS.indexOf(ch)));
      this.view = 'joining'; Net.join(c);
    }
  },
  codeText() { return this.code.map(i => NETCFG.CODE_CHARS[i]).join(''); },
  typed(ch) { // keyboard typing on the code screen
    const i = NETCFG.CODE_CHARS.indexOf(ch.toUpperCase());
    if (i < 0) return;
    this.code[this.slot] = i; sfx('move');
    if (this.slot < NETCFG.CODE_LEN - 1) this.slot++;
  },
  leaveToMenu() { Net.leave(); go(MenuScene); },
  update(dt) {
    this.t += dt; Net.tick();
    if (Net.status === 'connected' && this.view !== 'choose') { sfx('lock'); go(OnlineSelectScene); return; }
    if (this.view === 'choose') {
      if (localPressed('up') || localPressed('down')) { this.sel = 1 - this.sel; sfx('move'); }
      if (localPressed('confirm') && this.t > 0.25) {
        sfx('lock');
        if (this.sel === 0) { this.view = 'hosting'; Net.host(); onlineQr = null; }
        else { this.view = 'enter'; this.slot = 0; }
      } else if (localPressed('back')) { sfx('back'); go(MenuScene); }
    } else if (this.view === 'enter') {
      const n = NETCFG.CODE_CHARS.length;
      if (localPressed('up')) { this.code[this.slot] = (this.code[this.slot] + 1) % n; sfx('move'); }
      if (localPressed('down')) { this.code[this.slot] = (this.code[this.slot] + n - 1) % n; sfx('move'); }
      if (localPressed('left') && this.slot > 0) { this.slot--; sfx('move'); }
      if (localPressed('right') && this.slot < NETCFG.CODE_LEN - 1) { this.slot++; sfx('move'); }
      if (localPressed('confirm')) {
        if (this.slot < NETCFG.CODE_LEN - 1) { this.slot++; sfx('move'); }
        else { sfx('lock'); this.view = 'joining'; Net.join(this.codeText()); }
      } else if (localPressed('back')) {
        sfx('back');
        if (this.slot > 0) this.slot--; else this.view = 'choose';
      }
    } else { // hosting, joining, error
      if (Net.status === 'error' && this.view !== 'error') this.view = 'error';
      if (localPressed('back') || (this.view === 'error' && localPressed('confirm'))) {
        sfx('back'); const wasJoin = Net.me === 1; Net.leave(true);
        this.view = this.view === 'error' && wasJoin ? 'enter' : 'choose';
        if (!Net.available()) go(MenuScene);
      }
    }
  },
  draw() {
    drawCover(IMG.select);
    ctx.fillStyle = 'rgba(10,5,30,0.75)'; ctx.fillRect(0, 0, W, H);
    text('ONLINE VS', W / 2, 130, 120, '#ffe066', 'center', '#3a1260', 16);
    if (this.view === 'choose') {
      ['HOST A GAME', 'JOIN A GAME'].forEach((m, i) => {
        const y = 330 + i * 190, sel = i === this.sel, bw = 760, x = W / 2 - bw / 2;
        ctx.save(); if (sel) { ctx.shadowColor = '#ffe066'; ctx.shadowBlur = 30; }
        ctx.fillStyle = sel ? '#ff8a1f' : 'rgba(40,20,80,0.9)'; roundRect(x, y, bw, 140, 28); ctx.fill();
        ctx.lineWidth = sel ? 10 : 5; ctx.strokeStyle = sel ? '#ffe066' : '#8a6aff'; ctx.stroke(); ctx.restore();
        text(m, W / 2, y + 55, 64, '#fff', 'center', '#3a1260', 10);
        text(i === 0 ? 'Get a code to give to your friend' : 'Type the code from your friend\'s screen', W / 2, y + 108, 28, sel ? '#fff7d0' : '#c8b8ff', 'center', 'rgba(0,0,0,0.5)', 4);
      });
      text('Both phones need internet. Each player sees the fight on their own screen.', W / 2, 800, 32, '#fff');
      text('UP / DOWN: CHOOSE      A: OK      B: BACK', W / 2, 900, 34, '#ffe066');
    } else if (this.view === 'hosting') {
      drawPanel(W / 2 - 700, 240, 1400, 640);
      if (Net.status !== 'hosting') { text('STARTING…', W / 2, 560, 70, '#fff'); }
      else {
        text('YOUR GAME CODE', W / 2 - 250, 330, 44, '#c8b8ff');
        text(Net.code, W / 2 - 250, 470, 190, '#ffe066', 'center', '#3a1260', 20);
        text('On the other phone: ONLINE VS → JOIN,', W / 2 - 250, 640, 32, '#fff');
        text('then type this code, or scan the QR code', W / 2 - 250, 685, 32, '#fff');
        text('(it opens the game in the browser).', W / 2 - 250, 730, 32, '#fff');
        const url = Net.joinUrl();
        if (onlineQrFor !== url) { onlineQr = makeOnlineQr(url); onlineQrFor = url; }
        if (onlineQr) { ctx.imageSmoothingEnabled = false; ctx.drawImage(onlineQr, W / 2 + 230, 300, 380, 380); ctx.imageSmoothingEnabled = true; }
        const dots = '.'.repeat(1 + Math.floor(this.t * 2) % 3);
        text('WAITING FOR A FRIEND' + dots, W / 2, 820, 40, '#7dff6a');
      }
      text('B: CANCEL', W / 2, 960, 34, '#ffe066');
    } else if (this.view === 'enter') {
      text('TYPE YOUR FRIEND\'S GAME CODE', W / 2, 300, 54, '#fff');
      const bw = 180, gap = 40, x0 = W / 2 - (NETCFG.CODE_LEN * bw + (NETCFG.CODE_LEN - 1) * gap) / 2;
      for (let i = 0; i < NETCFG.CODE_LEN; i++) {
        const x = x0 + i * (bw + gap), sel = i === this.slot;
        ctx.save(); if (sel) { ctx.shadowColor = '#ffe066'; ctx.shadowBlur = 30; }
        ctx.fillStyle = sel ? '#ff8a1f' : 'rgba(40,20,80,0.9)'; roundRect(x, 400, bw, 230, 26); ctx.fill();
        ctx.lineWidth = sel ? 10 : 5; ctx.strokeStyle = sel ? '#ffe066' : '#8a6aff'; ctx.stroke(); ctx.restore();
        text(NETCFG.CODE_CHARS[this.code[i]], x + bw / 2, 520, 150, '#fff', 'center', '#3a1260', 14);
        if (sel) { text('▲', x + bw / 2, 370, 40, '#ffe066'); text('▼', x + bw / 2, 665, 40, '#ffe066'); }
      }
      text('▲ ▼ CHANGE LETTER     ◀ ▶ MOVE     A: NEXT / JOIN     B: BACK', W / 2, 800, 34, '#ffe066');
      text('(on a keyboard you can just type the code)', W / 2, 860, 28, '#c8b8ff');
    } else if (this.view === 'joining') {
      text('JOINING ' + Net.code + '…', W / 2, 540, 90, '#fff');
      text('B: CANCEL', W / 2, 900, 34, '#ffe066');
    } else if (this.view === 'error') {
      text(Net.error || 'COULD NOT CONNECT', W / 2, 520, 70, '#ff6a3d');
      text('Check that both phones have internet, then try again.', W / 2, 620, 34, '#fff');
      text('A / B: BACK', W / 2, 900, 34, '#ffe066');
    }
  },
};
window.addEventListener('keydown', e => {
  if (scene === OnlineScene && OnlineScene.view === 'enter' && e.key.length === 1 && /[a-z0-9]/i.test(e.key)) {
    OnlineScene.typed(e.key);
    keysDown.delete(e.code); keysTapped.delete(e.code); // typing a letter isn't also a game button (K = back, F = OK…)
  }
});

// Lost the other player: show it for a moment, then back to the menu.
const OnlineLostScene = {
  enter() { this.t = 0; Net.leave(true); },
  update(dt) { this.t += dt; if (this.t > 3 || (this.t > 0.5 && (localPressed('confirm') || localPressed('back')))) { game.game = 'fight'; go(MenuScene); } },
  draw() {
    drawCover(IMG.select); ctx.fillStyle = 'rgba(10,5,30,0.8)'; ctx.fillRect(0, 0, W, H);
    text('CONNECTION LOST', W / 2, H / 2 - 40, 110, '#ff6a3d');
    text('The other player left or the internet dropped.', W / 2, H / 2 + 70, 40, '#fff');
  },
};
function checkLost() { if (Net.status === 'lost') { go(OnlineLostScene); return true; } return false; }

// --- Fighter select: each phone moves its own cursor; the other cursor follows the messages.
const OnlineSelectScene = Object.assign(Object.create(SelectScene), {
  padLayout: 'fight',
  enter() {
    game.mode = 'online';
    this.cursor = [0, 6]; this.locked = [false, false]; this.cpu = false; this.joined = [true, true];
    this.t = 0; this.doneT = 0; this.randomShow = [0, 0]; this.picks = [null, null]; this.waitMap = false;
    playMusic('select', 0.7); input[1].cpu = null;
    this.share(); Net.send({ t: 'hello' }); // the other phone answers with its cursor, in case it got here first
  },
  share() { const p = Net.me; Net.send({ t: 'sel', c: this.cursor[p], l: this.locked[p], pick: this.picks[p] }); },
  pickFor(p) { if (this.locked[p] && this.picks[p]) return this.picks[p]; return this.cursor[p] === 7 ? CHARS[this.randomShow[p]].id : CHARS[this.cursor[p]].id; },
  onNet(d) {
    const p = 1 - Net.me;
    if (d.t === 'sel') { this.cursor[p] = d.c; this.locked[p] = d.l; this.picks[p] = d.pick; }
    else if (d.t === 'start') startOnlineFight(d);
    else if (d.t === 'hello') this.share();
  },
  update(dt) {
    this.t += dt; Net.tick(); if (checkLost()) return;
    const p = Net.me;
    for (let q = 0; q < 2; q++) if (this.cursor[q] === 7 && !this.locked[q]) this.randomShow[q] = Math.floor(this.t * 12 + q * 3) % CHARS.length;
    if (!this.locked[p]) {
      let moved = false;
      if (localPressed('left')) { this.cursor[p] = (this.cursor[p] + 7) % 8; moved = true; }
      if (localPressed('right')) { this.cursor[p] = (this.cursor[p] + 1) % 8; moved = true; }
      if (moved) { sfx('move'); this.share(); }
      if (localPressed('confirm') && this.t > 0.2) {
        this.picks[p] = this.cursor[p] === 7 ? CHARS[Math.floor(Math.random() * CHARS.length)].id : CHARS[this.cursor[p]].id;
        this.locked[p] = true; sfx('lock'); this.share();
      } else if (localPressed('back')) { sfx('back'); Net.leave(); go(MenuScene); return; }
    } else if (localPressed('back')) { this.locked[p] = false; this.picks[p] = null; sfx('back'); this.share(); }
    if (this.locked[0] && this.locked[1]) {
      this.doneT += dt;
      if (this.doneT > 0.9 && Net.me === 0) { game.picks = [this.pickFor(0), this.pickFor(1)]; go(OnlineMapScene); }
    } else this.doneT = 0;
  },
  draw() {
    SelectScene.draw.call(this);
    const msg = this.locked[0] && this.locked[1] ? (Net.me === 0 ? '' : 'THE HOST IS PICKING THE ARENA…') : 'ONLINE · YOU ARE ' + (Net.me === 0 ? 'LEFT (1P)' : 'RIGHT (2P)');
    if (msg) { ctx.fillStyle = 'rgba(20,10,40,0.8)'; roundRect(W / 2 - 520, 20, 1040, 70, 30); ctx.fill(); text(msg, W / 2, 56, 36, '#ffe066'); }
  },
});

// --- Arena pick (host only); the guest waits on the select screen.
const OnlineMapScene = Object.assign(Object.create(MapScene), {
  update(dt) {
    this.t += dt; Net.tick(); if (checkLost()) return;
    if (localPressed('left')) { this.sel = (this.sel + MAPS.length - 1) % MAPS.length; sfx('move'); }
    if (localPressed('right')) { this.sel = (this.sel + 1) % MAPS.length; sfx('move'); }
    if (localPressed('confirm') && this.t > 0.25) {
      sfx('lock');
      const msg = { t: 'start', picks: game.picks, map: this.sel, seed: (Math.random() * 2147483647) | 0 };
      Net.send(msg); startOnlineFight(msg);
    } else if (localPressed('back')) {
      sfx('back'); go(OnlineSelectScene);
    }
  },
  onNet(d) { if (d.t === 'sel') { /* guest changed its mind: back to select */ go(OnlineSelectScene); OnlineSelectScene.onNet(d); } },
});

function startOnlineFight(d) {
  game.mode = 'online'; game.picks = d.picks; game.map = d.map; game.seed = d.seed;
  go(OnlineFightScene);
}

// --- The fight, driven by the rollback engine.
const OnlineFightScene = {
  padLayout: 'fight',
  enter() { FightScene.enter(); Rollback.start(); this.t = 0; },
  update(dt) {
    this.t += dt; Net.tick(); if (checkLost()) return;
    Rollback.tick(dt);
    // Leave together: only once the frame where someone chose "back" is final on both phones.
    if (Rollback.exitConfirmed()) {
      // Our last buttons (including the "back" press) go once more over the reliable channel, because we stop
      // sending button packets now and the last ones may have been lost.
      const R = Rollback, last = R.frame - 1 + NETCFG.INPUT_DELAY, first = Math.max(0, last - 59);
      Net.send({ t: 'in', s: first, b: R.local.slice(first, last + 1), c: R.frame });
      go(OnlineSelectScene);
    }
  },
  onNet(d) { if (d.t === 'hello') {} },
  draw() {
    FightScene.draw();
    const ping = Math.round(Net.rtt);
    text('PING ' + ping + ' ms', W - 24, H - 26, 24, ping < 120 ? 'rgba(170,255,170,0.8)' : 'rgba(255,190,120,0.9)', 'right');
    if (Rollback.waitT > 0.4) {
      ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(0, H / 2 + 120, W, 90);
      text('WAITING FOR THE OTHER PLAYER…', W / 2, H / 2 + 165, 48, '#fff');
    }
    if (Rollback.noteT > 0) text(Rollback.note, 24, H - 26, 24, '#ffe066', 'left');
  },
};
