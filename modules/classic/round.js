// ---------------------------------------------------------------- flow
function koStart(att, def) {
  game.mode = 'ko'; game.t = 0; game.winner = att.idx; game.wins[att.idx]++;
  game.timeScale = 0.3; game.slowAcc = 0; game.koIndex = game.buf.length; game.flash = 4; game.revReq = false;
  game.ov = { text: 'K.O.!', t: 0, kind: 'ko' };
  sfx('boom'); setTimeout(function () { voice('ko'); }, 200);
}
function timeOver() {
  game.mode = 'ko'; game.t = 0; game.timeout = true;
  var a = game.f[0].hp, b = game.f[1].hp;
  game.winner = a > b ? 0 : b > a ? 1 : -1;
  if (game.winner >= 0) game.wins[game.winner]++;
  game.ov = { text: 'TIME OVER', t: 0, kind: 'big' }; voice('time');
}
function scheduleItem() { game.nextItem = Math.floor(rnd(3, 30) * 60); }
function rifle(f) {
  f.rifle = { n: 15, cd: 14, grp: { hits: 0, done: false } };
  burst(f.x, f.y - 200, 14, '#c8b450');
  game.words.push(mkWord('소총!', f.x, f.y - 430, true)); sfx('reload');
}
function rifleFire(f, o) {
  var r = f.rifle; if (!r) return;
  if (--r.cd > 0) return;
  var s = f.state;
  if (s === 'down' || s === 'ko' || s === 'air' || s === 'getup' || s === 'dizzy' || s === 'win') { r.cd = 1; return; }
  var dir = o.x > f.x ? 1 : -1, bx = f.x + dir * 110 * f.sc, by = f.y - 250 * f.sc;
  game.ents.push({ type: 'bullet', owner: f.idx, x: bx, y: by, vx: 34 * dir, grp: r.grp });
  game.parts.push({ k: 'spark', x: bx, y: by, vx: dir * 14, vy: rnd(-3, 3), life: 6, max: 6, c: '#ffe070', w: 8 });
  sfx('gun'); r.n--; r.cd = 5; r.dir = dir;
  if (r.n <= 0) f.rifle = null;
}
function giant(f) {
  f.giantT = 600; game.flash = 3; game.hitstop = Math.max(game.hitstop, 6);
  burst(f.x, f.y - 200, 24, '#ffd23c');
  game.words.push(mkWord('거대화!', f.x, f.y - 450, true));
  tone('square', 200, 900, 0.5, 0.18); tone('sine', 300, 1200, 0.5, 0.3); tone('triangle', 1320, 1320, 0.25, 0.25, 0.45);
}
function updateItem() {
  if (!game.item) {
    if (--game.nextItem <= 0) {
      var kind = Math.random() < 0.5 ? 'rifle' : 'giant';
      game.item = { kind: kind, x: rnd(320, 1600), y: -60, vy: 3.4, st: 'fall', t: 0, life: 600 };
      game.words.push(mkWord(kind === 'rifle' ? '소총 상자!' : '거대화 상자!', W / 2, 260, false)); sfx('select');
    }
    return;
  }
  var it = game.item; it.t++;
  if (it.st === 'fall') { it.y += it.vy; if (it.y >= GROUND - 40) { it.y = GROUND - 40; it.st = 'ground'; sfx('land'); } }
  else if (--it.life <= 0) { game.item = null; scheduleItem(); return; }
  for (var i = 0; i < 2; i++) {
    var f = game.f[i], hb = hurtbox(f);
    if (f.hp > 0 && hb && rectHit(hb, [it.x - 40, it.y - 40, 80, 80])) { if (it.kind === 'giant') giant(f); else rifle(f); game.item = null; scheduleItem(); return; }
  }
}
function simStep(control) {
  if (game.hitstop > 0) { game.hitstop--; return; }
  if (game.timeScale < 1) { game.slowAcc += game.timeScale; if (game.slowAcc < 1) return; game.slowAcc -= 1; }
  if (game.cine) {
    var c = game.cine, ow = game.f[c.owner];
    c.t++;
    runMove(ow, game.f[1 - c.owner], EMPTY);
    game.ents.forEach(function (e) { if (e.cine && !e.dead) UPD[e.type](e); });
    updateFx();
    if (c.t >= c.len) game.cine = null;
    return;
  }
  var a = game.f[0], b = game.f[1];
  a.inp = control ? INP[0] : EMPTY; b.inp = control ? INP[1] : EMPTY;
  updateFighter(a, b, a.inp); updateFighter(b, a, b.inp);
  if (game.mode === 'fight') { rifleFire(a, b); rifleFire(b, a); }
  separate();
  var n = game.ents.length;
  for (var i = 0; i < n; i++) { var e = game.ents[i]; if (!e.dead) UPD[e.type](e); }
  game.ents = game.ents.filter(function (e) { return !e.dead; });
  if (control && game.mode === 'fight') updateItem();
  updateFx();
  if (control && game.mode === 'fight') { game.timer--; if (game.timer <= 0) { game.timer = 0; timeOver(); } }
}
function frame() {
  game.frame++;
  pollInput();
  if (sysPressed('KeyM')) muted = !muted;
  var m = game.mode;
  if ((m === 'fight' || m === 'intro') && (sysPressed('Escape') || sysPressed('KeyP') || sysPressed('PadStart'))) {
    game.pauseFrom = m; game.mode = 'pause'; sysLatch = {}; return;
  }
  switch (m) {
    case 'menu':
      game.t++;
      menuFrame();
      break;
    case 'select':
      selectFrame();
      break;
    case 'vscard':
      game.t++;
      if (game.t === 4) voice(CINFO[game.sel[0]].voice);
      if (game.t === 40) voice('versus');
      if (game.t === 70) voice(CINFO[game.sel[1]].voice);
      if (game.t === 22) { sfx('boom'); game.shake = 18; }
      if (game.t > 210 || (game.t > 60 && startPressed())) newMatch();
      break;
    case 'intro':
      game.t++;
      if (game.t === 2) {
        var final = game.wins[0] === 1 && game.wins[1] === 1;
        game.ov = { text: final ? 'FINAL ROUND' : 'ROUND ' + game.round, t: 0, kind: 'round' };
        voice(final ? 'rf' : game.round === 1 ? 'r1' : 'r2');
      }
      if (game.t === 80) { game.ov = { text: 'FIGHT!', t: 0, kind: 'fight' }; voice('fight'); sfx('boom_s'); }
      if (game.t >= 112) game.mode = 'fight';
      simStep(false);
      break;
    case 'fight':
      simStep(true);
      break;
    case 'ko':
      game.t++;
      if (game.t === 70) game.timeScale = 1;
      simStep(false);
      if (game.t >= 150 && game.winner >= 0) {
        var w = game.f[game.winner];
        if (w.state !== 'win' && grounded(w) && w.state !== 'attack' && w.state !== 'air' && w.state !== 'down') { setState(w, 'win'); w.vx = 0; }
      }
      if (game.t === 165) {
        if (game.winner < 0) { game.ov = { text: 'DRAW', t: 0, kind: 'big' }; voice('draw'); }
        else if (game.f[game.winner].hp >= game.f[game.winner].maxHp) { game.ov = { text: 'PERFECT!', t: 0, kind: 'big' }; voice('perfect'); }
      }
      var dead = game.winner >= 0 ? 1 - game.winner : -1;
      if (dead >= 0 && rvPressed(dead)) game.revReq = true;
      if (canRevive() && game.t >= 20 && game.t < 230 && game.revReq) { game.revReq = false; startRevive(dead); break; }
      if (game.t >= 250) {
        if (game.winner >= 0 && game.wins[game.winner] >= 2) startReplay();
        else { game.round++; startRound(); }
      }
      break;
    case 'revive':
      updateRevive();
      break;
    case 'replay':
      var rp = game.replay;
      rp.sub++; if (rp.sub >= 2) { rp.sub = 0; rp.i++; }
      if (rp.i >= rp.frames.length || (rp.i > 20 && startPressed())) {
        game.mode = 'result'; game.t = 0; voice(CINFO[game.f[game.winner].key].win);
      }
      break;
    case 'result':
      game.t++;
      if (sysPressed('Escape')) { game.mode = 'menu'; game.t = 0; break; }
      if (game.t > 270 || (game.t > 40 && startPressed())) { sfx('select'); openSelect(); }
      break;
    case 'keys':
      keysFrame();
      break;
    case 'pause':
      if (sysPressed('Tab')) { openKeys('pause'); break; }
      if (sysPressed('Escape') || sysPressed('KeyP') || sysPressed('PadStart') || sysPressed('Enter')) game.mode = game.pauseFrom;
      else if (sysPressed('KeyQ')) { game.mode = 'menu'; game.t = 0; }
      break;
  }
  if (game.ov) game.ov.t++;
  if (game.flash > 0) game.flash--;
  game.shake *= 0.82; if (game.shake < 0.5) game.shake = 0;
  if (game.mode === 'intro' || game.mode === 'fight' || game.mode === 'ko') {
    updateViews();
    game.scene = buildScene();
    game.buf.push(clone(game.scene));
    if (game.buf.length > 480) { game.buf.shift(); game.koIndex--; }
  }
  sysLatch = {}; game.click = null;
}
function canRevive() {
  if (game.mode !== 'ko' || game.timeout || game.winner < 0) return false;
  var d = 1 - game.winner; return game.f[d].hp <= 0 && game.f[d].gauge >= 1000;
}
function segsOf(p) {
  var L = [[0, 1, 2, 3], [2, 3, 10, 11], [10, 11, 12, 13], [0, 1, 18, 19], [18, 19, 20, 21], [0, 1, 14, 15], [14, 15, 16, 17], [2, 3, 6, 7], [6, 7, 8, 9]];
  return L.map(function (q) { return [p[q[0]], p[q[1]], p[q[2]], p[q[3]]]; });
}
