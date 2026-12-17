/* LUMEN OS — shared document controller (new / open / save / save as / export / close guard) */
(function () {
  'use strict';
  const L = window.Lumen;
  const { h } = L;

  L.samples = L.samples || {};

  L.DocController = class {
    /* opts: { kind, ext, appId, blank(), get(), set(data), exportPDF(), onStatus(text) } */
    constructor(win, opts) {
      Object.assign(this, opts);
      this.win = win; this.node = null; this.dirty = false; this.newIn = null;
      this.autosave = L.debounce(() => { if (this.dirty && this.node && L.settings.get('autosave')) this.save(true); }, 1200);
      win.beforeClose = () => this.confirmClose();
      win.cleanup.push(L.on('vfs-removed', (id) => { if (this.node && id === this.node.id) { this.node = null; this.win.fileId = null; this.dirty = true; this.updateTitle(); } }));
      win.cleanup.push(L.on('vfs', (info) => { if (this.node && info.id === this.node.id && !info.write) this.updateTitle(); }));
      win.listen(win.el, 'keydown', (e) => {
        if (!(e.ctrlKey || e.metaKey)) return;
        const k = e.key.toLowerCase();
        if (k === 's') { e.preventDefault(); e.shiftKey ? this.saveAs() : this.save(); }
        else if (k === 'o') { e.preventDefault(); this.openDialog(); }
        else if (k === 'p') { e.preventDefault(); this.exportPDF(); }
      });
    }
    start(args) {
      this.newIn = args.newIn || null;
      const n = args.fileId && L.vfs.get(args.fileId);
      if (n) this.load(n); else this.newDoc();
    }
    get displayName() { return this.node ? this.node.name.replace(/\.[^.]+$/, '') : L.t('untitled'); }
    updateTitle() {
      this.win.setTitle(`${this.displayName}${this.dirty ? ' •' : ''} — ${L.appName(this.appId)}`);
      this.onStatus && this.onStatus(this.dirty ? (this.node && L.settings.get('autosave') ? L.t('saving') : L.t('unsaved')) : this.node ? L.t('saved') : '');
    }
    newDoc() { this.node = null; this.win.fileId = null; this.set(this.blank()); this.dirty = false; this.updateTitle(); }
    load(n) {
      let data = n.data;
      if (n.kind === 'text' && this.fromText) data = this.fromText(n.data || '');
      this.node = n.kind === this.kind ? n : null; // text files open as new docs
      this.win.fileId = this.node ? n.id : null;
      this.set(data || this.blank());
      this.dirty = !this.node; this.updateTitle();
      if (!this.node) this.suggestName = n.name.replace(/\.[^.]+$/, '');
    }
    markDirty() { if (!this.dirty) { this.dirty = true; this.updateTitle(); } else this.onStatus && this.onStatus(this.node && L.settings.get('autosave') ? L.t('saving') : L.t('unsaved')); this.autosave(); }
    async save(silent) {
      if (!this.node) return this.saveAs();
      if (!L.vfs.get(this.node.id)) { this.node = null; return this.saveAs(); }
      L.vfs.write(this.node.id, this.get());
      this.dirty = false; this.updateTitle();
      if (!silent) L.toast(L.t('saved'));
      return true;
    }
    async saveAs() {
      const r = await L.filePicker({ mode: 'save', kinds: [this.kind], name: this.node ? L.vfs.displayName(this.node) : (this.suggestName || L.t('untitled')), ext: this.ext, startIn: this.newIn });
      if (!r) return false;
      let n = r.node;
      if (n) {
        if (L.wm.list().some((w) => w !== this.win && w.fileId === n.id)) { L.toast(L.t('fileOpenElsewhere')); return false; }
        L.vfs.write(n.id, this.get());
      } else n = L.vfs.createFile(r.parent, r.name, this.kind, this.get());
      this.node = n; this.win.fileId = n.id; this.dirty = false; this.updateTitle();
      L.toast(L.t('saved'));
      return true;
    }
    async openDialog() {
      const r = await L.filePicker({ mode: 'open', kinds: this.openKinds || [this.kind] });
      if (!r) return;
      const isFresh = !this.node && !this.dirty;
      if (isFresh) {
        const other = L.wm.list().find((w) => w.fileId === r.node.id);
        if (other) return L.wm.focus(other);
        this.load(r.node);
      } else L.wm.launch(this.appId, { fileId: r.node.id, forceNew: true });
    }
    newWindow() { if (!this.node && !this.dirty) this.newDoc(); else L.wm.launch(this.appId, { forceNew: true }); }
    async confirmClose() {
      if (!this.dirty) return true;
      if (this.node && L.settings.get('autosave')) { await this.save(true); return true; }
      L.wm.focus(this.win);
      const c = await L.choose(L.t('unsavedTitle'), L.t('unsavedBody', { name: this.displayName }), [
        { label: L.t('dontSave'), value: 'discard', danger: true }, { label: L.t('cancel'), value: null }, { label: L.t('save'), value: 'save', primary: true }]);
      if (c === 'discard') return true;
      if (c === 'save') return !!(await this.save());
      return false;
    }
    fileMenu(anchor, extra = []) {
      L.menu(0, 0, [
        { label: L.t('newFile'), icon: 'plus', key: '', action: () => this.newWindow() },
        { label: L.t('openFile'), icon: 'files', key: 'Ctrl+O', action: () => this.openDialog() },
        '-',
        { label: L.t('save'), icon: 'download', key: 'Ctrl+S', action: () => this.save() },
        { label: L.t('saveAs'), key: 'Ctrl+Shift+S', action: () => this.saveAs() },
        '-',
        { label: L.t('exportPdf'), icon: 'upload', key: 'Ctrl+P', action: () => this.exportPDF() },
        ...extra,
        '-',
        { label: L.t('close'), icon: 'close', action: () => this.win.close() }
      ], { anchor });
    }
  };

  L.i18n.add({ ja: { fileOpenElsewhere: 'そのファイルは別のウィンドウで開かれています' }, en: { fileOpenElsewhere: 'That file is open in another window' } });

  /* helper for building toolbar buttons */
  L.tb = (icon, tip, onclick, opts = {}) => {
    const b = h('button.ibtn', { html: L.icons[icon], 'data-tip': tip, 'aria-label': tip });
    if (opts.keepFocus !== false) b.addEventListener('mousedown', (e) => e.preventDefault());
    b.addEventListener('click', onclick);
    return b;
  };
})();
