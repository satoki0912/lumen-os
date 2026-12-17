/* LUMEN OS — Slides (presentation editor) */
(function () {
  'use strict';
  const L = window.Lumen;
  const { h } = L;

  L.i18n.add({
    ja: {
      p_addSlide: 'スライドを追加', p_lyTitle: 'タイトル', p_lyTitleBody: 'タイトルと本文', p_lySection: 'セクション', p_lyBlank: '白紙',
      p_text: 'テキスト', p_rect: '四角形', p_ellipse: '円', p_image: '画像', p_size: '文字サイズ', p_color: '文字の色', p_fill: '塗りつぶし', p_front: '最前面へ', p_back: '最背面へ',
      p_dup: '複製', p_del: '削除', p_theme: 'テーマ', p_bg: '背景色', p_present: '発表', p_moveUp: '上へ移動', p_moveDown: '下へ移動', p_dupSlide: 'スライドを複製', p_delSlide: 'スライドを削除',
      p_phTitle: 'タイトルを入力', p_phSub: 'サブタイトルを入力', p_phBody: '本文を入力', p_phText: 'テキストを入力', p_bgDefault: 'テーマの色', p_notes: 'スライド {i} / {n}',
      th_paper: 'ペーパー', th_charcoal: 'チャコール', th_amber: 'アンバー', th_sage: 'セージ', th_mincho: '明朝', th_slate: 'スレート', p_bold: '太字', p_italic: '斜体'
    },
    en: {
      p_addSlide: 'Add slide', p_lyTitle: 'Title', p_lyTitleBody: 'Title and body', p_lySection: 'Section', p_lyBlank: 'Blank',
      p_text: 'Text', p_rect: 'Rectangle', p_ellipse: 'Ellipse', p_image: 'Image', p_size: 'Font size', p_color: 'Text color', p_fill: 'Fill', p_front: 'Bring to front', p_back: 'Send to back',
      p_dup: 'Duplicate', p_del: 'Delete', p_theme: 'Theme', p_bg: 'Background', p_present: 'Present', p_moveUp: 'Move up', p_moveDown: 'Move down', p_dupSlide: 'Duplicate slide', p_delSlide: 'Delete slide',
      p_phTitle: 'Add a title', p_phSub: 'Add a subtitle', p_phBody: 'Add text', p_phText: 'Type here', p_bgDefault: 'Theme color', p_notes: 'Slide {i} of {n}',
      th_paper: 'Paper', th_charcoal: 'Charcoal', th_amber: 'Amber', th_sage: 'Sage', th_mincho: 'Mincho', th_slate: 'Slate', p_bold: 'Bold', p_italic: 'Italic'
    }
  });

  const SANS = '"Inter", system-ui, -apple-system, "Segoe UI", "Hiragino Sans", "Noto Sans JP", "Yu Gothic UI", Meiryo, sans-serif';
  const SERIF = '"Hiragino Mincho ProN", "Yu Mincho", "Noto Serif JP", serif';
  const THEMES = {
    paper: { bg: '#f4f2ed', ink: '#22211e', sub: '#6b6760', accent: '#a27b3e', font: SANS },
    charcoal: { bg: '#1f1f1d', ink: '#eeece7', sub: '#a8a59f', accent: '#c49c62', font: SANS },
    amber: { bg: '#2c241b', ink: '#f3e9da', sub: '#c9b79c', accent: '#d8a865', font: SANS },
    sage: { bg: '#e2e6dc', ink: '#27302a', sub: '#5f6a5f', accent: '#6c7f5e', font: SANS },
    mincho: { bg: '#f7f5f0', ink: '#1f1e1c', sub: '#6e6a63', accent: '#9b4f3a', font: SERIF },
    slate: { bg: '#383f45', ink: '#eef0f1', sub: '#b3babf', accent: '#c2a06f', font: SANS }
  };
  const W = 960, H = 540;
  const theme = (deck) => THEMES[deck.theme] || THEMES.paper;
  const fillsFor = (th) => [th.accent, th.ink, th.sub, th.bg, '#a2654b', '#556580', '#627660', '#8d8a83', '#d9d4ca', '#ffffff', '#1b1a18', null];
  const inksFor = (th) => [th.ink, th.sub, th.accent, '#ffffff', '#22211e', '#9b4f3a', '#4f6a8a', '#5d7a55', '#8d8a83', '#c9a46a', '#6c5a86', '#b0846a'];

  function textEl(o) { return Object.assign({ id: L.uid(), type: 'text', html: '', size: 24, color: null, bold: false, italic: false, align: 'left', valign: 'top', role: 'body' }, o); }
  function makeSlide(layout) {
    const s = { id: L.uid(), bg: null, els: [] };
    if (layout === 'title') s.els.push(
      textEl({ x: 80, y: 150, w: 800, h: 140, size: 56, bold: true, align: 'center', valign: 'bottom', role: 'title' }),
      textEl({ x: 80, y: 306, w: 800, h: 70, size: 24, align: 'center', role: 'sub' }));
    else if (layout === 'titleBody') s.els.push(
      textEl({ x: 64, y: 40, w: 832, h: 84, size: 38, bold: true, valign: 'middle', role: 'title' }),
      textEl({ x: 64, y: 140, w: 832, h: 360, size: 24, role: 'body' }));
    else if (layout === 'section') s.els.push(
      { id: L.uid(), type: 'rect', x: 64, y: 214, w: 56, h: 4, fill: null },
      textEl({ x: 64, y: 230, w: 832, h: 110, size: 52, bold: true, role: 'title' }));
    return s;
  }
  const blankDeck = () => ({ v: 1, theme: 'paper', slides: [makeSlide('title')] });

  /* ---------- rendering ---------- */
  function renderEl(el, th, editable) {
    const d = h('div.sl-el', { 'data-id': el.id });
    Object.assign(d.style, { position: 'absolute', left: el.x + 'px', top: el.y + 'px', width: el.w + 'px', height: el.h + 'px' });
    if (el.type === 'text') {
      const t = h('div.sl-text');
      Object.assign(t.style, {
        fontSize: el.size + 'px', color: el.color || (el.role === 'sub' ? th.sub : th.ink), fontWeight: el.bold ? '600' : '400', fontStyle: el.italic ? 'italic' : 'normal',
        textAlign: el.align, justifyContent: { top: 'flex-start', middle: 'center', bottom: 'flex-end' }[el.valign || 'top'],
        lineHeight: el.size >= 40 ? '1.25' : '1.5', display: 'flex', flexDirection: 'column', width: '100%', height: '100%', overflowWrap: 'anywhere', outline: 'none'
      });
      const inner = h('div.sl-inner', { html: el.html || '' });
      if (editable) inner.dataset.ph = L.t({ title: 'p_phTitle', sub: 'p_phSub' }[el.role] || (el.role === 'body' ? 'p_phBody' : 'p_phText'));
      t.appendChild(inner); d.appendChild(t);
    } else if (el.type === 'rect' || el.type === 'ellipse') {
      Object.assign(d.style, { background: el.fill === undefined || el.fill === null ? th.accent : el.fill, borderRadius: el.type === 'ellipse' ? '50%' : (el.radius || 0) + 'px' });
    } else if (el.type === 'image') {
      d.appendChild(h('img', { src: el.src, draggable: 'false', style: { width: '100%', height: '100%', objectFit: 'cover', display: 'block', borderRadius: (el.radius || 0) + 'px' } }));
    }
    return d;
  }
  function renderSlide(s, deck, editable) {
    const th = theme(deck);
    const root = h('div.sl-slide');
    Object.assign(root.style, { width: W + 'px', height: H + 'px', background: s.bg || th.bg, color: th.ink, fontFamily: th.font, position: 'relative', overflow: 'hidden' });
    s.els.forEach((el) => root.appendChild(renderEl(el, th, editable)));
    return root;
  }
  L.renderSlideHTML = (s, deck) => renderSlide(s, deck, false).outerHTML;

  /* ---------- presenter ---------- */
  function present(deck, start = 0, onExit) {
    let i = start;
    const holder = h('div.sl-show-stage');
    const counter = h('div.sl-show-count');
    const ov = h('div.sl-show', { tabindex: 0 }, holder, counter);
    document.body.appendChild(ov);
    const fit = () => { const s = Math.min(innerWidth / W, innerHeight / H); holder.style.transform = `translate(-50%,-50%) scale(${s})`; };
    const draw = () => { holder.innerHTML = ''; holder.appendChild(renderSlide(deck.slides[i], deck, false)); counter.textContent = `${i + 1} / ${deck.slides.length}`; };
    let ht; const showCount = () => { counter.classList.add('show'); ov.style.cursor = ''; clearTimeout(ht); ht = setTimeout(() => { counter.classList.remove('show'); ov.style.cursor = 'none'; }, 1600); };
    const nav = (d) => { const n = i + d; if (n < 0) return; if (n >= deck.slides.length) return exit(); i = n; draw(); showCount(); };
    const key = (e) => {
      if (['ArrowRight', 'ArrowDown', ' ', 'PageDown', 'Enter'].includes(e.key)) { e.preventDefault(); nav(1); }
      else if (['ArrowLeft', 'ArrowUp', 'PageUp', 'Backspace'].includes(e.key)) { e.preventDefault(); nav(-1); }
      else if (e.key === 'Home') { i = 0; draw(); } else if (e.key === 'End') { i = deck.slides.length - 1; draw(); }
      else if (e.key === 'Escape') exit();
      e.stopPropagation();
    };
    const exit = () => {
      document.removeEventListener('keydown', key, true); removeEventListener('resize', fit);
      document.removeEventListener('fullscreenchange', fsc);
      if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
      ov.remove(); onExit && onExit();
    };
    const fsc = () => { if (!document.fullscreenElement) exit(); };
    ov.addEventListener('click', () => nav(1));
    ov.addEventListener('contextmenu', (e) => { e.preventDefault(); nav(-1); });
    ov.addEventListener('mousemove', showCount);
    document.addEventListener('keydown', key, true); addEventListener('resize', fit);
    if (ov.requestFullscreen) ov.requestFullscreen().then(() => document.addEventListener('fullscreenchange', fsc)).catch(() => {});
    fit(); draw(); showCount(); ov.focus();
  }

  L.registerApp({
    id: 'slides', icon: 'slides', w: 1080, h: 680, minW: 640, minH: 400,
    launch(win, args) {
      let deck = blankDeck(), cur = 0, selId = null, editing = null;
      const undoStack = [], redoStack = [];
      const snap = () => JSON.stringify(deck);
      let lastSnap = snap();
      const commit = () => {
        const s = snap(); if (s === lastSnap) return;
        undoStack.push(lastSnap); if (undoStack.length > 80) undoStack.shift(); redoStack.length = 0; lastSnap = s;
        ctl.markDirty(); thumbsSoon(); syncTb();
      };
      const undo = () => { if (!undoStack.length) return; redoStack.push(snap()); deck = JSON.parse(undoStack.pop()); lastSnap = snap(); cur = Math.min(cur, deck.slides.length - 1); selId = null; full(); ctl.markDirty(); };
      const redo = () => { if (!redoStack.length) return; undoStack.push(snap()); deck = JSON.parse(redoStack.pop()); lastSnap = snap(); cur = Math.min(cur, deck.slides.length - 1); selId = null; full(); ctl.markDirty(); };

      const ctl = new L.DocController(win, {
        kind: 'slides', ext: '.lslide', appId: 'slides',
        blank: blankDeck, get: () => { finishEdit(); return JSON.parse(snap()); },
        set: (d) => { deck = d && d.slides && d.slides.length ? JSON.parse(JSON.stringify(d)) : blankDeck(); cur = 0; selId = null; undoStack.length = redoStack.length = 0; lastSnap = snap(); full(); },
        exportPDF: () => {
          finishEdit();
          L.printHTML(deck.slides.map((s) => `<div class="pg">${L.renderSlideHTML(s, deck)}</div>`).join(''),
            `@page{size:960px 540px;margin:0} .pg{width:960px;height:540px;overflow:hidden;page-break-after:always;break-after:page} .pg:last-child{page-break-after:auto;break-after:auto}
             .sl-inner p,.sl-inner div{margin:0} .sl-inner ul,.sl-inner ol{margin:0;padding-left:1.2em}`, ctl.displayName);
        },
        onStatus: (s) => (statusR.textContent = s)
      });

      /* ----- layout ----- */
      const rail = h('div.sl-rail');
      const stage = h('div.sl-stage');
      const guides = h('div.sl-guides');
      const selLayer = h('div.sl-sel-layer');
      const stageBox = h('div.sl-stagebox', null, stage);
      const canvas = h('div.sl-canvas', null, stageBox);
      const statusL = h('span'), statusR = h('span');
      const fileBtn = h('button.menu-btn', { text: L.t('file') });
      fileBtn.onclick = () => ctl.fileMenu(fileBtn);
      const addBtn = h('button.btn', { html: L.icons.plus + `<span>${L.esc(L.t('p_addSlide'))}</span>`, style: { height: '30px', padding: '0 10px' } });
      addBtn.onclick = () => L.menu(0, 0, ['title', 'titleBody', 'section', 'blank'].map((ly) => ({ label: L.t('p_ly' + ly[0].toUpperCase() + ly.slice(1)), action: () => addSlide(ly) })), { anchor: addBtn });
      const undoB = L.tb('undo', L.t('undo') + ' (Ctrl+Z)', undo), redoB = L.tb('redo', L.t('redo') + ' (Ctrl+Y)', redo);

      const sizeSel = h('select.field', { style: { width: '74px' }, 'data-tip': L.t('p_size') }, [12, 14, 16, 18, 20, 24, 28, 32, 40, 48, 56, 64, 72, 96, 120].map((v) => h('option', { value: v, text: v })));
      sizeSel.onchange = () => setProp({ size: +sizeSel.value });
      const boldB = L.tb('bold', L.t('p_bold'), () => fmt('bold'));
      const italB = L.tb('italic', L.t('p_italic'), () => fmt('italic'));
      const colorB = L.tb('color', L.t('p_color'), () => L.swatchMenu(colorB, inksFor(theme(deck)), (c) => setProp({ color: c })));
      const alB = { left: L.tb('alignL', '', () => setProp({ align: 'left' })), center: L.tb('alignC', '', () => setProp({ align: 'center' })), right: L.tb('alignR', '', () => setProp({ align: 'right' })) };
      const fillB = L.tb('fill', L.t('p_fill'), () => L.swatchMenu(fillB, fillsFor(theme(deck)), (c) => setProp({ fill: c || 'transparent' })));
      const textGroup = h('div.tb-group', null, sizeSel, boldB, italB, colorB, alB.left, alB.center, alB.right);
      const shapeGroup = h('div.tb-group', null, fillB);
      const moreB = L.tb('more', '', () => L.menu(0, 0, [
        { label: L.t('p_front'), icon: 'front', action: () => order(1) }, { label: L.t('p_back'), icon: 'backward', action: () => order(-1) },
        { label: L.t('p_dup'), icon: 'duplicate', key: 'Ctrl+D', action: dupEl }], { anchor: moreB }));
      const objGroup = h('div.tb-group', null, moreB, L.tb('trash', L.t('p_del') + ' (Del)', () => delEl()));
      const themeSel = h('select.field', { style: { width: '116px' }, 'data-tip': L.t('p_theme') }, Object.keys(THEMES).map((k) => h('option', { value: k, text: L.t('th_' + k) })));
      themeSel.onchange = () => { deck.theme = themeSel.value; full(); commit(); };
      const bgB = L.tb('palette', L.t('p_bg'), () => L.swatchMenu(bgB, ['#f4f2ed', '#fbfaf8', '#e2e6dc', '#e9e1d4', '#d9dde1', '#1f1f1d', '#2c241b', '#383f45', '#3b2f2a', '#26302a', '#9b4f3a', '#a27b3e'], (c) => { slide().bg = c; full(); commit(); },
        [{ label: L.t('p_bgDefault'), action: () => { slide().bg = null; full(); commit(); } }]));
      const presentB = h('button.btn.primary', { html: L.icons.play + `<span>${L.esc(L.t('p_present'))}</span>`, style: { height: '30px', padding: '0 12px' }, onclick: () => { finishEdit(); present(deck, 0, () => win.el.focus({ preventScroll: true })); } });
      const bar = h('div.appbar', null, fileBtn, h('div.sep-v'), undoB, redoB, h('div.sep-v'), addBtn, h('div.sep-v'),
        L.tb('text', L.t('p_text'), () => addEl('text')), L.tb('rect', L.t('p_rect'), () => addEl('rect')), L.tb('ellipse', L.t('p_ellipse'), () => addEl('ellipse')), L.tb('image', L.t('p_image'), () => addEl('image')),
        h('div.sep-v'), textGroup, shapeGroup, objGroup, h('div.grow'), themeSel, bgB, h('div.sep-v'), presentB);
      win.body.append(bar, h('div.sl-main', null, rail, canvas), h('div.statusbar', null, statusL, h('div.grow'), statusR));

      const slide = () => deck.slides[cur];
      const selEl = () => (selId ? slide().els.find((e) => e.id === selId) : null);

      /* ----- scale ----- */
      let scale = 1;
      const fit = () => {
        const cw = canvas.clientWidth - 48, ch = canvas.clientHeight - 48; if (cw <= 0 || ch <= 0) return;
        scale = Math.min(cw / W, ch / H);
        stageBox.style.width = W * scale + 'px'; stageBox.style.height = H * scale + 'px';
        stage.style.transform = `scale(${scale})`; drawSel();
      };
      const ro = new ResizeObserver(fit); ro.observe(canvas); win.cleanup.push(() => ro.disconnect());

      /* ----- drawing ----- */
      function full() { themeSel.value = deck.theme; drawStage(); drawThumbs(); syncTb(); }
      function drawStage() {
        editing = null;
        stage.innerHTML = '';
        stage.appendChild(renderSlide(slide(), deck, true));
        stage.append(guides, selLayer);
        drawSel();
        statusL.textContent = L.t('p_notes', { i: cur + 1, n: deck.slides.length });
      }
      function drawSel() {
        selLayer.innerHTML = '';
        const el = selEl(); if (!el) return;
        const box = h('div.sl-selbox', { style: { left: el.x + 'px', top: el.y + 'px', width: el.w + 'px', height: el.h + 'px', borderWidth: 1.5 / scale + 'px' } });
        if (!editing) ['nw', 'n', 'ne', 'e', 'se', 's', 'sw', 'w'].forEach((d) => {
          const hd = h('div.sl-hd.' + d, { 'data-dir': d });
          const sz = 10 / scale; Object.assign(hd.style, { width: sz + 'px', height: sz + 'px', margin: -sz / 2 + 'px 0 0 ' + -sz / 2 + 'px', borderWidth: 1.5 / scale + 'px' });
          hd.addEventListener('pointerdown', (e) => startResize(e, el, d));
          box.appendChild(hd);
        });
        selLayer.appendChild(box);
      }
      const thumbsSoon = L.debounce(() => !win.closed && drawThumbs(), 250);
      function drawThumbs() {
        rail.innerHTML = '';
        deck.slides.forEach((s, i) => {
          const mini = h('div.sl-thumb-in'); mini.appendChild(renderSlide(s, deck, false));
          const t = h('div.sl-thumb', { class: i === cur ? 'on' : '', draggable: 'true' }, h('span.n', { text: i + 1 }), h('div.sl-thumb-box', null, mini));
          t.onclick = () => { finishEdit(); cur = i; selId = null; drawStage(); rail.querySelectorAll('.sl-thumb').forEach((x, j) => x.classList.toggle('on', j === i)); syncTb(); };
          t.oncontextmenu = (e) => { e.preventDefault(); t.onclick(); L.menu(e.clientX, e.clientY, [
            { label: L.t('p_dupSlide'), icon: 'duplicate', action: dupSlide },
            { label: L.t('p_moveUp'), icon: 'up', disabled: i === 0, action: () => moveSlide(i, i - 1) },
            { label: L.t('p_moveDown'), icon: 'chevD', disabled: i === deck.slides.length - 1, action: () => moveSlide(i, i + 1) },
            '-', { label: L.t('p_delSlide'), icon: 'trash', danger: true, disabled: deck.slides.length < 2, action: delSlide }]); };
          t.ondragstart = (e) => { e.dataTransfer.setData('text/x-slide', i); e.dataTransfer.effectAllowed = 'move'; };
          t.ondragover = (e) => { if (e.dataTransfer.types.includes('text/x-slide')) { e.preventDefault(); t.classList.add('drop'); } };
          t.ondragleave = () => t.classList.remove('drop');
          t.ondrop = (e) => { e.preventDefault(); t.classList.remove('drop'); const from = +e.dataTransfer.getData('text/x-slide'); if (from !== i) moveSlide(from, i); };
          rail.appendChild(t);
        });
        rail.appendChild(h('button.sl-thumb-add', { html: L.icons.plus, onclick: () => addSlide('titleBody') }));
        const on = rail.querySelector('.sl-thumb.on'); on && on.scrollIntoView({ block: 'nearest' });
      }
      function syncTb() {
        const el = selEl();
        textGroup.classList.toggle('hidden', !el || el.type !== 'text');
        shapeGroup.classList.toggle('hidden', !el || (el.type !== 'rect' && el.type !== 'ellipse'));
        objGroup.classList.toggle('hidden', !el);
        if (el && el.type === 'text') {
          if (![...sizeSel.options].some((o) => +o.value === el.size)) sizeSel.appendChild(h('option', { value: el.size, text: el.size }));
          sizeSel.value = el.size; boldB.classList.toggle('on', !!el.bold); italB.classList.toggle('on', !!el.italic);
          for (const k in alB) alB[k].classList.toggle('on', el.align === k);
        }
        undoB.disabled = !undoStack.length; redoB.disabled = !redoStack.length;
      }
      const elNode = (id) => stage.querySelector(`.sl-el[data-id="${id}"]`);
      function refreshEl(el) {
        const old = elNode(el.id); if (!old) return drawStage();
        const n = renderEl(el, theme(deck), true); old.replaceWith(n); drawSel();
      }

      /* ----- element ops ----- */
      function setProp(p) {
        const el = selEl(); if (!el) return;
        if (editing && (('bold' in p) || ('italic' in p) || ('color' in p))) {
          // apply to the selected text range while editing
          const cmd = 'bold' in p ? 'bold' : 'italic' in p ? 'italic' : 'foreColor';
          document.execCommand(cmd, false, p.color || null); return;
        }
        Object.assign(el, p);
        if (editing) { const inner = elNode(el.id).querySelector('.sl-text'); Object.assign(inner.style, { fontSize: el.size + 'px', textAlign: el.align }); }
        else refreshEl(el);
        commit(); syncTb();
      }
      function fmt(k) { const el = selEl(); if (!el) return; if (editing) { document.execCommand(k); return; } setProp({ [k]: !el[k] }); }
      async function addEl(type) {
        finishEdit();
        let el;
        if (type === 'text') el = textEl({ x: 280, y: 220, w: 400, h: 80, size: 28, align: 'left', role: 'text' });
        else if (type === 'rect') el = { id: L.uid(), type, x: 380, y: 170, w: 200, h: 200, fill: null };
        else if (type === 'ellipse') el = { id: L.uid(), type, x: 380, y: 170, w: 200, h: 200, fill: null };
        else {
          const [f] = await L.pickLocalFiles('image/*', false); if (!f) return;
          const src = await L.compressImage(await L.readFile(f, 'dataURL'), 1600);
          const img = await new Promise((r) => { const i = new Image(); i.onload = () => r(i); i.src = src; });
          const s = Math.min(1, 600 / img.width, 400 / img.height);
          const w = Math.round(img.width * s), hh = Math.round(img.height * s);
          el = { id: L.uid(), type: 'image', src, x: Math.round((W - w) / 2), y: Math.round((H - hh) / 2), w, h: hh };
        }
        slide().els.push(el); selId = el.id; drawStage(); commit();
        if (type === 'text') startEdit(el, true);
      }
      function delEl() { const el = selEl(); if (!el) return; finishEdit(); slide().els = slide().els.filter((e) => e !== el); selId = null; drawStage(); commit(); }
      function dupEl() { const el = selEl(); if (!el) return; finishEdit(); const c = Object.assign(JSON.parse(JSON.stringify(el)), { id: L.uid(), x: el.x + 20, y: el.y + 20 }); slide().els.push(c); selId = c.id; drawStage(); commit(); }
      function order(d) { const el = selEl(); if (!el) return; const a = slide().els; a.splice(a.indexOf(el), 1); d > 0 ? a.push(el) : a.unshift(el); drawStage(); commit(); }

      /* ----- slide ops ----- */
      function addSlide(ly) { finishEdit(); deck.slides.splice(cur + 1, 0, makeSlide(ly)); cur++; selId = null; full(); commit(); }
      function dupSlide() { const c = JSON.parse(JSON.stringify(slide())); c.id = L.uid(); c.els.forEach((e) => (e.id = L.uid())); deck.slides.splice(cur + 1, 0, c); cur++; full(); commit(); }
      function delSlide() { if (deck.slides.length < 2) return; deck.slides.splice(cur, 1); cur = Math.min(cur, deck.slides.length - 1); selId = null; full(); commit(); }
      function moveSlide(from, to) { const [s] = deck.slides.splice(from, 1); deck.slides.splice(to, 0, s); cur = to; full(); commit(); }

      /* ----- text editing ----- */
      function startEdit(el, selectAll) {
        if (el.type !== 'text') return;
        editing = el.id; selId = el.id; drawSel();
        const node = elNode(el.id); const inner = node.querySelector('.sl-inner');
        node.classList.add('editing');
        inner.contentEditable = 'true'; inner.focus();
        const r = document.createRange(); r.selectNodeContents(inner); if (!selectAll) r.collapse(false);
        const s = getSelection(); s.removeAllRanges(); s.addRange(r);
        inner.addEventListener('blur', () => setTimeout(() => { if (editing === el.id && document.activeElement !== inner) finishEdit(); }, 0), { once: true });
        inner.addEventListener('paste', (e) => { e.preventDefault(); document.execCommand('insertText', false, e.clipboardData.getData('text/plain')); });
      }
      function finishEdit() {
        if (!editing) return;
        const el = slide().els.find((e) => e.id === editing);
        const node = elNode(editing); editing = null;
        if (el && node) {
          const inner = node.querySelector('.sl-inner'); inner.contentEditable = 'false'; node.classList.remove('editing');
          let html = inner.innerHTML; if (html === '<br>' || !inner.textContent.trim() && !/<img/.test(html)) html = '';
          el.html = html; if (!html) inner.innerHTML = '';
          if (document.activeElement === inner) win.el.focus({ preventScroll: true });
        }
        drawSel(); commit();
      }

      /* ----- pointer: select / move ----- */
      const toSlide = (e) => { const r = stage.getBoundingClientRect(); return { x: (e.clientX - r.left) / scale, y: (e.clientY - r.top) / scale }; };
      stage.addEventListener('pointerdown', (e) => {
        if (e.target.closest('.sl-hd')) return;
        const node = e.target.closest('.sl-el');
        if (editing && node && node.dataset.id === editing) return; // caret placement inside the box being edited
        finishEdit();
        win.el.focus({ preventScroll: true });
        if (!node) { selId = null; drawSel(); syncTb(); return; }
        const el = slide().els.find((x) => x.id === node.dataset.id); if (!el) return;
        selId = el.id; drawSel(); syncTb();
        e.preventDefault();
        const p0 = toSlide(e), o = { x: el.x, y: el.y }; let moved = false;
        stage.setPointerCapture(e.pointerId);
        const others = slide().els.filter((x) => x !== el);
        const xs = [0, W / 2, W, ...others.flatMap((x) => [x.x, x.x + x.w / 2, x.x + x.w])], ys = [0, H / 2, H, ...others.flatMap((x) => [x.y, x.y + x.h / 2, x.y + x.h])];
        const move = (ev) => {
          const p = toSlide(ev); let nx = o.x + p.x - p0.x, ny = o.y + p.y - p0.y;
          if (!moved && Math.hypot(p.x - p0.x, p.y - p0.y) < 3) return; moved = true;
          const gx = [], gy = []; const T = 6 / scale;
          if (!ev.altKey) {
            for (const [off, arr] of [[0, xs], [el.w / 2, xs], [el.w, xs]]) { const c = arr.find((v) => Math.abs(nx + off - v) < T); if (c !== undefined) { nx = c - off; gx.push(c); break; } }
            for (const [off, arr] of [[0, ys], [el.h / 2, ys], [el.h, ys]]) { const c = arr.find((v) => Math.abs(ny + off - v) < T); if (c !== undefined) { ny = c - off; gy.push(c); break; } }
          }
          el.x = Math.round(nx); el.y = Math.round(ny);
          const n = elNode(el.id); n.style.left = el.x + 'px'; n.style.top = el.y + 'px';
          drawSel(); drawGuides(gx, gy);
        };
        const up = () => { stage.removeEventListener('pointermove', move); stage.removeEventListener('pointerup', up); drawGuides([], []); if (moved) commit(); };
        stage.addEventListener('pointermove', move); stage.addEventListener('pointerup', up);
      });
      stage.addEventListener('dblclick', () => { const el = selEl(); if (el && el.type === 'text' && editing !== el.id) startEdit(el); });
      function drawGuides(gx, gy) {
        guides.innerHTML = '';
        const lw = 1 / scale + 'px';
        gx.forEach((x) => guides.appendChild(h('i', { style: { left: x + 'px', top: 0, width: lw, height: H + 'px' } })));
        gy.forEach((y) => guides.appendChild(h('i', { style: { top: y + 'px', left: 0, height: lw, width: W + 'px' } })));
      }
      function startResize(e, el, dir) {
        e.preventDefault(); e.stopPropagation();
        const hd = e.currentTarget; hd.setPointerCapture(e.pointerId);
        const p0 = toSlide(e), o = { x: el.x, y: el.y, w: el.w, h: el.h };
        const keep = el.type === 'image' || e.shiftKey; const ratio = o.w / o.h;
        const move = (ev) => {
          const p = toSlide(ev), dx = p.x - p0.x, dy = p.y - p0.y; const r = Object.assign({}, o);
          if (dir.includes('e')) r.w = Math.max(16, o.w + dx);
          if (dir.includes('w')) { r.w = Math.max(16, o.w - dx); r.x = o.x + o.w - r.w; }
          if (dir.includes('s')) r.h = Math.max(8, o.h + dy);
          if (dir.includes('n')) { r.h = Math.max(8, o.h - dy); r.y = o.y + o.h - r.h; }
          if (keep && dir.length === 2) { r.h = r.w / ratio; if (dir.includes('n')) r.y = o.y + o.h - r.h; }
          Object.assign(el, { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.w), h: Math.round(r.h) });
          const n = elNode(el.id); Object.assign(n.style, { left: el.x + 'px', top: el.y + 'px', width: el.w + 'px', height: el.h + 'px' });
          const box = selLayer.firstChild; Object.assign(box.style, { left: el.x + 'px', top: el.y + 'px', width: el.w + 'px', height: el.h + 'px' });
        };
        const up = () => { hd.removeEventListener('pointermove', move); hd.removeEventListener('pointerup', up); commit(); };
        hd.addEventListener('pointermove', move); hd.addEventListener('pointerup', up);
      }

      /* ----- keyboard ----- */
      let clipEl = null;
      win.listen(win.el, 'keydown', (e) => {
        const mod = e.ctrlKey || e.metaKey; const k = e.key.toLowerCase();
        if (e.target.closest('input, select')) return;
        if (editing) {
          if (e.key === 'Escape') { e.preventDefault(); finishEdit(); }
          if (mod && k === 'b') { e.preventDefault(); document.execCommand('bold'); }
          if (mod && k === 'i') { e.preventDefault(); document.execCommand('italic'); }
          return;
        }
        if (mod && k === 'z') { e.preventDefault(); e.shiftKey ? redo() : undo(); return; }
        if (mod && k === 'y') { e.preventDefault(); redo(); return; }
        if (e.key === 'F5') { e.preventDefault(); present(deck, e.shiftKey ? cur : 0, () => win.el.focus({ preventScroll: true })); return; }
        const el = selEl();
        if (!el) {
          if (e.key === 'ArrowDown' || e.key === 'PageDown') { e.preventDefault(); if (cur < deck.slides.length - 1) { cur++; drawStage(); drawThumbs(); } }
          if (e.key === 'ArrowUp' || e.key === 'PageUp') { e.preventDefault(); if (cur > 0) { cur--; drawStage(); drawThumbs(); } }
          if (mod && k === 'v' && clipEl) { e.preventDefault(); const c = Object.assign(JSON.parse(JSON.stringify(clipEl)), { id: L.uid() }); slide().els.push(c); selId = c.id; drawStage(); commit(); }
          return;
        }
        if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); delEl(); }
        else if (e.key === 'Escape') { selId = null; drawSel(); syncTb(); }
        else if (e.key === 'Enter' && el.type === 'text') { e.preventDefault(); startEdit(el); }
        else if (mod && k === 'd') { e.preventDefault(); dupEl(); }
        else if (mod && k === 'c') { clipEl = JSON.parse(JSON.stringify(el)); }
        else if (mod && k === 'v' && clipEl) { e.preventDefault(); const c = Object.assign(JSON.parse(JSON.stringify(clipEl)), { id: L.uid(), x: clipEl.x + 20, y: clipEl.y + 20 }); slide().els.push(c); selId = c.id; drawStage(); commit(); }
        else if (/^Arrow/.test(e.key)) {
          e.preventDefault(); const st = e.shiftKey ? 10 : 1;
          if (e.key === 'ArrowLeft') el.x -= st; if (e.key === 'ArrowRight') el.x += st; if (e.key === 'ArrowUp') el.y -= st; if (e.key === 'ArrowDown') el.y += st;
          refreshEl(el); commitSoon();
        }
      });
      const commitSoon = L.debounce(commit, 400);
      win.el.tabIndex = -1;
      stage.addEventListener('input', () => { ctl.markDirty(); });

      ctl.start(args);
      setTimeout(fit, 0);
    }
  });

  /* ---------- sample deck ---------- */
  L.samples.slides = () => {
    const ja = L.settings.get('lang') === 'ja';
    const s1 = makeSlide('title'); s1.els[0].html = 'LUMEN OS'; s1.els[1].html = ja ? '静かに働くための、小さなOS' : 'A small OS for quiet work';
    const s2 = makeSlide('titleBody'); s2.els[0].html = ja ? 'できること' : 'What it does';
    s2.els[1].html = ja ? '<ul><li>文書・プレゼン・表計算を作る</li><li>ファイルをフォルダで整理する</li><li>PDFに書き出す</li><li>アプリとしてインストールして、オフラインで使う</li></ul>'
      : '<ul><li>Write documents, slides and spreadsheets</li><li>Organize files in folders</li><li>Export to PDF</li><li>Install it as an app and use it offline</li></ul>';
    const s3 = makeSlide('section'); s3.els[1].html = ja ? 'さっそく始めましょう' : 'Let’s begin';
    L.vfs.createFile('documents', (ja ? 'はじめてのプレゼン' : 'First presentation') + '.lslide', 'slides', { v: 1, theme: 'paper', slides: [s1, s2, s3] });
  };
})();
