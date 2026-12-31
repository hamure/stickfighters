  // ------------------------------------------------------------ 되돌리기 (현재 그림판)
  snapshot() {
    if (this.loading || this.noCanvas()) return;
    const s = JSON.stringify(this.canvas.toObject());
    if (this.history[this.history.length - 1] === s) return;
    this.history.push(s); if (this.history.length > 60) this.history.shift(); this.redoStack = [];
  }
  async restore(s) {
    this.loading = true; await this.canvas.loadFromJSON(JSON.parse(s)); this.loading = false;
    this.canvas.requestRenderAll(); this.commitCanvas(); this.markDirty(); this.updatePreviewChar(); this.renderSide();
  }
  undo() { if (this.history.length < 2) return; this.redoStack.push(this.history.pop()); this.restore(this.history[this.history.length - 1]); }
  redo() { const s = this.redoStack.pop(); if (!s) return; this.history.push(s); this.restore(s); }
  // ------------------------------------------------------------ 도구
  setTool(t) {
    if (this.tool === 'polygon' && t !== 'polygon') this.cancelPolygon();
    this.tool = t; const c = this.canvas;
    c.isDrawingMode = t === 'draw';
    if (t === 'draw') { c.freeDrawingBrush.color = this.brush.color; c.freeDrawingBrush.width = this.brush.width; }
    c.selection = t === 'select'; c.skipTargetFind = t !== 'select' && t !== 'erase'; c.defaultCursor = t === 'select' ? 'default' : 'crosshair';
    c.getObjects().forEach((o) => { o.hoverCursor = t === 'erase' ? 'not-allowed' : null; });
    if (t === 'erase') c.discardActiveObject();
    this.el.querySelectorAll('[data-tool]').forEach((b) => b.classList.toggle('on', b.dataset.tool === t));
    this.hint();
  }
  hint() {
    const H = {
      info: '이름·색·설명을 고르고 가운데 미리보기로 확인하세요. 위의 탭에서 머리 장식·무기·기술을 꾸밀 수 있어요.',
      select: '도형을 눌러 고르고 끌어서 옮겨요. 모서리 점으로 크기·회전. Delete 지우기, Ctrl+D 복제',
      rect: '끌어서 사각형', round: '끌어서 둥근 사각형', circle: '끌어서 원', ellipse: '끌어서 타원', triangle: '끌어서 삼각형', star: '끌어서 별',
      erase: '지울 도형을 누르면 바로 지워져요 (Ctrl+Z 로 되돌리기)', polygon: '점을 하나씩 찍고 Enter 나 두 번 눌러 완성 (Esc 취소)', line: '끌어서 선', draw: '펜으로 자유롭게 그려요 (오른쪽에서 색·굵기)'
    };
    $(this.el, '[data-k=hint]').textContent = this.noCanvas() ? (this.mode === 'veh' ? '탈것의 색·크기·능력치·무기를 고르고 가운데 미리보기로 확인하세요. 「그림」 탭에서 탈것 위에 직접 그릴 수 있어요.' : H.info) : H[this.tool] || '';
  }
  scenePt(e) { const p = this.canvas.getScenePoint(e); return { x: p.x, y: p.y }; }
  style(extra) { return { fill: this.fill, stroke: this.strokeWidth > 0 ? this.stroke : null, strokeWidth: this.strokeWidth, strokeLineJoin: 'round', ...(extra || {}) }; }
  onDown(o) {
    if (this.tool === 'erase') { const t = o.target; if (t && this.canvas.getObjects().indexOf(t) >= 0) { this.canvas.remove(t); this.canvas.discardActiveObject(); this.canvas.requestRenderAll(); this.changed(); this.renderSide(); } return; }
    if (this.noCanvas() || this.tool === 'select' || this.tool === 'draw') return;
    const p = this.scenePt(o.e);
    if (this.tool === 'polygon') { this.addPolyPoint(p); return; }
    this.drag = { x: p.x, y: p.y, obj: null };
  }
  onMove(o) {
    if (this.tool === 'polygon' && this.polyPts) { const p = this.scenePt(o.e); this.polyHover = p; this.updatePolyPreview(); return; }
    if (!this.drag) return;
    const p = this.scenePt(o.e), d = this.drag, x = Math.min(d.x, p.x), y = Math.min(d.y, p.y), w = Math.abs(p.x - d.x), h = Math.abs(p.y - d.y);
    if (!d.obj && w + h < 4) return;
    const c = this.canvas;
    if (d.obj) c.remove(d.obj);
    const t = this.tool; let ob;
    if (t === 'rect' || t === 'round') ob = new Rect({ left: x, top: y, width: Math.max(2, w), height: Math.max(2, h), ...this.style(t === 'round' ? { rx: Math.min(w, h) * 0.25, ry: Math.min(w, h) * 0.25 } : {}) });
    else if (t === 'circle') { const r = Math.max(w, h) / 2; ob = new Circle({ left: d.x + (p.x < d.x ? -r * 2 : 0), top: d.y + (p.y < d.y ? -r * 2 : 0), radius: Math.max(1, r), ...this.style() }); }
    else if (t === 'ellipse') ob = new Ellipse({ left: x, top: y, rx: Math.max(1, w / 2), ry: Math.max(1, h / 2), ...this.style() });
    else if (t === 'triangle') ob = new Triangle({ left: x, top: y, width: Math.max(2, w), height: Math.max(2, h), ...this.style() });
    else if (t === 'star') { const r = Math.max(4, Math.max(w, h) / 2); ob = new Polygon(starPts(r, r * 0.45, 5, x + w / 2, y + h / 2), this.style()); }
    else if (t === 'line') ob = new Line([d.x, d.y, p.x, p.y], { stroke: this.stroke, strokeWidth: Math.max(2, this.strokeWidth), strokeLineCap: 'round' });
    if (ob) { ob.set({ selectable: false, evented: false }); c.add(ob); d.obj = ob; c.requestRenderAll(); }
  }
  onUp() {
    const d = this.drag; this.drag = null;
    if (!d || !d.obj) return;
    d.obj.set({ selectable: true, evented: true }); d.obj.setCoords();
    this.setTool('select'); this.canvas.setActiveObject(d.obj); this.canvas.requestRenderAll(); this.changed(); this.renderSide();
  }
  addPolyPoint(p) {
    if (!this.polyPts) this.polyPts = [];
    const f = this.polyPts[0];
    if (f && this.polyPts.length > 2 && Math.hypot(p.x - f.x, p.y - f.y) < 12 / this.canvas.getZoom()) { this.finishPolygon(); return; }
    this.polyPts.push(p); this.updatePolyPreview();
  }
  updatePolyPreview() {
    const c = this.canvas; if (this.polyLine) c.remove(this.polyLine);
    const pts = (this.polyPts || []).concat(this.polyHover ? [this.polyHover] : []);
    if (pts.length < 2) { this.polyLine = null; c.requestRenderAll(); return; }
    this.polyLine = new Polygon(pts.map((q) => ({ x: q.x, y: q.y })), { fill: 'rgba(255,226,60,0.15)', stroke: '#ffe23c', strokeWidth: 2 / c.getZoom(), selectable: false, evented: false, objectCaching: false });
    c.add(this.polyLine); c.requestRenderAll();
  }
  cancelPolygon() { if (this.polyLine) this.canvas.remove(this.polyLine); this.polyLine = null; this.polyPts = null; this.polyHover = null; this.canvas.requestRenderAll(); }
  finishPolygon() {
    const pts = this.polyPts; this.cancelPolygon();
    if (!pts || pts.length < 3) return;
    const ob = new Polygon(pts.map((q) => ({ x: q.x, y: q.y })), this.style());
    this.canvas.add(ob); this.setTool('select'); this.canvas.setActiveObject(ob); this.changed(); this.renderSide();
  }
  selected() { const a = this.canvas.getActiveObject(); if (!a) return []; return a instanceof ActiveSelection ? a.getObjects() : [a]; }
  async insertTemplate(id) {
    const t = templates(this.space(), this.spaceDef()).find((x) => x[0] === id); if (!t) return;
    const objs = t[1] === undefined ? [] : t[2]();
    objs.forEach((o) => this.canvas.add(o));
    this.canvas.discardActiveObject();
    if (objs.length > 1) this.canvas.setActiveObject(new ActiveSelection(objs, { canvas: this.canvas })); else if (objs[0]) this.canvas.setActiveObject(objs[0]);
    this.canvas.requestRenderAll(); this.changed(); this.renderSide();
  }
  async copySel(dx) {
    const sel = this.selected(); if (!sel.length) return;
    const out = [];
    for (const o of sel) { const c = await o.clone(); out.push(c); }
    this.canvas.discardActiveObject();
    out.forEach((c) => { c.set({ left: c.left + (dx || 20), top: c.top + (dx || 20) }); this.canvas.add(c); });
    if (out.length > 1) this.canvas.setActiveObject(new ActiveSelection(out, { canvas: this.canvas })); else this.canvas.setActiveObject(out[0]);
    this.canvas.requestRenderAll(); this.changed();
  }
  deleteSel() { const sel = this.selected(); if (!sel.length) return; this.canvas.discardActiveObject(); sel.forEach((o) => this.canvas.remove(o)); this.canvas.requestRenderAll(); this.changed(); this.renderSide(); }
  arrange(op) {
    const a = this.canvas.getActiveObject(); if (!a) return; const c = this.canvas;
    const sel = this.selected();
    if (op === 'front') sel.forEach((o) => c.bringObjectToFront(o)); else if (op === 'back') sel.slice().reverse().forEach((o) => c.sendObjectToBack(o));
    else if (op === 'up') sel.forEach((o) => c.bringObjectForward(o)); else if (op === 'down') sel.forEach((o) => c.sendObjectBackwards(o));
    else if (op === 'flipX') a.set({ flipX: !a.flipX }); else if (op === 'flipY') a.set({ flipY: !a.flipY });
    else if (op === 'group' && a instanceof ActiveSelection) { const objs = a.getObjects(); c.discardActiveObject(); objs.forEach((o) => c.remove(o)); const g = new Group(objs); c.add(g); c.setActiveObject(g); }
    else if (op === 'ungroup' && a instanceof Group && !(a instanceof ActiveSelection)) { const objs = a.removeAll(); c.remove(a); objs.forEach((o) => c.add(o)); c.setActiveObject(new ActiveSelection(objs, { canvas: c })); }
    c.requestRenderAll(); this.changed(); this.renderSide();
  }
  applyProp(k, v) {
    const sel = this.selected();
    const each = (o, f) => { if (o instanceof Group) o.getObjects().forEach((q) => each(q, f)); else f(o); };
    if (k === 'fill') { this.fill = v; sel.forEach((o) => each(o, (q) => { if (q.constructor.type !== 'Line' && q.constructor.type !== 'Path') q.set({ fill: v }); else if (q.constructor.type === 'Path' && q.fill) q.set({ fill: v }); })); }
    else if (k === 'nofill') sel.forEach((o) => each(o, (q) => q.set({ fill: null })));
    else if (k === 'stroke') { this.stroke = v; sel.forEach((o) => each(o, (q) => q.set({ stroke: v }))); }
    else if (k === 'strokeWidth') { this.strokeWidth = +v; sel.forEach((o) => each(o, (q) => q.set({ strokeWidth: +v }))); }
    else if (k === 'opacity') sel.forEach((o) => o.set({ opacity: +v }));
    this.canvas.requestRenderAll();
    if (sel.length) this.changed();
  }
