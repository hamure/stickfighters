function deepc(o) { return JSON.parse(JSON.stringify(o)); }
function toFull(L) {
  var E = expandLayout(L);
  return deepc({ id: L.id, name: L.name, mirror: false, blocks: E.blocks, kings: E.kings, cannons: E.cannons, spawns: E.spawns, catapults: E.catapults, rams: E.rams });
}
var MATCOST = { wood: 2, stone: 4, iron: 8 }, SIEGE_COST = { catapult: 30, ram: 30 };
function blockCost(w, h, mat) { return Math.max(1, Math.ceil((w * h) / (U * U) * MATCOST[mat])); }
function sideOf(x) { return x < W / 2 ? 0 : 1; }
function sideCost(L, team) {
  var E = expandLayout(L), s2 = 0;
  E.blocks.forEach(function (b) { if (sideOf(b.x) === team) s2 += blockCost(b.w, b.h, b.mat); });
  E.catapults.forEach(function (q) { if (q.team === team) s2 += SIEGE_COST.catapult; });
  E.rams.forEach(function (q) { if (q.team === team) s2 += SIEGE_COST.ram; });
  return s2;
}
var BASE_BUDGET = 0;
function baseBudget() { if (!BASE_BUDGET) BASE_BUDGET = Math.ceil(sideCost(factoryLayout(), 0) * 1.2 / 10) * 10; return BASE_BUDGET; }
function boxOf(b) { var r = Math.abs(((b.a || 0) % 180)) > 45 && Math.abs(((b.a || 0) % 180)) < 135; var w = r ? b.h : b.w, h = r ? b.w : b.h; return { x0: b.x - w / 2, x1: b.x + w / 2, y0: b.y - h / 2, y1: b.y + h / 2 }; }
function boxHit(a, b, tol) { return Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0) > tol && Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0) > tol; }
// AI 보수: 처음 지은 성(ref)을 기준으로, 왕 가까운 블록부터 고치고 없어진 블록을 다시 놓음
function aiRepair(L, team, ref, budget) {
  var king = L.kings[team], spent = 0;
  var refB = ref.blocks.filter(function (b) { return sideOf(b.x) === team; }).sort(function (a, b) { return Math.hypot(a.x - king.x, a.y - king.y) - Math.hypot(b.x - king.x, b.y - king.y); });
  refB.forEach(function (rb) {
    var max = MAT[rb.mat].hp, cost = blockCost(rb.w, rb.h, rb.mat);
    var m = null;
    L.blocks.forEach(function (c) { if (!m && c.mat === rb.mat && Math.abs(c.x - rb.x) < 8 && Math.abs(c.y - rb.y) < 8) m = c; });
    if (m) {
      var hp = m.hp === undefined ? max : m.hp;
      if (hp < max) { var c2 = Math.ceil(cost * (max - hp) / max); if (spent + c2 <= budget) { m.hp = max; spent += c2; } }
    } else if (spent + cost <= budget) {
      var bx = boxOf(rb);
      if (!L.blocks.some(function (c) { return boxHit(boxOf(c), bx, 1.5); })) { L.blocks.push({ x: rb.x, y: rb.y, w: rb.w, h: rb.h, mat: rb.mat, a: rb.a || 0 }); spent += cost; }
    }
  });
  return L;
}
// 라운드 준비: 건설(build) 또는 폐허 보수(repair). 사람 쪽은 Fabric 편집기에서 60초, AI 쪽은 자동.
function prepareRound(kind, base, data, scene, startFn) {
  var humans = data.mode === '2p' ? [true, true] : data.mode === 'ai' ? [true, false] : [false, false];
  var B = Math.max(baseBudget(), sideCost(base, 0), sideCost(base, 1));
  var budget = kind === 'build' ? B : Math.round(baseBudget() * 0.35);
  var L = deepc(base);
  [0, 1].forEach(function (t) { if (!humans[t] && kind === 'repair' && data.builtRef) L = aiRepair(L, t, data.builtRef, budget); });
  var order = [0, 1].filter(function (t) { return humans[t]; });
  if (!order.length || !window.SFED) { startFn(L); return; }
  scene.scene.pause();
  function label(t) { return data.mode === 'ai' ? '1P' : (t + 1) + 'P'; }
  (function next(i) {
    if (i >= order.length) { window.__SF_UI_OPEN = false; keys = {}; startFn(L); return; }
    var t = order[i];
    window.SFED.openBuild({
      team: t, mode: kind, base: L, budget: budget, seconds: 60, round: data.round,
      title: label(t) + ' ' + (kind === 'build' ? '성 짓기' : '폐허 보수'),
      onDone: function (res) { L = res; next(i + 1); }
    });
  })(0);
}
