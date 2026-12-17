/* LUMEN OS — Browser */
(function () {
  'use strict';
  const L = window.Lumen;
  const { h } = L;

  L.i18n.add({
    ja: {
      b_newTab: '新しいタブ', b_addrPh: '検索、またはURLを入力', b_openExt: '新しいタブで開く', b_bookmark: 'ブックマーク', b_bookmarked: 'ブックマークしました', b_unbookmarked: 'ブックマークを外しました',
      b_blockedTitle: 'このサイトはLUMEN内に表示できません', b_blockedBody: '{host} は、他のページの中で表示されることを許可していません。新しいタブで開いてください。',
      b_hint: '表示されない場合は、右上のボタンで新しいタブで開けます', b_searchExt: '「{q}」を{engine}で検索(新しいタブ)', b_remove: '削除', b_addBm: 'ブックマークを追加', b_bmName: '名前', b_bmUrl: 'URL',
      b_greeting_m: 'おはようございます', b_greeting_d: 'こんにちは', b_greeting_e: 'こんばんは', b_home: 'ホーム', b_add: '追加'
    },
    en: {
      b_newTab: 'New Tab', b_addrPh: 'Search or enter address', b_openExt: 'Open in new tab', b_bookmark: 'Bookmark', b_bookmarked: 'Bookmarked', b_unbookmarked: 'Bookmark removed',
      b_blockedTitle: 'This site can’t be shown inside LUMEN', b_blockedBody: '{host} doesn’t allow itself to be displayed inside other pages. Open it in a new tab instead.',
      b_hint: 'If the page stays blank, open it in a new tab with the button at top right', b_searchExt: 'Search {engine} for “{q}” (new tab)', b_remove: 'Remove', b_addBm: 'Add bookmark', b_bmName: 'Name', b_bmUrl: 'URL',
      b_greeting_m: 'Good morning', b_greeting_d: 'Good afternoon', b_greeting_e: 'Good evening', b_home: 'Home', b_add: 'Add'
    }
  });

  // Sites known to refuse being framed (X-Frame-Options / CSP frame-ancestors)
  const BLOCKED = ['google.', 'youtube.com', 'youtu.be', 'x.com', 'twitter.com', 'facebook.com', 'instagram.com', 'github.com', 'amazon.', 'bing.com', 'duckduckgo.com', 'reddit.com',
    'linkedin.com', 'netflix.com', 'yahoo.', 'apple.com', 'microsoft.com', 'live.com', 'openai.com', 'chatgpt.com', 'claude.ai', 'anthropic.com', 'tiktok.com', 'discord.com', 'twitch.tv', 'spotify.com',
    'notion.so', 'figma.com', 'stackoverflow.com', 'medium.com', 'pinterest.', 'rakuten.', 'nicovideo.jp', 'line.me', 'pixiv.net', 'note.com', 'zenn.dev', 'qiita.com', 'nhk.or.jp', 'mercari.com'];
  const isBlocked = (url) => {
    try {
      const host = new URL(url).hostname;
      return BLOCKED.some((b) => b.endsWith('.') ? (host.startsWith(b) || host.includes('.' + b)) : (host === b || host.endsWith('.' + b)));
    } catch (e) { return false; }
  };
  const ENGINES = { google: ['Google', 'https://www.google.com/search?q='], duckduckgo: ['DuckDuckGo', 'https://duckduckgo.com/?q='], bing: ['Bing', 'https://www.bing.com/search?q='] };
  const DEFAULT_BM = [
    { name: 'Wikipedia', url: 'https://ja.m.wikipedia.org/' },
    { name: 'OpenStreetMap', url: 'https://www.openstreetmap.org/export/embed.html?bbox=139.6,35.6,139.85,35.75&layer=mapnik' },
    { name: 'Google', url: 'https://www.google.com/' },
    { name: 'YouTube', url: 'https://www.youtube.com/' },
    { name: 'GitHub', url: 'https://github.com/' },
    { name: 'Example', url: 'https://example.com/' }
  ];
  const bookmarks = () => L.settings.get('bookmarks') || DEFAULT_BM;
  const setBookmarks = (b) => { L.settings.set('bookmarks', b); L.emit('bookmarks'); };
  const hostOf = (u) => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch (e) { return u; } };
  const initialOf = (name) => (name || '?').trim().slice(0, 1).toUpperCase();

  function normalize(input) {
    const s = input.trim();
    if (!s) return null;
    if (s === 'lumen://start') return { url: s };
    if (/^https?:\/\//i.test(s)) return { url: s.replace(/^http:\/\//i, 'https://') };
    if (/^[\w-]+(\.[\w-]+)+(:\d+)?(\/.*)?$/.test(s) && !/\s/.test(s)) return { url: 'https://' + s };
    return { search: s };
  }
  function searchExternal(q) {
    const [, base] = ENGINES[L.settings.get('searchEngine')] || ENGINES.google;
    window.open(base + encodeURIComponent(q), '_blank', 'noopener');
  }

  L.registerApp({
    id: 'browser', icon: 'browser', w: 1000, h: 640, minW: 420, minH: 300,
    launch(win, args) {
      const tabs = []; let cur = null;
      const tabBar = h('div.br-tabs');
      const addTab = h('button.ibtn.br-add', { html: L.icons.plus, 'data-tip': L.t('b_newTab'), onclick: () => newTab() });
      const addr = h('input.br-addr', { placeholder: L.t('b_addrPh'), spellcheck: 'false' });
      const backB = L.tb('back', L.t('back'), () => nav(-1)), fwdB = L.tb('fwd', 'Forward', () => nav(1));
      const reloadB = L.tb('reload', 'Reload', () => { if (cur && cur.frame) { const f = cur.frame; const u = f.src; f.src = 'about:blank'; setTimeout(() => (f.src = u), 30); } else if (cur) render(cur); });
      const homeB = L.tb('home', L.t('b_home'), () => cur && go(cur, 'lumen://start'));
      const starB = L.tb('star', L.t('b_bookmark'), () => toggleBookmark());
      const extB = L.tb('external', L.t('b_openExt'), () => { if (cur && cur.url && cur.url !== 'lumen://start') window.open(cur.url, '_blank', 'noopener'); });
      const suggest = h('div.br-suggest.hidden');
      const addrWrap = h('div.br-addr-wrap', null, h('span.br-lock', { html: L.icons.search }), addr, starB, suggest);
      const bar = h('div.br-bar', null, backB, fwdB, reloadB, homeB, addrWrap, extB);
      const pages = h('div.br-pages');
      const hint = h('div.br-hint', { text: L.t('b_hint') });
      win.body.append(h('div.br-top', null, tabBar, addTab), bar, h('div.br-body', null, pages, hint));

      function newTab(url = L.settings.get('browserHome') || 'lumen://start') {
        const t = { id: L.uid(), hist: [], idx: -1, url: null, title: L.t('b_newTab'), page: h('div.br-page') };
        pages.appendChild(t.page); tabs.push(t); activate(t); go(t, url); return t;
      }
      function closeTab(t) {
        const i = tabs.indexOf(t); tabs.splice(i, 1); t.page.remove();
        if (!tabs.length) return win.close();
        if (cur === t) activate(tabs[Math.min(i, tabs.length - 1)]); else drawTabs();
      }
      function activate(t) { cur = t; tabs.forEach((x) => x.page.classList.toggle('on', x === t)); drawTabs(); syncBar(); }
      function drawTabs() {
        tabBar.innerHTML = '';
        tabs.forEach((t) => {
          const fav = t.url === 'lumen://start' ? h('span.br-fav', { html: L.icons.logo }) : h('span.br-fav.l', { text: initialOf(hostOf(t.url || '')) });
          const el = h('div.br-tab', { class: t === cur ? 'on' : '', onmousedown: (e) => { if (e.button === 1) { e.preventDefault(); closeTab(t); } else activate(t); } },
            fav, h('span.nm', { text: t.title }), h('button.x', { html: L.icons.close, onmousedown: (e) => e.stopPropagation(), onclick: (e) => { e.stopPropagation(); closeTab(t); } }));
          tabBar.appendChild(el);
        });
        win.setTitle((cur ? cur.title : '') + ' — ' + L.appName('browser'));
      }
      function syncBar() {
        if (!cur) return;
        addr.value = cur.url === 'lumen://start' ? '' : cur.url || '';
        backB.disabled = cur.idx <= 0; fwdB.disabled = cur.idx >= cur.hist.length - 1;
        extB.disabled = !cur.url || cur.url === 'lumen://start';
        const bm = bookmarks().some((b) => b.url === cur.url);
        starB.classList.toggle('on', bm); starB.style.visibility = cur.url === 'lumen://start' ? 'hidden' : '';
      }
      function go(t, url, fromHist) {
        if (!fromHist) { t.hist = t.hist.slice(0, t.idx + 1); t.hist.push(url); t.idx = t.hist.length - 1; }
        t.url = url; render(t); if (t === cur) { syncBar(); drawTabs(); }
      }
      function nav(d) { if (!cur) return; const i = cur.idx + d; if (i < 0 || i >= cur.hist.length) return; cur.idx = i; go(cur, cur.hist[i], true); }
      let hintTimer;
      function render(t) {
        t.page.innerHTML = ''; t.frame = null;
        if (t.url === 'lumen://start') { t.title = L.t('b_newTab'); t.page.appendChild(startPage(t)); return; }
        const host = hostOf(t.url); t.title = host;
        if (isBlocked(t.url)) {
          t.page.appendChild(h('div.br-blocked', null,
            h('div.br-fav-big', { text: initialOf(host) }), h('h3', { text: L.t('b_blockedTitle') }), h('p', { text: L.t('b_blockedBody', { host }) }),
            h('button.btn.primary', { html: L.icons.external + `<span>${L.esc(L.t('b_openExt'))}</span>`, onclick: () => window.open(t.url, '_blank', 'noopener') })));
          return;
        }
        const f = h('iframe', { src: t.url, referrerpolicy: 'no-referrer-when-downgrade', allow: 'fullscreen; clipboard-write', sandbox: 'allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox allow-modals allow-downloads' });
        t.frame = f; t.page.appendChild(f);
        if (t === cur) { hint.classList.add('show'); clearTimeout(hintTimer); hintTimer = setTimeout(() => hint.classList.remove('show'), 4500); }
      }
      function submit(v) {
        suggest.classList.add('hidden');
        const r = normalize(v); if (!r || !cur) return;
        if (r.search) { searchExternal(r.search); addr.blur(); return; }
        go(cur, r.url); addr.blur();
      }
      addr.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') { const s = suggest.querySelector('.on'); s ? s.click() : submit(addr.value); }
        if (e.key === 'Escape') { suggest.classList.add('hidden'); syncBar(); addr.blur(); }
        if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
          e.preventDefault(); const items = Array.from(suggest.children); if (!items.length) return;
          let i = items.findIndex((x) => x.classList.contains('on')); items.forEach((x) => x.classList.remove('on'));
          i = e.key === 'ArrowDown' ? (i + 1) % items.length : (i - 1 + items.length) % items.length; items[i].classList.add('on');
        }
      });
      addr.addEventListener('focus', () => addr.select());
      addr.addEventListener('blur', () => setTimeout(() => suggest.classList.add('hidden'), 150));
      addr.addEventListener('input', () => {
        const q = addr.value.trim(); suggest.innerHTML = '';
        if (!q) return suggest.classList.add('hidden');
        const r = normalize(q);
        const items = [];
        if (r && r.url) items.push({ icon: 'globe', text: r.url, act: () => submit(q) });
        bookmarks().filter((b) => (b.name + b.url).toLowerCase().includes(q.toLowerCase())).slice(0, 4).forEach((b) => items.push({ icon: 'star', text: b.name, sub: hostOf(b.url), act: () => { suggest.classList.add('hidden'); go(cur, b.url); addr.blur(); } }));
        const eng = (ENGINES[L.settings.get('searchEngine')] || ENGINES.google)[0];
        items.push({ icon: 'search', text: L.t('b_searchExt', { q, engine: eng }), act: () => { suggest.classList.add('hidden'); searchExternal(q); addr.blur(); } });
        items.forEach((it) => suggest.appendChild(h('button', { onmousedown: (e) => e.preventDefault(), onclick: it.act }, L.icon(it.icon), h('span', { text: it.text }), it.sub ? h('span.sub', { text: it.sub }) : null)));
        suggest.classList.remove('hidden');
      });

      function toggleBookmark() {
        if (!cur || !cur.url || cur.url === 'lumen://start') return;
        const b = bookmarks().slice(); const i = b.findIndex((x) => x.url === cur.url);
        if (i >= 0) { b.splice(i, 1); L.toast(L.t('b_unbookmarked')); } else { b.push({ name: hostOf(cur.url), url: cur.url }); L.toast(L.t('b_bookmarked')); }
        setBookmarks(b);
      }

      function startPage(t) {
        const hr = new Date().getHours();
        const greet = L.t(hr < 11 ? 'b_greeting_m' : hr < 18 ? 'b_greeting_d' : 'b_greeting_e');
        const user = L.settings.get('user') || {};
        const q = h('input.field.br-start-q', { placeholder: L.t('b_addrPh') });
        q.addEventListener('keydown', (e) => e.key === 'Enter' && submit(q.value));
        const grid = h('div.br-bm');
        const draw = () => {
          grid.innerHTML = '';
          bookmarks().forEach((b, i) => {
            const blocked = isBlocked(b.url);
            const el = h('button.br-bm-item', { onclick: () => (blocked ? window.open(b.url, '_blank', 'noopener') : go(t, b.url)) },
              h('div.br-fav-big', { text: initialOf(b.name) }), h('span', { text: b.name }), blocked ? h('span.br-ext', { html: L.icons.external }) : null);
            el.addEventListener('contextmenu', (e) => { e.preventDefault(); L.menu(e.clientX, e.clientY, [
              { label: L.t('b_openExt'), icon: 'external', action: () => window.open(b.url, '_blank', 'noopener') },
              { label: L.t('rename'), icon: 'text', action: async () => { const v = await L.prompt(L.t('b_bmName'), b.name); if (v) { const all = bookmarks().slice(); all[i] = Object.assign({}, b, { name: v }); setBookmarks(all); } } },
              { label: L.t('b_remove'), icon: 'trash', danger: true, action: () => { const all = bookmarks().slice(); all.splice(i, 1); setBookmarks(all); } }]); });
            grid.appendChild(el);
          });
          grid.appendChild(h('button.br-bm-item.add', { onclick: async () => {
            const url = await L.prompt(L.t('b_addBm'), 'https://', { placeholder: 'https://' }); if (!url) return;
            const r = normalize(url); if (!r || !r.url) return;
            const name = await L.prompt(L.t('b_bmName'), hostOf(r.url)); if (name == null) return;
            setBookmarks([...bookmarks(), { name: name || hostOf(r.url), url: r.url }]);
          } }, h('div.br-fav-big', { html: L.icons.plus }), h('span', { text: L.t('b_add') })));
        };
        draw();
        const off = L.on('bookmarks', draw); win.cleanup.push(off);
        setTimeout(() => t === cur && document.activeElement !== addr && q.focus(), 60);
        return h('div.br-start', null, h('div.br-start-in', null,
          h('div.br-start-logo', { html: L.icons.logo }),
          h('div.br-greet', { text: `${greet}${user.name ? (L.settings.get('lang') === 'ja' ? '、' + user.name + 'さん' : ', ' + user.name) : ''}` }),
          q, grid));
      }

      win.cleanup.push(L.on('bookmarks', syncBar));
      win.listen(win.el, 'keydown', (e) => {
        const mod = e.ctrlKey || e.metaKey;
        if (mod && e.key.toLowerCase() === 't') { e.preventDefault(); newTab(); }
        if (mod && e.key.toLowerCase() === 'w') { e.preventDefault(); cur && closeTab(cur); }
        if (mod && e.key.toLowerCase() === 'l') { e.preventDefault(); addr.focus(); }
      });
      newTab(args.url || undefined);
    }
  });
})();
