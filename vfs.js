/* LUMEN OS — virtual file system (persisted in IndexedDB) */
(function () {
  'use strict';
  const L = window.Lumen;

  L.i18n.add({
    ja: { sys_root: 'ホーム', sys_desktop: 'デスクトップ', sys_documents: 'ドキュメント', sys_pictures: 'ピクチャ', sys_downloads: 'ダウンロード', sys_trash: 'ゴミ箱', copySuffix: 'のコピー' },
    en: { sys_root: 'Home', sys_desktop: 'Desktop', sys_documents: 'Documents', sys_pictures: 'Pictures', sys_downloads: 'Downloads', sys_trash: 'Trash', copySuffix: ' copy' }
  });

  const EXT = { doc: '.ldoc', slides: '.lslide', sheet: '.lsheet', text: '.txt' };
  const KIND_APP = { doc: 'docs', slides: 'slides', sheet: 'sheets', image: 'viewer', text: 'docs' };
  let fs = null;
  const persist = L.debounce(() => { L.db.set('vfs', fs).catch((e) => { console.error(e); L.toast('Storage error'); }); }, 300);
  const changed = (info) => { persist(); L.emit('vfs', info || {}); };

  function node(id) { return fs.nodes[id]; }
  function mk(o) {
    const now = Date.now();
    const n = Object.assign({ id: L.uid(), type: 'file', kind: null, name: '', parent: 'root', data: null, ctime: now, mtime: now }, o);
    fs.nodes[n.id] = n; return n;
  }

  const V = (L.vfs = {
    EXT, KIND_APP,
    async load() {
      fs = await L.db.get('vfs').catch(() => null);
      if (!fs || !fs.nodes) { fs = { nodes: {} }; V.ensureSystem(); }
      V.ensureSystem();
    },
    ensureSystem() {
      const sys = [['root', null], ['desktop', 'root'], ['documents', 'root'], ['pictures', 'root'], ['downloads', 'root'], ['trash', null]];
      for (const [id, parent] of sys) if (!fs.nodes[id]) mk({ id, type: 'folder', sys: id, name: id, parent });
    },
    raw: () => fs,
    replaceAll(data) { fs = data; V.ensureSystem(); changed({ all: true }); return L.db.set('vfs', fs); },
    get: node,
    displayName(n) { return n && n.sys ? L.t('sys_' + n.sys) : n ? n.name.replace(/\.(ldoc|lslide|lsheet)$/i, '') : ''; },
    list(folderId) {
      return Object.values(fs.nodes).filter((n) => n.parent === folderId)
        .sort((a, b) => (a.type === b.type ? V.displayName(a).localeCompare(V.displayName(b), undefined, { numeric: true }) : a.type === 'folder' ? -1 : 1));
    },
    path(id) { const out = []; let n = node(id); while (n) { out.unshift(n); n = n.parent ? node(n.parent) : null; } return out; },
    isInside(id, ancestorId) { let n = node(id); while (n) { if (n.id === ancestorId) return true; n = n.parent ? node(n.parent) : null; } return false; },
    inTrash: (id) => V.isInside(id, 'trash') && id !== 'trash',
    exists(parent, name, exceptId) { return Object.values(fs.nodes).some((n) => n.parent === parent && n.name === name && n.id !== exceptId); },
    findByName(parent, name) { return Object.values(fs.nodes).find((n) => n.parent === parent && n.name === name); },
    uniqueName(parent, name, exceptId) {
      if (!V.exists(parent, name, exceptId)) return name;
      const dot = name.lastIndexOf('.');
      const base = dot > 0 ? name.slice(0, dot) : name, ext = dot > 0 ? name.slice(dot) : '';
      for (let i = 2; ; i++) { const c = `${base} (${i})${ext}`; if (!V.exists(parent, c, exceptId)) return c; }
    },
    kindFromName(name) {
      const ext = (name.split('.').pop() || '').toLowerCase();
      return { ldoc: 'doc', lslide: 'slides', lsheet: 'sheet', txt: 'text', md: 'text', png: 'image', jpg: 'image', jpeg: 'image', gif: 'image', webp: 'image', svg: 'image' }[ext] || 'other';
    },
    appFor: (n) => KIND_APP[n.kind] || null,
    createFolder(parent, name) { const n = mk({ type: 'folder', parent, name: V.uniqueName(parent, name) }); changed({ parent }); return n; },
    createFile(parent, name, kind, data) { const n = mk({ type: 'file', parent, kind, name: V.uniqueName(parent, name), data }); changed({ parent }); return n; },
    write(id, data) { const n = node(id); if (!n) return; n.data = data; n.mtime = Date.now(); changed({ id, parent: n.parent, write: true }); },
    rename(id, name) {
      const n = node(id); name = (name || '').trim().replace(/[\/\\]/g, '-');
      if (!n || n.sys || !name) return false;
      if (n.type === 'file' && EXT[n.kind] && n.kind !== 'text' && !name.toLowerCase().endsWith(EXT[n.kind])) name += EXT[n.kind];
      if (name === n.name) return true;
      if (V.exists(n.parent, name, id)) return false;
      n.name = name; n.mtime = Date.now();
      if (n.type === 'file') n.kind = V.kindFromName(name) === 'other' ? n.kind : V.kindFromName(name);
      changed({ id, parent: n.parent }); return true;
    },
    move(id, parent) {
      const n = node(id); if (!n || n.sys || n.parent === parent) return false;
      if (n.type === 'folder' && V.isInside(parent, id)) return false;
      const old = n.parent; n.name = V.uniqueName(parent, n.name, id); n.parent = parent; n.mtime = Date.now();
      changed({ id, parent, old }); return true;
    },
    copy(id, parent) {
      const src = node(id); if (!src || src.sys) return null;
      let name = src.name;
      if (parent === src.parent) {
        const dot = name.lastIndexOf('.');
        name = dot > 0 && src.type === 'file' ? name.slice(0, dot) + L.t('copySuffix') + name.slice(dot) : name + L.t('copySuffix');
      }
      const clone = (s, p, nm) => {
        const c = mk({ type: s.type, kind: s.kind, parent: p, name: nm, data: s.data == null ? null : JSON.parse(JSON.stringify(s.data)) });
        if (s.type === 'folder') V.list(s.id).forEach((k) => clone(k, c.id, k.name));
        return c;
      };
      const c = clone(src, parent, V.uniqueName(parent, name));
      changed({ parent }); return c;
    },
    trash(id) {
      const n = node(id); if (!n || n.sys) return;
      if (V.inTrash(id)) return V.purge(id);
      n.origParent = n.parent; n.name = V.uniqueName('trash', n.name, id); n.parent = 'trash'; n.trashed = Date.now();
      changed({ id, parent: 'trash', old: n.origParent }); L.emit('vfs-removed', id);
    },
    restore(id) {
      const n = node(id); if (!n) return;
      const to = n.origParent && node(n.origParent) && !V.inTrash(n.origParent) ? n.origParent : 'documents';
      n.name = V.uniqueName(to, n.name, id); n.parent = to; delete n.origParent; delete n.trashed;
      changed({ id, parent: to });
    },
    purge(id) {
      const rm = (nid) => { V.list(nid).forEach((k) => rm(k.id)); delete fs.nodes[nid]; L.emit('vfs-removed', nid); };
      const n = node(id); if (!n || n.sys) return; rm(id); changed({ parent: n.parent });
    },
    emptyTrash() { V.list('trash').forEach((n) => { const rm = (nid) => { V.list(nid).forEach((k) => rm(k.id)); delete fs.nodes[nid]; L.emit('vfs-removed', nid); }; rm(n.id); }); changed({ parent: 'trash' }); },
    recent(limit = 5) {
      return Object.values(fs.nodes).filter((n) => n.type === 'file' && !V.inTrash(n.id)).sort((a, b) => b.mtime - a.mtime).slice(0, limit);
    },
    search(q, limit = 8) {
      q = q.toLowerCase();
      return Object.values(fs.nodes).filter((n) => !n.sys && !V.inTrash(n.id) && n.name.toLowerCase().includes(q)).slice(0, limit);
    },
    size(n) { try { return n.data == null ? 0 : (typeof n.data === 'string' ? n.data.length : JSON.stringify(n.data).length); } catch (e) { return 0; } },
    totalSize() { try { return JSON.stringify(fs).length; } catch (e) { return 0; } },

    /* open a node in its app */
    open(n) {
      if (!n) return;
      if (n.type === 'folder') return L.wm.launch('files', { folder: n.id });
      const app = V.appFor(n);
      if (!app) return L.alert(n.name, L.t('noAppFor'));
      L.wm.launch(app, { fileId: n.id });
    },

    /* export a node as a real file download */
    download(n) {
      if (n.type === 'folder') return;
      let blob;
      if (n.kind === 'image' && typeof n.data === 'string' && n.data.startsWith('data:')) {
        const [meta, b64] = n.data.split(',');
        const mime = meta.slice(5).split(';')[0];
        const bin = atob(b64); const arr = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
        blob = new Blob([arr], { type: mime });
      } else if (n.kind === 'text') blob = new Blob([n.data || ''], { type: 'text/plain' });
      else blob = new Blob([JSON.stringify({ lumen: n.kind, version: 1, data: n.data })], { type: 'application/json' });
      L.downloadBlob(blob, n.name);
    },

    /* import real files from the computer */
    async importFiles(files, parent) {
      const made = [];
      for (const f of files) {
        const lower = f.name.toLowerCase();
        try {
          if (/\.(png|jpe?g|gif|webp|svg)$/.test(lower)) {
            const url = await L.compressImage(await L.readFile(f, 'dataURL'));
            made.push(V.createFile(parent, f.name, 'image', url));
          } else if (/\.(ldoc|lslide|lsheet)$/.test(lower)) {
            const j = JSON.parse(await L.readFile(f));
            made.push(V.createFile(parent, f.name, V.kindFromName(f.name), j.data !== undefined ? j.data : j));
          } else if (/\.csv$/.test(lower)) {
            const sheet = L.csvToSheet ? L.csvToSheet(await L.readFile(f)) : null;
            if (sheet) made.push(V.createFile(parent, f.name.replace(/\.csv$/i, '.lsheet'), 'sheet', sheet));
          } else if (/\.(txt|md|text|json|js|css|html)$/.test(lower) || (f.type && f.type.startsWith('text/'))) {
            made.push(V.createFile(parent, f.name.replace(/\.(json|js|css|html|text)$/i, '$&'), 'text', await L.readFile(f)));
          } else {
            L.toast(L.t('unsupported', { name: f.name }));
          }
        } catch (e) { console.error(e); L.toast(L.t('importFailed', { name: f.name })); }
      }
      if (made.length) L.toast(L.t('imported', { n: made.length }));
      return made;
    }
  });

  L.i18n.add({
    ja: { noAppFor: 'このファイルを開けるアプリがありません。', unsupported: '「{name}」は読み込めない形式です', importFailed: '「{name}」の読み込みに失敗しました', imported: '{n}件のファイルを読み込みました' },
    en: { noAppFor: 'No app can open this file.', unsupported: '“{name}” is not a supported format', importFailed: 'Could not import “{name}”', imported: 'Imported {n} file(s)' }
  });
})();
