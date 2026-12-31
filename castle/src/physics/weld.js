// ---------------------------------------------------------------- 붙어 있는 벽돌 (맞닿은 블록끼리 하나의 단단한 덩어리)
var CLUSTER_OPTS = function () { return { friction: 0.75, frictionStatic: 1.1, restitution: 0.02, frictionAir: 0.004, slop: 0.02, collisionFilter: { group: 0, category: CAT.BLOCK, mask: BLOCK_MASK } }; };
function makePart(x, y, w, h, mat, ang, gd) {
  var m = MAT[mat], o = CLUSTER_OPTS();
  o.density = m.density; o.angle = ang || 0;
  var b = M.Bodies.rectangle(x, y, w, h, o);
  b.gd = gd || { kind: 'block', mat: mat, hp: m.hp, max: m.hp, w: w, h: h, frozen: 0, hitT: 0, seed: Math.floor(rnd(1, 99999)), life: 0, owner: -1, dead: false, bond: BOND[mat], loose: false };
  return b;
}
// 이음새: 블록마다 접착 내구도. 큰 충격을 받으면 블록이 안 깨져도 덩어리에서 떨어져 나감
var BOND = { wood: 26, stone: 45, iron: 70 };
function bondDamage(b, d) {
  var gd = b.gd;
  if (!gd || gd.dead || gd.loose || b.parent === b || !(d > 0)) return;
  gd.bond = (gd.bond === undefined ? BOND[gd.mat] : gd.bond) - d;
  if (gd.bond <= 0) {
    gd.loose = true; S.dirty.push(b.parent); S.stats.loose++;
    if (S.frame - (S.lastLoose || -99) > 30) { S.lastLoose = S.frame; mkWord('덜컹!', b.position.x, b.position.y - 50, false); }
    sfx('stone', 0.05);
  }
}
function touching(a, b) {
  var ex = { min: { x: a.bounds.min.x - 6, y: a.bounds.min.y - 6 }, max: { x: a.bounds.max.x + 6, y: a.bounds.max.y + 6 } };
  if (!M.Bounds.overlaps(ex, b.bounds)) return false;
  var ga = a.gd, gb = b.gd, aa = partAngle(a), ab = partAngle(b);
  var real = M.Bodies.rectangle(b.position.x, b.position.y, gb.w + 0.8, gb.h + 0.8, { angle: ab });
  var hx = M.Bodies.rectangle(a.position.x, a.position.y, ga.w + 5, Math.max(1, ga.h - 8), { angle: aa });
  var vy = M.Bodies.rectangle(a.position.x, a.position.y, Math.max(1, ga.w - 8), ga.h + 5, { angle: aa });
  return !!(M.Collision.collides(hx, real, null) || M.Collision.collides(vy, real, null));
}
function weld(parts, velAt) {
  var n = parts.length, par = [];
  for (var i = 0; i < n; i++) par.push(i);
  function f(i) { while (par[i] !== i) { par[i] = par[par[i]]; i = par[i]; } return i; }
  for (var a = 0; a < n; a++) for (var b = a + 1; b < n; b++) if (f(a) !== f(b) && !parts[a].gd.loose && !parts[b].gd.loose && touching(parts[a], parts[b])) par[f(a)] = f(b);
  var groups = {};
  for (var k = 0; k < n; k++) { var r = f(k); (groups[r] = groups[r] || []).push(parts[k]); }
  Object.keys(groups).forEach(function (key) {
    var g = groups[key], body;
    if (g.length === 1) body = g[0];
    else { var o = CLUSTER_OPTS(); o.parts = g; body = Body.create(o); body.gd = { kind: 'cluster' }; }
    if (g.some(function (q) { return q.gd.frozen > 0; })) { body.friction = 0.02; body.frictionStatic = 0.05; }
    // 땅에 닿아 있는 덩어리는 땅에 박힌 것으로 보고 고정 (떨어져 나간 조각만 움직임)
    // 단, 무게중심이 땅에 닿은 받침 범위를 벗어나면(기초가 부서지면) 고정을 풀어 쓰러지게 함
    var gx0 = 1e9, gx1 = -1e9;
    g.forEach(function (q) { if (q.bounds.max.y >= G - 3) { gx0 = Math.min(gx0, q.bounds.min.x); gx1 = Math.max(gx1, q.bounds.max.x); } });
    var grounded = gx1 > gx0 && !(g.length === 1 && g[0].gd.loose) && body.position.x >= gx0 - 4 && body.position.x <= gx1 + 4;
    if (grounded) Body.setStatic(body, true);
    S.matter.world.add(body);
    if (velAt && !body.isStatic) { var vv = velAt(body.position); Body.setVelocity(body, vv.v); Body.setAngularVelocity(body, vv.w); }
  });
}
function rebuildClusters() {
  if (!S.dirty.length) return;
  var list = S.dirty; S.dirty = [];
  var done = [];
  list.forEach(function (P) {
    if (done.indexOf(P) >= 0 || P.parts.length <= 1) return; done.push(P);
    var v = getV(P), w = Body.getAngularVelocity(P), c = { x: P.position.x, y: P.position.y };
    var alive = P.parts.slice(1).filter(function (q) { return !q.gd.dead; });
    S.matter.world.remove(P);
    var fresh = alive.map(function (q) { return makePart(q.position.x, q.position.y, q.gd.w, q.gd.h, q.gd.mat, partAngle(q), q.gd); });
    S.blocks = S.blocks.map(function (b) { var i = alive.indexOf(b); return i >= 0 ? fresh[i] : b; });
    weld(fresh, function (pos) { return { v: { x: v.x - w * (pos.y - c.y), y: v.y + w * (pos.x - c.x) }, w: w }; });
  });
}
function buildCastle_unused(team) {
  CASTLE.forEach(function (c) {
    var w = c[2] * U, h = c[3] * U;
    var cx = CX0 + (c[0] + c[2] / 2) * U, cy = G - (c[1] + c[3] / 2) * U;
    if (team === 1) cx = W - cx;
    makeBlock(cx, cy, w - 0.5, h - 0.3, c[4]);
  });
}

