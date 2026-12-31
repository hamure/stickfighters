  // ------------------------------------------------------------ 도구
  setTool(t) {
    if (this.tool === 'polygon' && t !== 'polygon') this.cancelPolygon();
    this.tool = t;
    const c = this.canvas, drawing = t === 'draw';
    c.isDrawingMode = drawing;
    if (drawing) this.applyBrush();
    const creating = !['select', 'draw'].includes(t);
    c.selection = t === 'select'; c.skipTargetFind = creating; c.defaultCursor = t === 'hand' ? 'grab' : creating ? 'crosshair' : 'default';
    if (creating) c.discardActiveObject();
    this.el.querySelectorAll('[data-tool]').forEach((b) => b.classList.toggle('on', b.dataset.tool === t));
    const hints = {
      select: '눌러서 고르기 · 끌어서 여러 개 고르기 · Shift+클릭 추가 선택 · 휠로 확대 · 가운데 단추/스페이스+끌기로 화면 이동',
      hand: '끌어서 화면 이동 · 휠로 확대/축소', block: '끌어서 블럭 그리기 (단단한 장애물 · 옆으로 못 지나가고 위에 올라설 수 있어요)',
      floor: '끌어서 발판 그리기 (아래에서 점프해 통과 · 위에서 ↓로 내려감)', spawn1: '눌러서 플레이어1 시작 위치 놓기', spawn2: '눌러서 플레이어2 시작 위치 놓기',
      rect: '끌어서 사각형', circle: '끌어서 원 (Shift: 정원)', triangle: '끌어서 삼각형', star: '끌어서 별', polygon: '눌러서 꼭짓점 찍기 · 더블클릭/Enter 로 완성 · Esc 취소',
      line: '끌어서 선 (Shift: 45° 단위)', arrow: '끌어서 화살표', text: '눌러서 글자 넣기 → 바로 입력', draw: '자유롭게 그리기 · 오른쪽에서 붓 종류·색·굵기',
      sticker: '오른쪽에서 스티커를 골라 넣어요', image: '이미지 파일을 고르거나 화면에 끌어다 놓으세요'
    };
    this.hint(hints[t] || '');
    this.renderSide();
  }
  applyBrush() {
    const c = this.canvas, b = this.brush;
    const br = b.kind === 'circle' ? new CircleBrush(c) : b.kind === 'spray' ? new SprayBrush(c) : new PencilBrush(c);
    br.color = b.color; br.width = b.width;
    if (b.kind === 'spray') { br.density = 24; br.dotWidth = Math.max(1, b.width / 6); }
    c.freeDrawingBrush = br;
  }
  scenePt(e) { const p = this.canvas.getScenePoint(e); return { x: p.x, y: p.y }; }
  snapV(v) { return this.grid ? Math.round(v / GRID) * GRID : Math.round(v); }
  onDown(o) {
    const e = o.e, p = this.scenePt(e);
    if (this.tool === 'hand' || e.button === 1 || this.spaceDown) { this.panning = { x: e.clientX, y: e.clientY }; this.canvas.setCursor('grabbing'); return; }
    if (this.tool === 'polygon') { this.polyPts = this.polyPts || []; this.polyPts.push({ x: this.snapV(p.x), y: this.snapV(p.y) }); this.canvas.requestRenderAll(); return; }
    if (this.tool === 'spawn1' || this.tool === 'spawn2') { this.placeSpawn(this.tool === 'spawn1' ? 'P1' : 'P2', p); return; }
    if (this.tool === 'text') { this.addText(p); return; }
    if (this.tool === 'image') { this.pickFile('image/*,.svg'); this.setTool('select'); return; }
    if (this.tool === 'sticker') { return; }
    if (['block', 'floor', 'rect', 'circle', 'triangle', 'star', 'line', 'arrow'].includes(this.tool)) {
      this.drag = { x0: this.snapV(p.x), y0: this.snapV(p.y), obj: null };
    }
  }
  onMove(o) {
    const e = o.e, p = this.scenePt(e);
    $(this.el, '[data-k=pos]').textContent = 'x ' + Math.round(p.x) + ', y ' + Math.round(p.y);
    if (this.panning) {
      const v = this.canvas.viewportTransform; v[4] += e.clientX - this.panning.x; v[5] += e.clientY - this.panning.y;
      this.pan.x += e.clientX - this.panning.x; this.pan.y += e.clientY - this.panning.y;
      this.panning = { x: e.clientX, y: e.clientY }; this.canvas.setViewportTransform(v); return;
    }
    if (this.tool === 'polygon' && this.polyPts) { this.polyHover = p; this.canvas.requestRenderAll(); return; }
    if (!this.drag) return;
    const d = this.drag, x1 = this.snapV(p.x), y1 = this.snapV(p.y);
    let L = Math.min(d.x0, x1), T = Math.min(d.y0, y1), Wd = Math.abs(x1 - d.x0), Hd = Math.abs(y1 - d.y0);
    if (e.shiftKey && ['circle', 'rect', 'star', 'triangle'].includes(this.tool)) { const s = Math.max(Wd, Hd); Wd = Hd = s; L = x1 < d.x0 ? d.x0 - s : d.x0; T = y1 < d.y0 ? d.y0 - s : d.y0; }
    if (d.obj) this.canvas.remove(d.obj);
    d.obj = this.makeShape(this.tool, L, T, Math.max(4, Wd), Math.max(4, Hd), { x1: d.x0, y1: d.y0, x2: x1, y2: y1, shift: e.shiftKey });
    if (d.obj) { d.obj.set({ opacity: 0.7 }); this.loading = true; this.canvas.add(d.obj); this.loading = false; }
  }
  onUp(o) {
    if (this.panning) { this.panning = null; this.canvas.setCursor(this.tool === 'hand' ? 'grab' : 'default'); return; }
    if (!this.drag) return;
    const d = this.drag; this.drag = null;
    let obj = d.obj;
    if (obj) { this.loading = true; this.canvas.remove(obj); this.loading = false; }
    const p = this.scenePt(o.e), tiny = Math.abs(this.snapV(p.x) - d.x0) < 12 && Math.abs(this.snapV(p.y) - d.y0) < 12;
    if (tiny) {
      if (this.tool === 'line' || this.tool === 'arrow') { this.toast('선은 끌어서 그려요'); return; }
      const dw = this.tool === 'block' ? 200 : this.tool === 'floor' ? 280 : 160, dh = this.tool === 'block' ? 160 : 160;
      obj = this.makeShape(this.tool, d.x0 - dw / 2, this.tool === 'block' ? Math.min(d.y0, GROUND - dh) : d.y0 - dh / 2, dw, dh, {});
    } else if (obj) obj.set({ opacity: 1 });
    if (!obj) return;
    if (obj.sfKind === 'block' || obj.sfKind === 'floor') normalizeGameplayObject(obj);
    this.canvas.add(obj); this.canvas.setActiveObject(obj); this.setTool('select');
  }
  makeShape(tool, L, T, Wd, Hd, ex) {
    const D = this.newDefaults, base = { originX: 'left', originY: 'top', left: L, top: T, sfLayer: 'back' };
    const deco = { fill: D.fill, stroke: D.stroke, strokeWidth: D.strokeWidth, strokeUniform: true };
    switch (tool) {
      case 'block': return makeBlock({ left: L, top: T, width: Math.max(40, Wd), height: Math.max(30, Hd), sfColor: D.blockColor, sfStyle: D.blockStyle });
      case 'floor': return makeFloor({ left: L, top: T, width: Math.max(80, Wd), sfColor: D.floorColor, sfStyle: D.floorStyle });
      case 'rect': return new Rect({ ...base, ...deco, width: Wd, height: Hd, rx: 0, ry: 0, sfName: '사각형' });
      case 'circle': return new Ellipse({ ...base, ...deco, rx: Wd / 2, ry: Hd / 2, sfName: Wd === Hd ? '원' : '타원' });
      case 'triangle': return new Triangle({ ...base, ...deco, width: Wd, height: Hd, sfName: '삼각형' });
      case 'star': { const pts = starPoints(1, 0.45, 5).map((q) => ({ x: (q.x + 1) / 2 * Wd, y: (q.y + 1) / 2 * Hd })); return new Polygon(pts, { ...base, ...deco, sfName: '별' }); }
      case 'line': case 'arrow': {
        let { x1, y1, x2, y2 } = ex;
        if (ex.shift) { const a = Math.round(Math.atan2(y2 - y1, x2 - x1) / (Math.PI / 4)) * (Math.PI / 4), len = Math.hypot(x2 - x1, y2 - y1); x2 = x1 + Math.cos(a) * len; y2 = y1 + Math.sin(a) * len; }
        if (tool === 'line') return new Line([x1, y1, x2, y2], { stroke: D.lineColor, strokeWidth: D.lineWidth, strokeLineCap: 'round', sfName: '선', sfLayer: 'back' });
        const a = Math.atan2(y2 - y1, x2 - x1), hl = Math.max(18, D.lineWidth * 3), hw = Math.max(12, D.lineWidth * 2.2);
        const bx = x2 - Math.cos(a) * hl, by = y2 - Math.sin(a) * hl;
        const d = `M ${x1} ${y1} L ${bx} ${by} M ${x2} ${y2} L ${bx + Math.cos(a + Math.PI / 2) * hw} ${by + Math.sin(a + Math.PI / 2) * hw} L ${bx - Math.cos(a + Math.PI / 2) * hw} ${by - Math.sin(a + Math.PI / 2) * hw} Z`;
        return new Path(d, { stroke: D.lineColor, strokeWidth: D.lineWidth, fill: D.lineColor, strokeLineCap: 'round', strokeLineJoin: 'round', sfName: '화살표', sfLayer: 'back' });
      }
    }
    return null;
  }
  placeSpawn(label, p) {
    const old = this.canvas.getObjects().find((o) => o.sfKind === 'spawn' && o.sfLabel === label);
    const x = Math.max(WALL_L, Math.min(WALL_R, this.snapV(p.x)));
    if (old) { old.set({ left: x - 45, top: Math.min(GROUND, this.snapV(p.y)) - 300 }); old.setCoords(); this.canvas.setActiveObject(old); this.changed(); this.canvas.requestRenderAll(); }
    else { const s = makeSpawn(label, x); s.set({ top: Math.min(GROUND, this.snapV(p.y)) - 300 }); this.canvas.add(s); this.canvas.setActiveObject(s); }
    this.setTool('select');
  }
  addText(p) {
    const t = new IText('글자를 입력하세요', { left: this.snapV(p.x), top: this.snapV(p.y), originX: 'left', originY: 'top', fontFamily: FONTS[0][0], fontSize: 64, fill: '#222222', stroke: '#ffffff', strokeWidth: 0, paintFirst: 'stroke', sfName: '글자', sfLayer: 'back' });
    this.canvas.add(t); this.canvas.setActiveObject(t); this.setTool('select');
    t.enterEditing(); t.selectAll();
  }
  finishPolygon() {
    const pts = this.polyPts || [];
    if (pts.length >= 3) {
      const D = this.newDefaults;
      const poly = new Polygon(pts.map((q) => ({ x: q.x, y: q.y })), { fill: D.fill, stroke: D.stroke, strokeWidth: D.strokeWidth, strokeUniform: true, sfName: '다각형', sfLayer: 'back' });
      this.canvas.add(poly); this.canvas.setActiveObject(poly);
    } else this.toast('꼭짓점을 3개 이상 찍어 주세요');
    this.polyPts = null; this.polyHover = null; this.setTool('select');
  }
  cancelPolygon() { this.polyPts = null; this.polyHover = null; this.canvas.requestRenderAll(); }
  addSticker(kind) {
    const vc = this.viewCenter(), sketch = this.stage.base === 'paper' || this.stage.base === 'plain';
    const o = makeSticker(kind, this.snapV(vc.x), kind === 'cloud' || kind === 'sun' ? this.snapV(Math.min(vc.y, 400)) : GROUND, sketch);
    if (!o) return;
    o.set({ sfLayer: 'back' }); this.canvas.add(o); this.canvas.setActiveObject(o); this.canvas.requestRenderAll(); this.setTool('select');
  }
  viewCenter() { const c = this.canvas, v = c.viewportTransform; return { x: (c.getWidth() / 2 - v[4]) / v[0], y: (c.getHeight() / 2 - v[5]) / v[3] }; }
