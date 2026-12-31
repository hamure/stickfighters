  // ------------------------------------------------------------ 캔버스
  setupCanvas() {
    const el = $(this.el, '.sfe-stage canvas');
    const c = this.canvas = new Canvas(el, { preserveObjectStacking: true, selection: true, stopContextMenu: true, fireRightClick: true, enableRetinaScaling: true, targetFindTolerance: 6, uniformScaling: false });
    c.selectionColor = 'rgba(58,208,180,0.12)'; c.selectionBorderColor = '#3ad0b4'; c.selectionLineWidth = 2;
    c.on('after:render', (opt) => this.drawHelpers(opt.ctx || c.getContext()));
    c.on('object:added', (e) => { this.decorate(e.target); this.changed(); });
    c.on('object:removed', () => this.changed());
    c.on('object:modified', (e) => { this.afterModify(e.target); this.changed(); });
    c.on('object:moving', (e) => this.onMoving(e));
    c.on('object:scaling', (e) => this.onScaling(e));
    c.on('selection:created', () => this.renderSide());
    c.on('selection:updated', () => this.renderSide());
    c.on('selection:cleared', () => this.renderSide());
    c.on('text:changed', () => this.changed());
    c.on('path:created', (e) => { const p = e.path; p.set({ sfName: '그림', strokeLineCap: 'round', strokeLineJoin: 'round' }); this.decorate(p); this.changed(); });
    c.on('mouse:down', (o) => { blurInputs(); this.onDown(o); });
    c.on('mouse:move', (o) => this.onMove(o));
    c.on('mouse:up', (o) => this.onUp(o));
    c.on('mouse:dblclick', () => { if (this.tool === 'polygon') this.finishPolygon(); });
    c.on('mouse:wheel', (o) => {
      const e = o.e; e.preventDefault(); e.stopPropagation();
      const z = Math.max(0.25, Math.min(6, this.userZoom * Math.pow(0.999, e.deltaY)));
      const vp = c.getViewportPoint(e);
      c.zoomToPoint(new Point(vp.x, vp.y), this.baseZoom * z);
      this.userZoom = z; this.updateZoomLabel();
    });
    // 드래그&드롭 가져오기
    const st = $(this.el, '.sfe-stage');
    st.addEventListener('dragover', (e) => { e.preventDefault(); });
    st.addEventListener('drop', (e) => { e.preventDefault(); if (e.dataTransfer && e.dataTransfer.files.length) this.importFiles(e.dataTransfer.files); });
    // 개체 위 삭제/복제 단추 (Fabric 사용자 컨트롤)
    const icon = (ch, bg) => (ctx, left, top) => { ctx.save(); ctx.translate(left, top); ctx.fillStyle = bg; ctx.beginPath(); ctx.arc(0, 0, 11, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#fff'; ctx.font = 'bold 14px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(ch, 0, 1); ctx.restore(); };
    this.delControl = new Control({ x: 0.5, y: -0.5, offsetX: 14, offsetY: -14, cursorStyle: 'pointer', sizeX: 22, sizeY: 22, render: icon('✕', '#d23a2a'), mouseUpHandler: () => { this.deleteSelection(); return true; } });
    this.dupControl = new Control({ x: -0.5, y: -0.5, offsetX: -14, offsetY: -14, cursorStyle: 'copy', sizeX: 22, sizeY: 22, render: icon('⧉', '#2a6ad8'), mouseUpHandler: () => { this.duplicate(); return true; } });
  }
  decorate(o) {
    if (!o || o.__sfDecorated) return;
    o.__sfDecorated = true;
    o.set({ borderColor: '#3ad0b4', cornerColor: '#ffffff', cornerStrokeColor: '#1aa08a', cornerStyle: 'circle', transparentCorners: false, cornerSize: 11, borderScaleFactor: 1.5 });
    if (o.sfKind !== 'spawn') o.controls = { ...o.controls, sfDel: this.delControl, sfDup: this.dupControl };
    if (o.sfKind === 'block' || o.sfKind === 'floor' || o.sfKind === 'spawn') o.setControlVisible && o.setControlVisible('mtr', false);
    if (o.sfKind === 'floor') { ['mt', 'mb', 'tl', 'tr', 'bl', 'br'].forEach((k) => o.setControlVisible(k, false)); }
    if (o.sfLocked) this.applyLock(o, true);
  }
  fit() {
    const box = $(this.el, '.sfe-stage').getBoundingClientRect();
    const cw = Math.max(200, box.width), ch = Math.max(150, box.height);
    this.canvas.setDimensions({ width: cw, height: ch });
    this.baseZoom = Math.min(cw / W, ch / H) * 0.96;
    const z = this.baseZoom * this.userZoom;
    this.canvas.setViewportTransform([z, 0, 0, z, (cw - W * z) / 2 + this.pan.x, (ch - H * z) / 2 + this.pan.y]);
    this.updateZoomLabel();
    this.canvas.requestRenderAll();
  }
  resetView() { this.userZoom = 1; this.pan = { x: 0, y: 0 }; this.fit(); }
  updateZoomLabel() { $(this.el, '[data-k=zoom]').textContent = Math.round(this.userZoom * 100) + '%'; }
  drawHelpers(ctx) {
    const c = this.canvas, v = c.viewportTransform;
    ctx.save(); ctx.transform(v[0], v[1], v[2], v[3], v[4], v[5]);
    // 화면 밖 어둡게
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(-4000, -4000, 4000, H + 8000); ctx.fillRect(W, -4000, 4000, H + 8000); ctx.fillRect(0, -4000, W, 4000); ctx.fillRect(0, H, W, 4000);
    if (this.showHelpers) {
      if (this.grid && this.userZoom >= 0.6) {
        ctx.strokeStyle = 'rgba(60,140,255,0.13)'; ctx.lineWidth = 1 / v[0];
        for (let x = 0; x <= W; x += 60) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
        for (let y = GROUND % 60; y <= H; y += 60) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
      }
      ctx.setLineDash([12, 10]); ctx.lineWidth = 2 / v[0];
      ctx.strokeStyle = 'rgba(255,90,60,0.75)'; ctx.beginPath(); ctx.moveTo(0, GROUND - 380); ctx.lineTo(W, GROUND - 380); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,226,60,0.8)'; ctx.beginPath(); ctx.moveTo(0, GROUND); ctx.lineTo(W, GROUND); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.beginPath(); ctx.moveTo(WALL_L, 0); ctx.lineTo(WALL_L, H); ctx.moveTo(WALL_R, 0); ctx.lineTo(WALL_R, H); ctx.stroke();
      ctx.setLineDash([]);
      ctx.font = `bold ${Math.round(18 / v[0])}px sans-serif`; ctx.fillStyle = 'rgba(255,120,90,0.95)'; ctx.textBaseline = 'bottom';
      ctx.fillText('↑ 바닥에서 점프로 오를 수 있는 높이 (380)', 10, GROUND - 384);
      ctx.fillStyle = 'rgba(255,226,60,0.95)'; ctx.fillText('바닥 (y 900)', 10, GROUND - 4);
    }
    if (this.guideLines.length) {
      ctx.strokeStyle = '#ff2a8a'; ctx.lineWidth = 1.5 / v[0];
      this.guideLines.forEach((g) => { ctx.beginPath(); if (g.v) { ctx.moveTo(g.v, -2000); ctx.lineTo(g.v, H + 2000); } else { ctx.moveTo(-2000, g.h); ctx.lineTo(W + 2000, g.h); } ctx.stroke(); });
    }
    if (this.polyPts && this.polyPts.length) {
      ctx.strokeStyle = '#ff2a8a'; ctx.lineWidth = 3 / v[0]; ctx.beginPath();
      this.polyPts.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
      if (this.polyHover) ctx.lineTo(this.polyHover.x, this.polyHover.y);
      ctx.stroke(); ctx.fillStyle = '#fff'; this.polyPts.forEach((p) => { ctx.beginPath(); ctx.arc(p.x, p.y, 5 / v[0], 0, Math.PI * 2); ctx.fill(); });
    }
    ctx.restore();
  }
