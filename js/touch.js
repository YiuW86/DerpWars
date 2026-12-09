// On-screen touch controls for player 1, shown only on touch screens (phones, tablets, the Android app).
// game.js reads window.touchPad.read() each frame and treats it like a controller for player 1.
'use strict';
(function () {
  const isTouch = (window.matchMedia && matchMedia('(pointer: coarse)').matches) || navigator.maxTouchPoints > 0;
  const held = {};     // actions held right now
  const tapped = {};   // actions pressed since the last read, so very quick taps still count
  window.touchPad = { enabled: false, read: () => null, setLayout: () => {} };
  if (!isTouch) return;

  const css = `
  #touch { position: fixed; inset: 0; pointer-events: none; z-index: 5; user-select: none; -webkit-user-select: none;
    font-family: "Arial Black", "Trebuchet MS", sans-serif; -webkit-tap-highlight-color: transparent; }
  #touch .zone, #touch .tb { pointer-events: auto; touch-action: none; }
  #touch .dpad { position: absolute; left: calc(2.5vmin + env(safe-area-inset-left)); bottom: 3vmin; width: 38vmin; height: 38vmin; }
  #touch .dpad .arm { position: absolute; background: rgba(40,25,80,.55); border: .5vmin solid rgba(255,255,255,.35);
    border-radius: 2.5vmin; display: flex; align-items: center; justify-content: center; color: rgba(255,255,255,.85); font-size: 5vmin; }
  #touch .dpad .u { left: 33%; top: 0; width: 34%; height: 36%; }
  #touch .dpad .d { left: 33%; bottom: 0; width: 34%; height: 36%; }
  #touch .dpad .l { left: 0; top: 33%; width: 36%; height: 34%; }
  #touch .dpad .r { right: 0; top: 33%; width: 36%; height: 34%; }
  #touch .face { position: absolute; right: calc(2.5vmin + env(safe-area-inset-right)); bottom: 3vmin; width: 40vmin; height: 38vmin; }
  #touch .tb { position: absolute; border-radius: 50%; display: flex; flex-direction: column; align-items: center; justify-content: center;
    color: #fff; font-size: 5.5vmin; border: .6vmin solid rgba(255,255,255,.55); opacity: .8; text-shadow: 0 .3vmin 0 rgba(0,0,0,.4); }
  #touch .tb small { font-size: 2.2vmin; letter-spacing: .2vmin; }
  #touch .x { left: 0; top: 18%; width: 17vmin; height: 17vmin; background: #d4333b; }
  #touch .a { right: 0; bottom: 0; width: 19vmin; height: 19vmin; background: #23a34a; }
  #touch .b { right: 2vmin; top: 0; width: 13vmin; height: 13vmin; font-size: 4vmin; background: #2f6fb0; }
  #touch .on { filter: brightness(1.6); opacity: 1; transform: scale(.94); }
  #touch .dpad .arm.on { background: rgba(120,90,220,.8); }
  #touch .sys { position: absolute; top: 2vmin; width: 13vmin; height: 6vmin; border-radius: 3vmin; font-size: 2.4vmin;
    background: rgba(40,25,80,.6); }
  #touch .start { right: calc(2.5vmin + env(safe-area-inset-right)); }
  #touch .back { left: calc(2.5vmin + env(safe-area-inset-left)); }
  #touch .gear { right: calc(17vmin + env(safe-area-inset-right)); width: 6vmin; font-size: 3.4vmin; }
  #touch.race .x { background: #ff8a1f; }
  #touch.race .a { width: 22vmin; height: 22vmin; }`;
  const style = document.createElement('style'); style.textContent = css; document.head.appendChild(style);

  const root = document.createElement('div'); root.id = 'touch';
  root.innerHTML = `
    <div class="zone dpad"><div class="arm u">▲</div><div class="arm l">◀</div><div class="arm r">▶</div><div class="arm d">▼</div></div>
    <div class="face">
      <div class="tb x" data-a="attack,confirm">X<small id="tx">HIT</small></div>
      <div class="tb a" data-a="jump,confirm">A<small id="ta">JUMP</small></div>
      <div class="tb b" data-a="block,back">B<small id="tbb">BLOCK</small></div>
    </div>
    <div class="tb sys back" data-a="back">BACK</div>
    <div class="tb sys start" data-a="start">PAUSE</div>
    <div class="tb sys gear" title="Move and resize the buttons">⚙</div>`;
  document.body.appendChild(root);

  const dpad = root.querySelector('.dpad');
  const arms = { up: dpad.querySelector('.u'), down: dpad.querySelector('.d'), left: dpad.querySelector('.l'), right: dpad.querySelector('.r') };
  const pointers = new Map(); // pointerId -> {x, y}

  // Which actions one finger presses. On the D-pad the direction comes from the angle to its centre,
  // so a thumb can slide between directions (and diagonals) without lifting.
  function actionsAt(x, y) {
    const r = dpad.getBoundingClientRect();
    const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    const dx = x - cx, dy = y - cy;
    if (Math.abs(dx) <= r.width * 0.75 && Math.abs(dy) <= r.height * 0.75) {
      const out = [], dead = r.width * 0.12;
      if (Math.hypot(dx, dy) < dead) return out;
      const ang = Math.atan2(dy, dx) * 180 / Math.PI; // 0 = right, 90 = down
      if (ang > -67.5 && ang < 67.5) out.push('right');
      if (ang > 112.5 || ang < -112.5) out.push('left');
      if (ang > 22.5 && ang < 157.5) out.push('down');
      if (ang < -22.5 && ang > -157.5) out.push('up', 'jump');
      return out;
    }
    const el = document.elementFromPoint(x, y);
    const btn = el && el.closest && el.closest('#touch [data-a]');
    return btn ? btn.dataset.a.split(',') : [];
  }

  function update() {
    const now = {};
    for (const p of pointers.values()) for (const a of actionsAt(p.x, p.y)) now[a] = true;
    for (const a in now) if (!held[a]) { tapped[a] = true; if (navigator.vibrate) try { navigator.vibrate(8); } catch (e) {} }
    for (const a in held) delete held[a];
    Object.assign(held, now);
    arms.up.classList.toggle('on', !!now.up); arms.down.classList.toggle('on', !!now.down);
    arms.left.classList.toggle('on', !!now.left); arms.right.classList.toggle('on', !!now.right);
    for (const b of root.querySelectorAll('[data-a]')) {
      const acts = b.dataset.a.split(',');
      b.classList.toggle('on', [...pointers.values()].some(p => { const at = actionsAt(p.x, p.y); return acts.every(a => at.includes(a)); }));
    }
  }

  function down(e) { e.preventDefault(); pointers.set(e.pointerId, { x: e.clientX, y: e.clientY }); update(); }
  function move(e) { if (!pointers.has(e.pointerId)) return; e.preventDefault(); pointers.set(e.pointerId, { x: e.clientX, y: e.clientY }); update(); }
  function up(e) { if (!pointers.delete(e.pointerId)) return; update(); }
  for (const el of root.querySelectorAll('.zone, .tb')) el.addEventListener('pointerdown', down);
  window.addEventListener('pointermove', move, { passive: false });
  window.addEventListener('pointerup', up);
  window.addEventListener('pointercancel', up);
  window.addEventListener('blur', () => { pointers.clear(); update(); });
  root.addEventListener('contextmenu', e => e.preventDefault());

  // ⚙ opens the layout editor: drag, resize and fade the buttons. Saved on this device.
  const q = sel => root.querySelector(sel);
  const editor = window.PadLayout && window.PadLayout({
    storageKey: 'derpwars-touch-layout',
    fadeEl: root,
    items: [
      { key: 'dpad', el: dpad, label: 'D-pad' }, { key: 'x', el: q('.x'), label: 'X' }, { key: 'a', el: q('.a'), label: 'A' },
      { key: 'b', el: q('.b'), label: 'B' }, { key: 'back', el: q('.back'), label: 'BACK' }, { key: 'start', el: q('.start'), label: 'PAUSE' },
    ],
    onOpen: () => { pointers.clear(); update(); for (const a in tapped) delete tapped[a]; },
  });
  if (editor) q('.gear').addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); editor.open(); });

  window.touchPad = {
    enabled: true,
    // Held + quickly tapped actions since the last call; null when nothing is touched.
    read() {
      if (editor && editor.isEditing()) return null;
      const out = { ...held };
      for (const a in tapped) { out[a] = true; delete tapped[a]; }
      return Object.keys(out).length ? out : null;
    },
    setLayout(layout) {
      root.classList.toggle('race', layout === 'race');
      const race = layout === 'race';
      root.querySelector('#tx').textContent = race ? 'NITRO' : 'HIT';
      root.querySelector('#ta').textContent = race ? 'GAS' : 'JUMP';
      root.querySelector('#tbb').textContent = race ? 'BRAKE' : 'BLOCK';
    },
  };
})();
