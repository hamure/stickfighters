// ---------------------------------------------------------------- 대상 고르기
var VIRT_FOE = { id: -1, x: 0, y: G, bh: 120, k: K, rag: null, dead: false, team: 1, hp: 1, max: 1, isVirtual: true };
function defThreat() {
  var k = S.kings[0], best = null, bd = 1e9;
  S.enemies.forEach(function (e) { if (e.dead) return; var c = actorCenter(e), d = Math.abs(c.x - k.x) - (e.def.key === 'e_titan' || e.def.key === 'e_boss' ? 120 : 0); if (d < bd) { bd = d; best = e; } });
  return best;
}
function defNearest(x, y) {
  var best = null, bd = 1e9;
  S.enemies.forEach(function (e) { if (e.dead) return; var c = actorCenter(e), d = Math.abs(c.x - x) + (y === undefined ? 0 : Math.abs(c.y - y) * 0.5); if (d < bd) { bd = d; best = e; } });
  return best;
}
function defFoeFighter(team, x) {
  if (team === 1) {
    var best = null, bd = 1e9;
    S.fighters.forEach(function (f) { if (f.dead) return; var d = Math.abs(f.x - (x === undefined ? W : x)); if (d < bd) { bd = d; best = f; } });
    return best;
  }
  return x === undefined ? defThreat() : defNearest(x);
}
function defFoeKing(team) {
  if (team === 1) return S.kings[0];
  var t = defThreat(); if (t) return t;
  VIRT_FOE.x = W - 140; VIRT_FOE.y = G; return VIRT_FOE;
}

// ---------------------------------------------------------------- 적 AI: 가까운 전사와 싸우고, 없으면 왕에게
function enemyTick(e, dt) {
  var ai = e.ai, out = ai.out;
  BTN.forEach(function (b) { out[b] = false; });
  if (S.phase === 'fight' && !e.dead && e.state !== 'rag' && e.state !== 'frozen') {
    ai.atkCd -= dt; ai.jumpCd -= dt; ai.sCd -= dt;
    var def = e.def, reach = def.reach * e.k, k = S.kings[0];
    var aggro = def.titan ? 520 : def.key === 'e_boss' ? 420 : 300;
    var tgt = null, td = 1e9;
    S.fighters.forEach(function (f) {
      if (f.dead || f.state === 'rag') return;
      var dx = Math.abs(f.x - e.x), dy = Math.abs(f.y - e.y);
      if (dx < aggro && dy < 170 + (e.bh - 134) && dx < td) { td = dx; tgt = f; }
    });
    var goal = tgt || k, gx = goal.rag ? goal.rag.segs[0].position.x : goal.x, dx = gx - e.x, adx = Math.abs(dx);
    var busy = e.state === 'attack' || e.state === 'hit' || e.state === 'getup';
    if (!busy) {
      if (adx > reach * 0.8) {
        out[dx > 0 ? 'right' : 'left'] = true;
        // 벽에 막히면 부수기 · 가끔 뛰어넘기
        if (Math.abs(e.x - ai.lastX) < 0.25) ai.stuck += dt; else ai.stuck = Math.max(0, ai.stuck - dt);
        if (ai.stuck > 14) {
          if (!def.titan && def.scale < 1.3 && ai.jumpCd <= 0 && Math.random() < 0.25 && e.grounded) { out.up = true; ai.jumpCd = 90; }
          else if (ai.atkCd <= 0) { e.facing = sgn(dx) || e.facing; out.left = out.right = false; if (def.h !== def.l && Math.random() < 0.5) out.h = true; else out.l = true; ai.atkCd = rnd(26, 46); }
        }
        if (def.s && ai.sCd <= 0 && tgt && adx > 300 && adx < 520 && Math.random() < 0.03) { out.s = true; ai.sCd = 420; }
      } else {
        ai.stuck = 0;
        if (sgn(dx) && sgn(dx) !== e.facing) out[dx > 0 ? 'right' : 'left'] = true;
        else if (ai.atkCd <= 0) {
          if (def.h !== def.l && Math.random() < (def.titan ? 0.4 : 0.35)) out.h = true; else out.l = true;
          ai.atkCd = (def.titan ? rnd(45, 80) : def.key === 'e_boss' ? rnd(40, 70) : rnd(35, 75)) / (1 + (e.rage || 0) * 0.12);
        }
      }
    }
    ai.lastX = e.x;
  }
  BTN.forEach(function (b) { out['p' + b] = out[b] && !ai.prev[b]; ai.prev[b] = out[b]; });
  return out;
}

// ---------------------------------------------------------------- 같은 편 AI: 왕을 지키며 적 막기
function aiDefendTick(ai, dt) {
  var f = ai.f, out = ai.out;
  BTN.forEach(function (b) { out[b] = false; });
  var k = S.kings[0], c = S.cannons[0];
  if (S.phase === 'fight' && !f.dead && f.state !== 'rag') {
    ai.think -= dt; ai.cBan = (ai.cBan || 0) - dt; ai.atkCd -= dt; ai.jumpCd -= dt; ai.seqT -= dt; ai.guardT -= dt; ai.pressGap -= dt;
    var threat = defThreat(), near = defNearest(f.x, f.y);
    var o = threat && Math.abs(threat.x - k.x) < 520 ? threat : near;
    var oAlive = o && !o.dead && o.state !== 'rag';
    var farFoes = S.enemies.filter(function (e) { return !e.dead && e.x - k.x > 520; }).length;
    var closeFoes = S.enemies.filter(function (e) { return !e.dead && Math.abs(e.x - k.x) < 420; }).length;
    if (ai.think <= 0) {
      ai.think = rnd(10, 22);
      ai.shotT = (ai.shotT || 0) + 20; if (ai.shotT > 600) { ai.shotT = 0; ai.shots = 0; }
      if (f.state === 'cannon') ai.goal = closeFoes && Math.random() < 0.7 ? 'fight' : farFoes ? 'cannon' : 'fight';
      else if (!closeFoes && farFoes && c && !c.user && c.cd < 60 && ai.cBan <= 0 && ai.shots < 4) ai.goal = 'cannon';
      else ai.goal = o ? 'fight' : 'guard';
    }
    var itemGo = S.item && S.item.st === 'ground' && f.state !== 'cannon' && Math.abs(S.item.x - f.x) < 700 && !closeFoes;
    if (itemGo) aiWalkTo(ai, S.item.x, 14, dt);
    else if (f.state === 'cannon') {
      ai.cWalk = 0;
      var tg = defNearest(c.body.position.x + 600);
      if (ai.goal !== 'cannon' || !tg) { if (ai.pressGap <= 0) { out.s = true; ai.pressGap = 8; } ai.plan = null; }
      else {
        if (!ai.plan) { var tc = actorCenter(tg); ai.plan = aiPlanShot(c, { x: tc.x - (tg.def.walk || 2) * 40, y: tc.y + 40 }); }
        var p = ai.plan, da = p.ang - c.ang;
        if (p.ammo !== c.ammo && !c.charging && ai.pressGap <= 0) { out.l = true; ai.pressGap = 6; }
        else if (Math.abs(da) > 0.7) { if (da > 0) out.up = true; else out.down = true; }
        else if (c.cd <= 0) { out.h = true; if (c.charging && c.chDir === 1 && c.power >= p.pow - 0.15) out.h = false; }
        if (c.shots !== ai.lastShots) { ai.lastShots = c.shots; ai.shots = (ai.shots || 0) + 1; ai.plan = null; }
      }
    } else if (ai.goal === 'cannon' && c) {
      var tx = c.body.position.x - c.dir * 42;
      ai.cWalk = (ai.cWalk || 0) + dt;
      if (ai.cWalk > 300 || c.user) { ai.cWalk = 0; ai.cBan = 720; ai.goal = 'fight'; ai.think = 60; }
      else if (aiWalkTo(ai, tx, 12, dt) && f.grounded && ai.pressGap <= 0) { out.down = true; ai.pressGap = 8; }
    } else if (oAlive) {
      aiFight(ai, o, dt);
    } else {
      // 적이 없으면 왕 앞에서 대기
      var gx = k.x + 150 + (S.fighters.indexOf(f) * 70);
      if (!aiWalkTo(ai, gx, 30, dt)) {} else if (f.facing < 0) out.right = true;
    }
    ai.spCd = (ai.spCd || 0) - dt;
    if (!itemGo && oAlive && f.state !== 'cannon') aiSpecial(ai, f, o, oAlive);
    if (ai.seq && ai.seqT <= 0) { var nx2 = ai.seq.shift(); if (nx2) { out[nx2] = true; ai.seqT = 9; } if (!ai.seq.length) ai.seq = null; }
    if (ai.guardT > 0 && !nearSiege(f)) { out.down = true; out.left = out.right = false; }
    ai.lastX = f.x;
  }
  BTN.forEach(function (b) { out['p' + b] = out[b] && !ai.prev[b]; ai.prev[b] = out[b]; });
  return out;
}

