// ---------------------------------------------------------------- AI
function makeAI(f) { return { f: f, goal: 'raid', think: 0, plan: null, out: mkInput(), prev: mkInput(), stuck: 0, jumpCd: 0, atkCd: 0, guardT: 0, seq: null, seqT: 0, shots: 0, lastX: f.x, raidT: 0, lastShots: 0, pressGap: 0 }; }
function aiPlanShot(c, target) {
  var tx = target.x, ty = target.y - 40, best = null;
  for (var ang = 8; ang <= 70; ang += 1) {
    var m = muzzle(c, ang);
    for (var pow = 14; pow <= 28; pow += 0.5) {
      var vx = c.dir * Math.cos(ang * DEG) * pow, vy = -Math.sin(ang * DEG) * pow, x = m.x, y = m.y, err = 1e9;
      for (var i = 0; i < 260; i++) {
        vy += GF; x += vx; y += vy;
        if ((x - tx) * c.dir >= 0) { err = Math.abs(y - ty); break; }
        if (y > G) { err = 600 + Math.abs(x - tx); break; }
      }
      var score = err + Math.abs(ang - 35) * 0.4;
      if (!best || score < best.score) best = { ang: ang, pow: pow, score: score };
    }
  }
  best.ang = clamp(best.ang + rnd(-3.4, 3.4), -5, 75);   // AI 조준 오차 (난이도)
  best.pow = clamp(best.pow + rnd(-0.9, 0.9), 10.5, 27.5);
  var rr = Math.random(), u = c.user;
  best.ammo = rr < 0.12 && u && u.hp > 50 ? 'human' : 'bomb';
  return best;
}
function aiPlanCat(o, target) {
  var st = catBucket(o, CAT_REL), tx = target.x, ty = target.y - 40, best = null, be = 1e9;
  for (var pow = 12; pow <= 27; pow += 0.25) {
    var v = catVel(o, pow), x = st.x, y = st.y, vx = v.x, vy = v.y, err = 1e9;
    for (var i = 0; i < 300; i++) { vy += GF; x += vx; y += vy; if ((x - tx) * o.dir >= 0) { err = Math.abs(y - ty); break; } if (y > G) { err = 600 + Math.abs(x - tx); break; } }
    if (err < be) { be = err; best = pow; }
  }
  return clamp(best + rnd(-0.6, 0.6), 12, 27);
}
function aiTick(ai, dt) {
  if (S.def) return aiDefendTick(ai, dt);
  var f = ai.f, out = ai.out;
  BTN.forEach(function (b) { out[b] = false; });
  var o = S.fighters[1 - f.team], myK = S.kings[f.team], enK = S.kings[1 - f.team], c = S.cannons[f.team];
  if (S.phase === 'fight' && !f.dead && f.state !== 'rag') {
    ai.think -= dt; ai.cBan = (ai.cBan || 0) - dt; ai.atkCd -= dt; ai.jumpCd -= dt; ai.seqT -= dt; ai.guardT -= dt; ai.pressGap -= dt;
    var oAlive = o && !o.dead && o.state !== 'rag';
    if (ai.think <= 0) {
      ai.think = rnd(10, 22);
      var threat = oAlive && Math.abs(o.x - myK.x) < 360;
      var near = oAlive && Math.abs(o.x - f.x) < 220 && Math.abs(o.y - f.y) < 140;
      ai.commit = (ai.commit || 0) - 20;
      ai.shotT = (ai.shotT || 0) + 20; if (ai.shotT > 600) { ai.shotT = 0; ai.shots = 0; }   // 10초마다 다시 대포를 쓰도록
      var catO = mySiege(f, 'catapult'), ramO = mySiege(f, 'ram');
      if (f.state === 'cannon') ai.goal = (threat && Math.random() < 0.7) || ai.shots >= 3 ? 'fight' : 'cannon';
      else if (f.state === 'catapult') ai.goal = threat && Math.random() < 0.7 ? 'fight' : 'catapult';
      else if (f.state === 'ram') ai.goal = (threat && Math.random() < 0.6) || ai.ramT > 900 ? 'fight' : 'ram';
      else if (threat || near) ai.goal = 'fight';
      else if ((ai.goal === 'catapult' || ai.goal === 'ram') && ai.commit > 0) { /* 하던 일 계속 */ }
      else if (c && !c.user && c.cd < 50 && ai.shots < 3 && ai.cBan <= 0) ai.goal = 'cannon';
      else if (catO && catO.loaded && !catO.user && Math.random() < 0.5) { ai.goal = 'catapult'; ai.commit = 400; }
      else if (ramO && !ramO.user && Math.abs(ramO.body.position.x - f.x) < 420 && Math.random() < 0.45) { ai.goal = 'ram'; ai.commit = 400; ai.ramT = 0; }
      else ai.goal = 'raid';
      if (ai.goal === 'raid') { ai.raidT += 20; if (ai.raidT > 700) { ai.shots = 0; ai.raidT = 0; } }
    }
    var itemGo = S.item && S.item.st === 'ground' && f.state !== 'cannon' && f.state !== 'catapult' && f.state !== 'ram' && f.grounded !== undefined && Math.abs(S.item.x - f.x) < 1000 && !(oAlive && Math.abs(o.x - f.x) < 200 && Math.abs(o.y - f.y) < 140);
    if (itemGo) { aiWalkTo(ai, S.item.x, 14, dt); }
    else if (f.state === 'catapult') {
      var co = f.siege;
      if (ai.goal !== 'catapult' || ai.catFired) {
        if (ai.pressGap <= 0 && !co.charging) { out[co.dir > 0 ? 'left' : 'right'] = true; ai.pressGap = 8; ai.catFired = false; ai.goal = 'raid'; ai.commit = 0; }
      } else if (co.loaded && !co.swing && !co.recover) {
        if (!ai.catPow) ai.catPow = aiPlanCat(co, enK.rag ? { x: enK.rag.segs[0].position.x, y: enK.rag.segs[0].position.y + 40 } : enK);
        out.h = true;
        if (co.charging && co.chDir === 1 && co.power >= ai.catPow - 0.15) out.h = false;
      }
      if (co.shots !== ai.lastCat) { ai.lastCat = co.shots; ai.catPow = null; ai.catFired = true; }
    }
    else if (f.state === 'ram') {
      var ro = f.siege, rsp = Math.abs(getV(ro.body).x);
      ai.ramT = (ai.ramT || 0) + dt;
      if (ai.goal !== 'ram') { if (ai.pressGap <= 0) { out.down = true; ai.pressGap = 8; } }
      else if (ai.backT > 0) { ai.backT -= dt; out[ro.dir > 0 ? 'left' : 'right'] = true; }
      else {
        out[ro.dir > 0 ? 'right' : 'left'] = true;
        if (rsp < 0.4 && ai.ramT > 30) ai.ramStill = (ai.ramStill || 0) + dt; else ai.ramStill = 0;
        if (ai.ramStill > 25) { ai.backT = 40; ai.ramStill = 0; }
      }
    }
    else if (ai.goal === 'catapult') {
      var co2 = mySiege(f, 'catapult');
      if (!co2 || co2.user || !co2.loaded) ai.goal = 'raid';
      else if (aiWalkTo(ai, co2.body.position.x + co2.dir * 58, 16, dt) && f.grounded && ai.pressGap <= 0) { out.down = true; ai.pressGap = 8; ai.catFired = false; ai.lastCat = co2.shots; }
    }
    else if (ai.goal === 'ram') {
      var ro2 = mySiege(f, 'ram');
      if (!ro2 || ro2.user) ai.goal = 'raid';
      else { var rb2 = ro2.body.bounds, rx2 = (ro2.dir > 0 ? rb2.min.x : rb2.max.x) - ro2.dir * 22; if (aiWalkTo(ai, rx2, 16, dt) && f.grounded && ai.pressGap <= 0) { out.down = true; ai.pressGap = 8; ai.ramT = 0; ai.backT = 0; } }
    }
    else if (f.state === 'cannon') {
      ai.cWalk = 0;
      if (ai.goal !== 'cannon') { if (ai.pressGap <= 0) { out.s = true; ai.pressGap = 8; } ai.plan = null; }
      else {
        if (!ai.plan) ai.plan = aiPlanShot(c, enK.rag ? { x: enK.rag.segs[0].position.x, y: enK.rag.segs[0].position.y + 40 } : enK);
        var p = ai.plan, da = p.ang - c.ang;
        if (p.ammo !== c.ammo && !c.charging && ai.pressGap <= 0) { out.l = true; ai.pressGap = 6; }
        else if (Math.abs(da) > 0.7) { if (da > 0) out.up = true; else out.down = true; }
        else if (c.cd <= 0) {
          out.h = true;
          if (c.charging && c.chDir === 1 && c.power >= p.pow - 0.15) out.h = false;
        }
        if (c.shots !== ai.lastShots) { ai.lastShots = c.shots; ai.shots++; ai.plan = null; }
      }
    } else if (ai.goal === 'cannon') {
      var tx = c.body.position.x - c.dir * 42;
      ai.cWalk = (ai.cWalk || 0) + dt;
      if (ai.cWalk > 300) { ai.cWalk = 0; ai.cBan = 720; ai.goal = 'raid'; ai.think = 60; }   // 5초 안에 못 올라타면 12초간 대포 포기
      else if (aiWalkTo(ai, tx, 12, dt) && f.grounded && ai.pressGap <= 0) { out.down = true; ai.pressGap = 8; }
    } else if (ai.goal === 'fight' && oAlive) {
      aiFight(ai, o, dt);
    } else {
      var tgt = enK.rag ? enK.rag.segs[0].position.x : enK.x;
      var dx = tgt - f.x;
      if (Math.abs(dx) < 90 && !enK.dead) { aiFaceAndHit(ai, dx, 'h'); }
      else {
        aiWalkTo(ai, tgt, 60, dt);
        if (ai.stuck > 40 && ai.atkCd <= 0) { out.h = true; ai.atkCd = 26; }
      }
    }
    ai.spCd = (ai.spCd || 0) - dt;
    if (!itemGo && S.phase === 'fight') aiSpecial(ai, f, o, oAlive);
    if (ai.seq && ai.seqT <= 0) {
      var nx2 = ai.seq.shift(); if (nx2) { out[nx2] = true; ai.seqT = 9; } if (!ai.seq.length) ai.seq = null;
    }
    if (ai.guardT > 0 && !nearSiege(f)) { out.down = true; out.left = out.right = false; }
    var busy = f.state === 'attack' || f.state === 'cannon' || f.state === 'catapult' || f.state === 'ram' || Math.abs(f.x - ai.lastX) > 0.5;
    ai.idleT = busy ? 0 : (ai.idleT || 0) + dt;
    if (ai.idleT > 120) { ai.idleT = 0; ai.goal = Math.random() < 0.5 || ai.cBan > 0 ? 'raid' : 'cannon'; ai.think = 120; }
    ai.lastX = f.x;
  }
  BTN.forEach(function (b) { out['p' + b] = out[b] && !ai.prev[b]; ai.prev[b] = out[b]; });
  return out;
}
function aiWalkTo(ai, tx, tol, dt) {
  var f = ai.f, out = ai.out, dx = tx - f.x;
  if (Math.abs(dx) <= tol) { ai.stuck = 0; return true; }
  out[dx > 0 ? 'right' : 'left'] = true;
  if (Math.abs(f.x - ai.lastX) < 0.6 && f.state !== 'attack') ai.stuck += dt; else ai.stuck = Math.max(0, ai.stuck - 2 * dt);
  if (ai.stuck > 8 && ai.jumpCd <= 0 && f.grounded) { out.up = true; ai.jumpCd = 34; }
  return false;
}
function aiFaceAndHit(ai, dx, btn) {
  var f = ai.f, out = ai.out;
  if (sgn(dx) !== f.facing) { out[dx > 0 ? 'right' : 'left'] = true; return; }
  if (ai.atkCd <= 0 && !ai.seq) { out[btn] = true; ai.atkCd = 24; }
}
function aiFight(ai, o, dt) {
  var f = ai.f, out = ai.out, dx = o.x - f.x, dy = o.y - f.y, adx = Math.abs(dx);
  // 높이 차이로 닿지 않으면 잠시 다른 목표로
  if (adx < 140 && Math.abs(dy) >= 90) ai.vstuck = (ai.vstuck || 0) + dt; else ai.vstuck = Math.max(0, (ai.vstuck || 0) - dt);
  if (ai.vstuck > 50) { ai.vstuck = 0; ai.goal = 'raid'; ai.think = 150; return; }
  if (dy > 90 && adx < 140) { out[f.facing > 0 ? 'right' : 'left'] = true; return; }
  if (o.state === 'attack' && adx < 140 && o.facing === sgn(-dx) && ai.guardT <= 0 && Math.random() < 0.06) { ai.guardT = 18; return; }
  if (adx < 95 && Math.abs(dy) < 90) {
    if (sgn(dx) !== f.facing) { out[dx > 0 ? 'right' : 'left'] = true; return; }
    if (ai.atkCd <= 0 && !ai.seq) {
      if (f.cdSp <= 0 && Math.random() < 0.25 && f.def.key !== 'stoner' && !f.def.sName) { out.sp = true; ai.atkCd = 40; }
      else { ai.seq = Math.random() < 0.6 ? ['l', 'l', 'h'] : ['h']; ai.seqT = 0; ai.atkCd = 44; }
    }
  } else if (f.def.key === 'stoner' && !f.def.sName && f.cdSp <= 0 && adx > 160 && adx < 400 && Math.random() < 0.01) {
    if (sgn(dx) === f.facing) out.sp = true;
  } else {
    aiWalkTo(ai, o.x, 70, dt);
    if (dy < -90 && adx < 160 && ai.jumpCd <= 0 && f.grounded) { out.up = true; ai.jumpCd = 40; }
  }
}

