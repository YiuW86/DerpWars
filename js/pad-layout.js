// Layout editor for on-screen controls: drag buttons to move them, resize them, change transparency.
// Used by the in-game touch controls (js/touch.js) and the phone controller page (pad.html).
// The layout is saved in the browser / app (localStorage), separately for each page.
'use strict';
window.PadLayout = function (opts) {
  // opts: { storageKey, items: [{ key, el, label }], fadeEl (element whose opacity is changed) }
  const { storageKey, items, fadeEl } = opts;
  const DEFAULT = () => ({ opacity: 1, items: {} });
  let layout = DEFAULT();
  try { layout = Object.assign(DEFAULT(), JSON.parse(localStorage.getItem(storageKey) || '{}')); } catch (e) {}
  const save = () => { try { localStorage.setItem(storageKey, JSON.stringify(layout)); } catch (e) {} };
  const itemState = key => layout.items[key] || (layout.items[key] = { dx: 0, dy: 0, s: 1 });
  const vmin = () => Math.min(innerWidth, innerHeight) / 100;

  function apply() {
    for (const it of items) {
      const st = layout.items[it.key] || { dx: 0, dy: 0, s: 1 };
      it.el.style.transform = (st.dx || st.dy || st.s !== 1) ? `translate(${st.dx}vmin, ${st.dy}vmin) scale(${st.s})` : '';
    }
    if (fadeEl) fadeEl.style.opacity = layout.opacity;
  }

  const css = `
  .pl-sel { outline: 3px dashed #ffe14d !important; outline-offset: 4px; }
  .pl-editing .pl-item { animation: pl-wobble 1.2s ease-in-out infinite; }
  @keyframes pl-wobble { 50% { filter: brightness(1.25); } }
  #pl-bar { position: fixed; z-index: 100; left: 50%; top: 6px; transform: translateX(-50%); background: rgba(20,10,40,.94);
    color: #fff; border: 3px solid #ffe14d; border-radius: 14px; padding: 6px 12px; font: bold 13px sans-serif;
    display: flex; flex-direction: column; gap: 4px; width: min(62vw, 560px); touch-action: none; user-select: none; }
  #pl-bar .row { display: flex; align-items: center; gap: 8px; }
  #pl-bar input[type=range] { flex: 1; min-width: 60px; }
  #pl-bar button { font: bold 14px sans-serif; padding: 6px 12px; border-radius: 9px; border: 0; color: #fff; }
  #pl-bar .done { background: #23a34a; } #pl-bar .reset { background: #8a3a3a; }
  #pl-bar .hint { font-weight: normal; opacity: .85; text-align: center; font-size: 12px; }
  #pl-shade { position: fixed; inset: 0; z-index: 4; background: rgba(0,0,0,.25); }`;
  const style = document.createElement('style'); style.textContent = css; document.head.appendChild(style);
  for (const it of items) it.el.classList.add('pl-item');

  let editing = false, selected = null, drag = null, bar = null, shade = null;

  function select(key) {
    selected = key;
    for (const it of items) it.el.classList.toggle('pl-sel', it.key === key);
    if (!bar) return;
    const it = items.find(i => i.key === key);
    bar.querySelector('.selname').textContent = it ? '(' + it.label + ')' : '';
    const size = bar.querySelector('.size');
    size.disabled = !it; size.value = it ? Math.round(itemState(key).s * 100) : 100;
  }

  function open() {
    if (editing) return;
    editing = true; document.body.classList.add('pl-editing');
    shade = document.createElement('div'); shade.id = 'pl-shade'; document.body.appendChild(shade);
    bar = document.createElement('div'); bar.id = 'pl-bar';
    bar.innerHTML = `
      <div class="hint">Drag a button to move it. Tap a button, then use Size.</div>
      <div class="row"><span>Size <span class="selname"></span></span><input class="size" type="range" min="50" max="200" step="5">
        <span>Show</span><input class="fade" type="range" min="20" max="100" step="5"></div>
      <div class="row" style="justify-content: space-between"><button class="reset">Reset</button><button class="done">Done</button></div>`;
    document.body.appendChild(bar);
    bar.querySelector('.fade').value = Math.round(layout.opacity * 100);
    bar.querySelector('.size').addEventListener('input', e => { if (!selected) return; itemState(selected).s = e.target.value / 100; apply(); save(); });
    bar.querySelector('.fade').addEventListener('input', e => { layout.opacity = e.target.value / 100; apply(); save(); });
    bar.querySelector('.reset').addEventListener('click', () => { layout = DEFAULT(); save(); apply(); select(null); bar.querySelector('.fade').value = 100; });
    bar.querySelector('.done').addEventListener('click', close);
    // While editing the controls don't press anything: these listeners run first and stop the event.
    window.addEventListener('pointerdown', onDown, true);
    window.addEventListener('pointermove', onMove, true);
    window.addEventListener('pointerup', onUp, true);
    window.addEventListener('pointercancel', onUp, true);
    select(null);
    if (opts.onOpen) opts.onOpen();
  }

  function close() {
    editing = false; document.body.classList.remove('pl-editing');
    bar.remove(); bar = null; shade.remove(); shade = null; select(null); drag = null;
    window.removeEventListener('pointerdown', onDown, true);
    window.removeEventListener('pointermove', onMove, true);
    window.removeEventListener('pointerup', onUp, true);
    window.removeEventListener('pointercancel', onUp, true);
    if (opts.onClose) opts.onClose();
  }

  function onDown(e) {
    if (bar && bar.contains(e.target)) return; // sliders and buttons of the editor work normally
    e.preventDefault(); e.stopImmediatePropagation();
    // Hit test by rectangle, so a button is found even under the shade.
    const it = items.find(i => { const r = i.el.getBoundingClientRect(); return e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom; });
    if (!it) return;
    select(it.key);
    const st = itemState(it.key);
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, dx: st.dx, dy: st.dy, key: it.key };
  }
  function onMove(e) {
    if (bar && bar.contains(e.target) && !drag) return;
    e.stopImmediatePropagation();
    if (!drag || e.pointerId !== drag.id) return;
    e.preventDefault();
    const st = itemState(drag.key), u = vmin();
    st.dx = Math.round((drag.dx + (e.clientX - drag.x) / u) * 10) / 10;
    st.dy = Math.round((drag.dy + (e.clientY - drag.y) / u) * 10) / 10;
    apply();
  }
  function onUp(e) {
    if (bar && bar.contains(e.target) && !drag) return;
    e.stopImmediatePropagation();
    if (drag && e.pointerId === drag.id) { drag = null; save(); }
  }

  apply();
  return { open, close, apply, isEditing: () => editing };
};
