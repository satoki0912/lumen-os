/* LUMEN OS — shell: boot, setup, lock screen, desktop, taskbar, start menu */
(function () {
  'use strict';
  const L = window.Lumen;
  const { h } = L;

  L.i18n.add({
    ja: {
      welcome: 'LUMEN OS へようこそ', welcomeBody: '静かで、手になじむ作業場所。\nはじめに、いくつか設定をしましょう。', start: 'はじめる',
      setName: 'ユーザー名', setNameBody: 'ロック画面やスタートメニューに表示されます。', namePh: '名前を入力', nameErr: '名前を入力してください',
      setPw: 'パスワード', setPwBody: 'ロック画面で入力するパスワードを決めます。', pw: 'パスワード', pw2: 'もう一度入力', noPw: 'パスワードを設定しない',
      pwErrShort: '4文字以上にしてください', pwErrMatch: 'パスワードが一致しません',
      pwNote: 'パスワードはこの端末のブラウザ内にだけ保存されます。',
      setLook: '外観', setLookBody: 'あとから設定で変更できます。', light: 'ライト', dark: 'ダーク', auto: '自動', finish: '完了',
      lockHint: 'クリックまたはキーを押してロック解除', signIn: 'サインイン', pwPh: 'パスワード', wrongPw: 'パスワードが違います',
      forgot: 'パスワードを忘れた', forgotTitle: 'すべて初期化しますか?', forgotBody: 'パスワードは復元できません。初期化すると、ファイルと設定がすべて削除され、最初のセットアップに戻ります。', wipe: '初期化する',
      searchPh: 'アプリやファイルを検索', apps: 'アプリ', recent: '最近のファイル', noRecent: '最近使ったファイルはありません', results: '検索結果', noResults: '見つかりませんでした',
      lockNow: 'ロック', restart: '再起動', themeToggle: '外観を切り替え', newWindow: '新しいウィンドウ', closeAll: 'すべて閉じる',
      newFolder: '新しいフォルダ', newDoc: '新しい文書', newSlides: '新しいプレゼン', newSheet: '新しい表', changeWp: '壁紙を変更', displaySettings: '表示の設定', toTrash: 'ゴミ箱へ移動', renameFail: 'その名前は使えません',
      folderName: 'フォルダ名', newName: '新しい名前', installed: 'インストールしました'
    },
    en: {
      welcome: 'Welcome to LUMEN OS', welcomeBody: 'A quiet place to work.\nLet’s set a few things up first.', start: 'Get started',
      setName: 'Your name', setNameBody: 'Shown on the lock screen and in the start menu.', namePh: 'Enter your name', nameErr: 'Please enter a name',
      setPw: 'Password', setPwBody: 'Choose the password you will enter on the lock screen.', pw: 'Password', pw2: 'Confirm password', noPw: 'Don’t use a password',
      pwErrShort: 'Use at least 4 characters', pwErrMatch: 'Passwords do not match',
      pwNote: 'The password is stored only in this browser on this device.',
      setLook: 'Appearance', setLookBody: 'You can change this later in Settings.', light: 'Light', dark: 'Dark', auto: 'Auto', finish: 'Finish',
      lockHint: 'Click or press any key to unlock', signIn: 'Sign in', pwPh: 'Password', wrongPw: 'Incorrect password',
      forgot: 'Forgot password', forgotTitle: 'Reset everything?', forgotBody: 'The password cannot be recovered. Resetting deletes all files and settings and returns to the first-time setup.', wipe: 'Reset',
      searchPh: 'Search apps and files', apps: 'Apps', recent: 'Recent', noRecent: 'No recent files', results: 'Results', noResults: 'Nothing found',
      lockNow: 'Lock', restart: 'Restart', themeToggle: 'Toggle appearance', newWindow: 'New window', closeAll: 'Close all',
      newFolder: 'New folder', newDoc: 'New document', newSlides: 'New presentation', newSheet: 'New spreadsheet', changeWp: 'Change wallpaper', displaySettings: 'Display settings', toTrash: 'Move to Trash', renameFail: 'That name can’t be used',
      folderName: 'Folder name', newName: 'New name', installed: 'Installed'
    }
  });

  /* ---------- theme & wallpaper ---------- */
  L.wallpapers = {
    sand: 'radial-gradient(120% 90% at 22% 8%, #ddd7cc 0%, #c9c1b3 45%, #b0a796 100%)',
    fog: 'radial-gradient(140% 100% at 70% 0%, #ecebe7 0%, #d8d6d0 50%, #c3c0b9 100%)',
    dune: 'radial-gradient(120% 100% at 75% 10%, #d6bd95 0%, #b29369 50%, #806649 100%)',
    sage: 'radial-gradient(130% 100% at 25% 0%, #b4bcab 0%, #87917f 55%, #636c5e 100%)',
    slate: 'radial-gradient(130% 100% at 80% 0%, #737a80 0%, #4d5358 50%, #33373b 100%)',
    ember: 'radial-gradient(90% 75% at 72% 105%, #5e4528 0%, #2d261e 48%, #171513 100%)',
    ink: 'radial-gradient(120% 120% at 50% 0%, #2c2b29 0%, #131312 100%)'
  };
  let customWp = null;
  L.resolveTheme = () => {
    const t = L.settings.get('theme');
    return t === 'auto' ? (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light') : t;
  };
  L.wallpaperCSS = (key) => {
    key = key || L.settings.get('wallpaper');
    if (key === 'custom' && customWp) return `url("${customWp}")`;
    if (key === 'auto' || !L.wallpapers[key]) return L.wallpapers[L.resolveTheme() === 'dark' ? 'ember' : 'sand'];
    return L.wallpapers[key];
  };
  L.setCustomWallpaper = async (url) => { customWp = url; await L.db.set('wallpaper', url); L.settings.set('wallpaper', 'custom'); };
  L.applyAppearance = () => {
    document.documentElement.dataset.theme = L.resolveTheme();
    document.documentElement.style.setProperty('--ui-scale', L.settings.get('scale') || 1);
    document.documentElement.lang = L.settings.get('lang');
    const wp = L.wallpaperCSS();
    document.querySelectorAll('.wallpaper, .lock-bg').forEach((el) => { el.style.background = wp; el.style.backgroundSize = 'cover'; el.style.backgroundPosition = 'center'; });
    const meta = document.querySelector('meta[name=theme-color]'); if (meta) meta.content = L.resolveTheme() === 'dark' ? '#141413' : '#e4e2dd';
  };
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => L.settings.get('theme') === 'auto' && L.applyAppearance());
  L.on('settings', (c) => { if ('theme' in c || 'wallpaper' in c || 'scale' in c) L.applyAppearance(); if ('clock24' in c || 'lang' in c) tick(); });

  /* ---------- PWA install prompt ---------- */
  L.installPrompt = null;
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); L.installPrompt = e; L.emit('installable'); });
  window.addEventListener('appinstalled', () => { L.installPrompt = null; L.toast(L.t('installed')); L.emit('installable'); });

  /* ---------- clock ---------- */
  const clockEls = [];
  function timeStr(d, secs) {
    return d.toLocaleTimeString(L.settings.get('lang') === 'ja' ? 'ja-JP' : 'en-US', { hour: '2-digit', minute: '2-digit', second: secs ? '2-digit' : undefined, hour12: !L.settings.get('clock24') });
  }
  function dateStr(d, long) {
    const loc = L.settings.get('lang') === 'ja' ? 'ja-JP' : 'en-US';
    return long ? d.toLocaleDateString(loc, { month: 'long', day: 'numeric', weekday: 'long' }) : d.toLocaleDateString(loc, { year: 'numeric', month: '2-digit', day: '2-digit' });
  }
  function tick() { const d = new Date(); clockEls.forEach((f) => f(d)); }
  setInterval(tick, 1000);

  /* ---------- boot ---------- */
  L.boot = async () => {
    L.applyAppearance();
    const boot = h('div.screen.boot', null, h('div', { style: { display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '22px' } }, h('div.mark', { html: L.icons.logo }), h('div.wordmark', { text: 'LUMEN' })));
    document.body.appendChild(boot);
    const minDelay = new Promise((r) => setTimeout(r, 900));
    try { customWp = await L.db.get('wallpaper'); } catch (e) {}
    await L.vfs.load().catch((e) => { console.error(e); });
    await minDelay;
    L.applyAppearance();
    const finish = () => { boot.style.opacity = '0'; setTimeout(() => boot.remove(), 600); };
    if (!L.settings.get('user')) { finish(); return setup(); }
    buildDesktop();
    const skip = sessionStorage.getItem('lumen.skipLock'); sessionStorage.removeItem('lumen.skipLock');
    if (skip) { finish(); afterUnlock(); } else { lock(true); finish(); }
    if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => {});
  };
  /* reload keeping the session unlocked (for language change) */
  L.softReload = () => { sessionStorage.setItem('lumen.skipLock', '1'); location.reload(); };

  /* ---------- first-time setup ---------- */
  function setup() {
    const st = { step: 0, name: '', pw: '', pw2: '', noPw: false, theme: L.settings.get('theme') || 'light' };
    const scr = h('div.screen.setup');
    document.body.appendChild(scr);
    const render = () => {
      scr.innerHTML = '';
      const seg = h('div.seg.lang-pick', null,
        ['ja', 'en'].map((l) => h('button', { class: L.settings.get('lang') === l ? 'on' : '', text: l === 'ja' ? '日本語' : 'English', onclick: () => { L.settings.set('lang', l); L.applyAppearance(); render(); } })));
      const card = h('div.setup-card');
      const steps = h('div.setup-steps', null, [0, 1, 2, 3].map((i) => h('i', { class: i <= st.step ? 'on' : '' })));
      const err = h('div.form-error');
      const next = h('button.btn.primary');
      const back = st.step > 0 ? h('button.btn.ghost', { text: L.t('back'), onclick: () => { st.step--; render(); } }) : h('span');
      card.appendChild(steps);
      if (st.step === 0) {
        card.append(h('div', { style: { width: '44px', height: '44px', marginBottom: '22px' }, html: L.icons.logo }),
          h('h1', { text: L.t('welcome') }), h('p', { text: L.t('welcomeBody') }));
        next.textContent = L.t('start'); next.onclick = () => { st.step = 1; render(); };
      } else if (st.step === 1) {
        const inp = h('input.field', { value: st.name, placeholder: L.t('namePh'), maxlength: 24, autofocus: true });
        inp.oninput = () => { st.name = inp.value; };
        inp.onkeydown = (e) => e.key === 'Enter' && next.click();
        card.append(h('h1', { text: L.t('setName') }), h('p', { text: L.t('setNameBody') }), h('div.row', null, inp), err);
        next.textContent = L.t('next');
        next.onclick = () => { if (!st.name.trim()) { err.textContent = L.t('nameErr'); return inp.focus(); } st.step = 2; render(); };
        setTimeout(() => inp.focus(), 50);
      } else if (st.step === 2) {
        const p1 = h('input.field', { type: 'password', value: st.pw, placeholder: L.t('pw'), autocomplete: 'new-password' });
        const p2 = h('input.field', { type: 'password', value: st.pw2, placeholder: L.t('pw2'), autocomplete: 'new-password' });
        p1.oninput = () => (st.pw = p1.value); p2.oninput = () => (st.pw2 = p2.value);
        p2.onkeydown = (e) => e.key === 'Enter' && next.click();
        const pwRows = h('div', null, h('div.row', null, p1), h('div.row', null, p2));
        const sw = h('div.switch', { class: st.noPw ? 'on' : '' });
        const sync = () => { sw.classList.toggle('on', st.noPw); pwRows.style.opacity = st.noPw ? .35 : 1; p1.disabled = p2.disabled = st.noPw; err.textContent = ''; };
        const chk = h('label.check-row', { onclick: (e) => { e.preventDefault(); st.noPw = !st.noPw; sync(); } }, sw, h('span', { text: L.t('noPw') }));
        card.append(h('h1', { text: L.t('setPw') }), h('p', { text: L.t('setPwBody') }), pwRows, chk, err, h('div.label', { text: L.t('pwNote'), style: { marginTop: '4px' } }));
        sync();
        next.textContent = L.t('next');
        next.onclick = () => {
          if (!st.noPw) {
            if (st.pw.length < 4) { err.textContent = L.t('pwErrShort'); return p1.focus(); }
            if (st.pw !== st.pw2) { err.textContent = L.t('pwErrMatch'); return p2.focus(); }
          }
          st.step = 3; render();
        };
        setTimeout(() => !st.noPw && p1.focus(), 50);
      } else {
        const opt = (val) => {
          const isDark = val === 'dark';
          const prev = h('div', { style: { height: '74px', borderRadius: '8px', border: '1px solid var(--line-2)', background: isDark ? '#1b1a19' : '#eae8e4', position: 'relative', overflow: 'hidden' } },
            h('div', { style: { position: 'absolute', left: '12px', top: '12px', right: '28px', bottom: '0', borderRadius: '6px 6px 0 0', background: isDark ? '#2b2a27' : '#f8f7f5', border: '1px solid ' + (isDark ? '#3a3936' : '#dcd9d3') } }),
            h('div', { style: { position: 'absolute', left: '22px', top: '24px', width: '40px', height: '6px', borderRadius: '3px', background: isDark ? '#c49c62' : '#a27b3e' } }));
          return h('button', {
            style: { flex: 1, border: '1px solid ' + (st.theme === val ? 'var(--accent)' : 'var(--line)'), boxShadow: st.theme === val ? '0 0 0 3px var(--accent-soft)' : 'none', borderRadius: '10px', background: 'transparent', padding: '10px', cursor: 'pointer', display: 'flex', flexDirection: 'column', gap: '10px' },
            onclick: () => { st.theme = val; L.settings.set('theme', val); render(); }
          }, prev, h('span', { text: L.t(val), style: { fontSize: '13px' } }));
        };
        card.append(h('h1', { text: L.t('setLook') }), h('p', { text: L.t('setLookBody') }), h('div', { style: { display: 'flex', gap: '12px' } }, opt('light'), opt('dark')));
        next.textContent = L.t('finish');
        next.onclick = async () => {
          next.disabled = true;
          const salt = L.uid();
          const user = { name: st.name.trim(), salt, hash: st.noPw ? null : await L.hashPassword(st.pw, salt), created: Date.now() };
          L.settings.set({ user, theme: st.theme });
          Object.values(L.samples || {}).forEach((fn) => { try { fn(); } catch (e) { console.error(e); } });
          scr.classList.add('lock-out');
          setTimeout(() => scr.remove(), 450);
          buildDesktop(); afterUnlock();
        };
      }
      card.appendChild(h('div.actions', null, back, next));
      scr.append(seg, card);
    };
    render();
  }

  /* ---------- lock screen ---------- */
  let lockEl = null;
  function lock(initial) {
    if (lockEl) return;
    L.closeMenu(); closePopover();
    const user = L.settings.get('user');
    const bg = h('div.lock-bg');
    const t = h('div.t'), d = h('div.d');
    const clock = h('div.lock-clock', null, t, d);
    const upd = (now) => { t.textContent = timeStr(now); d.textContent = dateStr(now, true); };
    upd(new Date()); clockEls.push(upd);
    const msg = h('div.lock-msg');
    const authBox = h('div.lock-auth', null, h('div.avatar', { text: (user.name || '?').slice(0, 1).toUpperCase() }), h('div.uname', { text: user.name }));
    const scr = h('div.screen.lock', null, bg, clock, authBox, h('div.lock-hint', { text: L.t('lockHint') }));
    let pwIn;
    if (user.hash) {
      pwIn = h('input', { type: 'password', placeholder: L.t('pwPh'), autocomplete: 'current-password' });
      const wrap = h('div.pw-wrap', null, pwIn, h('button', { html: L.icons.arrowR, 'aria-label': L.t('signIn'), onclick: () => tryPw() }));
      const tryPw = async () => {
        const hash = await L.hashPassword(pwIn.value, user.salt);
        if (hash === user.hash) return unlock();
        msg.textContent = L.t('wrongPw'); pwIn.value = '';
        wrap.classList.remove('shake'); void wrap.offsetWidth; wrap.classList.add('shake');
      };
      pwIn.addEventListener('keydown', (e) => { if (e.key === 'Enter') tryPw(); msg.textContent = ''; });
      authBox.append(wrap, msg, h('button.link', {
        text: L.t('forgot'), onclick: async () => {
          if (await L.confirm(L.t('forgotTitle'), L.t('forgotBody'), L.t('wipe'), true)) { await L.wipeAll(); location.reload(); }
        }
      }));
    } else {
      authBox.append(h('button.enter-btn', { text: L.t('signIn'), onclick: () => unlock() }));
    }
    const reveal = () => {
      if (scr.classList.contains('auth')) return;
      scr.classList.add('auth');
      setTimeout(() => pwIn ? pwIn.focus() : authBox.querySelector('.enter-btn').focus(), 120);
    };
    scr.addEventListener('click', (e) => { if (!e.target.closest('.lock-auth')) reveal(); });
    const keyH = (e) => {
      if (!scr.classList.contains('auth')) { reveal(); e.preventDefault(); return; }
      if (e.key === 'Escape') { scr.classList.remove('auth'); msg.textContent = ''; }
    };
    document.addEventListener('keydown', keyH, true);
    const unlock = () => {
      document.removeEventListener('keydown', keyH, true);
      clockEls.splice(clockEls.indexOf(upd), 1);
      scr.classList.add('lock-out'); setTimeout(() => scr.remove(), 450);
      lockEl = null;
      afterUnlock();
    };
    document.body.appendChild(scr);
    lockEl = scr;
    L.applyAppearance();
  }
  L.lock = () => lock(false);

  let unlockedOnce = false;
  function afterUnlock() {
    if (unlockedOnce) return; unlockedOnce = true;
    renderDesktopIcons();
    if (!localStorage.getItem('lumen.welcomed')) {
      localStorage.setItem('lumen.welcomed', '1');
      const welcome = L.vfs.list('desktop').find((n) => n.kind === 'doc');
      if (welcome) setTimeout(() => L.vfs.open(welcome), 500);
    }
  }

  /* ---------- desktop ---------- */
  let desk, iconsEl, taskApps, popover = null, popoverKind = null;
  function buildDesktop() {
    if (desk) return;
    const wp = h('div.wallpaper');
    iconsEl = h('div.desk-icons');
    const winLayer = h('div#windows');
    const bar = buildTaskbar();
    desk = h('div#desktop', null, wp, iconsEl, winLayer, bar);
    document.body.appendChild(desk);
    L.wm.init(winLayer);
    L.applyAppearance();

    wp.addEventListener('pointerdown', () => { L.wm.blurAll(); clearIconSel(); });
    iconsEl.addEventListener('pointerdown', (e) => { if (e.target === iconsEl) { L.wm.blurAll(); clearIconSel(); } });
    const deskMenu = (e) => {
      if (e.target !== wp && e.target !== iconsEl) return;
      e.preventDefault();
      L.menu(e.clientX, e.clientY, [
        { label: L.t('newFolder'), icon: 'newFolder', action: async () => { const n = await L.prompt(L.t('folderName'), L.t('newFolder')); if (n) L.vfs.createFolder('desktop', n); } },
        { label: L.t('newDoc'), icon: 'docs', action: () => L.wm.launch('docs', { newIn: 'desktop' }) },
        '-',
        { label: L.t('changeWp'), icon: 'image', action: () => L.wm.launch('settings', { section: 'personal' }) },
        { label: L.t('displaySettings'), icon: 'settings', action: () => L.wm.launch('settings', { section: 'personal' }) }
      ]);
    };
    wp.addEventListener('contextmenu', deskMenu); iconsEl.addEventListener('contextmenu', deskMenu);
    // drop files from the computer onto the desktop
    desk.addEventListener('dragover', (e) => { if (e.dataTransfer.types.includes('Files') && (e.target === wp || e.target.closest('.desk-icons'))) e.preventDefault(); });
    desk.addEventListener('drop', (e) => { if (e.dataTransfer.files.length && (e.target === wp || e.target.closest('.desk-icons'))) { e.preventDefault(); L.vfs.importFiles(Array.from(e.dataTransfer.files), 'desktop'); } });
    L.on('vfs', L.debounce(renderDesktopIcons, 60));
    L.on('settings', (c) => { if ('lang' in c) renderDesktopIcons(); });
    L.on('wm', renderTaskApps);
    document.addEventListener('keydown', globalKeys);
  }

  function globalKeys(e) {
    if (lockEl) return;
    if (e.key === 'Escape' && popover) closePopover();
    // Ctrl+Alt+L : lock
    if ((e.ctrlKey || e.metaKey) && e.altKey && e.key.toLowerCase() === 'l') { e.preventDefault(); lock(); }
  }

  let iconSel = null;
  function clearIconSel() { iconsEl.querySelectorAll('.sel').forEach((x) => x.classList.remove('sel')); iconSel = null; }
  function renderDesktopIcons() {
    if (!iconsEl) return;
    iconsEl.innerHTML = '';
    L.vfs.list('desktop').forEach((n) => {
      const el = h('div.desk-icon', { tabindex: 0, 'data-id': n.id }, L.fileIcon(n), h('span', { text: L.vfs.displayName(n) }));
      el.addEventListener('pointerdown', (e) => { e.stopPropagation(); clearIconSel(); el.classList.add('sel'); iconSel = n.id; L.wm.blurAll(); });
      el.addEventListener('dblclick', () => L.vfs.open(n));
      el.addEventListener('keydown', (e) => { if (e.key === 'Enter') L.vfs.open(n); if (e.key === 'Delete') L.vfs.trash(n.id); });
      el.addEventListener('contextmenu', (e) => {
        e.preventDefault(); e.stopPropagation(); clearIconSel(); el.classList.add('sel');
        L.menu(e.clientX, e.clientY, [
          { label: L.t('open'), icon: 'arrowR', action: () => L.vfs.open(n) },
          { label: L.t('rename'), icon: 'text', action: async () => { const v = await L.prompt(L.t('newName'), L.vfs.displayName(n), { selectBase: n.kind === 'image' || n.kind === 'text' }); if (v && !L.vfs.rename(n.id, v)) L.toast(L.t('renameFail')); } },
          '-',
          { label: L.t('toTrash'), icon: 'trash', danger: true, action: () => L.vfs.trash(n.id) }
        ]);
      });
      // drag desktop item onto file-manager folders
      el.draggable = true;
      el.addEventListener('dragstart', (e) => { e.dataTransfer.setData('application/x-lumen-ids', JSON.stringify([n.id])); e.dataTransfer.effectAllowed = 'move'; });
      iconsEl.appendChild(el);
    });
  }

  /* ---------- taskbar ---------- */
  const PINNED = ['files', 'browser', 'docs', 'slides', 'sheets', 'settings'];
  function buildTaskbar() {
    const startBtn = h('button.tb-start', { html: L.icons.logo, 'data-tip': 'LUMEN', onclick: () => togglePopover('start', startBtn) });
    taskApps = h('div.tb-apps');
    const themeBtn = h('button.ibtn', { 'data-tip': L.t('themeToggle'), onclick: () => L.settings.set('theme', L.resolveTheme() === 'dark' ? 'light' : 'dark') });
    const syncTheme = () => { themeBtn.innerHTML = L.resolveTheme() === 'dark' ? L.icons.sun : L.icons.moon; };
    L.on('settings', syncTheme); syncTheme();
    const t = h('div.t'), d = h('div.d');
    const clockBtn = h('button.tb-clock', { onclick: () => togglePopover('cal', clockBtn) }, t, d);
    clockEls.push((now) => { t.textContent = timeStr(now); d.textContent = dateStr(now); }); tick();
    renderTaskApps();
    return h('div.taskbar', null, startBtn, h('div.sep-v'), taskApps, h('div.tb-tray', null, themeBtn, clockBtn));
  }
  function renderTaskApps() {
    if (!taskApps) return;
    const wins = L.wm.list(); const act = L.wm.active();
    const ids = PINNED.slice();
    wins.forEach((w) => { if (!ids.includes(w.app.id)) ids.push(w.app.id); });
    taskApps.innerHTML = '';
    ids.forEach((id) => {
      const app = L.apps[id]; if (!app) return;
      const mine = wins.filter((w) => w.app.id === id);
      const b = h('button.tb-app', { 'data-tip': L.appName(id) + (mine.length > 1 ? ` (${mine.length})` : ''), onclick: () => L.wm.taskbarClick(id) }, L.appTile(app));
      if (mine.length) b.classList.add('running');
      if (act && act.app.id === id) b.classList.add('active');
      b.addEventListener('contextmenu', (e) => {
        e.preventDefault();
        L.menu(0, 0, [
          ...mine.map((w) => ({ label: w.title || L.appName(id), action: () => L.wm.focus(w) })),
          mine.length ? '-' : null,
          { label: L.t('newWindow'), icon: 'plus', action: () => L.wm.launch(id, { forceNew: true }) },
          mine.length ? { label: L.t('closeAll'), icon: 'close', action: () => mine.forEach((w) => L.wm.close(w)) } : null
        ], { anchor: b, above: true });
      });
      taskApps.appendChild(b);
    });
  }

  /* ---------- popovers ---------- */
  function closePopover() { if (popover) { popover.remove(); popover = null; desk && desk.querySelectorAll('.tb-start.on').forEach((x) => x.classList.remove('on')); popoverKind = null; } }
  L.closePopover = closePopover;
  function togglePopover(kind, anchor) {
    if (popoverKind === kind) return closePopover();
    closePopover();
    popover = kind === 'start' ? buildStart() : buildCalendar();
    popoverKind = kind;
    if (kind === 'start') anchor.classList.add('on');
    desk.appendChild(popover);
    const f = popover.querySelector('input'); f && setTimeout(() => f.focus(), 30);
  }
  document.addEventListener('pointerdown', (e) => {
    if (popover && !popover.contains(e.target) && !e.target.closest('.tb-start, .tb-clock')) closePopover();
  });

  function buildStart() {
    const user = L.settings.get('user') || { name: '' };
    const q = h('input.field', { placeholder: L.t('searchPh') });
    const content = h('div');
    const go = (fn) => { closePopover(); fn(); };
    const renderDefault = () => {
      content.innerHTML = '';
      const grid = h('div.start-apps', null, PINNED.map((id) => h('button.start-app', { onclick: () => go(() => L.wm.launch(id)) }, L.appTile(L.apps[id]), h('span', { text: L.appName(id) }))));
      const rec = L.vfs.recent(4);
      const recBox = h('div.start-recent', null, rec.length ? rec.map((n) => fileRow(n, go)) : h('div.start-empty', { text: L.t('noRecent') }));
      content.append(h('h4', { text: L.t('apps') }), grid, h('h4', { text: L.t('recent') }), recBox);
    };
    const results = [];
    const renderSearch = (s) => {
      content.innerHTML = ''; results.length = 0;
      const apps = PINNED.filter((id) => L.appName(id).toLowerCase().includes(s.toLowerCase()) || id.includes(s.toLowerCase()));
      const files = L.vfs.search(s, 6);
      const box = h('div.start-recent');
      apps.forEach((id) => { const r = h('button.start-row', { onclick: () => go(() => L.wm.launch(id)) }, L.appTile(L.apps[id], 26), h('span.nm', { text: L.appName(id) }), h('span.sub', { text: L.t('apps') })); results.push(r); box.appendChild(r); });
      files.forEach((n) => { const r = fileRow(n, go); results.push(r); box.appendChild(r); });
      if (!results.length) box.appendChild(h('div.start-empty', { text: L.t('noResults') }));
      content.append(h('h4', { text: L.t('results') }), box);
      results[0] && results[0].classList.add('kb');
    };
    q.addEventListener('input', () => (q.value.trim() ? renderSearch(q.value.trim()) : renderDefault()));
    q.addEventListener('keydown', (e) => { if (e.key === 'Enter' && results[0] && q.value.trim()) results[0].click(); });
    renderDefault();
    const foot = h('div.start-foot', null,
      h('button.me', { onclick: () => go(() => L.wm.launch('settings', { section: 'account' })) }, h('div.avatar', { text: (user.name || '?').slice(0, 1).toUpperCase() }), h('span', { text: user.name })),
      h('button.ibtn', { html: L.icons.lock, 'data-tip': L.t('lockNow') + ' (Ctrl+Alt+L)', onclick: () => { closePopover(); lock(); } }),
      h('button.ibtn', { html: L.icons.power, 'data-tip': L.t('restart'), onclick: async () => { closePopover(); if (await L.wm.closeAll()) location.reload(); } }));
    return h('div.popover.start', null, h('div.start-search', null, q), content, foot);
  }
  function fileRow(n, go) {
    const where = n.parent ? L.vfs.displayName(L.vfs.get(n.parent)) : '';
    return h('button.start-row', { onclick: () => go(() => L.vfs.open(n)) }, L.fileIcon(n), h('span.nm', { text: L.vfs.displayName(n) }), h('span.sub', { text: where }));
  }

  function buildCalendar() {
    let view = new Date(); view.setDate(1);
    const big = h('div.cal-big'), date = h('div.cal-date'), title = h('b'), grid = h('div.cal-grid');
    const upd = (now) => { big.textContent = timeStr(now, true); date.textContent = dateStr(now, true); };
    upd(new Date()); clockEls.push(upd);
    const draw = () => {
      const loc = L.settings.get('lang') === 'ja' ? 'ja-JP' : 'en-US';
      title.textContent = view.toLocaleDateString(loc, { year: 'numeric', month: 'long' });
      grid.innerHTML = '';
      const wd = L.settings.get('lang') === 'ja' ? ['日', '月', '火', '水', '木', '金', '土'] : ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
      wd.forEach((x) => grid.appendChild(h('div.h', { text: x })));
      const first = new Date(view); const start = new Date(first); start.setDate(1 - first.getDay());
      const today = new Date().toDateString();
      for (let i = 0; i < 42; i++) {
        const d = new Date(start); d.setDate(start.getDate() + i);
        grid.appendChild(h('div.c', { class: (d.getMonth() !== view.getMonth() ? 'o ' : '') + (d.toDateString() === today ? 'today' : ''), text: d.getDate() }));
      }
    };
    draw();
    const el = h('div.popover.calendar', null, big, date,
      h('div.cal-head', null, title, h('div', { style: { display: 'flex' } },
        h('button.ibtn', { html: L.icons.back, onclick: () => { view.setMonth(view.getMonth() - 1); draw(); } }),
        h('button.ibtn', { html: L.icons.fwd, onclick: () => { view.setMonth(view.getMonth() + 1); draw(); } }))),
      grid);
    const obs = new MutationObserver(() => { if (!el.isConnected) { clockEls.splice(clockEls.indexOf(upd), 1); obs.disconnect(); } });
    obs.observe(desk, { childList: true });
    return el;
  }

  /* ---------- file picker dialog ---------- */
  L.i18n.add({ ja: { lookIn: '場所' }, en: { lookIn: 'Location' } });
  let lastFolder = 'documents';
  L.filePicker = ({ mode, kinds, name, ext, startIn }) => L.modal((box, done) => {
    const start = startIn || lastFolder;
    let cur = L.vfs.get(start) && !L.vfs.inTrash(start) ? start : 'documents';
    let selId = null;
    const crumbs = h('div.fp-crumbs'), list = h('div.fp-list');
    const nameIn = mode === 'save' ? h('input.field', { value: name || '', placeholder: L.t('fileName') }) : null;
    const okBtn = h('button.btn.primary', { text: mode === 'save' ? L.t('save') : L.t('open') });
    const draw = () => {
      crumbs.innerHTML = '';
      L.vfs.path(cur).forEach((n, i, arr) => {
        crumbs.appendChild(h('button', { text: L.vfs.displayName(n), onclick: () => { cur = n.id; selId = null; draw(); } }));
        if (i < arr.length - 1) crumbs.appendChild(h('span', { html: L.icons.chevR, style: { width: '12px', height: '12px', opacity: .5, flex: 'none' } }));
      });
      list.innerHTML = '';
      const items = L.vfs.list(cur).filter((n) => n.type === 'folder' || kinds.includes(n.kind));
      if (!items.length) list.appendChild(h('div.fp-empty', { text: L.t('emptyFolder') }));
      items.forEach((n) => {
        const it = h('div.fp-item', { class: selId === n.id ? 'sel' : '' }, L.fileIcon(n, false), h('span.nm', { text: L.vfs.displayName(n) }), h('span.dt', { text: n.type === 'file' ? L.fmtDate(n.mtime) : '' }));
        it.onclick = () => { selId = n.id; if (n.type === 'file' && nameIn) nameIn.value = L.vfs.displayName(n); draw(); };
        it.ondblclick = () => { if (n.type === 'folder') { cur = n.id; selId = null; draw(); } else submit(); };
        list.appendChild(it);
      });
      okBtn.disabled = mode === 'open' && !(selId && L.vfs.get(selId) && L.vfs.get(selId).type === 'file');
    };
    const submit = async () => {
      lastFolder = cur;
      if (mode === 'open') { const n = L.vfs.get(selId); if (n && n.type === 'file') done({ node: n }); return; }
      let nm = nameIn.value.trim().replace(/[\/\\]/g, '-'); if (!nm) return nameIn.focus();
      if (ext && !nm.toLowerCase().endsWith(ext)) nm += ext;
      const ex = L.vfs.findByName(cur, nm);
      if (ex && ex.type === 'folder') { cur = ex.id; draw(); return; }
      if (ex) { if (!(await L.confirm(L.t('overwrite', { name: nm }), '', L.t('replace')))) return; return done({ node: ex, parent: cur, name: nm }); }
      done({ parent: cur, name: nm });
    };
    okBtn.onclick = submit;
    if (nameIn) nameIn.addEventListener('keydown', (e) => e.key === 'Enter' && submit());
    box.append(
      h('h3', { text: mode === 'save' ? L.t('pickSaveTitle') : L.t('pickOpenTitle') }),
      h('div.fp', null,
        h('div.fp-bar', null,
          h('button.ibtn', { html: L.icons.up, onclick: () => { const n = L.vfs.get(cur); if (n && n.parent) { cur = n.parent; draw(); } } }),
          crumbs,
          h('button.ibtn', { html: L.icons.newFolder, 'data-tip': L.t('newFolder'), onclick: async () => { const v = await L.prompt(L.t('folderName'), L.t('newFolder')); if (v) { cur = L.vfs.createFolder(cur, v).id; draw(); } } })),
        list,
        nameIn ? h('div', { style: { display: 'flex', alignItems: 'center', gap: '10px' } }, h('span.label', { text: L.t('fileName'), style: { flex: 'none' } }), nameIn) : null),
      h('div.actions', null, h('button.btn', { text: L.t('cancel'), onclick: () => done(null) }), okBtn));
    draw();
    if (nameIn) setTimeout(() => { nameIn.focus(); const i = nameIn.value.lastIndexOf('.'); nameIn.setSelectionRange(0, i > 0 ? i : nameIn.value.length); }, 40);
  }, { wide: true });

  /* ---------- start ---------- */
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => L.boot()); else setTimeout(() => L.boot());
})();
