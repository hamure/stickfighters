// ---------------------------------------------------------------- 공성 무기: 투석기 · 공성 망치 수레
var SIEGE_MASK = CAT.GROUND | CAT.BLOCK | CAT.BALL | CAT.FIGHTER | CAT.DEBRIS | CAT.RAG | CAT.KING;
var CAT_R = 92, CAT_REL = 145, CAT_STOP = 95, CAT_REST = 200, CAT_ELEV = 55;
function makeCatapult(team, q, dir) {
  var b = S.matter.add.rectangle(q.x, q.y - 16, 84, 30, { sleepThreshold: NOSLEEP, density: 0.008, friction: 0.9, frictionStatic: 1.2, frictionAir: 0.01, collisionFilter: { group: TEAMGROUP[team], category: CAT.CANNON, mask: SIEGE_MASK } });
  Body.setInertia(b, Infinity);
  var o = { type: 'catapult', team: team, dir: dir, body: b, th: CAT_REST, swing: false, recover: false, loaded: true, cd: 0, charging: false, power: 12, chDir: 1, user: null, shots: 0, rockPow: 0 };
  addBody(b, { kind: 'catapult', ref: o });
  return o;
}
function catPivot(o) { return { x: o.body.position.x - o.dir * 6, y: o.body.position.y - 36 }; }
function catBucket(o, th) { var q = catPivot(o), t = (th === undefined ? o.th : th) * DEG; return { x: q.x + o.dir * Math.cos(t) * CAT_R, y: q.y - Math.sin(t) * CAT_R }; }
function catVel(o, pow) { return { x: o.dir * Math.cos(CAT_ELEV * DEG) * pow, y: -Math.sin(CAT_ELEV * DEG) * pow }; }
function launchRock(o) {
  var bk = catBucket(o, CAT_REL), v = catVel(o, o.rockPow);
  var b = S.matter.add.circle(bk.x, bk.y, 16, {
    sleepThreshold: NOSLEEP, density: 0.011, frictionAir: 0, friction: 0.6, restitution: 0.15,
    collisionFilter: { group: TEAMGROUP[o.team], category: CAT.BALL, mask: CAT.GROUND | CAT.BLOCK | CAT.FIGHTER | CAT.RAG | CAT.BALL | CAT.DEBRIS | CAT.KING | CAT.CANNON | CAT.PROJ }
  });
  Body.setVelocity(b, v);
  addBody(b, { kind: 'ball', boulder: true, bomb: false, team: o.team, age: 0, rest: 0, trail: [], r: 16 });
  S.balls.push(b);
  o.loaded = false; o.cd = 300; o.shots++; S.stats.rocks++;
  mkWord('휘익!', bk.x, bk.y - 60, false); sfx('whoosh', 0);
}
function makeRam(team, q, dir) {
  var cart = M.Bodies.rectangle(q.x, q.y - 18, 110, 36, { density: 0.004 });
  var log = M.Bodies.rectangle(q.x + dir * 45, q.y - 44, 140, 16, { density: 0.003 });
  var filt = { group: TEAMGROUP[team], category: CAT.CANNON, mask: SIEGE_MASK };
  var b = Body.create({ parts: [cart, log], friction: 0, frictionStatic: 0, frictionAir: 0.004, restitution: 0.05, sleepThreshold: NOSLEEP, collisionFilter: filt });
  cart.collisionFilter = filt; log.collisionFilter = filt;
  Body.setInertia(b, Infinity);
  S.matter.world.add(b);
  var o = { type: 'ram', team: team, dir: dir, body: b, cart: cart, log: log, user: null };
  addBody(b, { kind: 'ram', ref: o });
  return o;
}
function mySiege(f, type) {
  var best = null, bd = 1e9;
  S.siege.forEach(function (o) { if (o.team !== f.team || o.type !== type) return; var d = Math.abs(o.body.position.x - f.x); if (d < bd) { bd = d; best = o; } });
  return best;
}
function nearSiege(f) {
  if (!f.grounded) return null;
  var best = null, bd = 1e9, c = S.cannons[f.team];
  if (c && !c.user) { var cp = c.body.position, cd2 = Math.abs(f.x - cp.x); if (cd2 < 62 && Math.abs(f.y - (cp.y + 16)) < 46) { best = { k: 'cannon', o: c }; bd = cd2; } }
  S.siege.forEach(function (o) {
    if (o.team !== f.team || o.user) return;
    var b = o.body.bounds, cx = (b.min.x + b.max.x) / 2, d = Math.abs(f.x - cx);
    if (d < (b.max.x - b.min.x) / 2 + 45 && Math.abs(f.y - b.max.y) < 50 && d < bd) { best = { k: o.type, o: o }; bd = d; }
  });
  return best;
}
function mountSiege(f, o) { o.user = f; f.siege = o; f.state = o.type; f.sf = 0; f.vx = 0; f.facing = o.dir; o.charging = false; sfx('reload'); }
function catapultControl(f, inp, dt) {
  var o = f.siege, q = o.body.position;
  Body.setPosition(f.body, { x: q.x + o.dir * 58, y: q.y + 15 - f.bh / 2 });
  Body.setVelocity(f.body, { x: 0, y: 0 });
  f.facing = -o.dir;
  if (inp.h && o.loaded && !o.swing && !o.recover) {
    if (!o.charging) { o.charging = true; o.power = 12; o.chDir = 1; }
    o.power += o.chDir * 0.3 * dt;
    if (o.power >= 27) { o.power = 27; o.chDir = -1; }
    if (o.power <= 12) { o.power = 12; o.chDir = 1; }
  } else if (o.charging) { o.charging = false; o.swing = true; o.rockPow = o.power; sfx('whoosh', 0); }
  if ((inp.pleft || inp.pright || inp.pdown) && f.sf > 6 && !o.charging) leaveCannon(f);
}
function ramControl(f, inp, dt) {
  var o = f.siege, v = getV(o.body), bb = o.body.bounds;
  var rx = o.dir > 0 ? bb.min.x : bb.max.x;
  var fwd = ((inp.right ? 1 : 0) - (inp.left ? 1 : 0)) * o.dir, vx = v.x * o.dir;
  // 앞이 블록에 붙어 있으면 더 밀지 않고 뒤로 물러났다가 다시 들이받음 (성을 통째로 밀지 않게)
  var front = o.dir > 0 ? bb.max.x : bb.min.x, fb = { min: { x: Math.min(front, front + o.dir * 5), y: bb.min.y }, max: { x: Math.max(front, front + o.dir * 5), y: bb.max.y - 4 } };
  var blocked = S.blocks.some(function (b) { return !b.gd.dead && M.Bounds.overlaps(b.bounds, fb); });
  if (fwd > 0 && blocked && vx < 1.8) { o.backT = 14; }
  if (o.backT > 0) { o.backT -= dt; vx = -2.6; }
  else if (fwd > 0) vx = Math.min(6.5, vx + 0.2 * dt); else if (fwd < 0) vx = Math.max(-3, vx - 0.18 * dt); else vx *= Math.pow(0.95, dt);
  Body.setVelocity(o.body, { x: vx * o.dir, y: v.y });
  Body.setPosition(f.body, { x: rx - o.dir * 20, y: bb.max.y - f.bh / 2 - 1 });
  Body.setVelocity(f.body, { x: vx * o.dir, y: 0 });
  f.facing = o.dir; f.ramMove = Math.abs(vx);
  if ((inp.pdown || inp.pup) && f.sf > 6) leaveCannon(f);
}
function updateSiege(dt) {
  S.siege.forEach(function (o) {
    if (o.user && (o.user.siege !== o || o.user.dead || o.user.state === 'rag')) { o.user = null; o.charging = false; }
    if (o.type === 'catapult') {
      if (o.swing) {
        o.th -= o.rockPow / CAT_R / DEG * dt;
        if (o.loaded && o.th <= CAT_REL) launchRock(o);
        if (o.th <= CAT_STOP) { o.th = CAT_STOP; o.swing = false; o.recover = true; sfx('thud', 0); shake(3); }
      } else if (o.recover) { o.th = Math.min(CAT_REST, o.th + 1.6 * dt); if (o.th >= CAT_REST) o.recover = false; }
      if (!o.loaded) { o.cd -= dt; if (o.cd <= 0 && !o.swing && !o.recover) { o.loaded = true; sfx('reload'); } }
    } else { if (o.hitCd > 0) o.hitCd -= dt; if (!o.user) { var v = getV(o.body); Body.setVelocity(o.body, { x: v.x * Math.pow(0.985, dt), y: v.y }); } }
  });
}
function drawGauge(g, x, y, fr) {
  var gw = 100, gx = x - gw / 2;
  g.fillStyle(0x000000, 0.75); g.fillRoundedRect(gx - 4, y - 4, gw + 8, 22, 6);
  g.fillStyle(fr < 0.5 ? 0x3cdc5a : fr < 0.8 ? 0xffd23c : 0xf03c28, 1); g.fillRect(gx, y, gw * fr, 14);
  g.lineStyle(2, 0xffffff, 0.8); for (var ti = 1; ti < 4; ti++) g.lineBetween(gx + gw * ti / 4, y, gx + gw * ti / 4, y + 14);
  g.lineStyle(2, 0xffffff, 1); g.strokeRect(gx, y, gw, 14);
}
function drawCatapult(g, o) {
  var b = o.body, q = b.position, d = o.dir, pv = catPivot(o), col = C(S.teamColor[o.team]);
  g.fillStyle(0x7a4a22, 1); g.fillPoints(b.vertices, true); g.lineStyle(3, 0x111111, 1); g.strokePoints(b.vertices, true, true);
  g.lineStyle(7, 0x5a3416, 1); g.lineBetween(q.x - 26, q.y - 12, pv.x, pv.y); g.lineBetween(q.x + 26, q.y - 12, pv.x, pv.y);
  // 멈춤 막대
  var st = { x: pv.x + d * Math.cos(CAT_STOP * DEG) * 70, y: pv.y - Math.sin(CAT_STOP * DEG) * 70 };
  g.lineStyle(6, 0x5a3416, 1); g.lineBetween(q.x + d * 30, q.y - 12, st.x + d * 10, st.y);
  // 팔
  var bk = catBucket(o), back = { x: pv.x - d * Math.cos(o.th * DEG) * 26, y: pv.y + Math.sin(o.th * DEG) * 26 };
  g.lineStyle(10, 0x111111, 1); g.lineBetween(back.x, back.y, bk.x, bk.y);
  g.lineStyle(6, 0xb07a40, 1); g.lineBetween(back.x, back.y, bk.x, bk.y);
  g.fillStyle(0x3a2a1a, 1); g.fillCircle(bk.x, bk.y, 13); g.lineStyle(3, 0x111111, 1); g.strokeCircle(bk.x, bk.y, 13);
  if (o.loaded && !(o.swing && o.th <= CAT_REL)) { g.fillStyle(0x8a8a86, 1); g.fillCircle(bk.x, bk.y - 6, 13); g.lineStyle(3, 0x111111, 1); g.strokeCircle(bk.x, bk.y - 6, 13); }
  g.fillStyle(0x111111, 1); g.fillCircle(pv.x, pv.y, 5);
  [-28, 28].forEach(function (ox) { g.fillStyle(0x3a2a1a, 1); g.fillCircle(q.x + ox, q.y + 8, 9); g.lineStyle(3, 0x111111, 1); g.strokeCircle(q.x + ox, q.y + 8, 9); });
  g.fillStyle(col, 1); g.fillTriangle(q.x - d * 40, q.y - 15, q.x - d * 40, q.y - 50, q.x - d * 62, q.y - 42);
  g.lineStyle(2, 0x111111, 1); g.lineBetween(q.x - d * 40, q.y - 15, q.x - d * 40, q.y - 52);
  if (!o.loaded) { var fr = 1 - clamp(o.cd / 300, 0, 1); g.lineStyle(5, 0x000000, 0.25); g.strokeCircle(q.x, q.y - 100, 10); g.lineStyle(5, col, 1); g.beginPath(); g.arc(q.x, q.y - 100, 10, -Math.PI / 2, -Math.PI / 2 + fr * Math.PI * 2); g.strokePath(); }
  if (o.charging) drawGauge(g, q.x + d * 58, q.y - 175, clamp((o.power - 12) / 15, 0, 1));
}
function drawRam(g, o) {
  var col = C(S.teamColor[o.team]), cv = o.cart.vertices, lv = o.log.vertices, cp = o.cart.position, d = o.dir;
  g.fillStyle(0x7a4a22, 1); g.fillPoints(cv, true); g.lineStyle(3, 0x111111, 1); g.strokePoints(cv, true, true);
  g.lineStyle(5, 0x5a3416, 1); g.lineBetween(cp.x - 40, cp.y - 18, cp.x - 30, cp.y - 34); g.lineBetween(cp.x + 40, cp.y - 18, cp.x + 30, cp.y - 34);
  g.fillStyle(0x9a6232, 1); g.fillPoints(lv, true); g.lineStyle(3, 0x111111, 1); g.strokePoints(lv, true, true);
  var lp = o.log.position, tip = { x: lp.x + d * 70, y: lp.y };
  g.fillStyle(0x6c7480, 1); g.fillRect(tip.x - (d > 0 ? 16 : 0), tip.y - 10, 16, 20); g.lineStyle(3, 0x111111, 1); g.strokeRect(tip.x - (d > 0 ? 16 : 0), tip.y - 10, 16, 20);
  g.fillStyle(col, 1); g.fillRect(cp.x - 50, cp.y - 4, 100, 7);
  var spin = cp.x / 10;
  [-36, 0, 36].forEach(function (ox) {
    var wx = cp.x + ox, wy = cp.y + 8;
    g.fillStyle(0x3a2a1a, 1); g.fillCircle(wx, wy, 10); g.lineStyle(3, 0x111111, 1); g.strokeCircle(wx, wy, 10);
    g.lineStyle(2, 0xb07a40, 1); g.lineBetween(wx + Math.cos(spin) * 8, wy + Math.sin(spin) * 8, wx - Math.cos(spin) * 8, wy - Math.sin(spin) * 8);
  });
}

