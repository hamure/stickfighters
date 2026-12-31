// =====================================================================
//  Battle scene
// =====================================================================
class BattleScene extends Phaser.Scene {
  constructor() { super('Battle'); }
  init(data) { this.data0 = data; }
  create() {
    S = this;
    var d = this.data0;
    this.mode = d.mode; this.wins = d.wins.slice(); this.round = d.round;
    this.frame = 0; this.acc = 0; this.hitstop = 0; this.ts = 1; this.slowT = 0; this.camBack = 0;
    this.phase = 'intro'; this.phaseT = 0; this.winner = -1; this.paused = false; this.timer = 150 * 60;
    this.blocks = []; this.debris = []; this.balls = []; this.parts = []; this.lines = []; this.words = []; this.ents = []; this.impacts = []; this.delayed = []; this.breaks = [];
    this.lastCrash = -999; this.stats = { blocks: 0, shots: 0, ballHits: 0, ballActor: 0, loose: 0, ram: 0, rocks: 0, human: 0 };
    this.item = null; this.itemT = 480;   // 하늘에서 떨어지는 아이템 (첫 상자는 8초 뒤)
    this.teamColor = [CH[d.p1].color, CH[d.p2].color];
    if (d.p1 === d.p2) this.teamColor[1] = '#7a2ac8';
    this.def = null; this.enemies = [];
    this.uiCam = this.cameras.add(0, 0, W, H);
    // 배경 (본판의 흰 종이 무대)
    var bg = this.add.graphics();
    bg.fillStyle(0xfdfdfb, 1); bg.fillRect(-400, -400, W + 800, H + 800);
    bg.fillStyle(0xefeee9, 1);
    [[260, 300, 120], [700, 220, 90], [1240, 260, 110], [1660, 200, 80]].forEach(function (c) { bg.fillCircle(c[0], c[1], c[2]); bg.fillCircle(c[0] + c[2] * 0.9, c[1] + 20, c[2] * 0.7); bg.fillCircle(c[0] - c[2] * 0.8, c[1] + 24, c[2] * 0.6); });
    bg.lineStyle(2, 0x000000, 0.12);
    for (var hx = -40; hx < W + 40; hx += 26) bg.lineBetween(hx, G + 8, hx - 30, H + 60);
    bg.fillStyle(0xf3f1ea, 1); bg.fillRect(-400, G, W + 800, 6);
    bg.lineStyle(3, 0x222222, 1); bg.lineBetween(-400, G, W + 400, G);
    this.g = this.add.graphics();
    this.uiCam.ignore([bg, this.g]);
    // 물리 세계
    this.matter.world.on('collisionstart', onCollision);
    makeGround();
    var L0 = d.layoutData || toFull(getLayout(d.layout || 'default'));
    this.roundLayout = toFull(L0); this.builtRef = d.builtRef || this.roundLayout;
    var LX = expandLayout(L0);
    if (isDefMode(d.mode)) defSetup(this, d, LX);
    this.layoutName = getLayout(d.layout || 'default').name;
    this.dirty = [];
    this.blocks = LX.blocks.map(function (b) { var q = makePart(b.x, b.y, Math.max(6, b.w - 0.5), Math.max(6, b.h - 0.3), b.mat, (b.a || 0) * DEG); if (b.hp !== undefined) q.gd.hp = clamp(b.hp, 1, q.gd.max); return q; });
    weld(this.blocks);
    this.solids = allBodies().filter(function (b) { return b.gd && (b.gd.kind === 'ground' || b.gd.kind === 'block' || b.gd.kind === 'cluster'); });
    this.spawns = LX.spawns;
    var kx = [LX.kings[0].x, LX.kings[1].x];
    var DEF = !!this.def;
    this.cannons = (DEF ? [0] : [0, 1]).map(function (t) { return makeCannon(t, LX.cannons[t], kx[1 - t] >= LX.cannons[t].x ? 1 : -1); });
    this.siege = [];
    var self0 = this;
    LX.catapults.forEach(function (q) { if (!DEF || q.team === 0) self0.siege.push(makeCatapult(q.team, q, kx[1 - q.team] >= q.x ? 1 : -1)); });
    LX.rams.forEach(function (q) { if (!DEF || q.team === 0) self0.siege.push(makeRam(q.team, q, kx[1 - q.team] >= q.x ? 1 : -1)); });
    if (DEF) defMakeActors(this, d, LX);
    else {
      this.kings = [0, 1].map(function (t) { return makeActorBody(newActor(t, true, t === 0 ? d.p1 : d.p2), LX.kings[t].x, LX.kings[t].y); });
      this.fighters = [0, 1].map(function (t) { var f = makeActorBody(newActor(t, false, t === 0 ? d.p1 : d.p2), LX.spawns[t].x, LX.spawns[t].y); f.facing = kx[1 - t] >= f.x ? 1 : -1; return f; });
      this.actors = this.kings.concat(this.fighters);
      this.ctrl = [this.mode === 'watch' ? makeAI(this.fighters[0]) : null, this.mode === '2p' ? null : makeAI(this.fighters[1])];
    }
    this.actors.forEach(function (a) { a.pts = worldPts(a); });
    // HUD
    this.hud = this.add.graphics().setDepth(100);
    var hudObjs = [this.hud];
    var self = this;
    function ht(x, y, size, col, ox) { var t = self.add.text(x, y, '', { fontFamily: FONT, fontSize: size + 'px', fontStyle: '900', color: col, stroke: '#000000', strokeThickness: Math.round(size / 5) }).setOrigin(ox, 0).setDepth(101); hudObjs.push(t); return t; }
    this.hName = [ht(40, 18, 40, CH[d.p1].hud, 0), ht(W - 40, 18, 40, CH[d.p2].hud, 1)];
    if (this.def) this.hName[1].setY(20);
    this.hKing = [ht(96, 72, 24, '#ffe9a0', 0), ht(W - 96, 72, 24, '#ffe9a0', 1)];
    this.hStat = [ht(40, 150, 24, '#ffffff', 0), ht(W - 40, 150, 24, '#ffffff', 1)];
    this.hTimer = ht(W / 2, 32, 50, '#ffd23c', 0.5);
    this.hRound = ht(W / 2, 100, 24, '#ffffff', 0.5);
    this.hHelp = this.add.text(W / 2, H - 34, '', { fontFamily: FONT, fontSize: '22px', fontStyle: '700', color: '#333333', align: 'center' }).setOrigin(0.5, 0.5).setDepth(101); hudObjs.push(this.hHelp);
    this.hCan = this.add.text(W / 2, 205, '', { fontFamily: FONT, fontSize: '26px', fontStyle: '900', color: '#ffffff', stroke: '#000000', strokeThickness: 6, align: 'center' }).setOrigin(0.5, 0).setDepth(101); hudObjs.push(this.hCan);
    this.ov = new OText(this, W / 2, 440, 190, '#ffffff', '#1e3cb4'); this.ov.setDepth(110); hudObjs.push(this.ov.back, this.ov.front);
    this.ov2 = new OText(this, W / 2, 600, 64, '#ffffff', '#000000'); this.ov2.setDepth(110); hudObjs.push(this.ov2.back, this.ov2.front);
    this.pauseG = this.add.graphics().setDepth(120); hudObjs.push(this.pauseG);
    this.pauseT = this.add.text(W / 2, 170, '', { fontFamily: FONT, fontSize: '32px', fontStyle: '700', color: '#ffffff', align: 'center', lineSpacing: 14 }).setOrigin(0.5, 0).setDepth(121); hudObjs.push(this.pauseT);
    this.cameras.main.ignore(hudObjs);
    this.ovKind = null; this.ovT = 0;
    window.__sf = { scene: this };
  }
  update(time, delta) {
    this.acc += Math.min(delta, 100);
    var n = 0;
    while (this.acc >= STEP && n < 4) { this.tick(); this.acc -= STEP; n++; }
    if (n >= 4) this.acc = 0;
    this.draw();
  }
  exitBattle() { this.scene.start('Title', this.data0.fromEditor ? { openEditor: this.data0.layout } : {}); }
  showOv(text, kind, sub) { this.ovKind = kind; this.ovT = 0; this.ov.set(text); this.ov2.set(sub || ''); }
  tick() {
    pollHuman();
    if (sysPressed('KeyM')) muted = !muted;
    if (sysPressed('Escape') || sysPressed('KeyP') || sysPressed('PadStart')) { if (this.phase !== 'over') this.paused = !this.paused; }
    if (this.paused) {
      if (sysPressed('KeyQ')) { sysClear(); this.exitBattle(); return; }
      sysClear(); return;
    }
    this.frame++; this.ovT++;
    if (this.phase === 'over') {
      this.phaseT++;
      if (this.phaseT > 60 && (sysPressed('Enter') || sysPressed('Space') || sysPressed('PadStart') || INP[0].pl)) { sysClear(); this.exitBattle(); return; }
      if (this.def && this.phaseT > 30 && sysPressed('KeyR')) { sysClear(); this.scene.restart(this.data0); return; }
    }
    sysClear();
    updateWords();
    if (this.hitstop > 0) { this.hitstop--; return; }
    var dt = this.ts;
    if (this.slowT > 0) { this.slowT--; if (this.slowT <= 0) this.ts = 1; }
    if (this.camBack > 0) { this.camBack--; if (this.camBack === 0) { this.cameras.main.pan(W / 2, H / 2, 300, 'Sine.easeInOut', true); this.cameras.main.zoomTo(1, 300, 'Sine.easeInOut', true); } }
    this.phaseFlow();
    // 입력
    var inps = [EMPTY, EMPTY], nF = this.fighters.length;
    if (this.phase === 'fight') {
      for (var i = 0; i < nF; i++) inps[i] = this.ctrl[i] ? aiTick(this.ctrl[i], dt) : INP[i];
    } else { for (var j = 0; j < nF; j++) if (this.ctrl[j]) aiTick(this.ctrl[j], dt); }
    // 지연 생성물
    for (var di = this.delayed.length - 1; di >= 0; di--) { var dd = this.delayed[di]; dd.t -= dt; if (dd.t <= 0) { this.delayed.splice(di, 1); dd.fn(); } }
    // 고체 목록 (땅 판정용)
    this.solids = allBodies().filter(function (b) { return b.gd && (b.gd.kind === 'ground' || b.gd.kind === 'block' || b.gd.kind === 'cluster' || b.gd.kind === 'cannon' || b.gd.kind === 'fighter' || b.gd.kind === 'king'); });
    // 전사·왕
    for (var f = 0; f < nF; f++) { var fi = this.fighters[f]; if (this.phase === 'over' && this.winner === fi.team && fi.state !== 'rag' && fi.state !== 'win' && fi.grounded) { leaveCannon(fi); setState(fi, 'win'); } updateFighter(fi, inps[f], dt); }
    this.kings.forEach(function (k) { updateKing(k, dt); });
    if (this.def) this.enemies.forEach(function (e) { if (e.hitCd > 0) e.hitCd -= dt; updateFighter(e, enemyTick(e, dt), dt); });
    // 물리 2단계
    rebuildClusters();
    for (var s = 0; s < 2; s++) { this.matter.world.step(STEP / 2 * dt); processImpacts(); rebuildClusters(); }
    this.postPhysics(dt);
  }
  postPhysics(dt) {
    var self = this;
    // 블록
    this.blocks.forEach(function (b) {
      var gd = b.gd; if (gd.dead) return;
      if (gd.hitT > 0) gd.hitT -= dt;
      if (gd.frozen > 0) { gd.frozen -= dt; if (gd.frozen <= 0) { gd.frozen = 0; b.parent.friction = 0.75; b.parent.frictionStatic = 1.1; } }
      if (gd.life > 0) { gd.life -= dt; if (gd.life <= 0) breakBlock(b); }
      if (gd.burn > 0) burnTick(b, dt);
      if (!gd.dead && (b.position.y > H + 300 || b.position.x < -300 || b.position.x > W + 300)) { gd.dead = true; if (b.parent === b) self.matter.world.remove(b); else self.dirty.push(b.parent); }
    });
    rebuildClusters();
    this.blocks = this.blocks.filter(function (b) { return !b.gd.dead; });
    this.debris = this.debris.filter(function (d) { d.gd.life -= dt; if (d.gd.life <= 0 || d.position.y > H + 200) { self.matter.world.remove(d); return false; } return true; });
    // 포탄
    this.balls = this.balls.filter(function (b) {
      var gd = b.gd; if (gd.dead) return false;
      gd.age += dt;
      if (self.frame % 2 === 0) { gd.trail.unshift([b.position.x, b.position.y]); if (gd.trail.length > 8) gd.trail.pop(); }
      var bv = getV(b), v = spd(bv);
      if (v < 0.8) gd.rest += dt; else gd.rest = 0;
      if (gd.split && !gd.didSplit && gd.age > 8 && bv.y > 0) splitBall(b);
      if (gd.fire && self.frame % 2 === 0) S.parts.push({ k: 'flame', x: b.position.x + rnd(-6, 6), y: b.position.y + rnd(-6, 6), vx: rnd(-1, 1), vy: rnd(-2, -0.5), life: 16, max: 16, c: Math.random() < 0.5 ? '#ff7a1e' : '#ffd23c', s: rnd(8, 13) });
      if (gd.bomb && gd.age > 180 && !gd.exploded) { gd.exploded = true; explode(b.position.x, b.position.y, 150, { blockDmg: 95, actorDmg: 34, push: 15, team: -1, ragR: 110, word: '콰광!' }); killBall(b); return false; }
      // 일반탄: 아무것도 못 맞히면 3초 뒤 폭발
      if (!gd.bomb && !gd.boulder && !gd.hit && gd.age >= 180 && !gd.exploded) { gd.exploded = true; explode(b.position.x, b.position.y, 110, { blockDmg: 55, actorDmg: 20, push: 11, team: -1, ragR: 70, word: '펑!', color: '#ff8a1e' }); killBall(b); return false; }
      if ((gd.hit || gd.bomb) && gd.rest > 90 || gd.age > 700 || b.position.y > H + 200 || b.position.x < -200 || b.position.x > W + 200) { killBall(b); return false; }
      return true;
    });
    updateItems(dt);
    updateShields(dt);
    updateSiege(dt);
    // 대포
    this.cannons.forEach(function (c) {
      if (c.cd > 0) c.cd -= dt; if (c.recoil > 0) c.recoil = Math.max(0, c.recoil - dt);
      if (c.user && (c.user.state !== 'cannon' || c.user.dead)) { c.user.cannon = null; c.user = null; c.charging = false; }
    });
    // 와르르!
    var recent = this.breaks.filter(function (b) { return self.frame - b.t < 40; });
    this.breaks = recent;
    if (recent.length >= 5 && this.frame - this.lastCrash > 90) {
      this.lastCrash = this.frame;
      var ax = 0, ay = 0; recent.forEach(function (b) { ax += b.x; ay += b.y; });
      mkWord('와르르!', ax / recent.length, ay / recent.length - 80, true); shake(7);
    }
    // 자세·잔상
    this.actors.forEach(function (a) {
      if (a.rag) return;
      a.x = a.body.position.x; a.y = a.body.position.y + a.bh / 2;
      var pts = worldPts(a); a.pts = pts;
      var fast = a.state === 'attack' && a.move && (a.move.wpn || a.move.aura || a.move.ghost || a.move.spin || a.move.super);
      if (fast && self.frame % 2 === 0) { a.ghosts.unshift(pts.slice()); if (a.ghosts.length > 3) a.ghosts.pop(); }
      else if (!fast && self.frame % 2 === 0 && a.ghosts.length) a.ghosts.pop();
      if (a.move && a.move.trail && a.mf >= a.move.hit[0] - 4 && a.mf <= a.move.hit[1] + 2) { a.trail.unshift(weaponTip(pts, a.def.wpn, a.k)); if (a.trail.length > 7) a.trail.pop(); }
      else if (a.trail.length) a.trail.pop();
    });
    updateEnts(dt);
    updateFx(dt);
  }
  phaseFlow() {
    if (this.def) { defPhase(this); return; }
    this.phaseT++;
    if (this.phase === 'intro') {
      if (this.phaseT === 2) {
        var final = this.wins[0] === 1 && this.wins[1] === 1;
        this.showOv(final ? 'FINAL ROUND' : 'ROUND ' + this.round, 'round', '상대 왕을 쓰러뜨려라!');
        voice(final ? 'rf' : this.round === 1 ? 'r1' : 'r2');
      }
      if (this.phaseT === 90) { this.showOv('FIGHT!', 'fight'); voice('fight'); sfx('boom_s', 0); }
      if (this.phaseT >= 118) { this.phase = 'fight'; this.phaseT = 0; }
    } else if (this.phase === 'fight') {
      this.timer--;
      if (this.timer <= 0) {
        var a = this.kings[0].hp, b = this.kings[1].hp;
        this.endRound(a > b ? 0 : b > a ? 1 : -1, 'TIME OVER');
      }
    } else if (this.phase === 'ko') {
      if (this.phaseT === 150 && this.winner >= 0 && this.wins[this.winner] >= 2) {
        this.phase = 'over'; this.phaseT = 0;
        var wc = CH[this.fighters[this.winner].ch];
        this.showOv('WINNER', 'over', teamLabel(this.winner) + ' ' + wc.name + '   ' + this.wins[0] + ' : ' + this.wins[1] + '\nEnter: 처음 화면');
        sfx('select', 0);
      } else if (this.phaseT >= 240) {
        var d0 = this.data0, o0 = d0.opts || {}, self = this;
        var next = { mode: this.mode, p1: d0.p1, p2: d0.p2, wins: this.wins, round: this.round + 1, layout: d0.layout, fromEditor: d0.fromEditor, opts: o0 };
        this.phase = 'prep';
        if (o0.ruins) {
          next.builtRef = this.builtRef;
          prepareRound('repair', this.snapshotRuins(), next, this, function (L) { next.layoutData = L; self.scene.resume(); self.scene.restart(next); });
        } else if (o0.build) {
          prepareRound('build', toFull(getLayout(d0.layout)), next, this, function (L) { next.layoutData = L; next.builtRef = L; self.scene.resume(); self.scene.restart(next); });
        } else this.scene.restart(next);
      }
    }
  }
  snapshotRuins() {
    var L = this.roundLayout;
    var blocks = this.blocks.filter(function (b) { var gd = b.gd; return !gd.dead && gd.mat !== 'crystal' && b.position.x > 10 && b.position.x < W - 10 && b.position.y < G + 5; })
      .map(function (b) { var gd = b.gd; return { x: r1(b.position.x), y: r1(b.position.y), w: r1(gd.w + 0.5), h: r1(gd.h + 0.3), mat: gd.mat, a: r1(partAngle(b) / DEG), hp: Math.max(1, Math.round(gd.hp)) }; });
    return deepc({ id: L.id, name: L.name, mirror: false, blocks: blocks, kings: L.kings, cannons: L.cannons, spawns: L.spawns, catapults: L.catapults, rams: L.rams });
  }
  endRound(winner, text) {
    if (this.def) { defOver(this); return; }
    if (this.phase !== 'fight') return;
    this.phase = 'ko'; this.phaseT = 0; this.winner = winner;
    if (winner >= 0) this.wins[winner]++;
    this.showOv(text, 'ko', winner >= 0 ? teamLabel(winner) + ' 승리' : '무승부');
    this.cannons.forEach(function (c) { c.charging = false; });
    this.siege.forEach(function (o) { o.charging = false; });
  }
  draw() {
    var g = this.g;
    g.clear();
    var showAim = true;
    this.blocks.forEach(function (b) { drawBlock(g, b); });
    this.debris.forEach(function (d) {
      var a = clamp(d.gd.life / 40, 0, 1);
      g.fillStyle(C(MAT[d.gd.mat].fill), a); g.fillPoints(d.vertices, true);
      g.lineStyle(2, 0x111111, a); g.strokePoints(d.vertices, true, true);
    });
    this.siege.forEach(function (o) { if (o.type === 'ram') drawRam(g, o); else drawCatapult(g, o); });
    this.cannons.forEach(function (c) { drawCannon(g, c, showAim && c.user && (!S.ctrl[c.team] || S.mode === 'watch')); });
    this.kings.forEach(function (k) { drawActor(g, k); });
    this.fighters.forEach(function (f) { drawActor(g, f); });
    this.enemies.forEach(function (e) { drawActor(g, e); });
    drawEnts(g);
    this.balls.forEach(function (b) {
      var gd = b.gd, r = gd.r;
      for (var i = gd.trail.length - 1; i >= 1; i--) { g.fillStyle(0x777777, 0.18 * (1 - i / gd.trail.length)); g.fillCircle(gd.trail[i][0], gd.trail[i][1], r * (1 - i * 0.08)); }
      g.fillStyle(gd.bomb ? 0x2a1a1a : 0x222222, 1); g.fillCircle(b.position.x, b.position.y, r);
      g.lineStyle(3, 0x111111, 1); g.strokeCircle(b.position.x, b.position.y, r);
      g.fillStyle(0xffffff, 0.35); g.fillCircle(b.position.x - r * 0.35, b.position.y - r * 0.35, r * 0.3);
      // 못 맞힌 일반탄: 터지기 1초 전부터 빨갛게 깜빡임
      if (!gd.bomb && !gd.boulder && !gd.hit && gd.age > 120 && Math.floor(S.frame / (gd.age > 160 ? 3 : 6)) % 2 === 0) { g.fillStyle(0xff3a1e, 0.55); g.fillCircle(b.position.x, b.position.y, r + 4); }
      if (gd.bomb) {
        g.fillStyle(0xd02a1a, 1); g.fillRect(b.position.x - r * 0.75, b.position.y - 3, r * 1.5, 6);
        if (Math.floor(S.frame / 4) % 2 === 0) { g.fillStyle(0xffd23c, 1); g.fillCircle(b.position.x + Math.cos(b.angle - 1) * r, b.position.y + Math.sin(b.angle - 1) * r, 5); }
      }
    });
    drawShields(g);
    drawItem(g);
    drawParts(g, this.parts);
    drawLines(g, this.lines);
    this.drawHUD();
  }
  drawHUD() {
    var h = this.hud, self = this;
    if (this.def) drawDefHUD(this);
    else {
    h.clear();
    for (var i = 0; i < 2; i++) {
      var f = this.fighters[i], k = this.kings[i], flip = i === 1, x0 = flip ? W - 40 - 640 : 40, ch = CH[f.ch];
      var who = i === 0 ? (this.mode === 'watch' ? 'AI ' : '1P ') : (this.mode === '2p' ? '2P ' : 'AI ');
      this.hName[i].setText(who + ch.name);
      // 왕 체력
      h.fillStyle(0x0f0f14, 0.92); h.fillRoundedRect(x0 - 6, 66, 652, 44, 10);
      h.fillStyle(0x3c1414, 1); h.fillRoundedRect(x0 + 50, 74, 584, 28, 7);
      var kv = k.hp / k.max, kc = kv > 0.5 ? 0x3cdc5a : kv > 0.25 ? 0xfac828 : 0xf03c28;
      if (kv > 0) { h.fillStyle(kc, 1); if (!flip) h.fillRoundedRect(x0 + 50, 74, 584 * kv, 28, 7); else h.fillRoundedRect(x0 + 50 + 584 * (1 - kv), 74, 584 * kv, 28, 7); }
      var cx = flip ? x0 + 640 - 26 : x0 + 22, cy = 88;
      h.fillStyle(0xffd23c, 1); h.fillPoints([{ x: cx - 15, y: cy + 9 }, { x: cx - 16, y: cy - 9 }, { x: cx - 7, y: cy - 1 }, { x: cx, y: cy - 14 }, { x: cx + 7, y: cy - 1 }, { x: cx + 16, y: cy - 9 }, { x: cx + 15, y: cy + 9 }], true);
      this.hKing[i].setText('왕 ' + Math.ceil(k.hp)).setPosition(flip ? W - 96 : 96, 72);
      // 전사 체력
      var fv = f.hp / f.max, fx = flip ? W - 40 - 380 : 40;
      h.fillStyle(0x0f0f14, 0.85); h.fillRoundedRect(fx - 4, 118, 388, 22, 6);
      if (fv > 0) { h.fillStyle(C(ch.hud), 1); if (!flip) h.fillRect(fx, 122, 380 * fv, 14); else h.fillRect(fx + 380 * (1 - fv), 122, 380 * fv, 14); }
      // 승리 점
      for (var w = 0; w < 2; w++) {
        var dx = flip ? W - 40 - 640 - 30 - w * 34 : 40 + 640 + 30 + w * 34;
        h.fillStyle(this.wins[i] > w ? 0xffd23c : 0x000000, this.wins[i] > w ? 1 : 0.25); h.fillCircle(dx, 88, 12); h.lineStyle(3, 0x222222, 1); h.strokeCircle(dx, 88, 12);
      }
      var c = this.cannons[i];
      var cdSp = f.cdSp > 0 ? (f.cdSp / 60).toFixed(1) + '초' : '준비!';
      var cs = c.cd > 0 ? (c.cd / 60).toFixed(1) + '초' : '준비';
      var st = f.dead ? '쓰러짐 · 부활까지 ' + Math.max(0, f.respawnT / 60).toFixed(1) + '초' : ch.spName + ' ' + cdSp + '   대포 ' + cs + ' (' + AMMO_NAME[c.ammo] + ')';
      if (!f.dead && ch.sName) st += '\n특수 ' + SKEYS.map(function (sk, si) { return (si ? (si === 1 ? '↑' : '↓') : '') + ch.sName[si] + (f.cdK[sk] > 0 ? ' ' + Math.ceil(f.cdK[sk] / 60) : ' ●'); }).join(' · ');
      if (!f.dead) { if (c.special) st += '   · 다음 탄: ' + (c.special === 'split' ? '분열탄' : '화염탄'); if (k.shieldT > 0) st += '   · 왕 보호막 ' + Math.ceil(k.shieldT / 60) + '초'; }
      this.hStat[i].setText(st);
    }
    // 타이머
    h.fillStyle(0x0f0f14, 0.94); h.fillCircle(W / 2, 62, 48); h.lineStyle(4, 0xffc83c, 1); h.strokeCircle(W / 2, 62, 48);
    var ts = Math.ceil(this.timer / 60);
    this.hTimer.setText(String(ts)).setColor(ts <= 15 && Math.floor(this.frame / 15) % 2 ? '#ff5a3a' : '#ffd23c');
    this.hRound.setText('ROUND ' + this.round + '  ·  ' + this.layoutName);
    }
    // 대포 탑승 안내
    var onCan = this.fighters.filter(function (f, i2) { return f.cannon && !self.ctrl[i2]; });
    var onSg = this.fighters.filter(function (f, i2) { return f.siege && !self.ctrl[i2]; });
    if (onSg.length) {
      var ps = BIND[this.fighters.indexOf(onSg[0]) === 1 ? 1 : 0];
      this.hCan.setText(onSg[0].siege.type === 'catapult'
        ? '투석기:  ' + keyLabel(ps.h) + ' 꾹 눌러 힘 모으기 → 떼면 발사   ·   ' + keyLabel(ps.left) + ' ' + keyLabel(ps.right) + ' 내리기'
        : '공성 망치:  적 쪽으로 밀기 · 반대로 당기기 · 세게 밀수록 세게 들이받음   ·   ' + keyLabel(ps.down) + ' 내리기');
    } else if (onCan.length) {
      var p = BIND[this.fighters.indexOf(onCan[0]) === 1 ? 1 : 0];
      this.hCan.setText('대포 각도 ' + Math.round(onCan[0].cannon.ang) + '°   ·   ' + keyLabel(p.up) + ' ' + keyLabel(p.down) + ' 각도   ·   ' + keyLabel(p.h) + ' 꾹 눌러 힘 모으기 → 떼면 발사   ·   ' + keyLabel(p.l) + ' 탄 바꾸기   ·   ' + keyLabel(p.left) + ' ' + keyLabel(p.right) + ' 대포 굴리기   ·   ' + keyLabel(p.s) + ' 내리기');
    } else this.hCan.setText('');
    var b0 = BIND[0], b1 = BIND[1];
    var line1 = '1P  ' + keyLabel(b0.left) + keyLabel(b0.right) + ' 이동 · ' + keyLabel(b0.up) + ' 점프 · ' + keyLabel(b0.down) + ' 막기/대포 타기 · ' + keyLabel(b0.l) + ' 약 · ' + keyLabel(b0.h) + ' 강 · ' + keyLabel(b0.s) + ' 특수(↑↓) · ' + keyLabel(b0.sp) + ' 필살';
    var line2 = '2P  ←→ 이동 · ↑ 점프 · ↓ 막기/대포 · ' + keyLabel(b1.l) + '(,) 약 · ' + keyLabel(b1.h) + '(.) 강 · ' + keyLabel(b1.s) + '(/) 특수 · ' + keyLabel(b1.sp) + ' 필살';
    var pty = this.def ? this.def.party : null;
    this.hHelp.setText(this.def ? (pty === '2p' ? line1 + '      ' + line2 : pty === 'watch' ? 'AI 관전 중  ·  Esc 일시정지 → Q 처음 화면' : line1 + '      ·  Esc 일시정지')
      : this.mode === '2p' ? line1 + '      ' + line2 : this.mode === 'ai' ? line1 + '      ·  Esc 일시정지' : 'AI 관전 중  ·  Esc 일시정지 → Q 처음 화면');
    // 오버레이
    var o = this.ov, t = this.ovT;
    if (this.ovKind === 'round') { o.setVisible(t < 80).setScale(Math.max(1, 1.8 - t * 0.12)).setAlpha(t < 70 ? 1 : (80 - t) / 10); o.front.setStroke('#1e3cb4', 22); this.ov2.setVisible(t < 80).setAlpha(t < 70 ? 1 : (80 - t) / 10); }
    else if (this.ovKind === 'fight') { o.setVisible(t < 34).setScale(Math.max(1, 2.6 - t * 0.35)).setAlpha(t < 26 ? 1 : (34 - t) / 8).setRotation(-0.08); o.front.setStroke('#c81e00', 22); o.setFill('#ffdc28'); this.ov2.setVisible(false); }
    else if (this.ovKind === 'ko') { o.setVisible(t < 140).setScale(Math.max(1, 3.0 - t * 0.4)).setAlpha(t < 126 ? 1 : (140 - t) / 14).setRotation(-0.07); o.front.setStroke('#ffe63c', 22); o.setFill('#ff2a1e'); this.ov2.setVisible(t > 20 && t < 140); }
    else if (this.ovKind === 'gover') { o.setVisible(true).setScale(Math.max(0.62, 1.5 - t * 0.09)).setAlpha(1).setRotation(-0.04); o.front.setStroke('#b41400', 22); o.setFill('#ffdc32'); this.ov2.setVisible(t > 20).setScale(0.62).setAlpha(1); }
    else if (this.ovKind === 'over') { o.setVisible(true).setScale(Math.max(1, 2.2 - t * 0.12)).setAlpha(1).setRotation(-0.04); o.front.setStroke('#b41400', 22); o.setFill('#ffdc32'); this.ov2.setVisible(t > 20); }
    else { o.setVisible(false); this.ov2.setVisible(false); }
    // 일시정지
    this.pauseG.clear(); this.pauseT.setText('');
    if (this.paused) {
      this.pauseG.fillStyle(0x0a0a10, 0.9); this.pauseG.fillRect(0, 0, W, H);
      var lines = ['일시정지', '',
        (this.def ? (this.def.kind === 'boss' ? '목표: 쓰러뜨릴 수 없는 흑기사 대왕을 최대한 오래 막고 대미지 넣기 (30초마다 분노)' : '목표: 오른쪽에서 오는 적을 막고 왕 지키기 · 단검병 2대 · 검병 3대 · 철퇴 방패병 방패 2대 + 3대 · 10웨이브마다 대검 기사 10대') + '   ·   왕이 쓰러지면 게임 오버'
          : '목표: 상대 성을 부수고 왕을 쓰러뜨리기 (3판 2선승)') + '   ·   배경: ' + this.layoutName,
        '대포: 자기 대포 옆에서 아래 키 → 위/아래 각도 · 좌우 = 대포 굴려서 옮기기 · 강 꾹 눌렀다 떼면 발사 · 약 = 폭탄/인간 포탄 · 특수 = 내리기',
        '투석기·공성 망치: 옆에서 아래 키로 잡기 · 투석기는 강 꾹 → 떼면 발사 · 망치는 밀어서 들이받기',
        '벽돌은 서로 붙어 있고, 큰 충격을 받으면 이음새가 끊어져 떨어져 나감',
        '아이템: 하늘에서 상자가 떨어지면 먼저 닿기 — 강철 보강 · 보급 낙하 · 왕 보호막 · 분열탄 · 화염탄',
        '약 3번 → 강 = 마무리 (상대가 래그돌로 날아감) · 공중에 뜬 상대에게 강도 마무리',
        '아래 키를 누르고 있으면 막기 · 무기로 포탄을 치면 받아치기 · 블록도 무기로 부술 수 있음',
        '데미지 = 부딪힌 속도 × 무게  (포탄·떨어지는 블록·날아온 래그돌 모두)',
        '언 블록은 미끄럽고 1.5배 잘 부서짐 · 나무 블록은 불에 탐',
        '특수(H · 2P 숫자3 또는 /): 그냥 · ↑+특수 · ↓+특수 · 필살(R): 대기시간 · 투사체는 성 블록과 왕도 때림(내 성벽은 통과)',
        '', 'Esc: 계속하기    Q: ' + (this.data0.fromEditor ? '배경 편집으로' : '처음 화면') + '    M: 소리 ' + (muted ? '켜기' : '끄기')];
      this.pauseT.setText(lines.join('\n'));
    }
  }
}

