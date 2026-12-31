  // ------------------------------------------------------------ UI 연결
  bindUI() {
    const el = this.el;
    el.addEventListener('click', async (e) => {
      const md = e.target.closest('[data-mode]'); if (md) { this.setMode(md.dataset.mode); return; }
      const tb = e.target.closest('[data-tab]'); if (tb) { this.setTab(tb.dataset.tab); return; }
      const tl = e.target.closest('[data-tool]'); if (tl) { if (!this.noCanvas()) this.setTool(tl.dataset.tool); return; }
      const b = e.target.closest('[data-act]'); if (!b) return;
      const a = b.dataset.act;
      if (a === 'library') this.showLibrary(false);
      else if (a === 'new') { if (await this.confirmDiscard()) this.showLibrary(false); }
      else if (a === 'save') this.save(false);
      else if (a === 'saveas') this.save(true);
      else if (a === 'undo') this.undo(); else if (a === 'redo') this.redo();
      else if (a === 'export' && this.mode === 'veh') { this.commitCanvas(); const v = sanitizeVeh(JSON.parse(JSON.stringify(this.v))); saveFile(safeName(v.name) + '.json', vehFileText([v])).then(() => this.toast('탈것 파일(JSON)로 내보냈어요')); }
      else if (a === 'export') { this.commitCanvas(); const c = sanitize(clone(this.ch)); if (this.ch.builtin) { c.builtin = true; c.id = c.base; } saveFile(safeName(c.name) + '.json', charFileText([c])).then(() => this.toast('캐릭터 파일(JSON)로 내보냈어요')); }
      else if (a === 'import') this.pickFile();
      else if (a === 'help') this.showHelp();
      else if (a === 'tune') this.toggleTune();
      else if (a === 'random') { if (this.mode !== 'char') return; this.commitCanvas(); randomize(this); const keep = { id: this.ch.id, builtin: this.ch.builtin, base: this.ch.base }; this.ch = Object.assign(sanitize(Object.assign(clone(this.ch), keep)), { builtin: keep.builtin }); this.touchedColor = true; this.setNameField(this.ch.name); this.renderTabs(); this.markDirty(); this.updatePreviewChar(); this.setTab(this.tabsList().some((t) => t[0] === this.tab) ? this.tab : 'info', true); this.toast('🎲 무작위 캐릭터!'); }
      else if (a === 'card') { this.updatePreviewChar(); const cv = cardCanvas(this, (c) => { bindCanvas(c); figure(PO[CINFO[PREVIEW_KEY].pose] || PO.IDLE, 360, 540, 0.95, PREVIEW_KEY, 1, CINFO[PREVIEW_KEY].wpn); }, bindCanvas); cv.toBlob((b) => { if (b) b.arrayBuffer().then((buf) => saveFile(safeName(this.ch.name) + '_카드.png', new Uint8Array(buf), 'image/png')).then(() => this.toast('캐릭터 카드를 저장했어요')); }, 'image/png'); }
      else if (a === 'train') { if ((this.dirty || !this.savedOnce) && !(await this.save(false))) return; this.opts.onTest && this.opts.onTest(this.ch.builtin ? this.ch.base : this.ch.id, 'train'); }
      else if (a === 'drive') { if ((this.dirty || !this.savedOnce) && !(await this.save(false))) return; this.opts.onTest && this.opts.onTest(this.lastCharKey || localStorage.getItem('sf2_chared_last') || 'orange', 'drive', this.v.builtin ? this.v.base : this.v.id); }
      else if (a === 'test') { if ((this.dirty || !this.savedOnce) && !(await this.save(false))) return; this.opts.onTest && this.opts.onTest(this.ch.builtin ? this.ch.base : this.ch.id); }
      else if (a === 'exit') { if (await this.confirmDiscard()) this.opts.onExit && this.opts.onExit(); }
    });
    $(el, '[data-k=name]').addEventListener('input', (e) => { if (this.mode === 'veh') this.v.name = e.target.value.slice(0, 10); else this.ch.name = e.target.value.slice(0, 10); this.markDirty(); this.updatePreviewChar(); });
    $(el, '[data-k=file]').addEventListener('change', (e) => { const f = e.target.files && e.target.files[0]; if (f) this.importFile(f); });
  }
  handleKey(e) {
    if (this.dialogOpen) return;
    const tag = (e.target && e.target.tagName) || '';
    const tg = e.target, typing = tag && (tg.tagName === 'TEXTAREA' || tg.isContentEditable || (tg.tagName === 'INPUT' && /^(text|search|number|email|url|password|)$/i.test(tg.type || '')));
    if (typing) { if (e.key === 'Escape') tg.blur(); return; }
    if (tag === 'INPUT' || tag === 'SELECT' || tag === 'BUTTON') { if (e.key === 'Delete' || e.key === 'Backspace' || e.key === 'Escape' || e.ctrlKey || e.metaKey) tg.blur(); else if (e.key.startsWith('Arrow') || e.key === ' ' || e.key === 'Enter') return; }
    if (this.modal) { if (e.key === 'Escape' && this.modal) { const first = !this.savedOnce && !this.dirty; if (!first) this.closeModal(); } return; }
    const k = e.key, ctrlK = e.ctrlKey || e.metaKey, stop = () => { e.preventDefault(); e.stopPropagation(); };
    if (ctrlK) {
      const kk = k.toLowerCase();
      if (kk === 's') { stop(); this.save(false); return; }
      if (this.noCanvas()) return;
      if (kk === 'z' && !e.shiftKey) { stop(); this.undo(); } else if (kk === 'y' || (kk === 'z' && e.shiftKey)) { stop(); this.redo(); }
      else if (kk === 'd' || kk === 'c') { stop(); this.copySel(kk === 'd' ? 20 : 0); }
      else if (kk === 'g') { stop(); this.arrange(e.shiftKey ? 'ungroup' : 'group'); }
      else if (kk === 'a') { stop(); const objs = this.canvas.getObjects(); if (objs.length) { this.canvas.setActiveObject(objs.length > 1 ? new ActiveSelection(objs, { canvas: this.canvas }) : objs[0]); this.canvas.requestRenderAll(); this.renderSide(); } }
      return;
    }
    if (this.noCanvas()) return;
    if (k === 'Delete' || k === 'Backspace') { stop(); this.deleteSel(); return; }
    if (k === 'Escape') { stop(); this.cancelPolygon(); this.canvas.discardActiveObject(); this.setTool('select'); this.canvas.requestRenderAll(); return; }
    if (k === 'Enter' && this.tool === 'polygon') { stop(); this.finishPolygon(); return; }
    const a = this.canvas.getActiveObject();
    if (k.startsWith('Arrow') && a) { stop(); const s = e.shiftKey ? 10 : 2; a.set({ left: a.left + (k === 'ArrowLeft' ? -s : k === 'ArrowRight' ? s : 0), top: a.top + (k === 'ArrowUp' ? -s : k === 'ArrowDown' ? s : 0) }); a.setCoords(); this.canvas.requestRenderAll(); this.changed(); return; }
    const map = { v: 'select', r: 'rect', o: 'circle', e: 'ellipse', p: 'polygon', l: 'line', d: 'draw', x: 'erase' };
    if (map[k.toLowerCase()]) { stop(); this.setTool(map[k.toLowerCase()]); }
  }
}

export function openCharEditor(root, o) { const ed = new CharEditor(root, o); window.__charEditor = ed; return ed; }
export { compileCanvas, util as fabricUtil, Path };
