  // ------------------------------------------------------------ 캐릭터 불러오기·탭
  async loadChar(ch, saved) {
    this.mode = 'char'; this.ch = sanitize(clone(ch)); if (ch.builtin) this.ch.builtin = true;
    this.savedOnce = !!saved; this.dirty = false; this.tab = 'info';
    $(this.el, '[data-k=name]').value = this.ch.name; this.renderTabs();
    await this.setTab('info', true);
    this.updatePreviewChar(); this.updateTop();
  }
  artRef(tab) {
    const ch = this.ch;
    if (tab === 'head') return ch.head;
    if (tab === 'weapon') return ch.weapon;
    if (tab === 'vart') return this.v.art;
    if (tab === 'clothes') return ch.look.clothes;
    const sk = this.isSkillTab(tab) ? this.skillOf(tab) : null; if (!sk) return null;
    if (!sk.art) sk.art = { fabric: null, shapes: [] };
    return sk.art;
  }
  async setTab(tab, force) {
    if (!force && tab === this.tab) return;
    this.commitCanvas();
    this.tab = tab;
    this.el.classList.toggle('sce-info', !!NOCANVAS[tab]);
    this.el.querySelectorAll('[data-tab]').forEach((b) => b.classList.toggle('on', b.dataset.tab === tab));
    this.history = []; this.redoStack = [];
    this.loading = true;
    this.canvas.discardActiveObject(); this.canvas.clear();
    const ref = !NOCANVAS[tab] && this.artRef(tab);
    if (ref && ref.fabric) { try { await this.canvas.loadFromJSON(ref.fabric); } catch (e) { /* 무시 */ } }
    this.loading = false;
    this.setTool('select');
    this.fit(); this.snapshot(); this.renderSide(); this.hint();
    $(this.el, '[data-k=count]').textContent = NOCANVAS[tab] ? '' : '도형 ' + this.canvas.getObjects().length + '개';
    if (this.tune) this.tune.build();
  }
  // 캔버스 내용을 캐릭터 데이터로 (Fabric JSON + 게임 다각형)
  commitCanvas() {
    if (!this.ch || this.noCanvas() || this.loading) return;
    const ref = this.artRef(this.tab); if (!ref) return;
    const objs = this.canvas.getObjects();
    ref.fabric = objs.length ? this.canvas.toObject() : null;
    ref.shapes = objs.length ? compileCanvas(this.canvas, this.spaceDef()) : [];
    if (this.tab === 'clothes') ref.shapes = boneify(ref.shapes);
  }
  changed() {
    if (this.loading) return;
    this.snapshot();
    if (this.tab === 'weapon' && this.canvas.getObjects().length && this.ch.weapon.mode !== 'art') { this.ch.weapon.mode = 'art'; if (!pristine(this.ch.base).info.wpn) this.ch.weapon.always = true; this.renderSide(); }
    const skc = this.isSkillTab() && this.skillOf(this.tab);
    if (skc && this.canvas.getObjects().length && skc.shape !== 'art') { skc.shape = 'art'; this.renderSide(); }
    this.commitCanvas(); this.markDirty(); this.updatePreviewChar();
    $(this.el, '[data-k=count]').textContent = this.noCanvas() ? '' : '도형 ' + this.canvas.getObjects().length + '개';
  }
  markDirty() { this.dirty = true; this.updateTop(); if (this.tune) this.tune.refresh(); }
  toggleTune() {
    if (this.tune) { this.tune.dispose(); this.tune = null; localStorage.setItem('sf2_tune', '0'); }
    else { this.tune = new TunePane(this, $(this.el, '.sfe-stage')); localStorage.setItem('sf2_tune', '1'); }
    const b = $(this.el, '[data-act=tune]'); if (b) b.classList.toggle('on', !!this.tune);
  }
  updateTop() {
    $(this.el, '[data-k=dirty]').textContent = this.dirty ? '● 저장 안 됨' : '';
    if (this.mode === 'veh') { const v = this.v; $(this.el, '[data-k=baseinfo]').textContent = v.builtin ? '기본 탈것 고치는 중' : '탈것 · 새로 만든 탈것'; return; }
    const b = this.ch.base, nm = pristine(b).def.name;
    $(this.el, '[data-k=baseinfo]').textContent = this.ch.builtin ? '기본 캐릭터 「' + nm + '」 고치는 중' : '기반 동작: ' + nm;
  }
  updatePreviewChar() { if (this.mode === 'veh') { this.v.name = this.nameField().slice(0, 10) || this.v.name; installVehicle(this.v, VKEY); return; } installChar(this.ch, PREVIEW_KEY); }
