  // ------------------------------------------------------------ 스테이지 불러오기·저장
  blankStage() {
    const names = loadCustom().map((s) => s.name); let n = 1; while (names.indexOf('내 배경 ' + n) >= 0) n++;
    return { id: newId(), name: '내 배경 ' + n, base: 'brick', fabric: { objects: [] }, isNew: true };
  }
  async loadStage(st, keepId) {
    this.loading = true;
    this.stage = { id: keepId === false ? newId() : st.id, name: st.name, base: baseInfo(st.base).key, baseColor: st.baseColor || '#f4f1ea' };
    if (st.builtin) { this.stage.id = newId(); this.stage.name = st.name + ' (복사)'; }
    this.canvas.discardActiveObject();
    await this.canvas.loadFromJSON({ ...(st.fabric || { objects: [] }), background: '', backgroundImage: undefined });
    if (!this.canvas.getObjects().some((o) => o.sfKind === 'spawn') && (st.isNew || st.builtin)) {
      this.canvas.add(makeSpawn('P1', 560)); this.canvas.add(makeSpawn('P2', 1360));
    }
    this.canvas.getObjects().forEach((o) => this.decorate(o));
    this.applyBase();
    this.loading = false;
    this.history = [this.snapshot()]; this.redo = [];
    this.setDirty(!!(st.builtin || keepId === false));
    $(this.el, '[data-k=name]').value = this.stage.name;
    if (!st.builtin && !st.isNew) localStorage.setItem('sf2_editor_last', this.stage.id);
    this.setTool('select'); this.renderSide(); this.resetView();
    this.toast('"' + this.stage.name + '" 편집 중');
  }
  applyBase() {
    const img = new FabricImage(baseCanvas(this.stage.base, this.stage.baseColor), { left: 0, top: 0, selectable: false, evented: false, excludeFromExport: true, objectCaching: false });
    this.canvas.backgroundImage = img;
    this.canvas.requestRenderAll();
  }
  snapshot() { return JSON.stringify({ f: canvasToJSON(this.canvas), b: this.stage.base, c: this.stage.baseColor }); }
  changed() {
    if (this.loading) return;
    this.setDirty(true);
    clearTimeout(this.histT);
    this.histT = setTimeout(() => {
      const s = this.snapshot();
      if (this.history[this.history.length - 1] !== s) { this.history.push(s); if (this.history.length > 80) this.history.shift(); this.redo = []; }
      this.renderLayers(); this.updateCount();
    }, 160);
  }
  async restore(s) {
    this.loading = true;
    const d = JSON.parse(s);
    this.stage.base = d.b; this.stage.baseColor = d.c;
    this.canvas.discardActiveObject();
    await this.canvas.loadFromJSON({ ...d.f, background: '', backgroundImage: undefined });
    this.canvas.getObjects().forEach((o) => { o.__sfDecorated = false; this.decorate(o); });
    this.applyBase(); this.loading = false; this.setDirty(true); this.renderSide();
  }
  undo() { if (this.history.length < 2) { this.toast('더 되돌릴 게 없어요'); return; } this.redo.push(this.history.pop()); this.restore(this.history[this.history.length - 1]); }
  redoAct() { if (!this.redo.length) { this.toast('다시 할 게 없어요'); return; } const s = this.redo.pop(); this.history.push(s); this.restore(s); }
  setDirty(d) { this.dirty = d; $(this.el, '[data-k=dirty]').textContent = d ? '● 저장 안 됨' : '✓ 저장됨'; }
  async buildStageData() {
    const fabric = canvasToJSON(this.canvas);
    delete fabric.backgroundImage; delete fabric.background;
    const st = { id: this.stage.id, name: this.stage.name, base: this.stage.base, baseColor: this.stage.baseColor, fabric, rev: Date.now() };
    try {
      const r = await renderStage(st), t = document.createElement('canvas'); t.width = 384; t.height = 216;
      const g = t.getContext('2d'); g.drawImage(baseCanvas(st.base, st.baseColor), 0, 0, 384, 216); g.drawImage(r.back, 0, 0, 384, 216); if (r.front) g.drawImage(r.front, 0, 0, 384, 216);
      st.thumb = t.toDataURL('image/jpeg', 0.8);
    } catch (e) { /* 미리보기 실패는 무시 */ }
    return st;
  }
  async save() {
    this.stage.name = ($(this.el, '[data-k=name]').value || '').trim().slice(0, 24) || this.stage.name;
    const st = await this.buildStageData();
    if (!upsertCustom(st)) { this.toast('저장 공간이 부족해요. 큰 이미지를 줄이거나 내보내기(JSON)로 보관하세요', 5000); return false; }
    localStorage.setItem('sf2_editor_last', st.id);
    this.setDirty(false); this.toast('저장했어요 · 게임의 배경 선택 화면에 "' + st.name + '"이(가) 나와요');
    return true;
  }
  async saveAs() {
    this.stage.id = newId(); this.stage.name = (this.stage.name + ' 복사').slice(0, 24);
    $(this.el, '[data-k=name]').value = this.stage.name;
    await this.save();
  }
