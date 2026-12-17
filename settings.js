/* LUMEN OS — Settings */
(function () {
  'use strict';
  const L = window.Lumen;
  const { h } = L;

  L.i18n.add({
    ja: {
      s_personal: '個人設定', s_account: 'アカウント', s_language: '言語と時刻', s_browser: 'ブラウザー', s_storage: 'ストレージ', s_about: 'LUMEN OS について',
      theme: '外観', wallpaper: '壁紙', wpPick: '画像を選ぶ…', uiScale: '表示サイズ', small: '小', normal: '標準', large: '大',
      userName: 'ユーザー名', changeName: '名前を変更', password: 'パスワード', pwOn: 'パスワードが設定されています', pwOff: 'パスワードは設定されていません',
      changePw: 'パスワードを変更', setPwBtn: 'パスワードを設定', removePw: 'パスワードを解除', curPw: '現在のパスワード', newPw: '新しいパスワード', newPw2: '新しいパスワード(確認)',
      pwChanged: 'パスワードを変更しました', pwRemoved: 'パスワードを解除しました', lockNowBtn: '今すぐロック',
      language: '表示言語', langNote: '切り替えると画面を再読み込みします(作業中のウィンドウは閉じます)', clock: '時計', h24: '24時間表示', autosave: '自動保存', autosaveNote: '保存済みのファイルは、編集すると自動で保存されます',
      searchEngine: '検索エンジン', searchNote: '検索結果は新しいタブで開きます', resetBm: 'ブックマークを初期状態に戻す', bmReset: 'ブックマークを戻しました',
      used: '使用中', files: 'ファイル数', backup: 'バックアップ', exportBackup: 'バックアップを書き出す', importBackup: 'バックアップから復元…',
      backupNote: 'ファイルと設定を1つのファイルにまとめて保存します(パスワードは含まれません)', restoreTitle: 'バックアップから復元しますか?', restoreBody: '今あるファイルはすべてバックアップの内容に置き換わります。', restore: '復元する', restored: '復元しました', badBackup: 'バックアップファイルを読み込めませんでした',
      resetAll: 'すべて初期化', resetNote: 'ファイル・設定・ユーザーをすべて削除し、最初のセットアップに戻ります', resetTitle: '本当に初期化しますか?', resetBody: 'この操作は元に戻せません。',
      version: 'バージョン', install: 'アプリとしてインストール', installNote: 'インストールすると、独立したウィンドウで起動でき、オフラインでも使えます。', installUnavailable: 'このブラウザのメニューから「アプリをインストール」または「ホーム画面に追加」を選んでください。インストールはhttpsで公開されたページでのみ使えます。',
      aboutBody: 'ミニマルで落ち着いた、ブラウザで動く作業環境。データはすべてこの端末のブラウザ内に保存されます。', shortcuts: 'ショートカット',
      sc_lock: '画面をロック', sc_save: '保存', sc_open: '開く', sc_pdf: 'PDFに書き出し'
    },
    en: {
      s_personal: 'Personalize', s_account: 'Account', s_language: 'Language & Time', s_browser: 'Browser', s_storage: 'Storage', s_about: 'About LUMEN OS',
      theme: 'Appearance', wallpaper: 'Wallpaper', wpPick: 'Choose image…', uiScale: 'Display size', small: 'Small', normal: 'Default', large: 'Large',
      userName: 'User name', changeName: 'Change name', password: 'Password', pwOn: 'A password is set', pwOff: 'No password is set',
      changePw: 'Change password', setPwBtn: 'Set password', removePw: 'Remove password', curPw: 'Current password', newPw: 'New password', newPw2: 'Confirm new password',
      pwChanged: 'Password changed', pwRemoved: 'Password removed', lockNowBtn: 'Lock now',
      language: 'Language', langNote: 'Switching reloads the screen (open windows will close)', clock: 'Clock', h24: '24-hour time', autosave: 'Autosave', autosaveNote: 'Files that have been saved once are saved automatically as you edit',
      searchEngine: 'Search engine', searchNote: 'Search results open in a new tab', resetBm: 'Reset bookmarks', bmReset: 'Bookmarks reset',
      used: 'Used', files: 'Files', backup: 'Backup', exportBackup: 'Export backup', importBackup: 'Restore from backup…',
      backupNote: 'Saves all files and settings into a single file (the password is not included)', restoreTitle: 'Restore from backup?', restoreBody: 'All current files will be replaced with the backup.', restore: 'Restore', restored: 'Restored', badBackup: 'Could not read the backup file',
      resetAll: 'Reset everything', resetNote: 'Deletes all files, settings and the user, and returns to first-time setup', resetTitle: 'Really reset?', resetBody: 'This cannot be undone.',
      version: 'Version', install: 'Install as app', installNote: 'Installed, it opens in its own window and works offline.', installUnavailable: 'Use your browser menu: “Install app” or “Add to Home Screen”. Installing only works when the page is served over https.',
      aboutBody: 'A calm, minimal workspace that runs in your browser. All data is stored in this browser on this device.', shortcuts: 'Shortcuts',
      sc_lock: 'Lock screen', sc_save: 'Save', sc_open: 'Open', sc_pdf: 'Export PDF'
    }
  });

  const SECTIONS = [['personal', 'palette'], ['account', 'user'], ['language', 'text'], ['browser', 'browser'], ['storage', 'disk'], ['about', 'info']];

  L.registerApp({
    id: 'settings', icon: 'settings', single: true, w: 820, h: 580, minW: 560, minH: 380,
    launch(win, args) {
      let section = args.section || 'personal';
      const nav = h('div.set-nav');
      const main = h('div.set-main');
      win.body.appendChild(h('div.set', null, nav, main));
      const renderNav = () => {
        nav.innerHTML = '';
        const u = L.settings.get('user') || {};
        nav.appendChild(h('div.set-me', null, h('div.avatar', { text: (u.name || '?').slice(0, 1).toUpperCase() }), h('div', null, h('div', { text: u.name }), h('div.label', { text: 'LUMEN OS' }))));
        SECTIONS.forEach(([id, icon]) => nav.appendChild(h('button.set-link', { class: section === id ? 'on' : '', onclick: () => { section = id; render(); } }, L.icon(icon), h('span', { text: L.t('s_' + id) }))));
      };
      const render = () => { renderNav(); main.innerHTML = ''; main.appendChild(h('h2', { text: L.t('s_' + section) })); PANELS[section](main, render); main.scrollTop = 0; };
      win.onArgs = (a) => { if (a.section) { section = a.section; render(); } };
      win.cleanup.push(L.on('settings', (c) => { if ('theme' in c || 'wallpaper' in c) render(); }));
      render();
    }
  });

  const row = (title, sub, control) => h('div.set-row', null, h('div.set-row-t', null, h('div', { text: title }), sub ? h('div.label', { text: sub }) : null), control);
  const card = (...kids) => h('div.set-card', null, ...kids);
  const seg = (opts, val, on) => h('div.seg', null, opts.map(([v, label]) => h('button', { class: val === v ? 'on' : '', text: label, onclick: () => on(v) })));
  const sw = (val, on) => { const s = h('div.switch', { class: val ? 'on' : '', role: 'switch' }); s.onclick = () => { s.classList.toggle('on'); on(s.classList.contains('on')); }; return s; };

  const PANELS = {
    personal(main, rerender) {
      const s = L.settings;
      main.appendChild(card(
        row(L.t('theme'), null, seg([['light', L.t('light')], ['dark', L.t('dark')], ['auto', L.t('auto')]], s.get('theme'), (v) => s.set('theme', v))),
        row(L.t('uiScale'), null, seg([[0.9, L.t('small')], [1, L.t('normal')], [1.1, L.t('large')]], s.get('scale'), (v) => { s.set('scale', v); rerender(); }))
      ));
      const grid = h('div.wp-grid');
      const keys = ['auto', ...Object.keys(L.wallpapers)];
      keys.forEach((k) => {
        const b = h('button.wp', { class: s.get('wallpaper') === k ? 'on' : '', onclick: () => s.set('wallpaper', k) });
        b.style.background = L.wallpaperCSS(k);
        if (k === 'auto') b.appendChild(h('span', { text: L.t('auto') }));
        grid.appendChild(b);
      });
      if (s.get('wallpaper') === 'custom') { const b = h('button.wp.on'); b.style.background = L.wallpaperCSS('custom'); b.style.backgroundSize = 'cover'; grid.appendChild(b); }
      const pick = h('button.btn', { text: L.t('wpPick'), onclick: async () => {
        const [f] = await L.pickLocalFiles('image/*', false); if (!f) return;
        await L.setCustomWallpaper(await L.compressImage(await L.readFile(f, 'dataURL'), 2560));
      } });
      main.appendChild(h('h3', { text: L.t('wallpaper') }));
      main.appendChild(card(grid, h('div', { style: { padding: '0 16px 16px' } }, pick)));
    },

    account(main, rerender) {
      const u = L.settings.get('user');
      main.appendChild(card(
        h('div.set-profile', null, h('div.avatar', { text: u.name.slice(0, 1).toUpperCase() }), h('div', null, h('div', { text: u.name, style: { fontSize: '18px' } }), h('div.label', { text: L.fmtDate(u.created, false) }))),
        row(L.t('userName'), u.name, h('button.btn', { text: L.t('changeName'), onclick: async () => {
          const v = await L.prompt(L.t('userName'), u.name); if (v && v.trim()) { L.settings.set('user', Object.assign({}, u, { name: v.trim().slice(0, 24) })); rerender(); }
        } }))
      ));
      const verify = async () => {
        if (!u.hash) return true;
        const cur = await L.prompt(L.t('curPw'), '', { type: 'password' }); if (cur == null) return false;
        if ((await L.hashPassword(cur, u.salt)) !== u.hash) { await L.alert(L.t('wrongPw')); return false; }
        return true;
      };
      const setNew = async () => {
        if (!(await verify())) return;
        const r = await L.modal((box, done) => {
          const p1 = h('input.field', { type: 'password', placeholder: L.t('newPw'), autofocus: true }), p2 = h('input.field', { type: 'password', placeholder: L.t('newPw2') });
          const err = h('div.form-error');
          const ok = () => { if (p1.value.length < 4) return (err.textContent = L.t('pwErrShort')); if (p1.value !== p2.value) return (err.textContent = L.t('pwErrMatch')); done(p1.value); };
          p2.onkeydown = (e) => e.key === 'Enter' && ok();
          box.append(h('h3', { text: u.hash ? L.t('changePw') : L.t('setPwBtn') }), h('div', { style: { display: 'flex', flexDirection: 'column', gap: '10px' } }, p1, p2, err),
            h('div.actions', null, h('button.btn', { text: L.t('cancel'), onclick: () => done(null) }), h('button.btn.primary', { text: L.t('save'), onclick: ok })));
        });
        if (!r) return;
        const salt = L.uid();
        L.settings.set('user', Object.assign({}, u, { salt, hash: await L.hashPassword(r, salt) }));
        L.toast(L.t('pwChanged')); rerender();
      };
      const remove = async () => {
        if (!(await verify())) return;
        L.settings.set('user', Object.assign({}, u, { hash: null })); L.toast(L.t('pwRemoved')); rerender();
      };
      main.appendChild(h('h3', { text: L.t('password') }));
      main.appendChild(card(
        row(L.t('password'), u.hash ? L.t('pwOn') : L.t('pwOff'), h('div', { style: { display: 'flex', gap: '8px' } },
          u.hash ? h('button.btn', { text: L.t('removePw'), onclick: remove }) : null,
          h('button.btn', { text: u.hash ? L.t('changePw') : L.t('setPwBtn'), onclick: setNew }))),
        row(L.t('lockNowBtn'), 'Ctrl + Alt + L', h('button.btn', { html: L.icons.lock + `<span>${L.esc(L.t('lockNow'))}</span>`, onclick: () => L.lock() }))
      ));
      main.appendChild(h('p.label', { text: L.t('pwNote'), style: { margin: '12px 4px' } }));
    },

    language(main) {
      const s = L.settings;
      main.appendChild(card(
        row(L.t('language'), L.t('langNote'), seg([['ja', '日本語'], ['en', 'English']], s.get('lang'), async (v) => {
          if (v === s.get('lang')) return;
          if (!(await L.wm.closeAll())) return;
          s.set('lang', v); L.softReload();
        })),
        row(L.t('h24'), null, sw(s.get('clock24'), (v) => s.set('clock24', v))),
        row(L.t('autosave'), L.t('autosaveNote'), sw(s.get('autosave'), (v) => s.set('autosave', v)))
      ));
    },

    browser(main) {
      const s = L.settings;
      main.appendChild(card(
        row(L.t('searchEngine'), L.t('searchNote'), seg([['google', 'Google'], ['duckduckgo', 'DuckDuckGo'], ['bing', 'Bing']], s.get('searchEngine'), (v) => s.set('searchEngine', v))),
        row(L.t('resetBm'), null, h('button.btn', { text: L.t('resetBm'), onclick: () => { s.set('bookmarks', null); L.emit('bookmarks'); L.toast(L.t('bmReset')); } }))
      ));
    },

    storage(main, rerender) {
      const used = h('span', { text: '…' });
      const files = Object.values(L.vfs.raw().nodes).filter((n) => n.type === 'file').length;
      const bar = h('div.meter', null, h('i'));
      main.appendChild(card(row(L.t('used'), null, used), h('div', { style: { padding: '0 16px 14px' } }, bar), row(L.t('files'), null, h('span', { text: files }))));
      const size = L.vfs.totalSize();
      if (navigator.storage && navigator.storage.estimate) navigator.storage.estimate().then((e) => {
        used.textContent = `${L.fmtSize(e.usage || size)} / ${L.fmtSize(e.quota || 0)}`;
        bar.firstChild.style.width = Math.max(1, Math.min(100, ((e.usage || size) / (e.quota || 1)) * 100)) + '%';
      }); else used.textContent = L.fmtSize(size);

      main.appendChild(h('h3', { text: L.t('backup') }));
      main.appendChild(card(
        row(L.t('exportBackup'), L.t('backupNote'), h('button.btn', { html: L.icons.download + `<span>${L.esc(L.t('exportBackup'))}</span>`, onclick: async () => {
          const st = Object.assign({}, L.settings.all()); const u = st.user ? Object.assign({}, st.user, { hash: null }) : null; st.user = u;
          const data = { lumenBackup: 1, created: Date.now(), settings: st, vfs: L.vfs.raw(), wallpaper: await L.db.get('wallpaper').catch(() => null) };
          const d = new Date(); const stamp = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;
          L.downloadBlob(new Blob([JSON.stringify(data)], { type: 'application/json' }), `lumen-backup-${stamp}.json`);
        } })),
        row(L.t('importBackup'), null, h('button.btn', { html: L.icons.upload + `<span>${L.esc(L.t('importBackup'))}</span>`, onclick: async () => {
          const [f] = await L.pickLocalFiles('.json,application/json', false); if (!f) return;
          let j; try { j = JSON.parse(await L.readFile(f)); if (!j.lumenBackup || !j.vfs) throw 0; } catch (e) { return L.alert(L.t('badBackup')); }
          if (!(await L.confirm(L.t('restoreTitle'), L.t('restoreBody'), L.t('restore')))) return;
          if (!(await L.wm.closeAll())) return;
          const cur = L.settings.get('user');
          const st = Object.assign({}, j.settings || {}, { user: cur });
          await L.vfs.replaceAll(j.vfs);
          if (j.wallpaper) await L.db.set('wallpaper', j.wallpaper);
          L.settings.set(st); L.toast(L.t('restored')); setTimeout(L.softReload, 600);
        } }))
      ));
      main.appendChild(h('h3', { text: L.t('resetAll') }));
      main.appendChild(card(row(L.t('resetAll'), L.t('resetNote'), h('button.btn.danger', { text: L.t('resetAll'), onclick: async () => {
        if (!(await L.confirm(L.t('resetTitle'), L.t('resetBody'), L.t('wipe'), true))) return;
        await L.wipeAll(); location.reload();
      } }))));
    },

    about(main) {
      const installBox = h('div');
      const drawInstall = () => {
        installBox.innerHTML = '';
        const standalone = matchMedia('(display-mode: standalone)').matches;
        installBox.appendChild(row(L.t('install'), standalone ? L.t('installed') : (L.installPrompt ? L.t('installNote') : L.t('installUnavailable')),
          !standalone && L.installPrompt ? h('button.btn.primary', { text: L.t('install'), onclick: async () => { L.installPrompt.prompt(); await L.installPrompt.userChoice; L.installPrompt = null; drawInstall(); } }) : h('span')));
      };
      drawInstall();
      const off = L.on('installable', drawInstall);
      const obs = new MutationObserver(() => { if (!installBox.isConnected) { off(); obs.disconnect(); } }); obs.observe(main, { childList: true });
      main.appendChild(card(
        h('div.set-about', null, h('div', { html: L.icons.logo, style: { width: '56px', height: '56px' } }), h('div.wordmark', { text: 'LUMEN OS', style: { fontSize: '17px', letterSpacing: '.4em' } }), h('p', { text: L.t('aboutBody') })),
        row(L.t('version'), null, h('span', { text: L.version })),
        installBox
      ));
      main.appendChild(h('h3', { text: L.t('shortcuts') }));
      main.appendChild(card(
        row(L.t('sc_lock'), null, h('kbd', { text: 'Ctrl + Alt + L' })),
        row(L.t('sc_save'), null, h('kbd', { text: 'Ctrl + S' })),
        row(L.t('sc_open'), null, h('kbd', { text: 'Ctrl + O' })),
        row(L.t('sc_pdf'), null, h('kbd', { text: 'Ctrl + P' }))
      ));
    }
  };
})();
