function charInfo(c) { return '무기: ' + c.wName + ' · 필살: ' + c.spName + (c.sName ? '\n특수: ' + c.sName.join(' · ') : ''); }
function saveOpts() { try { localStorage.setItem('sfcb_opts', JSON.stringify({ build: menuState.build, ruins: menuState.ruins, party: menuState.party })); } catch (e) {} }
var MODE_Y0 = 462, MODE_DY = 50, PICK_Y0 = 450, PICK_DY = 112;
class TitleScene extends Phaser.Scene {
  constructor() { super('Title'); }
  create(data) {
    S = null;
    menuSummary = null;
    this.pendingEd = data && data.openEditor ? data.openEditor : null;
    this.g = this.add.graphics();
    this.t = 0; this.acc = 0; this.click = null;
    var self = this;
    this.input.on('pointerdown', function (p) { self.click = { x: p.x, y: p.y }; });
    this.title = new OText(this, W / 2, 96, 104, '#ffffff', '#c01e00');
    this.sub = new OText(this, W / 2, 182, 40, '#ffe23c', '#000000');
    this.vs = new OText(this, W / 2, 330, 150, '#ffdc32', '#b41400');
    this.n1 = new OText(this, 430, 770, 76, '#ffffff', '#000000'); this.n2 = new OText(this, 1490, 770, 76, '#ffffff', '#000000');
    this.i1 = this.add.text(430, 830, '', { fontFamily: FONT, fontSize: '28px', fontStyle: '700', color: '#ffffff', align: 'center' }).setOrigin(0.5, 0);
    this.i2 = this.add.text(1490, 830, '', { fontFamily: FONT, fontSize: '28px', fontStyle: '700', color: '#ffffff', align: 'center' }).setOrigin(0.5, 0);
    this.t1 = new OText(this, 430, 250, 40, '#ffffff', '#000000'); this.t2 = new OText(this, 1490, 250, 40, '#ffffff', '#000000');
    this.modeT = MODES.map(function (m, i) { return new OText(self, W / 2, MODE_Y0 + i * MODE_DY, 40, '#ffffff', '#000000'); });
    this.layT = new OText(this, W / 2, 728, 32, '#ffffff', '#000000');
    this.edT = new OText(this, W / 2, 770, 28, '#9ae6ff', '#000000');
    this.optT = new OText(this, W / 2, 812, 26, '#ffffff', '#000000');
    this.start = new OText(this, W / 2, 884, 44, '#ffe23c', '#000000');
    this.help = this.add.text(W / 2, 960, '', { fontFamily: FONT, fontSize: '26px', fontStyle: '700', color: '#ffffff', align: 'center', lineSpacing: 10 }).setOrigin(0.5, 0);
    this.help.setAlpha(0.9);
    this.netT = new OText(this, W - 28, 34, 28, '#9ae6ff', '#000000', 'right');
    this.netS = new OText(this, W - 28, 74, 22, '#ffffff', '#000000', 'right');
    // 보스전·웨이브 시작 전 인원 고르기 창
    this.pick = null;
    this.pkG = this.add.graphics().setDepth(30);
    this.pkTitle = new OText(this, W / 2, 330, 56, '#ffe23c', '#000000').setDepth(31);
    this.pkRows = PARTIES.map(function (q, i) { return new OText(self, W / 2, PICK_Y0 + i * PICK_DY, 46, '#ffffff', '#000000').setDepth(31); });
    this.pkSubs = PARTIES.map(function (q, i) { return self.add.text(W / 2, PICK_Y0 + i * PICK_DY + 38, '', { fontFamily: FONT, fontSize: '24px', fontStyle: '700', color: '#cfcfcf', align: 'center' }).setOrigin(0.5, 0.5).setDepth(31); });
    this.pkHint = this.add.text(W / 2, PICK_Y0 + 4 * PICK_DY + 10, '', { fontFamily: FONT, fontSize: '26px', fontStyle: '700', color: '#ffffff', align: 'center' }).setOrigin(0.5, 0.5).setDepth(31);
    // 업데이트 노트 (왼쪽 위 작은 상자 · 휠로 넘기기)
    var PN = this.pn = { x: 16, y: 16, w: 392, h: 214, scroll: 0 };
    this.pnG = this.add.graphics().setDepth(5);
    this.pnHead = this.add.text(PN.x + 12, PN.y + 8, '업데이트 노트', { fontFamily: FONT, fontSize: '20px', fontStyle: '900', color: '#ffe23c' }).setDepth(6);
    this.pnBody = this.add.text(PN.x + 12, PN.y + 38, patchText(), { fontFamily: FONT, fontSize: '15px', fontStyle: '700', color: '#ffffff', lineSpacing: 3, wordWrap: { width: PN.w - 28 } }).setDepth(6);
    var mg = this.make.graphics({ x: 0, y: 0, add: false }); mg.fillRect(PN.x + 4, PN.y + 34, PN.w - 8, PN.h - 40);
    this.pnBody.setMask(mg.createGeometryMask());
    this.input.on('wheel', function (ptr, objs, dx, dy) {
      if (ptr.x < PN.x || ptr.x > PN.x + PN.w || ptr.y < PN.y || ptr.y > PN.y + PN.h) return;
      var max = Math.max(0, self.pnBody.height - (PN.h - 44));
      PN.scroll = clamp(PN.scroll + dy * 0.5, 0, max); self.pnBody.y = PN.y + 38 - PN.scroll;
    });
  }
  update(time, delta) {
    this.acc += Math.min(delta, 100);
    var n = 0;
    while (this.acc >= STEP && n < 4) { this.tick(); this.acc -= STEP; n++; }
    if (n >= 4) this.acc = 0;
    this.draw();
  }
  openEditor(editId) {
    var self = this;
    if (!window.SFED) return;
    this.scene.pause();
    window.SFED.openManager({
      editId: editId || null,
      onClose: function () { window.__SF_UI_OPEN = false; keys = {}; self.scene.resume(); },
      onTest: function (id) { window.__SF_UI_OPEN = false; keys = {}; setSel(id); self.scene.resume(); self.startBattle(id, true); }
    });
  }
  startBattle(layoutId, fromEditor) {
    var ms = menuState, self = this;
    initAudio(); sfx('select', 0); voice('vs');
    var md = MODES[ms.mode][0], dm = isDefMode(md);
    var data = { mode: md, p1: CH_KEYS[ms.p1], p2: CH_KEYS[ms.p2], wins: [0, 0], round: 1, layout: layoutId, fromEditor: !!fromEditor, party: PARTIES[ms.party][0],
      opts: { build: !dm && !fromEditor && ms.build && !netHost(), ruins: !dm && !fromEditor && ms.ruins && !netHost() } };
    if (data.opts.build) {
      prepareRound('build', toFull(getLayout(layoutId)), data, this, function (L) {
        data.layoutData = L; data.builtRef = L; self.scene.resume(); self.scene.start('Battle', data);
      });
    } else this.scene.start('Battle', data);
  }
  cycleLayout(d) {
    var all = allLayouts(), cur = getSel(), i = 0;
    for (var j = 0; j < all.length; j++) if (all[j].id === cur) i = j;
    setSel(all[(i + d + all.length) % all.length].id); sfx('tick', 0);
  }
  tick() {
    this.t++;
    if (this.pendingEd) { var pe = this.pendingEd; this.pendingEd = null; this.openEditor(pe); return; }
    pollHuman();
    if (this.pick) { this.pickTick(); return; }
    if (sysPressed('KeyN')) { sysClear(); netOpenUI(); return; }
    if (sysPressed('KeyB')) this.cycleLayout(1);
    if (sysPressed('KeyE')) { sysClear(); this.openEditor(null); return; }
    var ms = menuState, mv = 0, dmode = isDefMode(MODES[ms.mode][0]);
    if (sysPressed('KeyC') && !dmode) { ms.build = !ms.build; saveOpts(); sfx('tick', 0); }
    if (sysPressed('KeyV') && !dmode) { ms.ruins = !ms.ruins; saveOpts(); sfx('tick', 0); }
    if (INP[0].pup || INP[1].pup) mv = -1; if (INP[0].pdown || INP[1].pdown) mv = 1;
    if (mv) { ms.mode = (ms.mode + mv + MODES.length) % MODES.length; sfx('tick', 0); }
    var NC = CH_KEYS.length; function cyc(cur, other, d) { var v = cur; for (var i = 0; i < NC; i++) { v = (v + d + NC) % NC; if (v !== other) return v; } return cur; }
    if (INP[0].pleft) { ms.p1 = cyc(ms.p1, ms.p2, -1); sfx('tick', 0); } if (INP[0].pright) { ms.p1 = cyc(ms.p1, ms.p2, 1); sfx('tick', 0); }
    if (INP[1].pleft) { ms.p2 = cyc(ms.p2, ms.p1, -1); sfx('tick', 0); } if (INP[1].pright) { ms.p2 = cyc(ms.p2, ms.p1, 1); sfx('tick', 0); }
    var go = sysPressed('Enter') || sysPressed('Space') || sysPressed('PadStart') || INP[0].pl;
    if (this.click) {
      var c = this.click;
      MODES.forEach(function (m, i) { if (Math.abs(c.x - W / 2) < 200 && Math.abs(c.y - (MODE_Y0 + i * MODE_DY)) < 22) { ms.mode = i; sfx('tick', 0); } });
      if (Math.abs(c.x - W / 2) < 260 && Math.abs(c.y - 884) < 34) go = true;
      if (c.x > W - 420 && c.y < 96) { this.click = null; sysClear(); netOpenUI(); return; }
      if (Math.abs(c.y - 812) < 20 && Math.abs(c.x - W / 2) < 290 && !isDefMode(MODES[ms.mode][0])) { if (c.x < W / 2) ms.build = !ms.build; else ms.ruins = !ms.ruins; saveOpts(); sfx('tick', 0); }
      if (Math.abs(c.x - W / 2) < 300 && Math.abs(c.y - 728) < 22) this.cycleLayout(c.x < W / 2 ? -1 : 1);
      if (Math.abs(c.x - W / 2) < 230 && Math.abs(c.y - 770) < 22) { this.click = null; sysClear(); this.openEditor(null); return; }
      if (c.x < 760 && c.y > 300 && c.y < 900) { ms.p1 = cyc(ms.p1, ms.p2, 1); sfx('tick', 0); }
      if (c.x > 1160 && c.y > 300 && c.y < 900) { ms.p2 = cyc(ms.p2, ms.p1, 1); sfx('tick', 0); }
      this.click = null;
    }
    sysClear();
    if (go) {
      if (isDefMode(MODES[ms.mode][0])) { this.pick = { sel: ms.party, t: 0 }; initAudio(); sfx('select', 0); }
      else this.startBattle(getSel(), false);
    }
  }
  pickTick() {
    var pk = this.pick, ms = menuState, n = PARTIES.length;
    pk.t++;
    if (INP[0].pup || INP[1].pup) { pk.sel = (pk.sel + n - 1) % n; sfx('tick', 0); }
    if (INP[0].pdown || INP[1].pdown) { pk.sel = (pk.sel + 1) % n; sfx('tick', 0); }
    for (var k = 0; k < n; k++) if (sysPressed('Digit' + (k + 1))) { pk.sel = k; pk.go = true; }
    var go = pk.go || (pk.t > 6 && (sysPressed('Enter') || sysPressed('Space') || sysPressed('PadStart') || INP[0].pl));
    var back = sysPressed('Escape') || sysPressed('Backspace') || INP[0].ph;
    if (this.click) {
      var c = this.click; this.click = null;
      var hit = -1;
      for (var i = 0; i < n; i++) if (Math.abs(c.x - W / 2) < 380 && Math.abs(c.y - (PICK_Y0 + i * PICK_DY + 16)) < 48) hit = i;
      if (hit >= 0) { if (hit === pk.sel) go = true; else { pk.sel = hit; sfx('tick', 0); } }
      else if (Math.abs(c.x - W / 2) > 470 || c.y < 260 || c.y > 960) back = true;
    }
    sysClear();
    if (back) { this.pick = null; sfx('tick', 0); return; }
    if (go) { ms.party = pk.sel; saveOpts(); this.pick = null; this.startBattle(getSel(), false); }
  }
  drawPick(c1, c2, md) {
    var pk = this.pick, on = !!pk, pg = this.pkG, self = this;
    pg.clear();
    this.pkTitle.setVisible(on); this.pkHint.setVisible(on);
    this.pkRows.forEach(function (o) { o.setVisible(on); }); this.pkSubs.forEach(function (o) { o.setVisible(on); });
    if (!on) return;
    pg.fillStyle(0x000000, 0.62); pg.fillRect(0, 0, W, H);
    pg.fillStyle(0x0f0f14, 0.96); pg.fillRoundedRect(W / 2 - 460, 270, 920, 690, 22);
    pg.lineStyle(5, 0xffe23c, 1); pg.strokeRoundedRect(W / 2 - 460, 270, 920, 690, 22);
    this.pkTitle.set((md === 'boss' ? '보스전' : '웨이브') + ' — 누구와 할까요?');
    var desc = [
      '1P ' + c1.name + ' 혼자서 막기',
      '1P ' + c1.name + '  +  AI ' + c2.name + ' (컴퓨터 동료)',
      '1P ' + c1.name + '  +  2P ' + c2.name + ' (한 키보드로 둘이)',
      'AI ' + c1.name + '  +  AI ' + c2.name + ' 싸우는 걸 구경'
    ];
    var names = ['혼자 하기', 'AI와 함께', '2인 협동', 'AI 구경'];
    this.pkRows.forEach(function (o, i) {
      var sel = i === pk.sel, y = PICK_Y0 + i * PICK_DY;
      if (sel) { pg.fillStyle(0xffe23c, 0.16); pg.fillRoundedRect(W / 2 - 400, y - 36, 800, 96, 14); pg.lineStyle(3, 0xffe23c, 1); pg.strokeRoundedRect(W / 2 - 400, y - 36, 800, 96, 14); }
      o.set((sel ? '▶ ' : '') + (i + 1) + '. ' + names[i] + (sel ? ' ◀' : '')).setFill(sel ? '#ffe23c' : '#dddddd').setScale(sel ? 1.04 : 0.92);
      self.pkSubs[i].setText(desc[i]).setColor(sel ? '#ffffff' : '#9a9a9a');
    });
    this.pkHint.setText('↑ ↓ 고르기   ·   Enter / F / 클릭: 시작   ·   숫자 1~4 바로 시작   ·   Esc / G: 뒤로\n동료 캐릭터는 처음 화면에서 ← → 로 고를 수 있어요');
  }
  draw() {
    var g = this.g, t = this.t, ms = menuState, c1 = CH[CH_KEYS[ms.p1]], c2 = CH[CH_KEYS[ms.p2]];
    g.clear();
    var sh = Math.sin(t / 30) * 40;
    g.fillStyle(C(c1.bg), 1); g.fillPoints([{ x: 0, y: 0 }, { x: 1060 + sh, y: 0 }, { x: 860 + sh, y: H }, { x: 0, y: H }], true);
    g.fillStyle(C(c2.bg), 1); g.fillPoints([{ x: 1060 + sh, y: 0 }, { x: W, y: 0 }, { x: W, y: H }, { x: 860 + sh, y: H }], true);
    g.lineStyle(24, 0xffffff, 0.07);
    var off = (t * 6) % 90;
    for (var s = -H; s < W; s += 90) g.lineBetween(s + off, H, s + H + off, 0);
    g.lineStyle(10, 0xfff2c8, 1); g.lineBetween(1060 + sh, 0, 860 + sh, H);
    // 작은 성 실루엣
    g.fillStyle(0x000000, 0.18);
    [[120, 640, 90, 90], [210, 680, 140, 50], [1570, 640, 90, 90], [1430, 680, 140, 50]].forEach(function (r) { g.fillRect(r[0], r[1], r[2], r[3]); });
    drawFigureAt(g, c1.win, 430, 700, 1.25, c1.color, 1, c1.wpn, true, c1);
    var md = MODES[ms.mode][0], dm = isDefMode(md), pty = PARTIES[ms.party][0], soloD = false;
    if (soloD) { var en = CH[md === 'boss' ? 'e_titan' : 'e_mace']; drawFigureAt(g, 'IDLE', 1490, 700, md === 'boss' ? 1.6 : 1.4, '#17171c', -1, null, true, en); }
    else drawFigureAt(g, c2.win, 1490, 700, 1.25, c2.color, -1, c2.wpn, true, c2);
    // 모드 상자
    var pn = this.pn, pg = this.pnG; pg.clear(); pg.fillStyle(0x0f0f14, 0.9); pg.fillRoundedRect(pn.x, pn.y, pn.w, pn.h, 10); pg.lineStyle(2, 0xffe23c, 0.8); pg.strokeRoundedRect(pn.x, pn.y, pn.w, pn.h, 10);
    var maxS = Math.max(1, this.pnBody.height - (pn.h - 44));
    if (this.pnBody.height > pn.h - 44) { pg.fillStyle(0xffffff, 0.3); pg.fillRect(pn.x + pn.w - 7, pn.y + 36 + (pn.h - 52) * (pn.scroll / maxS) * 0.8, 3, (pn.h - 52) * 0.2); }
    g.fillStyle(0x0f0f14, 0.82); g.fillRoundedRect(W / 2 - 230, 430, 460, 262, 18);
    g.lineStyle(4, 0xffe23c, 1); g.strokeRoundedRect(W / 2 - 230, 430, 460, 262, 18);
    g.fillStyle(0x0f0f14, 0.82); g.fillRoundedRect(W / 2 - 320, 702, 640, 132, 16);
    var self = this;
    this.title.set('스틱파이터즈');
    this.sub.set('캐슬 브레이크 · 물리 프로토타입');
    this.vs.set(dm ? (md === 'boss' ? 'BOSS' : 'WAVE') : 'VS').setRotation(-0.08);
    this.n1.set(c1.name); this.n2.set(soloD ? (md === 'boss' ? '흑기사 대왕' : '검은 군단') : c2.name);
    var m = md;
    this.t1.set('1P');
    this.t2.set(dm ? '동료' : m === '2p' ? '2P' : 'AI');
    this.i1.setText(charInfo(c1) + '\n◀ A   D ▶  (' + (ms.p1 + 1) + '/' + CH_KEYS.length + ')');
    if (soloD) this.i2.setText(md === 'boss' ? '쓰러뜨릴 수 없는 거대한 흑기사\n30초마다 분노해서 빨라지고 세짐\n오래 버티고 대미지를 많이 넣자' : '단검병 50% (2대) · 검병 35% (3대)\n철퇴 방패병 15% (방패 2대 + 3대)\n10웨이브마다 대검 기사 (10대)');
    else this.i2.setText(charInfo(c2) + '\n◀ ←   → ▶  (' + (ms.p2 + 1) + '/' + CH_KEYS.length + ')');
    this.modeT.forEach(function (o, i) {
      var sel = i === ms.mode;
      o.set((sel ? '▶ ' : '') + MODES[i][1] + (sel ? ' ◀' : '')).setFill(sel ? '#ffe23c' : '#bbbbbb').setScale(sel ? 1.05 : 0.9);
    });
    this.layT.set('◀  배경: ' + getMenuSummary().name + '  ▶');
    this.edT.set('[E] 배경 편집 · 새로 만들기');
    if (dm) {
      var rec = getMenuSummary().records;
      this.optT.set('최고 기록: ' + (md === 'boss' ? '버틴 시간 ' + fmtTime(rec.bossTime) + ' · 대미지 ' + fmtNum(rec.bossDmg) : rec.wave + '웨이브'));
    } else this.optT.set('[C] 건설 단계: ' + (menuState.build ? '켬' : '끔') + '     [V] 폐허 이어하기: ' + (menuState.ruins ? '켬' : '끔'));
    this.start.set('Enter / F / 클릭: 시작').setAlpha(0.55 + 0.45 * Math.sin(t / 10));
    this.drawPick(c1, c2, md);
    this.netT.set('[N] 네트워크 대전');
    var nl = netStatusLine(); this.netS.set(nl ? nl + (netHost() ? (md === '2p' || (dm) ? '' : '\n(친구가 조작하려면 2인 대전 · 보스전/웨이브 2인 협동)') : '') : '친구와 인터넷으로 1:1 · 협동');
    this.help.setText(dm ? '모드: W S 또는 ↑ ↓   ·   캐릭터: 1P A D / 동료 ← →   ·   시작하면 혼자 · AI와 함께 · 2인 협동 · AI 구경 중에서 고르기   ·   배경: B 바꾸기\n' + (md === 'boss' ? '오른쪽에서 오는 흑기사 대왕을 막아라 · 왕이 쓰러지면 게임 오버 · 버틴 시간과 대미지 기록' : '오른쪽에서 몰려오는 적을 막아라 · 왕이 쓰러지면 게임 오버 · 최고 웨이브 기록')
      : '모드: W S 또는 ↑ ↓   ·   캐릭터: 1P A D / 2P ← →   ·   배경: B 바꾸기 · E 편집 · 건설 C · 폐허 V   ·   화면을 먼저 한 번 클릭하세요\n성을 부수고 상대 왕을 쓰러뜨리면 승리 · 3판 2선승 · 패드 지원 · M 소리 끄기');
  }
}

