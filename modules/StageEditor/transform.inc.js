  // ------------------------------------------------------------ 이동·크기 보정 (격자, 스마트 가이드, 게임 규칙)
  onMoving(e) {
    const o = e.target; this.guideLines = [];
    if (this.grid && !e.e.altKey) { o.set({ left: this.snapV(o.left), top: this.snapV(o.top) }); }
    if (this.guides && !e.e.altKey) {
      o.setCoords();
      const b = o.getBoundingRect(), xs = [b.left, b.left + b.width / 2, b.left + b.width], ys = [b.top, b.top + b.height / 2, b.top + b.height];
      const tx = [W / 2, WALL_L, WALL_R, 0, W], ty = [GROUND, H / 2, GROUND - 380];
      const act = new Set(this.canvas.getActiveObjects());
      this.canvas.getObjects().forEach((q) => { if (act.has(q) || !q.visible) return; const r = q.getBoundingRect(); tx.push(r.left, r.left + r.width / 2, r.left + r.width); ty.push(r.top, r.top + r.height / 2, r.top + r.height); });
      const th = 8 / this.canvas.viewportTransform[0];
      let bx = null, by = null;
      xs.forEach((x) => tx.forEach((t) => { const d = t - x; if (Math.abs(d) < th && (bx === null || Math.abs(d) < Math.abs(bx.d))) bx = { d, t }; }));
      ys.forEach((y) => ty.forEach((t) => { const d = t - y; if (Math.abs(d) < th && (by === null || Math.abs(d) < Math.abs(by.d))) by = { d, t }; }));
      if (bx) { o.set({ left: o.left + bx.d }); this.guideLines.push({ v: bx.t }); }
      if (by) { o.set({ top: o.top + by.d }); this.guideLines.push({ h: by.t }); }
    }
    if (o.sfKind === 'spawn') { const b = o.getBoundingRect(); if (b.top + b.height > GROUND) o.set({ top: o.top - (b.top + b.height - GROUND) }); }
    o.setCoords();
  }
  onScaling(e) {
    const o = e.target;
    if ((o.sfKind === 'block' || o.sfKind === 'floor') && this.grid) {
      const w = this.snapV(o.width * o.scaleX), h = this.snapV(o.height * o.scaleY);
      o.set({ scaleX: Math.max(40, w) / o.width, scaleY: o.sfKind === 'floor' ? 1 : Math.max(30, h) / o.height });
    }
  }
  afterModify(o) {
    this.guideLines = [];
    const list = o && ctorType(o) === 'ActiveSelection' ? [] : [o];
    list.forEach((q) => { if (q && (q.sfKind === 'block' || q.sfKind === 'floor')) normalizeGameplayObject(q); });
    this.renderSide(); this.canvas.requestRenderAll();
  }
  // ------------------------------------------------------------ 편집 동작
  selected() { return this.canvas.getActiveObjects(); }
  deleteSelection() {
    const objs = this.selected(); if (!objs.length) return;
    this.canvas.discardActiveObject(); objs.forEach((o) => this.canvas.remove(o)); this.canvas.requestRenderAll(); this.renderSide();
  }
  async copy() {
    const a = this.canvas.getActiveObject(); if (!a) return;
    this.clip = await a.clone(SF_PROPS); this.toast('복사했어요 (Ctrl+V 붙여넣기)');
  }
  async paste(offset) {
    if (!this.clip) return;
    const c = await this.clip.clone(SF_PROPS);
    this.canvas.discardActiveObject();
    c.set({ left: c.left + (offset || 30), top: c.top + (offset || 30), evented: true });
    if (ctorType(c) === 'ActiveSelection') {
      c.canvas = this.canvas;
      c.forEachObject((o) => { if (o.sfKind === 'spawn') return; this.canvas.add(o); });
      c.setCoords();
    } else if (c.sfKind !== 'spawn') this.canvas.add(c);
    this.clip.set({ left: this.clip.left + 30, top: this.clip.top + 30 });
    this.canvas.setActiveObject(c); this.canvas.requestRenderAll();
  }
  async duplicate() { await this.copy(); const keep = this.clip; await this.paste(30); this.clip = keep; }
  group() {
    const a = this.canvas.getActiveObject();
    if (!a || ctorType(a) !== 'ActiveSelection') { this.toast('묶을 개체를 두 개 이상 고르세요'); return; }
    const objs = a.getObjects().filter((o) => !isGameplay(o));
    if (objs.length < 2) { this.toast('블럭·발판·시작 위치는 묶을 수 없어요 (장식만 묶어요)'); return; }
    this.canvas.discardActiveObject();
    this.loading = true; objs.forEach((o) => this.canvas.remove(o)); this.loading = false;
    const g = new Group(objs, { sfName: '묶음', sfLayer: objs[0].sfLayer || 'back' });
    this.canvas.add(g); this.canvas.setActiveObject(g); this.canvas.requestRenderAll();
  }
  ungroup() {
    const g = this.canvas.getActiveObject();
    if (!g || ctorType(g) !== 'Group') { this.toast('묶음을 먼저 고르세요'); return; }
    this.loading = true;
    const items = g.removeAll(); this.canvas.remove(g);
    items.forEach((o) => { o.__sfDecorated = false; this.canvas.add(o); });
    this.loading = false; this.changed();
    this.canvas.setActiveObject(new ActiveSelection(items, { canvas: this.canvas })); this.canvas.requestRenderAll();
  }
  order(how) {
    const objs = this.selected(); if (!objs.length) return;
    const c = this.canvas;
    objs.forEach((o) => { if (how === 'front') c.bringObjectToFront(o); else if (how === 'back') c.sendObjectToBack(o); else if (how === 'up') c.bringObjectForward(o); else c.sendObjectBackwards(o); });
    c.requestRenderAll(); this.changed();
  }
  align(how) {
    const objs = this.selected(); if (!objs.length) return;
    const boxes = objs.map((o) => ({ o, b: o.getBoundingRect() }));
    let ref;
    if (objs.length === 1) ref = { left: 0, top: 0, width: W, height: how === 'bottom' ? GROUND : H };
    else { const L = Math.min(...boxes.map((q) => q.b.left)), T = Math.min(...boxes.map((q) => q.b.top)), R = Math.max(...boxes.map((q) => q.b.left + q.b.width)), B = Math.max(...boxes.map((q) => q.b.top + q.b.height)); ref = { left: L, top: T, width: R - L, height: B - T }; }
    const a = this.canvas.getActiveObject(); if (a && ctorType(a) === 'ActiveSelection') this.canvas.discardActiveObject();
    boxes.forEach(({ o, b }) => {
      let dx = 0, dy = 0;
      if (how === 'left') dx = ref.left - b.left; if (how === 'hcenter') dx = ref.left + ref.width / 2 - (b.left + b.width / 2); if (how === 'right') dx = ref.left + ref.width - (b.left + b.width);
      if (how === 'top') dy = ref.top - b.top; if (how === 'vcenter') dy = ref.top + ref.height / 2 - (b.top + b.height / 2); if (how === 'bottom') dy = ref.top + ref.height - (b.top + b.height);
      o.set({ left: o.left + dx, top: o.top + dy }); o.setCoords();
    });
    if (objs.length > 1) this.canvas.setActiveObject(new ActiveSelection(objs, { canvas: this.canvas }));
    this.canvas.requestRenderAll(); this.changed();
  }
  distribute(axis) {
    const objs = this.selected(); if (objs.length < 3) { this.toast('세 개 이상 고르면 간격을 똑같이 맞춰요'); return; }
    const a = this.canvas.getActiveObject(); if (a && ctorType(a) === 'ActiveSelection') this.canvas.discardActiveObject();
    const bx = objs.map((o) => ({ o, b: o.getBoundingRect() })).sort((p, q) => (axis === 'h' ? p.b.left - q.b.left : p.b.top - q.b.top));
    const first = bx[0].b, last = bx[bx.length - 1].b;
    const total = axis === 'h' ? (last.left + last.width - first.left) : (last.top + last.height - first.top);
    const sizes = bx.reduce((s, q) => s + (axis === 'h' ? q.b.width : q.b.height), 0), gap = (total - sizes) / (bx.length - 1);
    let cur = axis === 'h' ? first.left : first.top;
    bx.forEach(({ o, b }) => { const d = cur - (axis === 'h' ? b.left : b.top); o.set(axis === 'h' ? { left: o.left + d } : { top: o.top + d }); o.setCoords(); cur += (axis === 'h' ? b.width : b.height) + gap; });
    this.canvas.setActiveObject(new ActiveSelection(objs, { canvas: this.canvas })); this.canvas.requestRenderAll(); this.changed();
  }
  toGround() {
    this.selected().forEach((o) => { const b = o.getBoundingRect(); o.set({ top: o.top + (GROUND - (b.top + b.height)) }); o.setCoords(); });
    this.canvas.requestRenderAll(); this.changed();
  }
  applyLock(o, lock) {
    o.sfLocked = lock;
    o.set({ lockMovementX: lock, lockMovementY: lock, lockScalingX: lock || o.sfKind === 'spawn', lockScalingY: lock || o.sfKind === 'floor' || o.sfKind === 'spawn', lockRotation: lock || isGameplay(o), hasControls: !lock && o.sfKind !== 'spawn', hoverCursor: lock ? 'not-allowed' : 'move' });
  }
  flip(axis) { this.selected().forEach((o) => { if (isGameplay(o)) return; o.set(axis === 'x' ? { flipX: !o.flipX } : { flipY: !o.flipY }); }); this.canvas.requestRenderAll(); this.changed(); }
