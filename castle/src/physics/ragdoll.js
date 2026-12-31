// ---------------------------------------------------------------- ragdoll
var ragGroupSeq = -10;
var RAG_SEGS = [[0, 2], [2, 6], [6, 8], [2, 10], [10, 12], [0, 14], [14, 16], [0, 18], [18, 20]];
function ragdollify(a, vx, vy, physicsDid) {
  if (a.noRag && !a.dead) return;
  if (a.rag) {
    if (!physicsDid) a.rag.parts.forEach(function (p) { var v = getV(p); Body.setVelocity(p, { x: v.x + vx * 0.7, y: v.y + vy * 0.7 }); });
    a.ragT = Math.min(a.ragT, 30);
    return;
  }
  if (a.cannon || a.siege) leaveCannon(a);
  var pts = worldPts(a);
  var grp = ragGroupSeq--; if (ragGroupSeq < -900) ragGroupSeq = -10;
  var opt = { sleepThreshold: NOSLEEP, density: 0.0022, friction: 0.6, frictionAir: 0.012, restitution: 0.15, collisionFilter: { group: grp, category: CAT.RAG, mask: CAT.GROUND | CAT.BLOCK | CAT.BALL | CAT.RAG | CAT.PROJ | CAT.CANNON | CAT.KING } };
  var thick = Math.max(5, 16 * a.k);
  var segs = RAG_SEGS.map(function (q) {
    var x1 = pts[q[0]], y1 = pts[q[0] + 1], x2 = pts[q[1]], y2 = pts[q[1] + 1];
    var L = Math.max(8, Math.hypot(x2 - x1, y2 - y1));
    var b = S.matter.add.rectangle((x1 + x2) / 2, (y1 + y2) / 2, L, thick, opt);
    Body.setAngle(b, Math.atan2(y2 - y1, x2 - x1));
    addBody(b, { kind: 'rag', actor: a, L: L });
    return b;
  });
  var head = S.matter.add.circle(pts[4], pts[5], 28 * a.k, opt);
  addBody(head, { kind: 'rag', actor: a, head: true });
  var cons = [];
  function J(bA, bB, jx, jy) {
    cons.push(S.matter.add.constraint(bA, bB, 0, 0.85, {
      pointA: { x: jx - bA.position.x, y: jy - bA.position.y }, pointB: { x: jx - bB.position.x, y: jy - bB.position.y }, damping: 0.05
    }));
  }
  var t = segs[0];
  J(t, head, pts[2], pts[3]);
  J(t, segs[1], pts[2], pts[3]); J(segs[1], segs[2], pts[6], pts[7]);
  J(t, segs[3], pts[2], pts[3]); J(segs[3], segs[4], pts[10], pts[11]);
  J(t, segs[5], pts[0], pts[1]); J(segs[5], segs[6], pts[14], pts[15]);
  J(t, segs[7], pts[0], pts[1]); J(segs[7], segs[8], pts[18], pts[19]);
  var bv = a.body ? getV(a.body) : { x: 0, y: 0 };
  var parts = segs.concat([head]);
  parts.forEach(function (p) { Body.setVelocity(p, { x: bv.x + vx + rnd(-1, 1), y: bv.y + vy + rnd(-1, 1) }); });
  Body.setAngularVelocity(t, rnd(-0.12, 0.12) + vx * 0.012);
  Body.setVelocity(head, { x: bv.x + vx * 1.15, y: bv.y + vy * 1.1 });
  if (a.body) S.matter.world.remove(a.body);
  a.rag = { parts: parts, segs: segs, head: head, cons: cons };
  a.state = 'rag'; a.sf = 0; a.ragT = 0; a.move = null; a.mkey = null;
}
function ragPts(a) {
  var r = a.rag, pts = new Array(22);
  function ends(b) {
    var c = Math.cos(b.angle), s = Math.sin(b.angle), h = b.gd.L / 2;
    return [b.position.x - c * h, b.position.y - s * h, b.position.x + c * h, b.position.y + s * h];
  }
  var t = ends(r.segs[0]);
  pts[0] = t[0]; pts[1] = t[1]; pts[2] = t[2]; pts[3] = t[3];
  pts[4] = r.head.position.x; pts[5] = r.head.position.y;
  var map = [[1, 6], [2, 8], [3, 10], [4, 12], [5, 14], [6, 16], [7, 18], [8, 20]];
  map.forEach(function (m) { var e = ends(r.segs[m[0]]); pts[m[1]] = e[2]; pts[m[1] + 1] = e[3]; });
  return pts;
}
function removeRag(a) {
  if (!a.rag) return;
  a.rag.cons.forEach(function (c) { S.matter.world.remove(c); });
  a.rag.parts.forEach(function (p) { S.matter.world.remove(p); });
  a.rag = null;
}
function freeSpot(x, y, a) {
  for (var i = 0; i < 20; i++) {
    var bb = { min: { x: x - a.bw / 2, y: y - a.bh }, max: { x: x + a.bw / 2, y: y - 1 } };
    var hit = S.blocks.some(function (b) { return !b.gd.dead && M.Bounds.overlaps(b.bounds, bb); });
    if (!hit) return y;
    y -= 22;
  }
  return y;
}
function placeActor(a, x, feetY) {
  x = clamp(x, 40, W - 40);
  feetY = freeSpot(x, Math.min(feetY, G), a);
  Body.setPosition(a.body, { x: x, y: feetY - a.bh / 2 - 1 });
  Body.setVelocity(a.body, { x: 0, y: 0 });
  S.matter.world.add(a.body);
  a.x = x; a.y = feetY;
}
function getUp(a) {
  var pts = ragPts(a), hx = pts[0], hy = Math.max(pts[1], pts[17], pts[21]);
  removeRag(a);
  placeActor(a, hx, hy + 4);
  a.state = 'getup'; a.sf = 0; a.invul = 30; a.comboTaken = 0; a.vx = 0;
  if (a.isKing) a.state = 'idle';
}
function updateRag(a, dt) {
  a.ragT += dt;
  var t = a.rag.segs[0].position;
  if (t.x < -160 || t.x > W + 160 || t.y > H + 260) {
    if (!a.dead) { a.hp = 0; die(a, 0, 0); }
    if (!a.isKing && a.respawnT > 40) a.respawnT = 40;
  }
  if (a.dead) {
    if (a.isEnemy) { a.respawnT -= dt; if (a.respawnT <= 0) a.gone = true; return; }
    if (!a.isKing) { a.respawnT -= dt; if (a.respawnT <= 0) respawn(a); }
    return;
  }
  var v = spd(getV(a.rag.segs[0]));
  if ((a.ragT > 55 && v < 1.6) || a.ragT > 240) getUp(a);
}
function respawn(a) {
  removeRag(a);
  a.hp = a.max; a.dead = false; a.frozen = 0; a.state = 'idle'; a.sf = 0; a.invul = 100; a.comboTaken = 0; a.facing = S.spawns[1 - a.team].x > S.spawns[a.team].x ? 1 : -1;
  var sp = S.spawns[a.team];
  placeActor(a, sp.x, sp.y);
  mkWord('부활!', a.x, a.y - 170, false);
  sfx('select');
}

