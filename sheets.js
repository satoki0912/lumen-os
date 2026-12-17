/* LUMEN OS — Sheets (spreadsheet with formulas) */
(function () {
  'use strict';
  const L = window.Lumen;
  const { h } = L;

  L.i18n.add({
    ja: {
      x_sheet: 'シート', x_addSheet: 'シートを追加', x_renameSheet: 'シート名を変更', x_delSheet: 'シートを削除', x_delSheetQ: 'このシートを削除しますか?',
      x_fmtGeneral: '標準', x_fmtNum: '数値 (1,234.56)', x_fmtInt: '整数 (1,235)', x_fmtPct: 'パーセント (12%)', x_fmtYen: '通貨 (¥1,235)', x_fmtUsd: '通貨 ($1,234.56)',
      x_sortAsc: '昇順で並べ替え', x_sortDesc: '降順で並べ替え', x_clear: 'クリア', x_insRow: '行を挿入', x_delRow: '行を削除', x_insCol: '列を挿入', x_delCol: '列を削除',
      x_sum: '合計', x_avg: '平均', x_count: 'データの個数', x_exportCsv: 'CSVとして書き出す', x_autosum: '合計 (SUM)', x_fill: '塗りつぶし', x_numFmt: '表示形式', x_functions: '使える関数'
    },
    en: {
      x_sheet: 'Sheet', x_addSheet: 'Add sheet', x_renameSheet: 'Rename sheet', x_delSheet: 'Delete sheet', x_delSheetQ: 'Delete this sheet?',
      x_fmtGeneral: 'General', x_fmtNum: 'Number (1,234.56)', x_fmtInt: 'Integer (1,235)', x_fmtPct: 'Percent (12%)', x_fmtYen: 'Currency (¥1,235)', x_fmtUsd: 'Currency ($1,234.56)',
      x_sortAsc: 'Sort ascending', x_sortDesc: 'Sort descending', x_clear: 'Clear', x_insRow: 'Insert row', x_delRow: 'Delete row', x_insCol: 'Insert column', x_delCol: 'Delete column',
      x_sum: 'Sum', x_avg: 'Average', x_count: 'Count', x_exportCsv: 'Export as CSV', x_autosum: 'Sum (SUM)', x_fill: 'Fill', x_numFmt: 'Number format', x_functions: 'Functions'
    }
  });

  const ROWS = 200, COLS = 26;
  const colName = (c) => String.fromCharCode(65 + c);
  const key = (r, c) => colName(c) + (r + 1);
  const parseRef = (s) => { const m = /^\$?([A-Z])\$?(\d+)$/.exec(s.toUpperCase()); return m ? { c: m[1].charCodeAt(0) - 65, r: +m[2] - 1 } : null; };

  /* ================= formula engine ================= */
  class FErr { constructor(code) { this.code = code; } toString() { return this.code; } }
  const E = { NAME: '#NAME?', DIV: '#DIV/0!', VALUE: '#VALUE!', REF: '#REF!', CYCLE: '#CYCLE!', NA: '#N/A', ERR: '#ERROR!' };

  function tokenize(src) {
    const t = []; let i = 0;
    while (i < src.length) {
      const ch = src[i];
      if (/\s/.test(ch)) { i++; continue; }
      if (ch === '"') { let j = i + 1, s = ''; while (j < src.length && src[j] !== '"') s += src[j++]; t.push({ t: 'str', v: s }); i = j + 1; continue; }
      const num = /^\d+(\.\d+)?([eE][+-]?\d+)?|^\.\d+/.exec(src.slice(i));
      if (num) { t.push({ t: 'num', v: parseFloat(num[0]) }); i += num[0].length; continue; }
      const ref = /^\$?[A-Za-z]\$?\d+(:\$?[A-Za-z]\$?\d+)?/.exec(src.slice(i));
      const ident = /^[A-Za-z_][A-Za-z0-9_.]*/.exec(src.slice(i));
      if (ref && !(ident && ident[0].length > ref[0].length && src[i + ident[0].length] === '(')) { t.push({ t: 'ref', v: ref[0].toUpperCase() }); i += ref[0].length; continue; }
      if (ident) { const v = ident[0].toUpperCase(); t.push(v === 'TRUE' || v === 'FALSE' ? { t: 'bool', v: v === 'TRUE' } : { t: 'id', v }); i += ident[0].length; continue; }
      const op2 = src.slice(i, i + 2);
      if (['<=', '>=', '<>'].includes(op2)) { t.push({ t: 'op', v: op2 }); i += 2; continue; }
      if ('+-*/^&=<>(),%:;'.includes(ch)) { t.push({ t: 'op', v: ch === ';' ? ',' : ch }); i++; continue; }
      throw new FErr(E.ERR);
    }
    return t;
  }
  function parse(src) {
    const toks = tokenize(src); let p = 0;
    const peek = () => toks[p], eat = (v) => { const t = toks[p]; if (!t || (v && t.v !== v)) throw new FErr(E.ERR); p++; return t; };
    const isOp = (v) => toks[p] && toks[p].t === 'op' && toks[p].v === v;
    function cmp() { let a = cat(); while (toks[p] && toks[p].t === 'op' && ['=', '<>', '<', '>', '<=', '>='].includes(toks[p].v)) { const o = eat().v; a = { k: 'bin', o, a, b: cat() }; } return a; }
    function cat() { let a = add(); while (isOp('&')) { eat(); a = { k: 'bin', o: '&', a, b: add() }; } return a; }
    function add() { let a = mul(); while (isOp('+') || isOp('-')) { const o = eat().v; a = { k: 'bin', o, a, b: mul() }; } return a; }
    function mul() { let a = pow(); while (isOp('*') || isOp('/')) { const o = eat().v; a = { k: 'bin', o, a, b: pow() }; } return a; }
    function pow() { let a = unary(); while (isOp('^')) { eat(); a = { k: 'bin', o: '^', a, b: unary() }; } return a; }
    function unary() { if (isOp('-')) { eat(); return { k: 'neg', a: unary() }; } if (isOp('+')) { eat(); return unary(); } return post(); }
    function post() { let a = prim(); while (isOp('%')) { eat(); a = { k: 'pct', a }; } return a; }
    function prim() {
      const t = peek(); if (!t) throw new FErr(E.ERR);
      if (t.t === 'num' || t.t === 'str' || t.t === 'bool') { p++; return { k: 'lit', v: t.v }; }
      if (t.t === 'ref') { p++; return t.v.includes(':') ? { k: 'range', v: t.v } : { k: 'ref', v: t.v }; }
      if (t.t === 'id') {
        p++; if (!isOp('(')) throw new FErr(E.NAME); eat('(');
        const args = []; if (!isOp(')')) { args.push(cmp()); while (isOp(',')) { eat(); args.push(cmp()); } }
        eat(')'); return { k: 'fn', n: t.v, args };
      }
      if (isOp('(')) { eat(); const e = cmp(); eat(')'); return e; }
      throw new FErr(E.ERR);
    }
    const ast = cmp(); if (p < toks.length) throw new FErr(E.ERR); return ast;
  }
  const num = (v) => {
    if (v instanceof FErr) throw v;
    if (typeof v === 'number') return v; if (typeof v === 'boolean') return v ? 1 : 0; if (v === '' || v == null) return 0;
    const n = Number(String(v).replace(/,/g, '')); if (isNaN(n)) throw new FErr(E.VALUE); return n;
  };
  const str = (v) => { if (v instanceof FErr) throw v; if (v == null) return ''; if (typeof v === 'boolean') return v ? 'TRUE' : 'FALSE'; return String(v); };
  const truthy = (v) => (typeof v === 'string' ? (v.toUpperCase() === 'TRUE' ? true : v.toUpperCase() === 'FALSE' ? false : num(v) !== 0) : !!num(v));
  const flat = (args) => args.flat(Infinity);
  const nums = (args) => flat(args).filter((v) => { if (v instanceof FErr) throw v; return typeof v === 'number'; });
  function criteria(c) {
    const s = String(c); const m = /^(<=|>=|<>|=|<|>)?(.*)$/.exec(s); const op = m[1] || '='; const raw = m[2]; const n = Number(raw);
    return (v) => {
      const isNum = raw !== '' && !isNaN(n) && typeof v === 'number';
      const a = isNum ? v : String(v ?? '').toLowerCase(), b = isNum ? n : raw.toLowerCase();
      switch (op) { case '=': return a === b; case '<>': return a !== b; case '<': return a < b; case '>': return a > b; case '<=': return a <= b; case '>=': return a >= b; }
    };
  }
  const FN = {
    SUM: (a) => nums(a).reduce((x, y) => x + y, 0),
    AVERAGE: (a) => { const n = nums(a); if (!n.length) throw new FErr(E.DIV); return n.reduce((x, y) => x + y, 0) / n.length; },
    MIN: (a) => { const n = nums(a); return n.length ? Math.min(...n) : 0; },
    MAX: (a) => { const n = nums(a); return n.length ? Math.max(...n) : 0; },
    COUNT: (a) => nums(a).length,
    COUNTA: (a) => flat(a).filter((v) => v !== '' && v != null).length,
    COUNTBLANK: (a) => flat(a).filter((v) => v === '' || v == null).length,
    ROUND: ([v, d]) => { const p = Math.pow(10, d === undefined ? 0 : num(d)); return Math.round(num(v) * p) / p; },
    ROUNDUP: ([v, d]) => { const p = Math.pow(10, d === undefined ? 0 : num(d)); const x = num(v); return Math.sign(x) * Math.ceil(Math.abs(x) * p) / p; },
    ROUNDDOWN: ([v, d]) => { const p = Math.pow(10, d === undefined ? 0 : num(d)); const x = num(v); return Math.sign(x) * Math.floor(Math.abs(x) * p) / p; },
    INT: ([v]) => Math.floor(num(v)), ABS: ([v]) => Math.abs(num(v)),
    SQRT: ([v]) => { const x = num(v); if (x < 0) throw new FErr(E.VALUE); return Math.sqrt(x); },
    POWER: ([a, b]) => Math.pow(num(a), num(b)),
    MOD: ([a, b]) => { const d = num(b); if (!d) throw new FErr(E.DIV); const x = num(a); return x - d * Math.floor(x / d); },
    PRODUCT: (a) => nums(a).reduce((x, y) => x * y, 1),
    IF: ([c, a, b]) => (truthy(c) ? (a === undefined ? true : a) : (b === undefined ? false : b)),
    IFERROR: () => 0, // handled specially
    AND: (a) => flat(a).every(truthy), OR: (a) => flat(a).some(truthy), NOT: ([v]) => !truthy(v),
    CONCAT: (a) => flat(a).map(str).join(''), CONCATENATE: (a) => flat(a).map(str).join(''),
    LEN: ([v]) => str(v).length, UPPER: ([v]) => str(v).toUpperCase(), LOWER: ([v]) => str(v).toLowerCase(), TRIM: ([v]) => str(v).trim(),
    LEFT: ([v, n]) => str(v).slice(0, n === undefined ? 1 : num(n)), RIGHT: ([v, n]) => { const s = str(v); const k = n === undefined ? 1 : num(n); return k ? s.slice(-k) : ''; },
    MID: ([v, s, n]) => str(v).substr(num(s) - 1, num(n)),
    SUMIF: ([r, c, s]) => { const f = criteria(c); const rr = flat([r]), ss = s ? flat([s]) : rr; return rr.reduce((acc, v, i) => acc + (f(v) && typeof ss[i] === 'number' ? ss[i] : 0), 0); },
    COUNTIF: ([r, c]) => { const f = criteria(c); return flat([r]).filter(f).length; },
    AVERAGEIF: ([r, c, s]) => { const f = criteria(c); const rr = flat([r]), ss = s ? flat([s]) : rr; const v = rr.map((x, i) => (f(x) && typeof ss[i] === 'number' ? ss[i] : null)).filter((x) => x !== null); if (!v.length) throw new FErr(E.DIV); return v.reduce((a, b) => a + b, 0) / v.length; },
    TODAY: () => { const d = new Date(); return `${d.getFullYear()}/${d.getMonth() + 1}/${d.getDate()}`; },
    NOW: () => new Date().toLocaleString(),
    PI: () => Math.PI, RAND: () => Math.random()
  };
  L.sheetFunctions = Object.keys(FN).filter((k) => k !== 'IFERROR').concat('IFERROR').sort();

  function evaluate(ast, get, getRange) {
    const ev = (n) => {
      switch (n.k) {
        case 'lit': return n.v;
        case 'ref': return get(n.v);
        case 'range': return getRange(n.v);
        case 'neg': return -num(ev(n.a));
        case 'pct': return num(ev(n.a)) / 100;
        case 'bin': {
          const a = ev(n.a), b = ev(n.b);
          if (a instanceof FErr) throw a; if (b instanceof FErr) throw b;
          switch (n.o) {
            case '+': return num(a) + num(b); case '-': return num(a) - num(b); case '*': return num(a) * num(b);
            case '/': { const d = num(b); if (d === 0) throw new FErr(E.DIV); return num(a) / d; }
            case '^': return Math.pow(num(a), num(b)); case '&': return str(a) + str(b);
            default: {
              const bothNum = typeof a === 'number' && typeof b === 'number';
              const x = bothNum ? a : str(a).toLowerCase(), y = bothNum ? b : str(b).toLowerCase();
              return { '=': x === y, '<>': x !== y, '<': x < y, '>': x > y, '<=': x <= y, '>=': x >= y }[n.o];
            }
          }
        }
        case 'fn': {
          if (n.n === 'IFERROR') { try { const v = ev(n.args[0]); if (v instanceof FErr) throw v; return v; } catch (e) { if (e instanceof FErr) return n.args[1] ? ev(n.args[1]) : ''; throw e; } }
          const f = FN[n.n]; if (!f) throw new FErr(E.NAME);
          if (n.n === 'IF') { const c = ev(n.args[0]); return truthy(c) ? (n.args[1] ? ev(n.args[1]) : true) : (n.args[2] ? ev(n.args[2]) : false); }
          return f(n.args.map(ev));
        }
      }
    };
    return ev(ast);
  }
  /* shift relative references in a formula by dr rows / dc cols */
  function shiftFormula(f, dr, dc) {
    if (!f || f[0] !== '=') return f;
    return f.replace(/("[^"]*")|(\$?)([A-Z])(\$?)(\d+)(?![\w(])/gi, (m, s, d1, c, d2, r) => {
      if (s) return s;
      const nc = d1 ? c.toUpperCase().charCodeAt(0) - 65 : c.toUpperCase().charCodeAt(0) - 65 + dc;
      const nr = d2 ? +r : +r + dr;
      if (nc < 0 || nc >= COLS || nr < 1) return '#REF!';
      return d1 + String.fromCharCode(65 + nc) + d2 + nr;
    });
  }

  /* CSV import used by Files */
  L.csvToSheet = (text) => {
    const rows = []; let row = [], cell = '', q = false;
    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      if (q) { if (ch === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += ch; }
      else if (ch === '"') q = true; else if (ch === ',') { row.push(cell); cell = ''; }
      else if (ch === '\n' || ch === '\r') { if (ch === '\r' && text[i + 1] === '\n') i++; row.push(cell); rows.push(row); row = []; cell = ''; }
      else cell += ch;
    }
    if (cell !== '' || row.length) { row.push(cell); rows.push(row); }
    const cells = {};
    rows.slice(0, ROWS).forEach((r, ri) => r.slice(0, COLS).forEach((v, ci) => { if (v !== '') cells[key(ri, ci)] = { v }; }));
    return { v: 1, sheets: [{ name: 'Sheet1', cells, colW: {} }], active: 0 };
  };

  const blank = () => ({ v: 1, sheets: [{ name: L.t('x_sheet') + '1', cells: {}, colW: {} }], active: 0 });

  /* number formats */
  function formatValue(v, fmt) {
    if (v instanceof FErr) return v.code;
    if (typeof v === 'boolean') return v ? 'TRUE' : 'FALSE';
    if (typeof v !== 'number') return v == null ? '' : String(v);
    const loc = L.settings.get('lang') === 'ja' ? 'ja-JP' : 'en-US';
    switch (fmt) {
      case 'num': return v.toLocaleString(loc, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
      case 'int': return Math.round(v).toLocaleString(loc);
      case 'pct': return (v * 100).toLocaleString(loc, { maximumFractionDigits: 1 }) + '%';
      case 'yen': return '¥' + Math.round(v).toLocaleString('ja-JP');
      case 'usd': return (v < 0 ? '-$' : '$') + Math.abs(v).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
      default: return Number.isInteger(v) ? String(v) : String(+v.toPrecision(12));
    }
  }

  L.registerApp({
    id: 'sheets', icon: 'sheets', w: 1040, h: 640, minW: 560, minH: 340,
    launch(win, args) {
      let book = blank();
      let sel = { r: 0, c: 0 }, anchor = { r: 0, c: 0 }, edit = null; // edit = { r, c, input, typed }
      const undoS = [], redoS = [];
      let cache = new Map();
      const sh = () => book.sheets[book.active];
      const cells = () => sh().cells;

      const ctl = new L.DocController(win, {
        kind: 'sheet', ext: '.lsheet', appId: 'sheets',
        blank, get: () => JSON.parse(JSON.stringify(book)),
        set: (d) => { book = d && d.sheets ? JSON.parse(JSON.stringify(d)) : blank(); book.active = Math.min(book.active || 0, book.sheets.length - 1); undoS.length = redoS.length = 0; sel = { r: 0, c: 0 }; anchor = { r: 0, c: 0 }; buildGrid(); },
        exportPDF: () => exportPDF(),
        onStatus: (s) => (statusR.textContent = s)
      });

      /* ----- evaluation ----- */
      function rawOf(k) { const c = cells()[k]; return c ? c.v : ''; }
      function valueOf(k, stack = new Set()) {
        if (cache.has(k)) return cache.get(k);
        const raw = rawOf(k); let out;
        if (raw === '' || raw == null) out = '';
        else if (typeof raw === 'string' && raw[0] === '=') {
          if (stack.has(k)) return new FErr(E.CYCLE);
          stack.add(k);
          try {
            const ast = parse(raw.slice(1));
            out = evaluate(ast,
              (ref) => { const p = parseRef(ref); if (!p || p.r >= ROWS || p.c >= COLS) throw new FErr(E.REF); const v = valueOf(key(p.r, p.c), stack); if (v instanceof FErr) throw v; return v; },
              (rng) => {
                const [a, b] = rng.split(':').map(parseRef); if (!a || !b) throw new FErr(E.REF);
                const out = [];
                for (let r = Math.min(a.r, b.r); r <= Math.min(ROWS - 1, Math.max(a.r, b.r)); r++) for (let c = Math.min(a.c, b.c); c <= Math.max(a.c, b.c); c++) { const v = valueOf(key(r, c), stack); if (v instanceof FErr) throw v; out.push(v); }
                return out;
              });
            if (Array.isArray(out)) out = out[0] ?? '';
            if (typeof out === 'number' && !isFinite(out)) out = new FErr(E.DIV);
          } catch (e) { out = e instanceof FErr ? e : new FErr(E.ERR); }
          stack.delete(k);
        } else {
          const s = String(raw).trim(); const n = Number(s.replace(/,/g, ''));
          out = s !== '' && !isNaN(n) && /^[-+]?[\d,]*\.?\d+([eE][-+]?\d+)?$/.test(s) ? n : /^-?\d+(\.\d+)?%$/.test(s) ? parseFloat(s) / 100 : raw;
        }
        cache.set(k, out); return out;
      }

      /* ----- DOM ----- */
      const fileBtn = h('button.menu-btn', { text: L.t('file') });
      fileBtn.onclick = () => ctl.fileMenu(fileBtn, [{ label: L.t('x_exportCsv'), action: exportCSV }]);
      const undoB = L.tb('undo', L.t('undo') + ' (Ctrl+Z)', () => undo()), redoB = L.tb('redo', L.t('redo') + ' (Ctrl+Y)', () => redo());
      const fb = { b: L.tb('bold', L.t('d_bold') + ' (Ctrl+B)', () => toggleFmt('b')), i: L.tb('italic', L.t('d_italic') + ' (Ctrl+I)', () => toggleFmt('i')) };
      const colorB = L.tb('color', L.t('d_color'), () => L.swatchMenu(colorB, [null, '#22211e', '#6b6760', '#9b4f3a', '#a27b3e', '#5d7a55', '#4f6a8a', '#6c5a86', '#b0846a', '#8a8a8a', '#c9a46a', '#3d5a6b'], (c) => setFmt({ color: c })));
      const fillB = L.tb('fill', L.t('x_fill'), () => L.swatchMenu(fillB, [null, '#f3e3b8', '#e8d3c4', '#d7e3cf', '#d3dde8', '#e2d8ea', '#ebe8e2', '#d9d4ca', '#c9a46a', '#a2654b', '#627660', '#556580'], (c) => setFmt({ bg: c })));
      const al = { left: L.tb('alignL', L.t('d_left'), () => setFmt({ al: 'left' })), center: L.tb('alignC', L.t('d_center'), () => setFmt({ al: 'center' })), right: L.tb('alignR', L.t('d_right'), () => setFmt({ al: 'right' })) };
      const fmtSel = h('select.field', { style: { width: '150px' }, 'data-tip': L.t('x_numFmt') },
        [['', 'x_fmtGeneral'], ['num', 'x_fmtNum'], ['int', 'x_fmtInt'], ['pct', 'x_fmtPct'], ['yen', 'x_fmtYen'], ['usd', 'x_fmtUsd']].map(([v, t]) => h('option', { value: v, text: L.t(t) })));
      fmtSel.onchange = () => { setFmt({ fmt: fmtSel.value || null }); grid.focus(); };
      const sumB = h('button.menu-btn', { html: '<b style="font-size:15px">Σ</b>', 'data-tip': L.t('x_autosum'), onclick: autoSum });
      const sortB = L.tb('sort', L.t('x_sortAsc'), () => L.menu(0, 0, [{ label: L.t('x_sortAsc'), action: () => sortSel(1) }, { label: L.t('x_sortDesc'), action: () => sortSel(-1) }], { anchor: sortB }));
      const fnB = h('button.menu-btn', { text: 'fx', style: { fontStyle: 'italic', fontFamily: 'Georgia, serif' }, 'data-tip': L.t('x_functions') });
      fnB.onclick = () => L.menu(0, 0, ['SUM', 'AVERAGE', 'MIN', 'MAX', 'COUNT', 'IF', 'ROUND', 'SUMIF', 'COUNTIF', 'CONCAT'].map((f) => ({ label: f, action: () => insertFn(f) })), { anchor: fnB });
      const bar = h('div.appbar', null, fileBtn, h('div.sep-v'), undoB, redoB, h('div.sep-v'), fb.b, fb.i, colorB, fillB, h('div.sep-v'), al.left, al.center, al.right, h('div.sep-v'), fmtSel, h('div.sep-v'), sumB, fnB, sortB);
      const nameBox = h('div.xs-name');
      const fx = h('input.xs-fx', { spellcheck: 'false' });
      const fxRow = h('div.xs-fxrow', null, nameBox, h('span.xs-fxlabel', { text: 'fx' }), fx);
      const grid = h('div.xs-grid', { tabindex: 0 });
      const selBox = h('div.xs-selbox'), cursorBox = h('div.xs-cursor');
      const scroller = h('div.xs-scroll', null, grid);
      const tabs = h('div.xs-tabs');
      const statusL = h('span'), statusR = h('span');
      win.body.append(bar, fxRow, scroller, h('div.xs-foot', null, tabs, h('div.grow'), statusL, h('span.sep'), statusR));

      let tds = []; let colHeads = []; let rowHeads = []; let table;
      const colW = (c) => sh().colW[c] || 96;
      function buildGrid() {
        cache.clear();
        grid.innerHTML = '';
        table = h('table.xs-table');
        const cg = h('colgroup', null, h('col', { style: { width: '46px' } }), Array.from({ length: COLS }, (_, c) => h('col', { style: { width: colW(c) + 'px' } })));
        table.appendChild(cg);
        const thead = h('tr'); thead.appendChild(h('th.xs-corner', { onclick: () => { anchor = { r: 0, c: 0 }; sel = { r: ROWS - 1, c: COLS - 1 }; drawSel(); } }));
        colHeads = [];
        for (let c = 0; c < COLS; c++) {
          const th = h('th.xs-ch', { 'data-c': c }, colName(c), h('div.xs-rs', { 'data-c': c }));
          colHeads.push(th); thead.appendChild(th);
        }
        table.appendChild(h('thead', null, thead));
        const tb = h('tbody'); tds = []; rowHeads = [];
        for (let r = 0; r < ROWS; r++) {
          const tr = h('tr'); const rh = h('th.xs-rh', { 'data-r': r, text: r + 1 }); rowHeads.push(rh); tr.appendChild(rh);
          const row = [];
          for (let c = 0; c < COLS; c++) { const td = h('td', { 'data-r': r, 'data-c': c }); row.push(td); tr.appendChild(td); }
          tds.push(row); tb.appendChild(tr);
        }
        table.appendChild(tb);
        grid.append(table, selBox, cursorBox);
        renderAll(); drawTabs(); drawSel();
      }
      let filled = new Set();
      function renderAll() {
        cache.clear();
        const now = new Set(Object.keys(cells()));
        filled.forEach((k) => { if (!now.has(k)) paintCell(k); });
        now.forEach((k) => paintCell(k));
        filled = now;
        syncUndo();
      }
      function paintCell(k) {
        const p = parseRef(k); if (!p || p.r >= ROWS) return;
        const td = tds[p.r][p.c]; const c = cells()[k];
        if (!c) { td.textContent = ''; td.removeAttribute('style'); td.className = ''; return; }
        const v = valueOf(k);
        td.textContent = formatValue(v, c.fmt);
        const isNum = typeof v === 'number';
        td.className = (v instanceof FErr ? 'err ' : '') + (isNum ? 'num' : '');
        td.style.fontWeight = c.b ? '600' : ''; td.style.fontStyle = c.i ? 'italic' : '';
        td.style.color = c.color || ''; td.style.background = c.bg || '';
        td.style.textAlign = c.al || (isNum ? 'right' : typeof v === 'boolean' || v instanceof FErr ? 'center' : 'left');
      }

      /* ----- selection ----- */
      const rect = () => ({ r1: Math.min(anchor.r, sel.r), r2: Math.max(anchor.r, sel.r), c1: Math.min(anchor.c, sel.c), c2: Math.max(anchor.c, sel.c) });
      function drawSel() {
        const R = rect();
        const a = tds[R.r1][R.c1], b = tds[R.r2][R.c2];
        Object.assign(selBox.style, { left: a.offsetLeft + 'px', top: a.offsetTop + 'px', width: b.offsetLeft + b.offsetWidth - a.offsetLeft + 'px', height: b.offsetTop + b.offsetHeight - a.offsetTop + 'px' });
        const cur = tds[sel.r][sel.c];
        Object.assign(cursorBox.style, { left: cur.offsetLeft + 'px', top: cur.offsetTop + 'px', width: cur.offsetWidth + 'px', height: cur.offsetHeight + 'px' });
        selBox.style.display = R.r1 === R.r2 && R.c1 === R.c2 ? 'none' : '';
        colHeads.forEach((th, c) => th.classList.toggle('on', c >= R.c1 && c <= R.c2));
        rowHeads.forEach((th, r) => th.classList.toggle('on', r >= R.r1 && r <= R.r2));
        const k = key(sel.r, sel.c);
        nameBox.textContent = R.r1 === R.r2 && R.c1 === R.c2 ? k : `${key(R.r1, R.c1)}:${key(R.r2, R.c2)}`;
        if (!edit) fx.value = rawOf(k);
        const c = cells()[k] || {};
        fb.b.classList.toggle('on', !!c.b); fb.i.classList.toggle('on', !!c.i);
        for (const a2 in al) al[a2].classList.toggle('on', c.al === a2);
        fmtSel.value = c.fmt || '';
        // status: sum / avg / count of selection
        let sum = 0, cnt = 0, n = 0;
        if ((R.r2 - R.r1 + 1) * (R.c2 - R.c1 + 1) > 1) {
          for (const kk of Object.keys(cells())) { const p = parseRef(kk); if (p.r >= R.r1 && p.r <= R.r2 && p.c >= R.c1 && p.c <= R.c2) { const v = valueOf(kk); if (v !== '') cnt++; if (typeof v === 'number') { sum += v; n++; } } }
          statusL.textContent = n ? `${L.t('x_sum')}: ${formatValue(sum)}   ${L.t('x_avg')}: ${formatValue(+(sum / n).toFixed(6))}   ${L.t('x_count')}: ${cnt}` : cnt ? `${L.t('x_count')}: ${cnt}` : '';
        } else statusL.textContent = '';
      }
      function scrollIntoView() {
        const td = tds[sel.r][sel.c]; const s = scroller;
        const top = td.offsetTop - 28, left = td.offsetLeft - 46;
        if (top < s.scrollTop) s.scrollTop = top; else if (td.offsetTop + td.offsetHeight > s.scrollTop + s.clientHeight) s.scrollTop = td.offsetTop + td.offsetHeight - s.clientHeight + 2;
        if (left < s.scrollLeft) s.scrollLeft = left; else if (td.offsetLeft + td.offsetWidth > s.scrollLeft + s.clientWidth) s.scrollLeft = td.offsetLeft + td.offsetWidth - s.clientWidth + 2;
      }
      function moveTo(r, c, extend) {
        sel = { r: L.clamp(r, 0, ROWS - 1), c: L.clamp(c, 0, COLS - 1) };
        if (!extend) anchor = Object.assign({}, sel);
        drawSel(); scrollIntoView();
      }

      /* ----- history ----- */
      function snapshot() { undoS.push(JSON.stringify(book)); if (undoS.length > 100) undoS.shift(); redoS.length = 0; }
      function undo() { if (!undoS.length) return; redoS.push(JSON.stringify(book)); book = JSON.parse(undoS.pop()); afterHistory(); }
      function redo() { if (!redoS.length) return; undoS.push(JSON.stringify(book)); book = JSON.parse(redoS.pop()); afterHistory(); }
      function afterHistory() { book.active = Math.min(book.active, book.sheets.length - 1); buildGrid(); ctl.markDirty(); }
      function syncUndo() { undoB.disabled = !undoS.length; redoB.disabled = !redoS.length; }
      function changed() { renderAll(); drawSel(); ctl.markDirty(); }

      /* ----- cell writes ----- */
      function setRaw(r, c, v) {
        const k = key(r, c); const cs = cells();
        if (v === '' || v == null) { if (cs[k]) { delete cs[k].v; if (Object.keys(cs[k]).length === 0) delete cs[k]; else cs[k].v = ''; } }
        else cs[k] = Object.assign(cs[k] || {}, { v });
      }
      function eachSel(fn) { const R = rect(); for (let r = R.r1; r <= R.r2; r++) for (let c = R.c1; c <= R.c2; c++) fn(r, c, key(r, c)); }
      function setFmt(p) {
        snapshot();
        eachSel((r, c, k) => {
          const cs = cells(); const cell = cs[k] || {};
          for (const x in p) { if (p[x] == null) delete cell[x]; else cell[x] = p[x]; }
          if (Object.keys(cell).length && !(Object.keys(cell).length === 1 && cell.v === '')) cs[k] = cell; else delete cs[k];
        });
        changed();
      }
      function toggleFmt(f) { const c = cells()[key(sel.r, sel.c)] || {}; setFmt({ [f]: c[f] ? null : true }); }
      function clearSel() { snapshot(); eachSel((r, c) => setRaw(r, c, '')); changed(); }

      /* ----- editing ----- */
      const editor = h('input.xs-editor', { spellcheck: 'false' });
      function startEdit(initial, typed) {
        if (edit) return;
        const td = tds[sel.r][sel.c];
        edit = { r: sel.r, c: sel.c, typed };
        editor.value = initial != null ? initial : rawOf(key(sel.r, sel.c));
        Object.assign(editor.style, { left: td.offsetLeft + 'px', top: td.offsetTop + 'px', minWidth: td.offsetWidth + 'px', height: td.offsetHeight + 'px' });
        grid.appendChild(editor); editor.focus();
        const n = editor.value.length; editor.setSelectionRange(n, n);
        fx.value = editor.value;
      }
      function commitEdit(dr = 0, dc = 0, src) {
        if (!edit) return;
        const v = (src || editor).value;
        const { r, c } = edit; edit = null; editor.remove();
        if (v !== String(rawOf(key(r, c)))) { snapshot(); setRaw(r, c, normalizeInput(v)); changed(); }
        moveTo(r + dr, c + dc); grid.focus({ preventScroll: true });
      }
      function cancelEdit() { if (!edit) return; edit = null; editor.remove(); drawSel(); grid.focus({ preventScroll: true }); }
      function normalizeInput(v) {
        if (v[0] === '=') return '=' + v.slice(1).replace(/("[^"]*")|([a-z][a-z0-9_.]*)(?=\()|(\$?[a-z]\$?\d+)/gi, (m, s, fnm, ref) => (s ? s : m.toUpperCase()));
        return v;
      }
      const isFormulaInsertPoint = (inp) => { const v = inp.value.slice(0, inp.selectionStart); return v[0] === '=' && /[=+\-*/^&(,:<>]$/.test(v); };
      editor.addEventListener('input', () => { fx.value = editor.value; });
      editor.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') { e.preventDefault(); commitEdit(e.shiftKey ? -1 : 1, 0); }
        else if (e.key === 'Tab') { e.preventDefault(); commitEdit(0, e.shiftKey ? -1 : 1); }
        else if (e.key === 'Escape') { e.preventDefault(); cancelEdit(); }
        else if (edit && edit.typed && /^Arrow/.test(e.key) && !isFormulaInsertPoint(editor)) {
          e.preventDefault(); commitEdit({ ArrowUp: -1, ArrowDown: 1 }[e.key] || 0, { ArrowLeft: -1, ArrowRight: 1 }[e.key] || 0);
        }
        e.stopPropagation();
      });
      editor.addEventListener('blur', () => setTimeout(() => { if (edit && document.activeElement !== editor && document.activeElement !== fx && !refPicking) commitEdit(0, 0); }, 0));
      fx.addEventListener('focus', () => { if (!edit) { startEdit(null, false); fx.focus(); } });
      fx.addEventListener('input', () => { editor.value = fx.value; });
      fx.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') { e.preventDefault(); editor.value = fx.value; commitEdit(1, 0, fx); }
        else if (e.key === 'Escape') { e.preventDefault(); cancelEdit(); }
        e.stopPropagation();
      });
      fx.addEventListener('blur', () => setTimeout(() => { if (edit && document.activeElement !== editor && document.activeElement !== fx && !refPicking) { editor.value = fx.value; commitEdit(0, 0, fx); } }, 0));

      /* ----- mouse ----- */
      let refPicking = false;
      grid.addEventListener('pointerdown', (e) => {
        const rs = e.target.closest('.xs-rs'); if (rs) return startColResize(e, +rs.dataset.c);
        const td = e.target.closest('td'); const ch = e.target.closest('.xs-ch'); const rh = e.target.closest('.xs-rh');
        if (e.target === editor) return;
        if (td && edit) {
          const active = document.activeElement === fx ? fx : editor;
          if (isFormulaInsertPoint(active)) {
            // click a cell to insert a reference into the formula
            e.preventDefault(); refPicking = true;
            const r0 = +td.dataset.r, c0 = +td.dataset.c; const pos = active.selectionStart;
            const before = active.value.slice(0, pos), after = active.value.slice(active.selectionEnd);
            const put = (ref) => { active.value = before + ref + after; const p = (before + ref).length; active.setSelectionRange(p, p); editor.value = fx.value = active.value; };
            put(key(r0, c0));
            const move = (ev) => { const t = document.elementFromPoint(ev.clientX, ev.clientY); const td2 = t && t.closest && t.closest('td'); if (!td2) return; const r1 = +td2.dataset.r, c1 = +td2.dataset.c; put(r1 === r0 && c1 === c0 ? key(r0, c0) : `${key(Math.min(r0, r1), Math.min(c0, c1))}:${key(Math.max(r0, r1), Math.max(c0, c1))}`); };
            const up = () => { removeEventListener('pointermove', move); removeEventListener('pointerup', up); refPicking = false; active.focus(); };
            addEventListener('pointermove', move); addEventListener('pointerup', up);
            return;
          }
          commitEdit(0, 0);
        }
        if (td) {
          e.preventDefault(); grid.focus({ preventScroll: true });
          const r = +td.dataset.r, c = +td.dataset.c;
          if (e.button === 2 && inRect(r, c)) return;
          if (e.shiftKey) { sel = { r, c }; drawSel(); } else moveTo(r, c);
          const move = (ev) => { const t = document.elementFromPoint(ev.clientX, ev.clientY); const td2 = t && t.closest && t.closest('td'); if (td2 && grid.contains(td2)) { sel = { r: +td2.dataset.r, c: +td2.dataset.c }; drawSel(); } };
          const up = () => { removeEventListener('pointermove', move); removeEventListener('pointerup', up); };
          addEventListener('pointermove', move); addEventListener('pointerup', up);
        } else if (ch) { e.preventDefault(); commitEdit(); const c = +ch.dataset.c; anchor = { r: 0, c: e.shiftKey ? anchor.c : c }; sel = { r: ROWS - 1, c }; drawSel(); grid.focus({ preventScroll: true }); }
        else if (rh) { e.preventDefault(); commitEdit(); const r = +rh.dataset.r; anchor = { r: e.shiftKey ? anchor.r : r, c: 0 }; sel = { r, c: COLS - 1 }; drawSel(); grid.focus({ preventScroll: true }); }
      });
      const inRect = (r, c) => { const R = rect(); return r >= R.r1 && r <= R.r2 && c >= R.c1 && c <= R.c2; };
      grid.addEventListener('dblclick', (e) => { if (e.target.closest('td')) startEdit(null, false); });
      grid.addEventListener('contextmenu', (e) => {
        if (!e.target.closest('td, .xs-ch, .xs-rh')) return;
        e.preventDefault();
        L.menu(e.clientX, e.clientY, [
          { label: L.t('cut'), key: 'Ctrl+X', action: () => copySel(true) },
          { label: L.t('copy'), key: 'Ctrl+C', action: () => copySel(false) },
          { label: L.t('paste'), key: 'Ctrl+V', disabled: !clip, action: () => pasteInternal() },
          { label: L.t('x_clear'), key: 'Del', action: clearSel },
          '-',
          { label: L.t('x_insRow'), action: () => insertRow(rect().r1) }, { label: L.t('x_delRow'), action: () => deleteRows() },
          { label: L.t('x_insCol'), action: () => insertCol(rect().c1) }, { label: L.t('x_delCol'), action: () => deleteCols() },
          '-',
          { label: L.t('x_sortAsc'), icon: 'sort', action: () => sortSel(1) }, { label: L.t('x_sortDesc'), action: () => sortSel(-1) }
        ]);
      });
      function startColResize(e, c) {
        e.preventDefault(); e.stopPropagation();
        const x0 = e.clientX, w0 = colW(c), col = table.querySelector('colgroup').children[c + 1];
        const move = (ev) => { const w = Math.max(30, w0 + ev.clientX - x0); col.style.width = w + 'px'; sh().colW[c] = w; drawSel(); };
        const up = () => { removeEventListener('pointermove', move); removeEventListener('pointerup', up); ctl.markDirty(); };
        addEventListener('pointermove', move); addEventListener('pointerup', up);
      }

      /* ----- keyboard ----- */
      grid.addEventListener('keydown', (e) => {
        if (edit) return;
        const mod = e.ctrlKey || e.metaKey, k = e.key;
        const jump = (dr, dc) => {
          // Ctrl+Arrow: jump to edge of data
          let r = sel.r, c = sel.c;
          const filledAt = (rr, cc) => rawOf(key(rr, cc)) !== '';
          do { r += dr; c += dc; } while (r > 0 && r < ROWS - 1 && c > 0 && c < COLS - 1 && filledAt(r, c) === filledAt(sel.r, sel.c) && filledAt(r + dr, c + dc));
          return { r, c };
        };
        if (/^Arrow/.test(k)) {
          e.preventDefault();
          const d = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] }[k];
          const t = mod ? jump(d[0], d[1]) : { r: sel.r + d[0], c: sel.c + d[1] };
          moveTo(t.r, t.c, e.shiftKey);
        } else if (k === 'Tab') { e.preventDefault(); moveTo(sel.r, sel.c + (e.shiftKey ? -1 : 1)); }
        else if (k === 'Enter') { e.preventDefault(); if (e.shiftKey) moveTo(sel.r - 1, sel.c); else startEdit(null, false); }
        else if (k === 'F2') { e.preventDefault(); startEdit(null, false); }
        else if (k === 'Delete' || k === 'Backspace') { e.preventDefault(); clearSel(); }
        else if (k === 'Home') { e.preventDefault(); moveTo(mod ? 0 : sel.r, 0, e.shiftKey); }
        else if (k === 'PageDown') { e.preventDefault(); moveTo(sel.r + 20, sel.c, e.shiftKey); }
        else if (k === 'PageUp') { e.preventDefault(); moveTo(sel.r - 20, sel.c, e.shiftKey); }
        else if (mod && k.toLowerCase() === 'z') { e.preventDefault(); e.shiftKey ? redo() : undo(); }
        else if (mod && k.toLowerCase() === 'y') { e.preventDefault(); redo(); }
        else if (mod && k.toLowerCase() === 'b') { e.preventDefault(); toggleFmt('b'); }
        else if (mod && k.toLowerCase() === 'i') { e.preventDefault(); toggleFmt('i'); }
        else if (mod && k.toLowerCase() === 'a') { e.preventDefault(); anchor = { r: 0, c: 0 }; sel = { r: ROWS - 1, c: COLS - 1 }; drawSel(); }
        else if (!mod && !e.altKey && k.length === 1) { e.preventDefault(); startEdit(k, true); }
      });

      /* ----- clipboard ----- */
      let clip = null; // { cells: [[{...}]], r, c, cut }
      function copySel(cut) {
        const R = rect(); const out = [];
        for (let r = R.r1; r <= R.r2; r++) { const row = []; for (let c = R.c1; c <= R.c2; c++) row.push(cells()[key(r, c)] ? JSON.parse(JSON.stringify(cells()[key(r, c)])) : null); out.push(row); }
        clip = { cells: out, r: R.r1, c: R.c1, cut, sheet: book.active };
        const tsv = out.map((row, i) => row.map((c, j) => formatValue(valueOf(key(R.r1 + i, R.c1 + j)), c && c.fmt)).join('\t')).join('\n');
        clip.tsv = tsv;
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(tsv).catch(() => {});
        return tsv;
      }
      function pasteInternal() {
        if (!clip) return; snapshot();
        const dr = sel.r - clip.r, dc = sel.c - clip.c;
        if (clip.cut) { clip.cells.forEach((row, i) => row.forEach((_, j) => { delete book.sheets[clip.sheet].cells[key(clip.r + i, clip.c + j)]; })); }
        clip.cells.forEach((row, i) => row.forEach((cell, j) => {
          const r = sel.r + i, c = sel.c + j; if (r >= ROWS || c >= COLS) return;
          if (!cell) { delete cells()[key(r, c)]; return; }
          const n = JSON.parse(JSON.stringify(cell)); if (!clip.cut && typeof n.v === 'string') n.v = shiftFormula(n.v, dr, dc);
          cells()[key(r, c)] = n;
        }));
        anchor = Object.assign({}, sel); sel = { r: Math.min(ROWS - 1, sel.r + clip.cells.length - 1), c: Math.min(COLS - 1, sel.c + clip.cells[0].length - 1) };
        if (clip.cut) clip = null;
        changed();
      }
      function pasteText(text) {
        snapshot();
        const rows = text.replace(/\r/g, '').replace(/\n$/, '').split('\n').map((l) => l.split('\t'));
        rows.forEach((row, i) => row.forEach((v, j) => { if (sel.r + i < ROWS && sel.c + j < COLS) setRaw(sel.r + i, sel.c + j, v); }));
        anchor = Object.assign({}, sel); sel = { r: Math.min(ROWS - 1, sel.r + rows.length - 1), c: Math.min(COLS - 1, sel.c + Math.max(...rows.map((r) => r.length)) - 1) };
        changed();
      }
      grid.addEventListener('copy', (e) => { if (edit) return; e.preventDefault(); e.clipboardData.setData('text/plain', copySel(false)); });
      grid.addEventListener('cut', (e) => { if (edit) return; e.preventDefault(); e.clipboardData.setData('text/plain', copySel(true)); });
      grid.addEventListener('paste', (e) => {
        if (edit) return; e.preventDefault();
        const t = e.clipboardData.getData('text/plain');
        if (clip && t === clip.tsv) pasteInternal(); else if (t) pasteText(t);
      });

      /* ----- structure ops ----- */
      function remap(fn) {
        const out = {};
        for (const k in cells()) { const p = parseRef(k); const n = fn(p.r, p.c); if (n && n.r >= 0 && n.r < ROWS && n.c >= 0 && n.c < COLS) out[key(n.r, n.c)] = cells()[k]; }
        sh().cells = out;
      }
      const adjustRefs = (pred) => {
        for (const k in cells()) {
          const c = cells()[k]; if (typeof c.v !== 'string' || c.v[0] !== '=') continue;
          c.v = c.v.replace(/("[^"]*")|(\$?)([A-Z])(\$?)(\d+)(?![\w(])/g, (m, s, d1, col, d2, row) => { if (s) return s; const r = pred(+row - 1, col.charCodeAt(0) - 65); return r ? d1 + colName(r.c) + d2 + (r.r + 1) : '#REF!'; });
        }
      };
      function insertRow(at) { snapshot(); remap((r, c) => ({ r: r >= at ? r + 1 : r, c })); adjustRefs((r, c) => ({ r: r >= at ? r + 1 : r, c })); changed(); }
      function deleteRows() { const R = rect(); const n = R.r2 - R.r1 + 1; snapshot(); remap((r, c) => (r < R.r1 ? { r, c } : r > R.r2 ? { r: r - n, c } : null)); adjustRefs((r, c) => (r < R.r1 ? { r, c } : r > R.r2 ? { r: r - n, c } : null)); anchor = sel = { r: R.r1, c: sel.c }; changed(); }
      function insertCol(at) { snapshot(); remap((r, c) => ({ r, c: c >= at ? c + 1 : c })); adjustRefs((r, c) => ({ r, c: c >= at ? c + 1 : c })); changed(); }
      function deleteCols() { const R = rect(); const n = R.c2 - R.c1 + 1; snapshot(); remap((r, c) => (c < R.c1 ? { r, c } : c > R.c2 ? { r, c: c - n } : null)); adjustRefs((r, c) => (c < R.c1 ? { r, c } : c > R.c2 ? { r, c: c - n } : null)); anchor = sel = { r: sel.r, c: R.c1 }; changed(); }
      function sortSel(dir) {
        const R = rect(); let r2 = R.r2;
        if (R.r1 === R.r2) return;
        if (r2 === ROWS - 1) { r2 = R.r1; for (const k in cells()) { const p = parseRef(k); if (p.c >= R.c1 && p.c <= R.c2) r2 = Math.max(r2, p.r); } }
        snapshot();
        const rows = [];
        for (let r = R.r1; r <= r2; r++) { const row = []; for (let c = R.c1; c <= R.c2; c++) row.push(cells()[key(r, c)] || null); rows.push({ row, v: valueOf(key(r, R.c1)) }); }
        rows.sort((a, b) => {
          const x = a.v, y = b.v; if (x === '' && y !== '') return 1; if (y === '' && x !== '') return -1;
          if (typeof x === 'number' && typeof y === 'number') return (x - y) * dir;
          return String(x).localeCompare(String(y), undefined, { numeric: true }) * dir;
        });
        rows.forEach((o, i) => o.row.forEach((cell, j) => { const k = key(R.r1 + i, R.c1 + j); if (cell) cells()[k] = cell; else delete cells()[k]; }));
        changed();
      }
      function autoSum() {
        const R = rect();
        if (R.r1 !== R.r2 || R.c1 !== R.c2) {
          // put SUM under each selected column
          snapshot();
          for (let c = R.c1; c <= R.c2; c++) { const r = Math.min(ROWS - 1, R.r2 + 1); setRaw(r, c, `=SUM(${key(R.r1, c)}:${key(R.r2, c)})`); }
          changed(); return;
        }
        // single cell: sum the contiguous numbers above, or to the left
        let r = sel.r - 1; while (r >= 0 && typeof valueOf(key(r, sel.c)) === 'number') r--;
        if (r < sel.r - 1) return startEdit(`=SUM(${key(r + 1, sel.c)}:${key(sel.r - 1, sel.c)})`, false);
        let c = sel.c - 1; while (c >= 0 && typeof valueOf(key(sel.r, c)) === 'number') c--;
        if (c < sel.c - 1) return startEdit(`=SUM(${key(sel.r, c + 1)}:${key(sel.r, sel.c - 1)})`, false);
        startEdit('=SUM()', false); editor.setSelectionRange(5, 5);
      }
      function insertFn(f) { if (!edit) startEdit('=' + f + '()', false); else { editor.value += f + '()'; } const p = editor.value.length - 1; editor.setSelectionRange(p, p); fx.value = editor.value; }

      /* ----- sheet tabs ----- */
      function drawTabs() {
        tabs.innerHTML = '';
        book.sheets.forEach((s, i) => {
          const t = h('button.xs-tab', { class: i === book.active ? 'on' : '', text: s.name });
          t.onclick = () => { if (i === book.active) return; commitEdit(); book.active = i; anchor = sel = { r: 0, c: 0 }; filled = new Set(); buildGrid(); };
          t.ondblclick = () => renameSheet(i);
          t.oncontextmenu = (e) => { e.preventDefault(); L.menu(e.clientX, e.clientY, [
            { label: L.t('x_renameSheet'), action: () => renameSheet(i) },
            { label: L.t('x_delSheet'), danger: true, disabled: book.sheets.length < 2, action: async () => {
              if (!(await L.confirm(L.t('x_delSheetQ'), s.name, L.t('delete'), true))) return;
              snapshot(); book.sheets.splice(i, 1); book.active = Math.min(book.active, book.sheets.length - 1); filled = new Set(); buildGrid(); ctl.markDirty();
            } }]); };
          tabs.appendChild(t);
        });
        tabs.appendChild(h('button.ibtn', { html: L.icons.plus, 'data-tip': L.t('x_addSheet'), onclick: () => {
          snapshot(); let n = book.sheets.length + 1; while (book.sheets.some((s) => s.name === L.t('x_sheet') + n)) n++;
          book.sheets.push({ name: L.t('x_sheet') + n, cells: {}, colW: {} }); book.active = book.sheets.length - 1; filled = new Set(); buildGrid(); ctl.markDirty();
        } }));
      }
      async function renameSheet(i) { const v = await L.prompt(L.t('x_renameSheet'), book.sheets[i].name); if (v && v.trim()) { snapshot(); book.sheets[i].name = v.trim(); drawTabs(); ctl.markDirty(); } }

      /* ----- export ----- */
      function usedRange() {
        let r2 = -1, c2 = -1; for (const k in cells()) { const p = parseRef(k); if (cells()[k].v !== '' && cells()[k].v != null) { r2 = Math.max(r2, p.r); c2 = Math.max(c2, p.c); } }
        return { r2, c2 };
      }
      function exportCSV() {
        const { r2, c2 } = usedRange(); const lines = [];
        for (let r = 0; r <= r2; r++) { const row = []; for (let c = 0; c <= c2; c++) { const s = String(formatValue(valueOf(key(r, c)), null)); row.push(/[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s); } lines.push(row.join(',')); }
        L.downloadBlob(new Blob(['\ufeff' + lines.join('\r\n')], { type: 'text/csv' }), `${ctl.displayName} - ${sh().name}.csv`);
      }
      function exportPDF() {
        commitEdit();
        const parts = book.sheets.map((s, si) => {
          const prevActive = book.active; book.active = si; cache.clear();
          const { r2, c2 } = usedRange(); let out = '';
          if (r2 >= 0) {
            out += `<h2>${L.esc(s.name)}</h2><table><colgroup>${Array.from({ length: c2 + 1 }, (_, c) => `<col style="width:${colW(c)}px">`).join('')}</colgroup>`;
            for (let r = 0; r <= r2; r++) {
              out += '<tr>';
              for (let c = 0; c <= c2; c++) {
                const cell = cells()[key(r, c)] || {}; const v = valueOf(key(r, c));
                const st = [cell.b ? 'font-weight:600' : '', cell.i ? 'font-style:italic' : '', cell.color ? 'color:' + cell.color : '', cell.bg ? 'background:' + cell.bg : '', 'text-align:' + (cell.al || (typeof v === 'number' ? 'right' : 'left'))].filter(Boolean).join(';');
                out += `<td style="${st}">${L.esc(formatValue(v, cell.fmt))}</td>`;
              }
              out += '</tr>';
            }
            out += '</table>';
          }
          book.active = prevActive; cache.clear();
          return out;
        }).filter(Boolean);
        L.printHTML(parts.join('<div style="break-after:page"></div>'), `@page{size:A4 landscape;margin:14mm} h2{font-size:13px;font-weight:600;margin:0 0 8px;color:#57554f}
          table{border-collapse:collapse;table-layout:fixed;font-size:11px} td{border:1px solid #d2cec7;padding:4px 6px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-variant-numeric:tabular-nums}`, ctl.displayName);
        renderAll();
      }

      win.listen(win.el, 'keydown', (e) => {
        if (e.target === grid || e.target === editor || e.target === fx) return;
      });
      win.onFocus = () => setTimeout(() => !edit && document.activeElement === document.body && grid.focus({ preventScroll: true }), 0);
      ctl.start(args);
      setTimeout(() => grid.focus({ preventScroll: true }), 60);
    }
  });

  /* ---------- sample spreadsheet ---------- */
  L.samples.sheets = () => {
    const ja = L.settings.get('lang') === 'ja';
    const rows = ja
      ? [['項目', '4月', '5月', '6月', '合計'], ['家賃', 68000, 68000, 68000], ['食費', 32150, 29800, 34420], ['光熱費', 9800, 8700, 7900], ['通信費', 4800, 4800, 4800], ['趣味', 12000, 18500, 9000], ['合計']]
      : [['Item', 'Apr', 'May', 'Jun', 'Total'], ['Rent', 1450, 1450, 1450], ['Food', 520, 480, 555], ['Utilities', 140, 125, 110], ['Phone', 45, 45, 45], ['Hobbies', 160, 240, 120], ['Total']];
    const cells = {};
    rows.forEach((row, r) => row.forEach((v, c) => { cells[key(r, c)] = { v: String(v) }; }));
    for (let c = 0; c < 5; c++) Object.assign(cells[key(0, c)] || (cells[key(0, c)] = { v: '' }), { b: true, bg: '#ebe8e2', al: c ? 'right' : 'left' });
    for (let r = 1; r <= 5; r++) { cells[key(r, 4)] = { v: `=SUM(B${r + 1}:D${r + 1})`, b: true }; for (let c = 1; c <= 4; c++) cells[key(r, c)].fmt = ja ? 'yen' : 'usd'; }
    for (let c = 1; c <= 4; c++) cells[key(6, c)] = { v: `=SUM(${colName(c)}2:${colName(c)}6)`, b: true, fmt: ja ? 'yen' : 'usd', bg: '#f3e3b8' };
    cells[key(6, 0)] = { v: ja ? '合計' : 'Total', b: true, bg: '#f3e3b8' };
    cells[key(8, 0)] = { v: ja ? '月平均' : 'Monthly avg' };
    cells[key(8, 1)] = { v: '=AVERAGE(B7:D7)', fmt: ja ? 'yen' : 'usd' };
    L.vfs.createFile('documents', (ja ? 'サンプル家計簿' : 'Sample budget') + '.lsheet', 'sheet', { v: 1, sheets: [{ name: ja ? '家計簿' : 'Budget', cells, colW: { 0: 120 } }], active: 0 });
  };
})();
