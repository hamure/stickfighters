  // ------------------------------------------------------------ 캔버스
  setupCanvas() {
    const el = $(this.el, '[data-k=fab]');
    const c = this.canvas = new Canvas(el, { preserveObjectStacking: true, selection: true, enableRetinaScaling: false, targetFindTolerance: 6, stopContextMenu: true });
    c.freeDrawingBrush = new PencilBrush(c);
    c.on('after:render', (e) => this.drawGuide(e.ctx || c.getContext()));
    c.on('object:modified', () => this.changed());
    c.on('path:created', (e) => { e.path.set({ strokeLineCap: 'round', strokeLineJoin: 'round' }); this.changed(); });
    c.on('selection:created', () => this.renderSide()); c.on('selection:updated', () => this.renderSide()); c.on('selection:cleared', () => this.renderSide());
    c.on('mouse:down', (o) => { blurInputs(); this.onDown(o); }); c.on('mouse:move', (o) => this.onMove(o)); c.on('mouse:up', () => this.onUp());
    c.on('mouse:dblclick', () => { if (this.tool === 'polygon') this.finishPolygon(); });
  }
  space() { return this.tab === 'head' ? 'head' : this.tab === 'weapon' ? 'weapon' : this.tab === 'clothes' ? 'clothes' : this.tab === 'vart' ? 'veh' : 'skill'; }
  spaceDef() { return this.tab === 'vart' ? vspace(this.v.base) : SPACE[this.space()]; }
  noCanvas() { return !!NOCANVAS[this.tab]; }
  isSkillTab(t) { return !!SKILL_TABS[t == null ? this.tab : t]; }
  skillOf(t) { const c = this.ch; return t === 'cmf' ? c.cmd.f : t === 'cmb' ? c.cmd.b : c.skills[t]; }
  setSkill(t, v) { const c = this.ch; if (t === 'cmf') c.cmd.f = v; else if (t === 'cmb') c.cmd.b = v; else c.skills[t] = v; }
  previewKey() { return PREVIEW_KEY; }
  newSkill() { return defaultSkill(); }
  nameField() { return $(this.el, '[data-k=name]').value || ''; }
  setNameField(v) { $(this.el, '[data-k=name]').value = v; }
  saveFileAs(name, data, mime) { return saveFile(safeName(name), data, mime); }
  bindCv(cv) { return bindCanvas(cv); }
  tabsList() {
    if (this.mode === 'veh') return VTABS;
    const t = TABS.slice(); if (this.ch && this.ch.cmd.f) t.push(['cmf', '↓→+공격']); if (this.ch && this.ch.cmd.b) t.push(['cmb', '↓←+공격']);
    return t;
  }
  renderTabs() {
    $(this.el, '[data-k=tabs]').innerHTML = this.tabsList().map((t) => `<button data-tab="${t[0]}"${t[0] === this.tab ? ' class="on"' : ''}>${t[1]}</button>`).join('');
    this.el.classList.toggle('sce-veh', this.mode === 'veh');
    this.el.querySelectorAll('[data-mode]').forEach((b) => b.classList.toggle('on', b.dataset.mode === this.mode));
    $(this.el, '.title').textContent = this.mode === 'veh' ? '탈것 편집기' : '캐릭터 편집기';
  }
  async setMode(m) {
    if (m === this.mode) return;
    if (!(await this.confirmDiscard())) return;
    this.commitCanvas(); this.dirty = false;
    if (m === 'veh') {
      const last = localStorage.getItem('sf2_vehed_last'), saved = loadVehicles().map(sanitizeVeh), v = last && saved.find((x) => x.id === last);
      await this.loadVeh(v || builtinVeh('car'), !!v);
      if (!v) showVehLibrary(this, false);
    } else {
      const lastId = localStorage.getItem('sf2_chared_last'), saved = loadChars().map(sanitize), c = lastId && saved.find((x) => x.id === lastId);
      await this.loadChar(c || blankChar('orange'), !!c);
    }
  }
  async loadVeh(v, saved) {
    this.mode = 'veh'; this.v = sanitizeVeh(JSON.parse(JSON.stringify(v))); if (v.builtin) this.v.builtin = true;
    this.savedOnce = !!saved; this.dirty = false; this.tab = 'vinfo';
    this.setNameField(this.v.name); this.renderTabs();
    this.updatePreviewChar(); await this.setTab('vinfo', true); this.updateTop();
  }
  runSim() {
    if (!this.opts.sim || this.simBusy) return;
    const go = async () => {
      if ((this.dirty || !this.savedOnce) && !(await this.save(false))) return;
      const key = this.ch.builtin ? this.ch.base : this.ch.id, opp = this.simOpp || 'orange', box = () => $(this.el, '[data-k=simres]');
      this.simBusy = true;
      try {
        const r = await this.opts.sim(key, opp, 10, (i, w) => { const b = box(); if (b) b.textContent = '대결 중… ' + i + '/10판 (이긴 판 ' + w + ')'; });
        this.simRes = '결과: ' + r.win + '승 ' + r.lose + '패' + (r.draw ? ' ' + r.draw + '무' : '') + ' — 승률 ' + Math.round(r.win / 10 * 100) + '% (상대: ' + pristine(opp).def.name + ', AI 어려움)';
      } catch (e) { this.simRes = '대결하다가 문제가 생겼어요'; }
      this.simBusy = false; const b = box(); if (b) b.textContent = this.simRes;
    };
    go();
  }
  fit() {
    const st = $(this.el, '.sfe-stage'), cw = st.clientWidth, chh = st.clientHeight;
    const big = $(this.el, '[data-k=big]'); big.width = cw; big.height = chh;
    if (this.noCanvas()) return;
    const S = this.spaceDef(), z = Math.min(cw / S.w, chh / S.h) * 0.94;
    this.canvas.setDimensions({ width: cw, height: chh });
    this.canvas.setViewportTransform([z, 0, 0, z, (cw - S.w * z) / 2, (chh - S.h * z) / 2]);
    this.canvas.requestRenderAll();
  }
  // 안내선은 그림 뒤에 그린다 (destination-over)
  drawGuide(g) {
    if (this.noCanvas() || !g) return;
    const S = this.spaceDef(), v = this.canvas.viewportTransform;
    g.save(); g.setTransform(v[0], v[1], v[2], v[3], v[4], v[5]);
    g.globalCompositeOperation = 'destination-over';
    const ox = S.ox, oy = S.oy, line = (x0, y0, x1, y1, w, c, dash) => { g.beginPath(); g.setLineDash(dash || []); g.moveTo(x0, y0); g.lineTo(x1, y1); g.lineWidth = w; g.strokeStyle = c; g.lineCap = 'round'; g.stroke(); g.setLineDash([]); };
    g.font = '700 16px sans-serif'; g.fillStyle = 'rgba(255,255,255,0.45)'; g.textAlign = 'center';
    const col = (this.ch && this.ch.color) || '#888';
    if (this.space() === 'head') {
      g.fillText('얼굴 앞쪽 →', ox + 190, oy - 230);
      g.beginPath(); g.arc(ox, oy, 100, 0, Math.PI * 2); g.globalAlpha = 0.6; g.lineWidth = 25; g.strokeStyle = col; g.stroke(); g.globalAlpha = 0.9; g.fillStyle = '#fff'; g.fill(); g.globalAlpha = 1;
      line(ox - 10, oy + 100, ox - 30, oy + 400, 25, col);
      line(ox - 25, oy + 220, ox + 120, oy + 320, 25, col);
      line(ox - 25, oy + 220, ox - 140, oy + 330, 25, col);
      line(ox - 260, oy, ox + 260, oy, 1, 'rgba(255,255,255,0.12)', [6, 6]); line(ox, oy - 300, ox, oy + 240, 1, 'rgba(255,255,255,0.12)', [6, 6]);
    } else if (this.space() === 'clothes') {
      g.fillText('얼굴 앞쪽 →   그림은 가장 가까운 뼈(몸통·팔·다리)에 붙어 움직여요', S.w / 2, 30);
      g.globalAlpha = 0.6; ctx.bind(new CanvasG(g));
      const d = DEFS[PREVIEW_KEY], keepL = d && d.look; if (d && keepL) d.look = Object.assign({}, keepL, { clothes: { shapes: [] } });
      figure(PO.IDLE, ox, oy, S.unit, PREVIEW_KEY, 1, null, true);
      if (d) d.look = keepL; g.globalAlpha = 1;
      line(0, oy, S.w, oy, 1, 'rgba(255,255,255,0.15)', [6, 6]);
    } else if (this.space() === 'veh') {
      drawVehGuide(this, g, S, CanvasG, ctx);
    } else if (this.space() === 'weapon') {
      g.fillText('손 ●   무기는 오른쪽(팔이 뻗는 방향)으로 그리세요', ox + 230, 40);
      line(ox - 170, oy + 40, ox, oy, 16, col); g.globalAlpha = 0.55; line(ox - 300, oy - 70, ox - 170, oy + 40, 16, col); g.globalAlpha = 1;
      g.beginPath(); g.arc(ox, oy, 12, 0, Math.PI * 2); g.fillStyle = '#ffe23c'; g.fill();
      g.globalAlpha = 0.18; ctx.bind(new CanvasG(g)); ctx.save(); ctx.translate(ox, oy); ctx.scale(2, 2); drawWeapon([0, 0, 0, 0, 0, 0, -80, 0, 0, 0], 'sword', 1); ctx.restore(); g.globalAlpha = 1;
      line(0, oy, S.w, oy, 1, 'rgba(255,255,255,0.12)', [6, 6]);
    } else {
      g.fillText('날아가는 방향 →', ox + 170, oy - 140);
      g.beginPath(); g.arc(ox, oy, 100, 0, Math.PI * 2); g.lineWidth = 2; g.setLineDash([8, 8]); g.strokeStyle = 'rgba(255,255,255,0.4)'; g.stroke(); g.setLineDash([]);
      g.fillText('크기 기준 원', ox, oy + 130);
      line(ox - 260, oy, ox + 260, oy, 1, 'rgba(255,255,255,0.12)', [6, 6]); line(ox, oy - 260, ox, oy + 260, 1, 'rgba(255,255,255,0.12)', [6, 6]);
    }
    g.fillStyle = '#20222c'; g.fillRect(0, 0, S.w, S.h);
    g.restore();
  }
