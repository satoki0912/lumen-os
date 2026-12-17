/* LUMEN OS — Files */
(function () {
  'use strict';
  const L = window.Lumen;
  const { h } = L;

  L.i18n.add({
    ja: {
      f_items: '{n} 項目', f_selected: '{n} 項目を選択', f_import: '読み込む', f_new: '新規', f_emptyTrash: 'ゴミ箱を空にする', f_emptyTrashQ: 'ゴミ箱を空にしますか?', f_emptyTrashB: 'ゴミ箱の中身は完全に削除されます。',
      f_restore: '元に戻す', f_deleteForever: '完全に削除', f_deleteForeverQ: '完全に削除しますか?', f_deleteForeverB: '{n} 項目を削除します。元に戻せません。',
      f_download: 'ダウンロード', f_duplicate: '複製', f_gridView: 'アイコン表示', f_listView: 'リスト表示', f_search: '検索', f_dropHere: 'ここにドロップして読み込む',
      f_name: '名前', f_kind: '種類', f_modified: '更新日時', f_size: 'サイズ', f_empty: 'このフォルダは空です', f_emptyHint: '右クリックで新規作成、またはファイルをドロップして読み込めます',
      f_trashEmpty: 'ゴミ箱は空です', f_moved: '移動しました', f_props: '情報', f_location: '場所', f_created: '作成日時', f_openWith: '{app}で開く'
    },
    en: {
      f_items: '{n} items', f_selected: '{n} selected', f_import: 'Import', f_new: 'New', f_emptyTrash: 'Empty Trash', f_emptyTrashQ: 'Empty the Trash?', f_emptyTrashB: 'Items in the Trash will be deleted permanently.',
      f_restore: 'Restore', f_deleteForever: 'Delete permanently', f_deleteForeverQ: 'Delete permanently?', f_deleteForeverB: '{n} item(s) will be deleted. This cannot be undone.',
      f_download: 'Download', f_duplicate: 'Duplicate', f_gridView: 'Icons', f_listView: 'List', f_search: 'Search', f_dropHere: 'Drop to import',
      f_name: 'Name', f_kind: 'Kind', f_modified: 'Modified', f_size: 'Size', f_empty: 'This folder is empty', f_emptyHint: 'Right-click to create something, or drop files here to import',
      f_trashEmpty: 'Trash is empty', f_moved: 'Moved', f_props: 'Info', f_location: 'Location', f_created: 'Created', f_openWith: 'Open in {app}'
    }
  });

  const SIDEBAR = [['root', 'home'], ['desktop', 'desktop'], ['documents', 'docs'], ['pictures', 'image'], ['downloads', 'download'], ['trash', 'trash']];
  let clip = null; // { ids, cut }

  L.registerApp({
    id: 'files', icon: 'files', w: 860, h: 560, minW: 480, minH: 320,
    launch(win, args) {
      const st = { cur: args.folder || 'documents', hist: [], fwd: [], sel: new Set(), view: localStorage.getItem('lumen.filesView') || 'grid', q: '', anchor: null };
      const side = h('div.fm-side');
      const crumbs = h('div.fm-crumbs');
      const backB = L.tb('back', L.t('back'), () => go(st.hist.pop(), 'back'));
      const fwdB = L.tb('fwd', 'Forward', () => go(st.fwd.pop(), 'fwd'));
      const upB = L.tb('up', 'Up', () => { const n = L.vfs.get(st.cur); n && n.parent && go(n.parent); });
      const search = h('input.field.fm-search', { placeholder: L.t('f_search') });
      search.addEventListener('input', () => { st.q = search.value.trim().toLowerCase(); draw(); });
      const viewB = L.tb(st.view === 'grid' ? 'list' : 'grid', '', () => { st.view = st.view === 'grid' ? 'list' : 'grid'; localStorage.setItem('lumen.filesView', st.view); syncView(); draw(); });
      const syncView = () => { viewB.innerHTML = L.icons[st.view === 'grid' ? 'list' : 'grid']; viewB.dataset.tip = L.t(st.view === 'grid' ? 'f_listView' : 'f_gridView'); };
      syncView();
      const newB = h('button.btn', { html: L.icons.plus + `<span>${L.esc(L.t('f_new'))}</span>`, style: { height: '30px', padding: '0 10px' } });
      newB.onclick = () => L.menu(0, 0, newItems(), { anchor: newB });
      const impB = L.tb('upload', L.t('f_import'), async () => { const fs = await L.pickLocalFiles(''); if (fs.length) L.vfs.importFiles(fs, targetFolder()); });
      const trashB = h('button.btn', { text: L.t('f_emptyTrash'), style: { height: '30px' }, onclick: emptyTrash });
      const bar = h('div.appbar.fm-bar', null, backB, fwdB, upB, crumbs, h('div.grow'), search, newB, impB, viewB, trashB);
      const content = h('div.fm-content', { tabindex: 0 });
      const status = h('div.statusbar');
      const drop = h('div.fm-drop', { text: L.t('f_dropHere') });
      const main = h('div.fm-main', null, bar, h('div.fm-scroll', null, content, drop), status);
      win.body.appendChild(h('div.fm', null, side, main));

      const targetFolder = () => (st.cur === 'trash' ? 'documents' : st.cur);
      function newItems() {
        const f = targetFolder();
        return [
          { label: L.t('newFolder'), icon: 'newFolder', action: async () => { const n = await L.prompt(L.t('folderName'), L.t('newFolder')); if (n) { const x = L.vfs.createFolder(f, n); select([x.id]); } } },
          '-',
          { label: L.t('newDoc'), icon: 'docs', action: () => createFile(f, 'doc') },
          { label: L.t('newSlides'), icon: 'slides', action: () => createFile(f, 'slides') },
          { label: L.t('newSheet'), icon: 'sheets', action: () => createFile(f, 'sheet') }
        ];
      }
      async function createFile(folder, kind) {
        const base = { doc: L.t('newDoc'), slides: L.t('newSlides'), sheet: L.t('newSheet') }[kind];
        const nm = await L.prompt(L.t('name'), base);
        if (!nm) return;
        const ext = L.vfs.EXT[kind];
        const n = L.vfs.createFile(folder, nm.toLowerCase().endsWith(ext) ? nm : nm + ext, kind, null);
        L.vfs.open(n);
      }
      async function emptyTrash() {
        if (!L.vfs.list('trash').length) return;
        if (await L.confirm(L.t('f_emptyTrashQ'), L.t('f_emptyTrashB'), L.t('f_emptyTrash'), true)) L.vfs.emptyTrash();
      }

      function go(id, how) {
        if (!id || !L.vfs.get(id)) return;
        if (how !== 'back' && how !== 'fwd' && id === st.cur) return;
        if (how === 'back') st.fwd.push(st.cur); else { st.hist.push(st.cur); if (how !== 'fwd') st.fwd = []; }
        st.cur = id; st.sel.clear(); st.q = ''; search.value = ''; draw();
      }
      win.onArgs = (a) => a.folder && go(a.folder);

      function drawSide() {
        side.innerHTML = '';
        SIDEBAR.forEach(([id, icon]) => {
          const n = L.vfs.get(id);
          const b = h('button.fm-link', { class: st.cur === id ? 'on' : '', 'data-id': id, onclick: () => go(id) }, L.icon(icon), h('span', { text: L.vfs.displayName(n) }));
          dropTarget(b, id);
          side.appendChild(b);
        });
        const sz = L.vfs.totalSize();
        side.appendChild(h('div.fm-usage', null, h('div.label', { text: L.fmtSize(sz) })));
      }
      function drawCrumbs() {
        crumbs.innerHTML = '';
        L.vfs.path(st.cur).forEach((n, i, arr) => {
          const b = h('button', { text: L.vfs.displayName(n), onclick: () => go(n.id) });
          dropTarget(b, n.id);
          crumbs.appendChild(b);
          if (i < arr.length - 1) crumbs.appendChild(h('span.sep', { html: L.icons.chevR }));
        });
      }
      function items() {
        let list = st.q ? Object.values(L.vfs.raw().nodes).filter((n) => !n.sys && n.name.toLowerCase().includes(st.q) && (st.cur === 'trash' ? L.vfs.inTrash(n.id) : !L.vfs.inTrash(n.id) && L.vfs.isInside(n.id, st.cur)))
          : L.vfs.list(st.cur);
        return list;
      }
      let itemEls = [];
      function draw() {
        const n = L.vfs.get(st.cur);
        if (!n || (st.cur !== 'trash' && L.vfs.inTrash(st.cur))) { st.cur = 'documents'; }
        win.setTitle(L.vfs.displayName(L.vfs.get(st.cur)) + ' — ' + L.appName('files'));
        drawSide(); drawCrumbs();
        backB.disabled = !st.hist.length; fwdB.disabled = !st.fwd.length; upB.disabled = !L.vfs.get(st.cur).parent;
        trashB.classList.toggle('hidden', st.cur !== 'trash'); newB.classList.toggle('hidden', st.cur === 'trash');
        const list = items();
        for (const id of Array.from(st.sel)) if (!list.some((x) => x.id === id)) st.sel.delete(id);
        content.innerHTML = ''; content.className = 'fm-content ' + st.view;
        itemEls = [];
        if (st.view === 'list') content.appendChild(h('div.fm-head', null, h('span', { text: L.t('f_name') }), h('span', { text: L.t('f_kind') }), h('span', { text: L.t('f_modified') }), h('span', { text: L.t('f_size') })));
        if (!list.length) {
          content.appendChild(h('div.fm-empty', null, h('div', { html: L.icons[st.cur === 'trash' ? 'trash' : 'folder'], style: { width: '40px', height: '40px', opacity: .4 } }),
            h('div', { text: st.cur === 'trash' ? L.t('f_trashEmpty') : L.t('f_empty') }), st.cur === 'trash' ? null : h('div.label', { text: L.t('f_emptyHint') })));
        }
        list.forEach((node) => {
          const name = L.vfs.displayName(node);
          const el = st.view === 'grid'
            ? h('div.fm-item', { 'data-id': node.id }, L.fileIcon(node), h('span.nm', { text: name }))
            : h('div.fm-row', { 'data-id': node.id }, h('span.c1', null, L.fileIcon(node, false), h('span.nm', { text: name })), h('span', { text: L.t('kind_' + (node.type === 'folder' ? 'folder' : node.kind || 'other')) }), h('span', { text: L.fmtDate(node.mtime) }), h('span', { text: node.type === 'folder' ? '—' : L.fmtSize(L.vfs.size(node)) }));
          if (st.sel.has(node.id)) el.classList.add('sel');
          el.addEventListener('pointerdown', (e) => onItemDown(e, node));
          el.addEventListener('dblclick', () => openNode(node));
          el.addEventListener('contextmenu', (e) => { e.preventDefault(); e.stopPropagation(); if (!st.sel.has(node.id)) select([node.id]); itemMenu(e.clientX, e.clientY); });
          el.draggable = st.cur !== 'trash' || true;
          el.addEventListener('dragstart', (e) => {
            if (!st.sel.has(node.id)) select([node.id]);
            e.dataTransfer.setData('application/x-lumen-ids', JSON.stringify(Array.from(st.sel)));
            e.dataTransfer.effectAllowed = 'move';
          });
          if (node.type === 'folder') dropTarget(el, node.id);
          content.appendChild(el); itemEls.push({ el, node });
        });
        const total = list.length;
        status.innerHTML = '';
        status.append(...[h('span', { text: L.t('f_items', { n: total }) }), st.sel.size ? h('span', { text: L.t('f_selected', { n: st.sel.size }) }) : null].filter(Boolean));
      }
      function select(ids, keep) { if (!keep) st.sel.clear(); ids.forEach((i) => st.sel.add(i)); if (ids.length) st.anchor = ids[ids.length - 1]; refreshSel(); }
      function onItemDown(e, node) {
        if (e.button === 2 && st.sel.has(node.id)) return;
        if (e.ctrlKey || e.metaKey) { st.sel.has(node.id) ? st.sel.delete(node.id) : st.sel.add(node.id); st.anchor = node.id; return refreshSel(); }
        if (e.shiftKey && st.anchor) {
          const ids = itemEls.map((x) => x.node.id); const a = ids.indexOf(st.anchor), b = ids.indexOf(node.id);
          st.sel = new Set(ids.slice(Math.min(a, b), Math.max(a, b) + 1)); return refreshSel();
        }
        if (!st.sel.has(node.id)) { st.sel = new Set([node.id]); refreshSel(); }
        st.anchor = node.id;
      }
      function refreshSel() {
        itemEls.forEach(({ el, node }) => el.classList.toggle('sel', st.sel.has(node.id)));
        status.innerHTML = ''; status.append(...[h('span', { text: L.t('f_items', { n: itemEls.length }) }), st.sel.size ? h('span', { text: L.t('f_selected', { n: st.sel.size }) }) : null].filter(Boolean));
      }
      content.addEventListener('pointerdown', (e) => { if (e.target === content || e.target.classList.contains('fm-empty')) { st.sel.clear(); refreshSel(); } content.focus({ preventScroll: true }); });
      content.addEventListener('contextmenu', (e) => {
        if (e.target.closest('.fm-item, .fm-row')) return;
        e.preventDefault(); st.sel.clear(); refreshSel();
        if (st.cur === 'trash') return L.menu(e.clientX, e.clientY, [{ label: L.t('f_emptyTrash'), icon: 'trash', danger: true, action: emptyTrash }]);
        L.menu(e.clientX, e.clientY, [...newItems(), '-',
          { label: L.t('paste'), icon: 'duplicate', key: 'Ctrl+V', disabled: !clip, action: paste },
          { label: L.t('f_import'), icon: 'upload', action: () => impB.click() }]);
      });

      const selNodes = () => Array.from(st.sel).map((id) => L.vfs.get(id)).filter(Boolean);
      function openNode(n) { if (n.type === 'folder') { if (st.cur !== 'trash' || !L.vfs.inTrash(n.id) || true) go(n.id); } else if (!L.vfs.inTrash(n.id)) L.vfs.open(n); }
      async function rename(n) { const v = await L.prompt(L.t('newName'), L.vfs.displayName(n), { selectBase: n.kind === 'image' || n.kind === 'text' }); if (v && !L.vfs.rename(n.id, v)) L.toast(L.t('renameFail')); }
      function copy(cut) { clip = { ids: Array.from(st.sel), cut }; }
      function paste() {
        if (!clip) return; const to = targetFolder(); const made = [];
        clip.ids.forEach((id) => { if (!L.vfs.get(id)) return; if (clip.cut) { L.vfs.move(id, to) && made.push(id); } else { const c = L.vfs.copy(id, to); c && made.push(c.id); } });
        if (clip.cut) clip = null;
        setTimeout(() => select(made), 80);
      }
      async function trashSel() {
        const ns = selNodes().filter((n) => !n.sys); if (!ns.length) return;
        if (st.cur === 'trash' || ns.every((n) => L.vfs.inTrash(n.id))) {
          if (!(await L.confirm(L.t('f_deleteForeverQ'), L.t('f_deleteForeverB', { n: ns.length }), L.t('f_deleteForever'), true))) return;
          ns.forEach((n) => L.vfs.purge(n.id));
        } else ns.forEach((n) => L.vfs.trash(n.id));
      }
      function itemMenu(x, y) {
        const ns = selNodes(); const one = ns.length === 1 ? ns[0] : null;
        if (st.cur === 'trash' || ns.every((n) => L.vfs.inTrash(n.id))) return L.menu(x, y, [
          { label: L.t('f_restore'), icon: 'restore', action: () => ns.forEach((n) => L.vfs.restore(n.id)) },
          { label: L.t('f_deleteForever'), icon: 'trash', danger: true, action: trashSel }]);
        const app = one && one.type === 'file' ? L.vfs.appFor(one) : null;
        L.menu(x, y, [
          one ? { label: one.type === 'folder' ? L.t('open') : app ? L.t('f_openWith', { app: L.appName(app) }) : L.t('open'), icon: 'arrowR', action: () => openNode(one) } : null,
          '-',
          { label: L.t('cut'), key: 'Ctrl+X', action: () => copy(true) },
          { label: L.t('copy'), key: 'Ctrl+C', action: () => copy(false) },
          { label: L.t('f_duplicate'), icon: 'duplicate', action: () => { const made = ns.map((n) => L.vfs.copy(n.id, n.parent)).filter(Boolean); setTimeout(() => select(made.map((m) => m.id)), 80); } },
          one ? { label: L.t('rename'), icon: 'text', key: 'F2', action: () => rename(one) } : null,
          one && one.type === 'file' ? { label: L.t('f_download'), icon: 'download', action: () => L.vfs.download(one) } : null,
          one ? { label: L.t('f_props'), icon: 'info', action: () => props(one) } : null,
          '-',
          { label: L.t('toTrash'), icon: 'trash', danger: true, key: 'Del', action: trashSel }
        ]);
      }
      function props(n) {
        L.modal((box, done) => {
          const r = (k, v) => h('div', { style: { display: 'flex', gap: '16px', padding: '6px 0', borderBottom: '1px solid var(--line)' } }, h('span.label', { text: k, style: { width: '90px', flex: 'none' } }), h('span', { text: v, style: { wordBreak: 'break-all' } }));
          box.append(h('div', { style: { display: 'flex', alignItems: 'center', gap: '14px', marginBottom: '14px' } }, h('div', { style: { width: '44px', height: '44px' } }, L.fileIcon(n)), h('h3', { text: L.vfs.displayName(n), style: { margin: 0 } })),
            r(L.t('f_kind'), L.t('kind_' + (n.type === 'folder' ? 'folder' : n.kind || 'other'))),
            r(L.t('f_location'), L.vfs.path(n.parent).map(L.vfs.displayName).join(' / ')),
            n.type === 'file' ? r(L.t('f_size'), L.fmtSize(L.vfs.size(n))) : '',
            r(L.t('f_created'), L.fmtDate(n.ctime)), r(L.t('f_modified'), L.fmtDate(n.mtime)),
            h('div.actions', null, h('button.btn.primary', { text: L.t('close'), onclick: () => done() })));
        });
      }

      content.addEventListener('keydown', (e) => {
        const ns = selNodes(); const mod = e.ctrlKey || e.metaKey;
        if (e.key === 'Enter' && ns[0]) openNode(ns[0]);
        else if (e.key === 'Delete' || (e.key === 'Backspace' && mod)) trashSel();
        else if (e.key === 'F2' && ns.length === 1) rename(ns[0]);
        else if (e.key === 'Backspace') { const n = L.vfs.get(st.cur); n && n.parent && go(n.parent); }
        else if (mod && e.key.toLowerCase() === 'a') { e.preventDefault(); select(itemEls.map((x) => x.node.id)); }
        else if (mod && e.key.toLowerCase() === 'c') copy(false);
        else if (mod && e.key.toLowerCase() === 'x') copy(true);
        else if (mod && e.key.toLowerCase() === 'v') paste();
        else if (/^Arrow/.test(e.key) && itemEls.length) {
          e.preventDefault();
          const ids = itemEls.map((x) => x.node.id); let i = ids.indexOf(st.anchor);
          let cols = 1; if (st.view === 'grid') { const w = itemEls[0].el.offsetWidth; cols = Math.max(1, Math.floor(content.clientWidth / (w + 4))); }
          const d = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -cols, ArrowDown: cols }[e.key];
          i = i < 0 ? 0 : L.clamp(i + (st.view === 'list' && Math.abs(d) === 1 && (e.key === 'ArrowLeft' || e.key === 'ArrowRight') ? 0 : d), 0, ids.length - 1);
          if (st.view === 'list' && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) i = L.clamp(ids.indexOf(st.anchor) + (e.key === 'ArrowUp' ? -1 : 1), 0, ids.length - 1);
          st.anchor = ids[i]; st.sel = new Set([ids[i]]); refreshSel(); itemEls[i].el.scrollIntoView({ block: 'nearest' });
        }
      });

      /* drag & drop: internal moves + external import */
      function dropTarget(el, folderId) {
        el.addEventListener('dragover', (e) => {
          const t = e.dataTransfer.types;
          if (t.includes('application/x-lumen-ids') || t.includes('Files')) { e.preventDefault(); e.stopPropagation(); el.classList.add('drop'); }
        });
        el.addEventListener('dragleave', () => el.classList.remove('drop'));
        el.addEventListener('drop', (e) => {
          e.preventDefault(); e.stopPropagation(); el.classList.remove('drop'); main.classList.remove('dropping');
          handleDrop(e, folderId);
        });
      }
      function handleDrop(e, folderId) {
        const raw = e.dataTransfer.getData('application/x-lumen-ids');
        if (raw) {
          const ids = JSON.parse(raw);
          if (folderId === 'trash') ids.forEach((id) => L.vfs.trash(id));
          else ids.forEach((id) => { const n = L.vfs.get(id); if (!n) return; if (L.vfs.inTrash(id)) { L.vfs.restore(id); L.vfs.move(id, folderId); } else L.vfs.move(id, folderId); });
        } else if (e.dataTransfer.files.length) L.vfs.importFiles(Array.from(e.dataTransfer.files), folderId === 'trash' ? 'documents' : folderId);
      }
      let dragDepth = 0;
      main.addEventListener('dragenter', (e) => { if (e.dataTransfer.types.includes('Files')) { dragDepth++; main.classList.add('dropping'); } });
      main.addEventListener('dragleave', () => { if (--dragDepth <= 0) { dragDepth = 0; main.classList.remove('dropping'); } });
      const scroll = main.querySelector('.fm-scroll');
      scroll.addEventListener('dragover', (e) => { const t = e.dataTransfer.types; if (t.includes('Files') || t.includes('application/x-lumen-ids')) e.preventDefault(); });
      scroll.addEventListener('drop', (e) => { e.preventDefault(); dragDepth = 0; main.classList.remove('dropping'); handleDrop(e, targetFolder()); });

      win.cleanup.push(L.on('vfs', L.debounce(() => !win.closed && draw(), 40)));
      win.cleanup.push(L.on('settings', (c) => 'lang' in c && draw()));
      draw();
      setTimeout(() => content.focus({ preventScroll: true }), 50);
    }
  });

  /* ---------- Viewer (images) ---------- */
  L.registerApp({
    id: 'viewer', icon: 'viewer', pinned: false, w: 760, h: 540, minW: 320, minH: 240,
    launch(win, args) {
      let node = L.vfs.get(args.fileId);
      let zoom = 0; // 0 = fit
      const img = h('img', { draggable: 'false' });
      const stage = h('div.vw-stage', null, img);
      const zl = h('span.label', { style: { minWidth: '48px', textAlign: 'center' } });
      const siblings = () => node ? L.vfs.list(node.parent).filter((n) => n.kind === 'image') : [];
      const step = (d) => { const s = siblings(); const i = s.findIndex((n) => n.id === node.id); if (s.length > 1) show(s[(i + d + s.length) % s.length]); };
      const bar = h('div.appbar', null,
        L.tb('back', '', () => step(-1)), L.tb('fwd', '', () => step(1)), h('div.grow'),
        L.tb('zoomOut', '−', () => setZoom((zoom || fitScale()) / 1.25)), zl, L.tb('zoomIn', '+', () => setZoom((zoom || fitScale()) * 1.25)),
        h('button.menu-btn', { text: 'Fit', onclick: () => setZoom(0) }),
        L.tb('download', L.t('f_download'), () => node && L.vfs.download(node)));
      win.body.append(bar, stage);
      const fitScale = () => img.naturalWidth ? Math.min(1, (stage.clientWidth - 40) / img.naturalWidth, (stage.clientHeight - 40) / img.naturalHeight) : 1;
      function setZoom(z) { zoom = z ? L.clamp(z, .05, 8) : 0; const s = zoom || fitScale(); img.style.width = img.naturalWidth * s + 'px'; img.style.height = img.naturalHeight * s + 'px'; zl.textContent = Math.round(s * 100) + '%'; stage.classList.toggle('zoomed', !!zoom); }
      function show(n) { node = n; win.fileId = n.id; img.src = n.data; win.setTitle(n.name + ' — ' + L.appName('viewer')); }
      img.onload = () => setZoom(0);
      win.onResize(() => !zoom && setZoom(0));
      win.listen(win.el, 'keydown', (e) => { if (e.key === 'ArrowLeft') step(-1); if (e.key === 'ArrowRight') step(1); });
      win.el.tabIndex = -1;
      win.cleanup.push(L.on('vfs-removed', (id) => node && id === node.id && win.close()));
      if (node) show(node);
    }
  });
})();
