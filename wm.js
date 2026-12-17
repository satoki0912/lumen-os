/* LUMEN OS — window manager & app registry */
(function () {
  'use strict';
  const L = window.Lumen;
  const { h } = L;

  L.apps = {};
  L.registerApp = (def) => { L.apps[def.id] = Object.assign({ w: 820, h: 560, minW: 360, minH: 240, pinned: true }, def); };
  L.appName = (id) => L.t('app_' + id);

  let layer, z = 100, cascade = 0, active = null;
  const wins = [];

  const area = () => ({ w: layer.clientWidth, h: layer.clientHeight });

  const WM = (L.wm = {
    init(el) {
      layer = el;
      window.addEventListener('blur', () => {
        setTimeout(() => {
          const f = document.activeElement;
          if (f && f.tagName === 'IFRAME') { const w = wins.find((x) => x.el.contains(f)); w && WM.focus(w); }
        }, 0);
      });
      window.addEventListener('resize', () => wins.forEach((w) => { if (!w.max) clampIntoView(w); w.emitResize(); }));
    },
    list: () => wins.slice(),
    active: () => active,
    byApp: (id) => wins.filter((w) => w.app.id === id),

    launch(appId, args = {}) {
      const app = L.apps[appId]; if (!app) return null;
      if (args.fileId) {
        const ex = wins.find((w) => w.fileId === args.fileId);
        if (ex) { WM.focus(ex); return ex; }
      }
      if (app.single) {
        const ex = wins.find((w) => w.app.id === appId);
        if (ex) { WM.focus(ex); ex.onArgs && ex.onArgs(args); return ex; }
      }
      return create(app, args);
    },

    focus(w) {
      if (!w) return;
      if (w.minimized) restoreMin(w);
      if (active === w && w.el.style.zIndex == z) { if (!w.el.contains(document.activeElement)) w.el.focus({ preventScroll: true }); return; }
      if (active && active !== w) active.el.classList.remove('active');
      active = w; w.el.classList.add('active'); w.el.style.zIndex = ++z;
      if (!w.el.contains(document.activeElement)) w.el.focus({ preventScroll: true });
      L.emit('wm');
      w.onFocus && w.onFocus();
    },
    blurAll() { if (active) active.el.classList.remove('active'); active = null; L.emit('wm'); },
    minimize(w) {
      if (w.minimized) return;
      w.minimized = true; w.el.classList.add('minimizing');
      setTimeout(() => { if (w.minimized) w.el.style.display = 'none'; w.el.classList.remove('minimizing'); }, 220);
      if (active === w) { active = null; const next = topmost(w); next ? WM.focus(next) : L.emit('wm'); } else L.emit('wm');
    },
    toggleMax(w) { w.max ? unmaximize(w, true) : maximize(w, true); },
    async close(w, force) {
      if (!force && w.beforeClose) { const ok = await w.beforeClose(); if (!ok) return false; }
      w.closed = true;
      w.cleanup.forEach((f) => { try { f(); } catch (e) { console.error(e); } });
      w.el.classList.add('closing');
      setTimeout(() => w.el.remove(), 160);
      wins.splice(wins.indexOf(w), 1);
      if (active === w) { active = null; const next = topmost(); next && WM.focus(next); }
      L.emit('wm');
      return true;
    },
    async closeAll() { for (const w of wins.slice()) { const ok = await WM.close(w); if (!ok) return false; } return true; },
    taskbarClick(appId) {
      const ws = WM.byApp(appId);
      if (!ws.length) return WM.launch(appId);
      const w = ws.find((x) => x === active);
      if (w && ws.length === 1) return WM.minimize(w);
      // cycle through app windows
      const sorted = ws.slice().sort((a, b) => a.el.style.zIndex - b.el.style.zIndex);
      WM.focus(w ? sorted[0] : sorted[sorted.length - 1]);
    }
  });

  function topmost(except) {
    return wins.filter((w) => w !== except && !w.minimized).sort((a, b) => b.el.style.zIndex - a.el.style.zIndex)[0] || null;
  }
  function restoreMin(w) { w.minimized = false; w.el.style.display = ''; w.el.classList.remove('minimizing'); }
  function clampIntoView(w) {
    const a = area(); const r = w.rect;
    r.w = Math.min(r.w, a.w); r.h = Math.min(r.h, a.h);
    r.x = L.clamp(r.x, -r.w + 120, a.w - 120); r.y = L.clamp(r.y, 0, a.h - 40);
    applyRect(w);
  }
  function applyRect(w) {
    const s = w.el.style, r = w.rect;
    s.left = r.x + 'px'; s.top = r.y + 'px'; s.width = r.w + 'px'; s.height = r.h + 'px';
  }
  function animate(w) { w.el.classList.add('anim'); setTimeout(() => { w.el.classList.remove('anim'); w.emitResize(); }, 240); }
  function maximize(w, anim) {
    if (!w.max) w.prev = Object.assign({}, w.rect);
    w.max = true; w.el.classList.add('max'); if (anim) animate(w);
    const s = w.el.style; s.left = '0px'; s.top = '0px'; s.width = '100%'; s.height = '100%';
    w.maxBtn.innerHTML = L.icons.restoreWin; w.maxBtn.dataset.tip = L.t('wRestore');
    w.emitResize();
  }
  function unmaximize(w, anim) {
    w.max = false; w.el.classList.remove('max'); if (anim) animate(w);
    if (w.prev) w.rect = Object.assign({}, w.prev);
    applyRect(w); w.maxBtn.innerHTML = L.icons.max; w.maxBtn.dataset.tip = L.t('wMax');
    w.emitResize();
  }

  L.i18n.add({ ja: { wMin: '最小化', wMax: '最大化', wRestore: '元のサイズ', wClose: '閉じる' }, en: { wMin: 'Minimize', wMax: 'Maximize', wRestore: 'Restore', wClose: 'Close' } });

  function create(app, args) {
    const a = area();
    const ww = Math.min(app.w, a.w - 40), wh = Math.min(app.h, a.h - 30);
    const off = (cascade++ % 8) * 28;
    const w = {
      id: L.uid(), app, args, fileId: null, max: false, minimized: false, cleanup: [], resizeFns: [],
      rect: { x: Math.max(10, Math.round((a.w - ww) / 2) - 100 + off), y: Math.max(10, Math.round((a.h - wh) / 2) - 70 + off), w: ww, h: wh }
    };
    const tile = L.appTile(app);
    const title = h('div.tt', { text: L.appName(app.id) });
    w.maxBtn = h('button', { html: L.icons.max, 'data-tip': L.t('wMax'), onclick: () => WM.toggleMax(w) });
    const ctrls = h('div.win-ctrls', null,
      h('button', { html: L.icons.min, 'data-tip': L.t('wMin'), onclick: () => WM.minimize(w) }),
      w.maxBtn,
      h('button.close', { html: L.icons.close, 'data-tip': L.t('wClose'), onclick: () => WM.close(w) }));
    const bar = h('div.win-title', null, tile, title, ctrls);
    const body = h('div.win-body');
    const el = h('div.win', { 'data-app': app.id, tabindex: '-1' }, bar, body);
    ['n', 's', 'e', 'w', 'ne', 'nw', 'se', 'sw'].forEach((d) => el.appendChild(h('div.rz.' + d, { 'data-dir': d })));
    Object.assign(w, {
      el, body, titleEl: title,
      setTitle(t) { title.textContent = t; w.title = t; L.emit('wm'); },
      close: () => WM.close(w),
      focus: () => WM.focus(w),
      onResize(fn) { w.resizeFns.push(fn); },
      emitResize() { w.resizeFns.forEach((f) => f()); },
      listen(target, ev, fn, opt) { target.addEventListener(ev, fn, opt); w.cleanup.push(() => target.removeEventListener(ev, fn, opt)); },
      isActive: () => active === w
    });
    applyRect(w);
    layer.appendChild(el);
    wins.push(w);

    el.addEventListener('pointerdown', () => WM.focus(w), true);
    bar.addEventListener('dblclick', (e) => { if (!e.target.closest('.win-ctrls')) WM.toggleMax(w); });
    bar.addEventListener('pointerdown', (e) => startDrag(e, w));
    el.querySelectorAll('.rz').forEach((r) => r.addEventListener('pointerdown', (e) => startResize(e, w, r.dataset.dir)));

    if (app.startMax || a.w < 700) maximize(w);
    WM.focus(w);
    try { app.launch(w, args || {}); } catch (e) { console.error(e); body.appendChild(h('div', { style: { padding: '20px' }, text: 'Error: ' + e.message })); }
    L.emit('wm');
    return w;
  }

  /* ---------- drag ---------- */
  let snapEl = null;
  function snapPreview(zone) {
    if (!zone) { if (snapEl) { snapEl.remove(); snapEl = null; } return; }
    if (!snapEl) { snapEl = h('div.snap-preview'); layer.appendChild(snapEl); }
    const a = area(), s = snapEl.style; const m = 6;
    if (zone === 'max') Object.assign(s, { left: m + 'px', top: m + 'px', width: a.w - 2 * m + 'px', height: a.h - 2 * m + 'px' });
    if (zone === 'left') Object.assign(s, { left: m + 'px', top: m + 'px', width: a.w / 2 - 1.5 * m + 'px', height: a.h - 2 * m + 'px' });
    if (zone === 'right') Object.assign(s, { left: a.w / 2 + m / 2 + 'px', top: m + 'px', width: a.w / 2 - 1.5 * m + 'px', height: a.h - 2 * m + 'px' });
  }
  function startDrag(e, w) {
    if (e.button !== 0 || e.target.closest('.win-ctrls')) return;
    e.preventDefault();
    const bar = e.currentTarget; bar.setPointerCapture(e.pointerId);
    let sx = e.clientX, sy = e.clientY, moved = false, zone = null;
    let ox = sx - w.rect.x, oy = sy - w.rect.y;
    document.body.classList.add('dragging');
    const move = (ev) => {
      if (!moved && Math.hypot(ev.clientX - sx, ev.clientY - sy) < 4) return;
      if (!moved) {
        moved = true;
        if (w.max) {
          const ratio = (sx) / area().w;
          unmaximize(w, false);
          w.rect.x = sx - w.rect.w * ratio; w.rect.y = 0; ox = sx - w.rect.x; oy = sy - w.rect.y; applyRect(w);
        }
      }
      w.rect.x = ev.clientX - ox; w.rect.y = Math.max(0, ev.clientY - oy); applyRect(w);
      const a = area();
      zone = ev.clientY <= 2 ? 'max' : ev.clientX <= 2 ? 'left' : ev.clientX >= a.w - 3 ? 'right' : null;
      snapPreview(zone);
    };
    const up = () => {
      bar.removeEventListener('pointermove', move); bar.removeEventListener('pointerup', up); bar.removeEventListener('pointercancel', up);
      document.body.classList.remove('dragging'); snapPreview(null);
      if (!moved) return;
      const a = area();
      if (zone === 'max') { w.prev = Object.assign({}, w.rect, { y: Math.max(20, w.rect.y) }); maximize(w, true); }
      else if (zone) {
        w.prev = Object.assign({}, w.rect);
        w.rect = { x: zone === 'left' ? 0 : Math.round(a.w / 2), y: 0, w: Math.round(a.w / 2), h: a.h };
        animate(w); applyRect(w);
      } else clampIntoView(w);
      w.emitResize();
    };
    bar.addEventListener('pointermove', move); bar.addEventListener('pointerup', up); bar.addEventListener('pointercancel', up);
  }

  /* ---------- resize ---------- */
  function startResize(e, w, dir) {
    if (e.button !== 0) return;
    e.preventDefault(); e.stopPropagation();
    const hnd = e.currentTarget; hnd.setPointerCapture(e.pointerId);
    const s = { x: e.clientX, y: e.clientY, r: Object.assign({}, w.rect) };
    const minW = w.app.minW, minH = w.app.minH;
    document.body.classList.add('dragging'); document.body.style.cursor = getComputedStyle(hnd).cursor;
    const move = (ev) => {
      const dx = ev.clientX - s.x, dy = ev.clientY - s.y; const r = Object.assign({}, s.r);
      if (dir.includes('e')) r.w = Math.max(minW, s.r.w + dx);
      if (dir.includes('s')) r.h = Math.max(minH, s.r.h + dy);
      if (dir.includes('w')) { r.w = Math.max(minW, s.r.w - dx); r.x = s.r.x + s.r.w - r.w; }
      if (dir.includes('n')) { r.h = Math.max(minH, s.r.h - dy); r.y = Math.max(0, s.r.y + s.r.h - r.h); if (r.y === 0) r.h = s.r.y + s.r.h; }
      w.rect = r; applyRect(w); w.emitResize();
    };
    const up = () => {
      hnd.removeEventListener('pointermove', move); hnd.removeEventListener('pointerup', up);
      document.body.classList.remove('dragging'); document.body.style.cursor = '';
    };
    hnd.addEventListener('pointermove', move); hnd.addEventListener('pointerup', up);
  }
})();
