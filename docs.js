/* LUMEN OS — Docs (word processor) */
(function () {
  'use strict';
  const L = window.Lumen;
  const { h } = L;

  L.i18n.add({
    ja: {
      d_body: '本文', d_h1: '見出し 1', d_h2: '見出し 2', d_h3: '見出し 3', d_quote: '引用', d_sans: 'ゴシック', d_serif: '明朝',
      d_bold: '太字', d_italic: '斜体', d_underline: '下線', d_strike: '取り消し線', d_color: '文字の色', d_highlight: '蛍光ペン',
      d_left: '左揃え', d_center: '中央揃え', d_right: '右揃え', d_ul: '箇条書き', d_ol: '番号付きリスト', d_link: 'リンク', d_image: '画像', d_table: '表', d_hr: '区切り線',
      d_chars: '{n} 文字', d_linkUrl: 'リンク先のURL', d_imgSize: '画像のサイズ', d_none: 'なし', d_clearFmt: '書式をクリア', d_placeholder: 'ここに入力…', d_exportTxt: 'テキストとして書き出す',
      d_addRow: '行を追加', d_addCol: '列を追加', d_delRow: '行を削除', d_delCol: '列を削除', d_delTable: '表を削除'
    },
    en: {
      d_body: 'Body', d_h1: 'Heading 1', d_h2: 'Heading 2', d_h3: 'Heading 3', d_quote: 'Quote', d_sans: 'Sans', d_serif: 'Serif',
      d_bold: 'Bold', d_italic: 'Italic', d_underline: 'Underline', d_strike: 'Strikethrough', d_color: 'Text color', d_highlight: 'Highlight',
      d_left: 'Align left', d_center: 'Center', d_right: 'Align right', d_ul: 'Bulleted list', d_ol: 'Numbered list', d_link: 'Link', d_image: 'Image', d_table: 'Table', d_hr: 'Divider',
      d_chars: '{n} characters', d_linkUrl: 'Link URL', d_imgSize: 'Image size', d_none: 'None', d_clearFmt: 'Clear formatting', d_placeholder: 'Start typing…', d_exportTxt: 'Export as text',
      d_addRow: 'Add row', d_addCol: 'Add column', d_delRow: 'Delete row', d_delCol: 'Delete column', d_delTable: 'Delete table'
    }
  });

  const INK = ['#22211e', '#6b6760', '#9b4f3a', '#a27b3e', '#5d7a55', '#4f6a8a', '#6c5a86', '#b0846a', '#8a8a8a', '#3d5a6b', '#7a3e3e', '#ffffff'];
  const HIGHLIGHT = [null, '#f3e3b8', '#e8d3c4', '#d7e3cf', '#d3dde8', '#e2d8ea'];

  const DOC_CSS = `
    .doc-page{font-size:15px;line-height:1.85;color:#22211e;word-wrap:break-word}
    .doc-page.serif{font-family:var(--font-serif)}
    .doc-page h1{font-size:26px;font-weight:600;line-height:1.4;margin:.2em 0 .6em;letter-spacing:.01em}
    .doc-page h2{font-size:20px;font-weight:600;line-height:1.45;margin:1.4em 0 .5em}
    .doc-page h3{font-size:16.5px;font-weight:600;margin:1.2em 0 .4em}
    .doc-page p{margin:0 0 .7em}
    .doc-page blockquote{margin:1em 0;padding:.2em 0 .2em 1.1em;border-left:3px solid #c9a46a;color:#57554f}
    .doc-page ul,.doc-page ol{margin:0 0 .8em;padding-left:1.6em}
    .doc-page hr{border:0;height:1px;background:#d8d5cf;margin:1.6em 0}
    .doc-page a{color:#8a6430;text-underline-offset:3px}
    .doc-page img{max-width:100%;height:auto;border-radius:3px}
    .doc-page table{border-collapse:collapse;width:100%;margin:.6em 0 1em}
    .doc-page td,.doc-page th{border:1px solid #d2cec7;padding:6px 10px;vertical-align:top;min-width:40px}
  `;

  L.registerApp({
    id: 'docs', icon: 'docs', w: 940, h: 680, minW: 520, minH: 340,
    launch(win, args) {
      const page = h('div.doc-page', { contenteditable: 'true', spellcheck: 'false', 'data-ph': L.t('d_placeholder') });
      const scroll = h('div.doc-scroll', null, h('div.doc-paper', null, page));
      const statusL = h('span'), statusR = h('span');
      const ctl = new L.DocController(win, {
        kind: 'doc', ext: '.ldoc', appId: 'docs', openKinds: ['doc', 'text'],
        blank: () => ({ v: 1, html: '<p><br></p>', font: 'sans' }),
        get: () => ({ v: 1, html: page.innerHTML, font: fontSel.value }),
        set: (d) => { page.innerHTML = d.html || '<p><br></p>'; fontSel.value = d.font || 'sans'; applyFont(); count(); },
        fromText: (t) => ({ v: 1, font: 'sans', html: t.split(/\r?\n/).map((l) => `<p>${l ? L.esc(l) : '<br>'}</p>`).join('') }),
        exportPDF: () => L.printHTML(`<div class="doc-page ${fontSel.value === 'serif' ? 'serif' : ''}">${page.innerHTML}</div>`,
          `@page{size:A4;margin:22mm 20mm} :root{--font-serif:${getComputedStyle(document.documentElement).getPropertyValue('--font-serif')}} ${DOC_CSS}`, ctl.displayName),
        onStatus: (s) => (statusR.textContent = s)
      });

      const exec = (cmd, val = null) => { page.focus(); document.execCommand(cmd, false, val); sync(); changed(); };
      const blockSel = h('select.field', { style: { width: '118px' } },
        [['p', L.t('d_body')], ['h1', L.t('d_h1')], ['h2', L.t('d_h2')], ['h3', L.t('d_h3')], ['blockquote', L.t('d_quote')]].map(([v, t]) => h('option', { value: v, text: t })));
      blockSel.onchange = () => exec('formatBlock', blockSel.value);
      const fontSel = h('select.field', { style: { width: '96px' } }, h('option', { value: 'sans', text: L.t('d_sans') }), h('option', { value: 'serif', text: L.t('d_serif') }));
      const applyFont = () => page.classList.toggle('serif', fontSel.value === 'serif');
      fontSel.onchange = () => { applyFont(); changed(); };

      const B = {
        bold: L.tb('bold', L.t('d_bold') + ' (Ctrl+B)', () => exec('bold')),
        italic: L.tb('italic', L.t('d_italic') + ' (Ctrl+I)', () => exec('italic')),
        underline: L.tb('underline', L.t('d_underline') + ' (Ctrl+U)', () => exec('underline')),
        strikeThrough: L.tb('strike', L.t('d_strike'), () => exec('strikeThrough')),
        justifyLeft: L.tb('alignL', L.t('d_left'), () => exec('justifyLeft')),
        justifyCenter: L.tb('alignC', L.t('d_center'), () => exec('justifyCenter')),
        justifyRight: L.tb('alignR', L.t('d_right'), () => exec('justifyRight')),
        insertUnorderedList: L.tb('list', L.t('d_ul'), () => exec('insertUnorderedList')),
        insertOrderedList: L.tb('olist', L.t('d_ol'), () => exec('insertOrderedList'))
      };
      let savedRange = null;
      const saveSel = () => { const s = getSelection(); if (s.rangeCount && page.contains(s.anchorNode)) savedRange = s.getRangeAt(0).cloneRange(); };
      const restoreSel = () => { if (savedRange) { page.focus(); const s = getSelection(); s.removeAllRanges(); s.addRange(savedRange); } };
      const colorB = L.tb('color', L.t('d_color'), () => { saveSel(); L.swatchMenu(colorB, INK, (c) => { restoreSel(); exec('foreColor', c); }); });
      const hlB = L.tb('highlight', L.t('d_highlight'), () => { saveSel(); L.swatchMenu(hlB, HIGHLIGHT, (c) => { restoreSel(); exec('hiliteColor', c || 'transparent'); }); });
      const linkB = L.tb('link', L.t('d_link'), async () => {
        saveSel(); const u = await L.prompt(L.t('d_linkUrl'), 'https://'); if (!u) return;
        restoreSel(); const url = /^https?:|^mailto:/.test(u) ? u : 'https://' + u;
        if (getSelection().isCollapsed) exec('insertHTML', `<a href="${L.esc(url)}" target="_blank">${L.esc(u)}</a>`); else exec('createLink', url);
        page.querySelectorAll('a').forEach((a) => a.setAttribute('target', '_blank'));
      });
      const imgB = L.tb('image', L.t('d_image'), async () => {
        saveSel(); const [f] = await L.pickLocalFiles('image/*', false); if (!f) return;
        const url = await L.compressImage(await L.readFile(f, 'dataURL'), 1600);
        restoreSel(); exec('insertHTML', `<img src="${url}" style="width:100%">`);
      });
      const tableB = L.tb('table', L.t('d_table'), () => {
        const row = '<tr><td><br></td><td><br></td><td><br></td></tr>';
        exec('insertHTML', `<table><tbody>${row}${row}${row}</tbody></table><p><br></p>`);
      });
      const hrB = L.tb('hr', L.t('d_hr'), () => exec('insertHTML', '<hr><p><br></p>'));
      const fileBtn = h('button.menu-btn', { text: L.t('file') });
      fileBtn.onclick = () => ctl.fileMenu(fileBtn, [{ label: L.t('d_exportTxt'), action: () => L.downloadBlob(new Blob([page.innerText], { type: 'text/plain' }), ctl.displayName + '.txt') }]);

      const bar = h('div.appbar', null, fileBtn, h('div.sep-v'),
        L.tb('undo', L.t('undo') + ' (Ctrl+Z)', () => exec('undo')), L.tb('redo', L.t('redo') + ' (Ctrl+Y)', () => exec('redo')), h('div.sep-v'),
        blockSel, fontSel, h('div.sep-v'),
        B.bold, B.italic, B.underline, B.strikeThrough, colorB, hlB, h('div.sep-v'),
        B.justifyLeft, B.justifyCenter, B.justifyRight, h('div.sep-v'),
        B.insertUnorderedList, B.insertOrderedList, h('div.sep-v'),
        linkB, imgB, tableB, hrB);
      win.body.append(bar, scroll, h('div.statusbar', null, statusL, h('div.grow'), statusR));

      function sync() {
        if (!page.contains(getSelection().anchorNode)) return;
        for (const k in B) B[k].classList.toggle('on', document.queryCommandState(k));
        let blk = (document.queryCommandValue('formatBlock') || 'p').toLowerCase();
        if (!['p', 'h1', 'h2', 'h3', 'blockquote'].includes(blk)) blk = 'p';
        blockSel.value = blk;
      }
      const count = () => { statusL.textContent = L.t('d_chars', { n: (page.innerText || '').replace(/\s/g, '').length }); };
      const changed = () => { count(); ctl.markDirty(); };
      page.addEventListener('input', () => { if (!page.innerHTML || page.innerHTML === '<br>') page.innerHTML = '<p><br></p>'; changed(); });
      win.listen(document, 'selectionchange', () => win.isActive() && sync());
      page.addEventListener('paste', (e) => {
        const items = Array.from(e.clipboardData.items || []);
        const img = items.find((i) => i.type.startsWith('image/'));
        e.preventDefault();
        if (img) { const f = img.getAsFile(); L.readFile(f, 'dataURL').then((u) => L.compressImage(u, 1600)).then((u) => exec('insertHTML', `<img src="${u}" style="width:100%">`)); return; }
        const text = e.clipboardData.getData('text/plain');
        document.execCommand('insertText', false, text);
      });
      page.addEventListener('keydown', (e) => {
        if (e.key === 'Tab') { e.preventDefault(); exec(e.shiftKey ? 'outdent' : 'indent'); }
      });
      page.addEventListener('click', (e) => {
        const a = e.target.closest('a'); if (a && (e.ctrlKey || e.metaKey)) { window.open(a.href, '_blank', 'noopener'); }
        const img = e.target.closest('img');
        if (img) {
          L.menu(e.clientX, e.clientY, [
            ...[['25%', 25], ['50%', 50], ['75%', 75], ['100%', 100]].map(([t, v]) => ({ label: L.t('d_imgSize') + ' ' + t, action: () => { img.style.width = v + '%'; changed(); } })),
            '-', { label: L.t('delete'), icon: 'trash', danger: true, action: () => { img.remove(); changed(); } }]);
        }
      });
      page.addEventListener('contextmenu', (e) => {
        const td = e.target.closest('td'); if (!td) return;
        e.preventDefault();
        const tr = td.parentNode, table = td.closest('table'), ci = Array.from(tr.children).indexOf(td);
        L.menu(e.clientX, e.clientY, [
          { label: L.t('d_addRow'), action: () => { const n = tr.cloneNode(true); n.querySelectorAll('td').forEach((c) => (c.innerHTML = '<br>')); tr.after(n); changed(); } },
          { label: L.t('d_addCol'), action: () => { table.querySelectorAll('tr').forEach((r) => { const c = document.createElement('td'); c.innerHTML = '<br>'; r.children[ci].after(c); }); changed(); } },
          '-',
          { label: L.t('d_delRow'), action: () => { tr.remove(); if (!table.querySelector('tr')) table.remove(); changed(); } },
          { label: L.t('d_delCol'), action: () => { table.querySelectorAll('tr').forEach((r) => r.children[ci] && r.children[ci].remove()); if (!table.querySelector('td')) table.remove(); changed(); } },
          { label: L.t('d_delTable'), danger: true, action: () => { table.remove(); changed(); } }]);
      });

      ctl.start(args);
      if (args.newIn) ctl.newIn = args.newIn;
      setTimeout(() => { page.focus(); const r = document.createRange(); r.selectNodeContents(page); r.collapse(false); const s = getSelection(); s.removeAllRanges(); s.addRange(r); }, 80);
    }
  });

  /* inject the page typography once */
  document.head.appendChild(h('style', { text: DOC_CSS }));

  /* ---------- sample: welcome document on the desktop ---------- */
  L.samples.docs = () => {
    const ja = L.settings.get('lang') === 'ja';
    const name = (L.settings.get('user') || {}).name || '';
    const html = ja ? `
<h1>LUMEN OS へようこそ</h1>
<p>${L.esc(name)}さん、はじめまして。LUMEN OS は、ブラウザの中で動く静かな作業場所です。</p>
<h2>はじめに</h2>
<ul><li><b>スタート</b>:左下のロゴから、アプリと最近のファイルを開けます。検索もできます。</li><li><b>ウィンドウ</b>:タイトルバーをドラッグして移動。画面の左右の端に寄せると半分に、上端に寄せると最大化します。</li><li><b>外観</b>:タスクバー右側の月/太陽のボタンで、ライトとダークを切り替えます。</li></ul>
<h2>アプリ</h2>
<table><tbody><tr><td><b>ファイル</b></td><td>フォルダの整理、ファイルの読み込みと書き出し</td></tr><tr><td><b>ブラウザー</b></td><td>タブ付きのWebブラウザー</td></tr><tr><td><b>文書</b></td><td>この文章を書いているアプリ。PDFに書き出せます</td></tr><tr><td><b>プレゼン</b></td><td>スライドの作成と発表</td></tr><tr><td><b>表計算</b></td><td>数式つきの表。SUM や AVERAGE などが使えます</td></tr><tr><td><b>設定</b></td><td>壁紙、パスワード、言語、バックアップ</td></tr></tbody></table>
<h2>大切なこと</h2>
<blockquote>ファイルと設定は、この端末のブラウザの中に保存されます。ブラウザのデータを消すと失われるので、ときどき<b>設定 → ストレージ → バックアップを書き出す</b>で保存してください。</blockquote>
<p>このファイルは自由に編集・削除して構いません。</p>` : `
<h1>Welcome to LUMEN OS</h1>
<p>Hello${name ? ', ' + L.esc(name) : ''}. LUMEN OS is a quiet workspace that lives in your browser.</p>
<h2>Getting started</h2>
<ul><li><b>Start</b>: the logo at bottom left opens your apps and recent files. You can search too.</li><li><b>Windows</b>: drag the title bar to move. Push a window to the left or right edge to snap it to half the screen, or to the top to maximize.</li><li><b>Appearance</b>: the moon/sun button in the taskbar switches between light and dark.</li></ul>
<h2>Apps</h2>
<table><tbody><tr><td><b>Files</b></td><td>Organize folders, import and export files</td></tr><tr><td><b>Browser</b></td><td>A tabbed web browser</td></tr><tr><td><b>Docs</b></td><td>The app you are reading this in. Exports to PDF</td></tr><tr><td><b>Slides</b></td><td>Build and present slide decks</td></tr><tr><td><b>Sheets</b></td><td>Spreadsheets with formulas such as SUM and AVERAGE</td></tr><tr><td><b>Settings</b></td><td>Wallpaper, password, language, backups</td></tr></tbody></table>
<h2>Good to know</h2>
<blockquote>Files and settings are stored inside this browser on this device. Clearing browser data erases them, so export a backup now and then from <b>Settings → Storage → Export backup</b>.</blockquote>
<p>Feel free to edit or delete this file.</p>`;
    L.vfs.createFile('desktop', (ja ? 'LUMEN OSへようこそ' : 'Welcome to LUMEN OS') + '.ldoc', 'doc', { v: 1, font: 'sans', html: html.trim() });
  };
})();
