/* LUMEN OS — core: helpers, i18n, settings, storage, icons, dialogs, menus */
(function () {
  'use strict';
  const L = (window.Lumen = window.Lumen || {});
  L.version = '1.0.0';

  /* ---------- DOM helpers ---------- */
  L.h = function h(tag, attrs, ...kids) {
    const parts = tag.split('.');
    const [tg, id] = parts[0].split('#');
    const el = document.createElement(tg || 'div');
    if (id) el.id = id;
    if (parts.length > 1) el.className = parts.slice(1).join(' ');
    if (attrs) {
      for (const k in attrs) {
        const v = attrs[k];
        if (v == null || v === false) continue;
        if (k === 'class') el.className += (el.className ? ' ' : '') + v;
        else if (k === 'style' && typeof v === 'object') Object.assign(el.style, v);
        else if (k === 'html') el.innerHTML = v;
        else if (k === 'text') el.textContent = v;
        else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v);
        else if (k === 'dataset') Object.assign(el.dataset, v);
        else el.setAttribute(k, v === true ? '' : v);
      }
    }
    for (const kid of kids.flat(Infinity)) {
      if (kid == null || kid === false) continue;
      el.appendChild(kid instanceof Node ? kid : document.createTextNode(String(kid)));
    }
    return el;
  };
  L.svg = (markup) => { const t = document.createElement('template'); t.innerHTML = markup.trim(); return t.content.firstChild; };
  L.uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  L.debounce = (fn, ms) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; };
  L.clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  L.esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  /* ---------- event bus ---------- */
  const handlers = {};
  L.on = (ev, fn) => { (handlers[ev] = handlers[ev] || []).push(fn); return () => L.off(ev, fn); };
  L.off = (ev, fn) => { handlers[ev] = (handlers[ev] || []).filter((f) => f !== fn); };
  L.emit = (ev, data) => { (handlers[ev] || []).slice().forEach((f) => { try { f(data); } catch (e) { console.error(e); } }); };

  /* ---------- settings (localStorage) ---------- */
  const SKEY = 'lumen.settings';
  const defaults = {
    lang: 'ja', theme: 'light', wallpaper: 'auto', scale: 1, clock24: true,
    searchEngine: 'google', autosave: true, user: null,
    bookmarks: null, browserHome: 'lumen://start'
  };
  let settings;
  try { settings = Object.assign({}, defaults, JSON.parse(localStorage.getItem(SKEY) || '{}')); }
  catch (e) { settings = Object.assign({}, defaults); }
  L.settings = {
    get: (k) => settings[k],
    all: () => settings,
    set(k, v) {
      if (typeof k === 'object') Object.assign(settings, k); else settings[k] = v;
      try { localStorage.setItem(SKEY, JSON.stringify(settings)); } catch (e) { console.warn(e); }
      L.emit('settings', typeof k === 'object' ? k : { [k]: v });
    },
    reset() { localStorage.removeItem(SKEY); settings = Object.assign({}, defaults); }
  };

  /* ---------- i18n ---------- */
  const dict = { ja: {}, en: {} };
  L.i18n = { add(d) { for (const lang in d) Object.assign(dict[lang] = dict[lang] || {}, d[lang]); } };
  L.t = (key, vars) => {
    const lang = settings.lang;
    let s = (dict[lang] && dict[lang][key]) ?? dict.ja[key] ?? key;
    if (vars) s = s.replace(/\{(\w+)\}/g, (m, k) => (vars[k] ?? m));
    return s;
  };
  L.i18n.add({
    ja: {
      ok: 'OK', cancel: 'キャンセル', save: '保存', dontSave: '保存しない', close: '閉じる', open: '開く', rename: '名前を変更',
      delete: '削除', new: '新規', name: '名前', done: '完了', next: '次へ', back: '戻る', untitled: '無題',
      saved: '保存しました', saving: '保存中…', unsaved: '未保存の変更', edited: '編集済み', autosaved: '自動保存済み',
      unsavedTitle: '変更を保存しますか?', unsavedBody: '「{name}」への変更は保存されていません。',
      exportPdf: 'PDFとして書き出す', print: '印刷', newFile: '新規作成', openFile: '開く…', saveAs: '名前を付けて保存…',
      file: 'ファイル', edit: '編集', insert: '挿入', format: '書式', view: '表示', undo: '元に戻す', redo: 'やり直す',
      cut: '切り取り', copy: 'コピー', paste: '貼り付け', selectAll: 'すべて選択',
      pickSaveTitle: '保存先を選ぶ', pickOpenTitle: 'ファイルを開く', fileName: 'ファイル名', emptyFolder: '空のフォルダ',
      overwrite: '「{name}」は既に存在します。置き換えますか?', replace: '置き換える',
      pdfHint: '印刷画面で「送信先」を「PDFに保存」にしてください',
      app_settings: '設定', app_browser: 'ブラウザー', app_files: 'ファイル', app_docs: '文書', app_slides: 'プレゼン', app_sheets: '表計算', app_viewer: 'ビューア',
      kind_folder: 'フォルダ', kind_doc: '文書', kind_slides: 'プレゼン', kind_sheet: '表', kind_image: '画像', kind_text: 'テキスト', kind_other: 'ファイル'
    },
    en: {
      ok: 'OK', cancel: 'Cancel', save: 'Save', dontSave: "Don't Save", close: 'Close', open: 'Open', rename: 'Rename',
      delete: 'Delete', new: 'New', name: 'Name', done: 'Done', next: 'Next', back: 'Back', untitled: 'Untitled',
      saved: 'Saved', saving: 'Saving…', unsaved: 'Unsaved changes', edited: 'Edited', autosaved: 'Autosaved',
      unsavedTitle: 'Save changes?', unsavedBody: 'Your changes to “{name}” have not been saved.',
      exportPdf: 'Export as PDF', print: 'Print', newFile: 'New', openFile: 'Open…', saveAs: 'Save As…',
      file: 'File', edit: 'Edit', insert: 'Insert', format: 'Format', view: 'View', undo: 'Undo', redo: 'Redo',
      cut: 'Cut', copy: 'Copy', paste: 'Paste', selectAll: 'Select All',
      pickSaveTitle: 'Save to', pickOpenTitle: 'Open a file', fileName: 'File name', emptyFolder: 'Empty folder',
      overwrite: '“{name}” already exists. Replace it?', replace: 'Replace',
      pdfHint: 'In the print dialog, choose “Save as PDF” as the destination',
      app_settings: 'Settings', app_browser: 'Browser', app_files: 'Files', app_docs: 'Docs', app_slides: 'Slides', app_sheets: 'Sheets', app_viewer: 'Viewer',
      kind_folder: 'Folder', kind_doc: 'Document', kind_slides: 'Presentation', kind_sheet: 'Spreadsheet', kind_image: 'Image', kind_text: 'Text', kind_other: 'File'
    }
  });

  L.fmtDate = (ts, withTime = true) => {
    const d = new Date(ts);
    const loc = settings.lang === 'ja' ? 'ja-JP' : 'en-US';
    const o = { year: 'numeric', month: 'short', day: 'numeric' };
    if (withTime) Object.assign(o, { hour: '2-digit', minute: '2-digit', hour12: !settings.clock24 });
    return d.toLocaleString(loc, o);
  };
  L.fmtSize = (n) => n < 1024 ? n + ' B' : n < 1048576 ? (n / 1024).toFixed(1) + ' KB' : (n / 1048576).toFixed(1) + ' MB';

  /* ---------- IndexedDB key-value ---------- */
  let dbp;
  function idb() {
    if (dbp) return dbp;
    dbp = new Promise((res, rej) => {
      const r = indexedDB.open('lumen-os', 1);
      r.onupgradeneeded = () => r.result.createObjectStore('kv');
      r.onsuccess = () => res(r.result);
      r.onerror = () => rej(r.error);
    });
    return dbp;
  }
  function tx(mode, fn) {
    return idb().then((db) => new Promise((res, rej) => {
      const t = db.transaction('kv', mode); const s = t.objectStore('kv');
      const r = fn(s); t.oncomplete = () => res(r && r.result); t.onerror = () => rej(t.error);
    }));
  }
  L.db = {
    get: (k) => tx('readonly', (s) => s.get(k)),
    set: (k, v) => tx('readwrite', (s) => s.put(v, k)),
    del: (k) => tx('readwrite', (s) => s.delete(k)),
    clear: () => tx('readwrite', (s) => s.clear())
  };

  L.wipeAll = async () => {
    try { await L.db.clear(); } catch (e) {}
    try { localStorage.clear(); sessionStorage.clear(); } catch (e) {}
  };

  /* ---------- password hashing ---------- */
  L.hashPassword = async (pw, salt) => {
    const data = new TextEncoder().encode(salt + '::' + pw);
    if (window.crypto && crypto.subtle) {
      const buf = await crypto.subtle.digest('SHA-256', data);
      return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, '0')).join('');
    }
    let h = 5381; for (const b of data) h = ((h << 5) + h + b) >>> 0; return 'x' + h.toString(16);
  };

  /* ---------- icons (1.5px line, 24 grid) ---------- */
  const P = (d, extra = '') => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" ${extra}>${d}</svg>`;
  L.icons = {
    logo: '<svg viewBox="0 0 32 32" fill="none"><circle cx="16" cy="16" r="12.5" stroke="currentColor" stroke-width="1.6"/><path d="M16 3.5a12.5 12.5 0 0 1 0 25z" fill="currentColor"/></svg>',
    settings: P('<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>'),
    browser: P('<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>'),
    files: P('<path d="M3 7.5A1.5 1.5 0 0 1 4.5 6H9l2 2h8.5A1.5 1.5 0 0 1 21 9.5v8a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 17.5z"/>'),
    docs: P('<path d="M7 3h7l4 4v14H7z"/><path d="M14 3v4h4M9.5 11.5h6M9.5 14.5h6M9.5 17.5h4"/>'),
    slides: P('<rect x="3" y="4.5" width="18" height="12" rx="1"/><path d="M12 16.5V20M8.5 20h7M7 8.5h6M7 11.5h9"/>'),
    sheets: P('<rect x="3.5" y="3.5" width="17" height="17" rx="1"/><path d="M3.5 9h17M3.5 14.5h17M9.5 3.5v17"/>'),
    viewer: P('<rect x="3.5" y="4.5" width="17" height="15" rx="1"/><circle cx="9" cy="10" r="1.6"/><path d="M20.5 16l-5-5-8.5 8.5"/>'),
    folder: P('<path d="M3 7.5A1.5 1.5 0 0 1 4.5 6H9l2 2h8.5A1.5 1.5 0 0 1 21 9.5v8a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 17.5z"/>'),
    home: P('<path d="M4 10.5L12 4l8 6.5V20h-5.5v-6h-5v6H4z"/>'),
    desktop: P('<rect x="3" y="4" width="18" height="12.5" rx="1"/><path d="M9 20h6M12 16.5V20"/>'),
    image: P('<rect x="3.5" y="4.5" width="17" height="15" rx="1"/><circle cx="9" cy="10" r="1.6"/><path d="M20.5 16l-5-5-8.5 8.5"/>'),
    download: P('<path d="M12 4v11M7 10.5l5 5 5-5M5 20h14"/>'),
    upload: P('<path d="M12 16V5M7 9.5l5-5 5 5M5 20h14"/>'),
    trash: P('<path d="M4 7h16M9.5 7V4.5h5V7M6.5 7l1 13h9l1-13M10 11v5.5M14 11v5.5"/>'),
    restore: P('<path d="M4 12a8 8 0 1 0 2.4-5.7L4 8.5"/><path d="M4 4v4.5h4.5"/>'),
    back: P('<path d="M15 5l-7 7 7 7"/>'),
    fwd: P('<path d="M9 5l7 7-7 7"/>'),
    up: P('<path d="M12 19V5M6 11l6-6 6 6"/>'),
    reload: P('<path d="M20 12a8 8 0 1 1-2.4-5.7L20 8.5"/><path d="M20 4v4.5h-4.5"/>'),
    plus: P('<path d="M12 5v14M5 12h14"/>'),
    close: P('<path d="M6 6l12 12M18 6L6 18"/>'),
    min: P('<path d="M5 12h14"/>'),
    max: P('<rect x="5.5" y="5.5" width="13" height="13" rx="1"/>'),
    restoreWin: P('<rect x="4.5" y="8" width="11.5" height="11.5" rx="1"/><path d="M8 8V4.5h11.5V16H16"/>'),
    search: P('<circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4.3-4.3"/>'),
    lock: P('<rect x="5" y="10.5" width="14" height="10" rx="1.5"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/>'),
    power: P('<path d="M12 3v8"/><path d="M6.5 6.5a8 8 0 1 0 11 0"/>'),
    arrowR: P('<path d="M5 12h14M13 6l6 6-6 6"/>'),
    external: P('<path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>'),
    star: P('<path d="M12 3.8l2.5 5.2 5.6.7-4.1 3.9 1 5.6L12 16.5l-5 2.7 1-5.6-4.1-3.9 5.6-.7z"/>'),
    grid: P('<rect x="4" y="4" width="6.5" height="6.5" rx="1"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1"/>'),
    list: P('<path d="M9 6h11M9 12h11M9 18h11"/><circle cx="4.5" cy="6" r=".8" fill="currentColor"/><circle cx="4.5" cy="12" r=".8" fill="currentColor"/><circle cx="4.5" cy="18" r=".8" fill="currentColor"/>'),
    olist: P('<path d="M10 6h10M10 12h10M10 18h10M4 5l1.5-1v5M3.8 13.5c0-1 .8-1.5 1.5-1.5s1.4.5 1.4 1.2c0 1-2.9 2-2.9 3.3h3M4 19.5h2.6"/>'),
    bold: P('<path d="M7 5h6a3.5 3.5 0 0 1 0 7H7zM7 12h7a3.5 3.5 0 0 1 0 7H7z"/>', 'stroke-width="2"'),
    italic: P('<path d="M10 5h8M6 19h8M14 5l-4 14"/>'),
    underline: P('<path d="M7 4v7a5 5 0 0 0 10 0V4M5 20h14"/>'),
    strike: P('<path d="M5 12h14M16.5 7.5C16 5.8 14.4 5 12 5 9.3 5 7.5 6.2 7.5 8c0 1.2.6 2 1.8 2.6M8 16.5c.6 1.7 2.2 2.5 4.3 2.5 2.8 0 4.5-1.2 4.5-3 0-.8-.2-1.4-.7-1.9"/>'),
    alignL: P('<path d="M4 6h16M4 10h10M4 14h16M4 18h10"/>'),
    alignC: P('<path d="M4 6h16M7 10h10M4 14h16M7 18h10"/>'),
    alignR: P('<path d="M4 6h16M10 10h10M4 14h16M10 18h10"/>'),
    quote: P('<path d="M9 7H6a1 1 0 0 0-1 1v3a1 1 0 0 0 1 1h3v1a3 3 0 0 1-3 3M19 7h-3a1 1 0 0 0-1 1v3a1 1 0 0 0 1 1h3v1a3 3 0 0 1-3 3"/>'),
    hr: P('<path d="M4 12h16"/>'),
    link: P('<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>'),
    table: P('<rect x="3.5" y="4.5" width="17" height="15" rx="1"/><path d="M3.5 9.5h17M3.5 14.5h17M9.2 4.5v15M14.8 4.5v15"/>'),
    undo: P('<path d="M9 14L4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/>'),
    redo: P('<path d="M15 14l5-5-5-5"/><path d="M20 9H10a6 6 0 0 0 0 12h3"/>'),
    play: P('<path d="M7 4.5v15l12-7.5z"/>'),
    text: P('<path d="M5 6V4.5h14V6M12 4.5v15M9 19.5h6"/>'),
    rect: P('<rect x="4" y="5.5" width="16" height="13" rx="1"/>'),
    ellipse: P('<ellipse cx="12" cy="12" rx="8.5" ry="6.5"/>'),
    line: P('<path d="M5 19L19 5"/>'),
    color: P('<path d="M6 18L11.5 4h1L18 18M8.2 13h7.6"/>'),
    fill: P('<path d="M5 12l7-7 7 7-7 7z"/><path d="M19.5 15.5s1.5 1.8 1.5 2.8a1.5 1.5 0 0 1-3 0c0-1 1.5-2.8 1.5-2.8z"/>'),
    highlight: P('<path d="M14 4l6 6-8.5 8.5H6V13z"/><path d="M4 21h16"/>'),
    front: P('<rect x="9" y="9" width="11" height="11" rx="1"/><path d="M15 9V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v9a1 1 0 0 0 1 1h4"/>'),
    backward: P('<rect x="4" y="4" width="11" height="11" rx="1"/><path d="M15 9h4a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1h-9a1 1 0 0 1-1-1v-4"/>'),
    duplicate: P('<rect x="8" y="8" width="12" height="12" rx="1.5"/><path d="M16 8V5.5A1.5 1.5 0 0 0 14.5 4h-9A1.5 1.5 0 0 0 4 5.5v9A1.5 1.5 0 0 0 5.5 16H8"/>'),
    sun: P('<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M4.6 4.6L6 6M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4L6 18M18 6l1.4-1.4"/>'),
    moon: P('<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/>'),
    user: P('<circle cx="12" cy="8.5" r="4"/><path d="M4.5 20.5a7.5 7.5 0 0 1 15 0"/>'),
    globe: P('<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>'),
    palette: P('<path d="M12 3a9 9 0 0 0 0 18c1 0 1.5-.7 1.5-1.5 0-1.2-1-1.5-1-2.5a1.5 1.5 0 0 1 1.5-1.5h2A5 5 0 0 0 21 10.5C21 6.4 17 3 12 3z"/><circle cx="7.5" cy="11" r="1" fill="currentColor"/><circle cx="10.5" cy="7" r="1" fill="currentColor"/><circle cx="15" cy="7.5" r="1" fill="currentColor"/>'),
    disk: P('<ellipse cx="12" cy="6" rx="8" ry="3"/><path d="M4 6v12c0 1.7 3.6 3 8 3s8-1.3 8-3V6M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3"/>'),
    info: P('<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/>'),
    check: P('<path d="M5 12.5l4.5 4.5L19 7.5"/>'),
    chevD: P('<path d="M6 9l6 6 6-6"/>'),
    chevR: P('<path d="M9 6l6 6-6 6"/>'),
    more: P('<circle cx="6" cy="12" r="1" fill="currentColor"/><circle cx="12" cy="12" r="1" fill="currentColor"/><circle cx="18" cy="12" r="1" fill="currentColor"/>'),
    newFolder: P('<path d="M3 7.5A1.5 1.5 0 0 1 4.5 6H9l2 2h8.5A1.5 1.5 0 0 1 21 9.5v8a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 17.5z"/><path d="M12 11v5M9.5 13.5h5"/>'),
    sort: P('<path d="M7 4v16M3.5 7.5L7 4l3.5 3.5M17 20V4M13.5 16.5L17 20l3.5-3.5"/>'),
    percent: P('<path d="M18 6L6 18"/><circle cx="7" cy="7" r="2.2"/><circle cx="17" cy="17" r="2.2"/>'),
    fullscreen: P('<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>'),
    zoomIn: P('<circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4.3-4.3M11 8v6M8 11h6"/>'),
    zoomOut: P('<circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4.3-4.3M8 11h6"/>')
  };
  L.icon = (name) => L.svg(L.icons[name] || L.icons.files);

  /* file-type glyphs (matte document shapes) */
  const fileGlyph = (tone, inner) => `<svg viewBox="0 0 40 40"><path d="M9 3.5h15l7.5 7.5v25.5H9z" fill="var(--raised)" stroke="var(--line-2)"/><path d="M24 3.5V11h7.5" fill="var(--surface-3)" stroke="var(--line-2)"/><rect x="12.5" y="20" width="15" height="11" rx="1.5" fill="${tone}"/>${inner}</svg>`;
  L.fileIconSVG = (node) => {
    if (node.type === 'folder') {
      const tone = node.sys === 'trash' ? 'var(--ink-3)' : '#a58e68';
      return `<svg viewBox="0 0 40 40"><path d="M4 11a2 2 0 0 1 2-2h9l3 3h16a2 2 0 0 1 2 2v17a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z" fill="${tone}"/><path d="M4 15a2 2 0 0 1 2-2h28a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z" fill="${tone}" opacity=".78" style="filter:brightness(1.15)"/></svg>`;
    }
    switch (node.kind) {
      case 'doc': return fileGlyph('#556580', '<path d="M15.5 24h9M15.5 27h6" stroke="#f3efe7" stroke-width="1.3" stroke-linecap="round"/>');
      case 'slides': return fileGlyph('#a2654b', '<rect x="15.5" y="23" width="9" height="5" rx=".6" fill="none" stroke="#f3efe7" stroke-width="1.2"/>');
      case 'sheet': return fileGlyph('#627660', '<path d="M12.5 25.5h15M20 20v11" stroke="#f3efe7" stroke-width="1.2"/>');
      case 'image': return fileGlyph('#6f6474', '<path d="M14 29.5l4-4 3 3 2-2 3 3" fill="none" stroke="#f3efe7" stroke-width="1.2" stroke-linejoin="round"/>');
      case 'text': return fileGlyph('#7d7a73', '<path d="M15.5 24h9M15.5 27h9" stroke="#f3efe7" stroke-width="1.3" stroke-linecap="round"/>');
      default: return fileGlyph('#8d8a83', '');
    }
  };
  L.fileIcon = (node, thumb = true) => {
    const wrap = L.h('div.fi');
    if (thumb && node.kind === 'image' && node.data) wrap.appendChild(L.h('img', { src: node.data, alt: '', draggable: 'false' }));
    else wrap.innerHTML = L.fileIconSVG(node);
    return wrap;
  };
  L.appTile = (app, size) => {
    const t = L.h('div.app-tile.tone-' + app.id); t.innerHTML = L.icons[app.icon || app.id];
    if (size) { t.style.width = t.style.height = size + 'px'; }
    return t;
  };

  /* ---------- toast ---------- */
  let toastBox;
  L.toast = (msg, ms = 2400) => {
    if (!toastBox) { toastBox = L.h('div.toasts'); document.body.appendChild(toastBox); }
    const t = L.h('div.toast', { text: msg }); toastBox.appendChild(t);
    setTimeout(() => { t.classList.add('out'); setTimeout(() => t.remove(), 320); }, ms);
  };

  /* ---------- tooltips ---------- */
  let tip, tipTimer;
  document.addEventListener('mouseover', (e) => {
    const el = e.target.closest && e.target.closest('[data-tip]');
    clearTimeout(tipTimer);
    if (!el) { tip && tip.classList.remove('show'); return; }
    tipTimer = setTimeout(() => {
      if (!tip) { tip = L.h('div.tooltip'); document.body.appendChild(tip); }
      tip.textContent = el.dataset.tip;
      const r = el.getBoundingClientRect();
      tip.classList.add('show');
      const tw = tip.offsetWidth, th = tip.offsetHeight;
      let top = r.top - th - 8; if (top < 4) top = r.bottom + 8;
      tip.style.left = L.clamp(r.left + r.width / 2 - tw / 2, 4, innerWidth - tw - 4) + 'px';
      tip.style.top = top + 'px';
    }, 450);
  });
  document.addEventListener('mousedown', () => { clearTimeout(tipTimer); tip && tip.classList.remove('show'); }, true);

  /* ---------- context menu ---------- */
  let ctxEl = null;
  L.closeMenu = () => { if (ctxEl) { ctxEl.remove(); ctxEl = null; } };
  L.menu = (x, y, items, opts = {}) => {
    L.closeMenu();
    const m = L.h('div.ctx');
    items = items.filter(Boolean).filter((it, i, arr) => it !== '-' || (i > 0 && i < arr.length - 1 && arr[i - 1] !== '-'));
    for (const it of items) {
      if (!it) continue;
      if (it === '-') { m.appendChild(L.h('hr')); continue; }
      if (it.custom) { m.appendChild(it.custom); continue; }
      const b = L.h('button', { class: it.danger ? 'danger' : '', disabled: it.disabled ? true : null });
      if (it.icon) b.appendChild(L.icon(it.icon));
      b.appendChild(L.h('span', { text: it.label }));
      if (it.key) b.appendChild(L.h('span.k', { text: it.key }));
      b.addEventListener('click', (e) => { e.stopPropagation(); L.closeMenu(); it.action && it.action(); });
      m.appendChild(b);
    }
    document.body.appendChild(m);
    const w = m.offsetWidth, hgt = m.offsetHeight;
    if (opts.anchor) {
      const r = opts.anchor.getBoundingClientRect();
      x = r.left; y = opts.above ? r.top - hgt - 4 : r.bottom + 4;
    }
    m.style.left = L.clamp(x, 4, innerWidth - w - 4) + 'px';
    m.style.top = (y + hgt > innerHeight - 4 ? Math.max(4, y - hgt) : y) + 'px';
    ctxEl = m;
    return m;
  };
  L.swatchMenu = (anchor, colors, onPick, extra = []) => {
    const sw = L.h('div.swatches');
    colors.forEach((c) => {
      const i = L.h('i', { style: { background: c || 'transparent' }, title: c || 'none' });
      if (!c) i.style.backgroundImage = 'linear-gradient(135deg, transparent 45%, var(--danger) 45%, var(--danger) 55%, transparent 55%)';
      i.addEventListener('mousedown', (e) => e.preventDefault());
      i.addEventListener('click', () => { L.closeMenu(); onPick(c); });
      sw.appendChild(i);
    });
    const m = L.menu(0, 0, [{ custom: sw }, ...extra], { anchor });
    m.addEventListener('mousedown', (e) => e.preventDefault());
  };
  document.addEventListener('mousedown', (e) => { if (ctxEl && !ctxEl.contains(e.target)) L.closeMenu(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') L.closeMenu(); });
  window.addEventListener('blur', L.closeMenu);

  /* ---------- modal dialogs ---------- */
  L.modal = (build, opts = {}) => new Promise((resolve) => {
    const prevFocus = document.activeElement;
    const scrim = L.h('div.modal-scrim');
    const box = L.h('div.modal' + (opts.wide ? '.wide' : ''));
    scrim.appendChild(box);
    const done = (v) => { scrim.remove(); document.removeEventListener('keydown', onKey, true); prevFocus && prevFocus.focus && prevFocus.focus(); resolve(v); };
    const onKey = (e) => { if (e.key === 'Escape') { e.stopPropagation(); done(opts.escValue ?? null); } };
    document.addEventListener('keydown', onKey, true);
    scrim.addEventListener('mousedown', (e) => { if (e.target === scrim && !opts.sticky) done(opts.escValue ?? null); });
    build(box, done);
    document.body.appendChild(scrim);
    const f = box.querySelector('[autofocus]') || box.querySelector('input,button.primary');
    f && setTimeout(() => { f.focus(); f.select && f.select(); }, 30);
  });
  L.alert = (title, body) => L.modal((box, done) => {
    box.append(L.h('h3', { text: title }), body ? L.h('p', { text: body }) : '',
      L.h('div.actions', null, L.h('button.btn.primary', { text: L.t('ok'), onclick: () => done(true) })));
  });
  L.confirm = (title, body, okLabel, danger) => L.modal((box, done) => {
    box.append(L.h('h3', { text: title }), body ? L.h('p', { text: body }) : '',
      L.h('div.actions', null,
        L.h('button.btn', { text: L.t('cancel'), onclick: () => done(false) }),
        L.h('button.btn.primary', { text: okLabel || L.t('ok'), style: danger ? { background: 'var(--danger)', color: '#fff' } : null, onclick: () => done(true) })));
  }, { escValue: false });
  L.prompt = (title, value = '', opts = {}) => L.modal((box, done) => {
    const inp = L.h('input.field', { value, autofocus: true, placeholder: opts.placeholder || '', type: opts.type || 'text' });
    const submit = () => done(inp.value);
    inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') submit(); });
    box.append(L.h('h3', { text: title }), opts.body ? L.h('p', { text: opts.body }) : '', inp,
      L.h('div.actions', null,
        L.h('button.btn', { text: L.t('cancel'), onclick: () => done(null) }),
        L.h('button.btn.primary', { text: opts.ok || L.t('ok'), onclick: submit })));
    if (opts.selectBase) setTimeout(() => { const i = value.lastIndexOf('.'); inp.setSelectionRange(0, i > 0 ? i : value.length); }, 40);
  });
  /* choices: [{label, value, primary, danger}] */
  L.choose = (title, body, choices) => L.modal((box, done) => {
    box.append(L.h('h3', { text: title }), body ? L.h('p', { text: body }) : '',
      L.h('div.actions', null, choices.map((c) => L.h('button.btn' + (c.primary ? '.primary' : '') + (c.danger ? '.danger' : ''), { text: c.label, onclick: () => done(c.value) }))));
  }, { escValue: null });

  /* ---------- read local files ---------- */
  L.pickLocalFiles = (accept, multiple = true) => new Promise((resolve) => {
    const inp = L.h('input', { type: 'file', accept: accept || '', multiple: multiple ? true : null, style: { display: 'none' } });
    inp.addEventListener('change', () => { resolve(Array.from(inp.files)); inp.remove(); });
    document.body.appendChild(inp); inp.click();
  });
  L.readFile = (file, as = 'text') => new Promise((res, rej) => {
    const r = new FileReader(); r.onload = () => res(r.result); r.onerror = () => rej(r.error);
    as === 'dataURL' ? r.readAsDataURL(file) : r.readAsText(file);
  });
  L.downloadBlob = (blob, name) => {
    const a = L.h('a', { href: URL.createObjectURL(blob), download: name });
    document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  };
  /* shrink big images before storing */
  L.compressImage = (dataURL, maxSide = 1920) => new Promise((res) => {
    const img = new Image();
    img.onload = () => {
      const s = Math.min(1, maxSide / Math.max(img.width, img.height));
      if (s === 1 && dataURL.length < 1.5e6) return res(dataURL);
      const c = document.createElement('canvas'); c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      res(c.toDataURL(/png/.test(dataURL.slice(0, 30)) ? 'image/png' : 'image/jpeg', .88));
    };
    img.onerror = () => res(dataURL);
    img.src = dataURL;
  });

  /* ---------- print / PDF ---------- */
  L.printHTML = (bodyHTML, css, title) => {
    const f = L.h('iframe.print-frame');
    document.body.appendChild(f);
    const d = f.contentDocument;
    d.open();
    d.write(`<!doctype html><html><head><meta charset="utf-8"><title>${L.esc(title || 'LUMEN')}</title><style>
      body{margin:0;font-family:${getComputedStyle(document.documentElement).getPropertyValue('--font')};color:#22211e;-webkit-print-color-adjust:exact;print-color-adjust:exact}
      ${css || ''}</style></head><body>${bodyHTML}</body></html>`);
    d.close();
    L.toast(L.t('pdfHint'), 4200);
    const go = () => { f.contentWindow.focus(); f.contentWindow.print(); setTimeout(() => f.remove(), 2000); };
    const imgs = Array.from(d.images);
    Promise.all(imgs.map((i) => i.complete ? 0 : new Promise((r) => { i.onload = i.onerror = r; }))).then(() => setTimeout(go, 150));
  };
})();
