  // ------------------------------------------------------------ UI 연결
  bindUI() {
    const el = this.el;
    el.addEventListener('click', (e) => {
      const t = e.target.closest('[data-tool]'); if (t) { this.setTool(t.dataset.tool); if (t.dataset.tool === 'image') this.pickFile('image/*,.svg'); return; }
      const a = e.target.closest('[data-act]'); if (!a) return;
      const act = a.dataset.act;
      if (act === 'library') this.showLibrary();
      else if (act === 'new') this.confirmDiscard().then((ok) => { if (ok) this.loadStage(this.blankStage()); });
      else if (act === 'save') this.save();
      else if (act === 'saveas') this.saveAs();
      else if (act === 'undo') this.undo();
      else if (act === 'redo') this.redoAct();
      else if (act === 'export') this.popMenu(a, [['JSON (다시 불러오기용)', () => this.exportAs('json')], ['PNG 그림', () => this.exportAs('png')], ['SVG 벡터 그림', () => this.exportAs('svg')]]);
      else if (act === 'import') this.pickFile();
      else if (act === 'help') this.showHelp();
      else if (act === 'fit') this.resetView();
      else if (act === 'test') this.save().then((ok) => { if (ok && this.opts.onTest) this.opts.onTest(this.stage.id); });
      else if (act === 'exit') this.confirmDiscard().then((ok) => { if (ok && this.opts.onExit) this.opts.onExit(); });
    });
    $(el, '[data-k=name]').addEventListener('input', (e) => { this.stage.name = e.target.value.slice(0, 24); this.setDirty(true); });
    $(el, '[data-k=file]').addEventListener('change', (e) => { if (e.target.files.length) this.importFiles(e.target.files); });
    el.querySelectorAll('[data-opt]').forEach((cb) => cb.addEventListener('change', () => {
      const k = cb.dataset.opt; if (k === 'grid') this.grid = cb.checked; if (k === 'guides') this.guides = cb.checked; if (k === 'helpers') this.showHelpers = cb.checked; this.canvas.requestRenderAll();
    }));
    if (window.ResizeObserver) { this.ro = new ResizeObserver(() => this.fit()); this.ro.observe($(el, '.sfe-stage')); }
  }
  handleKey(e) {
    if (this.dialogOpen) return;
    if (this.modal && e.key === 'Escape') { if (!this.libOpen || this.stage) this.closeModal(); return; }
    const tg = e.target, typing = tg && (tg.tagName === 'TEXTAREA' || tg.isContentEditable || (tg.tagName === 'INPUT' && /^(text|search|number|email|url|password|)$/i.test(tg.type || '')));
    if (tg && !typing && (tg.tagName === 'INPUT' || tg.tagName === 'SELECT') && (e.key === 'Delete' || e.key === 'Backspace' || e.key === 'Escape')) tg.blur();
    const a = this.canvas.getActiveObject(), editingText = a && a.isEditing;
    if (typing || editingText || this.modal) return;
    const k = e.key, ctrl = e.ctrlKey || e.metaKey;
    const stop = () => { e.preventDefault(); e.stopPropagation(); };
    if (k === ' ') { this.spaceDown = true; stop(); window.addEventListener('keyup', this.spaceUp = (ev) => { if (ev.key === ' ') { this.spaceDown = false; window.removeEventListener('keyup', this.spaceUp); } }); return; }
    if (ctrl) {
      const kk = k.toLowerCase();
      if (kk === 'z' && !e.shiftKey) { stop(); this.undo(); } else if (kk === 'y' || (kk === 'z' && e.shiftKey)) { stop(); this.redoAct(); }
      else if (kk === 'c') { stop(); this.copy(); } else if (kk === 'v') { stop(); this.paste(); } else if (kk === 'd') { stop(); this.duplicate(); }
      else if (kk === 'g') { stop(); if (e.shiftKey) this.ungroup(); else this.group(); }
      else if (kk === 'a') { stop(); this.selectAll(); } else if (kk === 's') { stop(); this.save(); }
      return;
    }
    if (k === 'Delete' || k === 'Backspace') { stop(); this.deleteSelection(); return; }
    if (k === 'Escape') { stop(); if (this.tool === 'polygon' && this.polyPts) this.cancelPolygon(); this.canvas.discardActiveObject(); this.setTool('select'); this.canvas.requestRenderAll(); return; }
    if (k === 'Enter' && this.tool === 'polygon') { stop(); this.finishPolygon(); return; }
    if (k.startsWith('Arrow') && a) {
      stop(); const s = e.shiftKey ? 10 : 1, dx = k === 'ArrowLeft' ? -s : k === 'ArrowRight' ? s : 0, dy = k === 'ArrowUp' ? -s : k === 'ArrowDown' ? s : 0;
      this.selected().forEach(() => {}); a.set({ left: a.left + dx, top: a.top + dy }); a.setCoords(); this.canvas.requestRenderAll(); this.renderSide(); this.changed(); return;
    }
    const map = { v: 'select', h: 'hand', b: 'block', f: 'floor', r: 'rect', o: 'circle', l: 'line', t: 'text', d: 'draw', p: 'polygon', 1: 'spawn1', 2: 'spawn2' };
    if (map[k.toLowerCase()]) { stop(); this.setTool(map[k.toLowerCase()]); return; }
    if (k === '0') { stop(); this.resetView(); }
  }
  selectAll() {
    const objs = this.canvas.getObjects().filter((o) => o.selectable && o.visible);
    if (!objs.length) return;
    this.canvas.discardActiveObject();
    this.canvas.setActiveObject(objs.length === 1 ? objs[0] : new ActiveSelection(objs, { canvas: this.canvas }));
    this.canvas.requestRenderAll();
  }
