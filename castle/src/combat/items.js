// ---------------------------------------------------------------- 하늘에서 떨어지는 아이템
// 강철 보강 · 보급 낙하 · 왕 보호막 · 분열탄 · 화염탄 — 먼저 닿은 전사의 편이 가짐
var ITEM_KINDS = ['steel', 'supply', 'shield', 'split', 'fire'];
var ITEM_NAME = { steel: '강철 보강', supply: '보급 낙하', shield: '왕 보호막', split: '분열탄', fire: '화염탄' };
function updateItems(dt) {
  if (S.phase !== 'fight') return;
  var it = S.item;
  if (!it) {
    S.itemT -= dt;
    if (S.itemT <= 0) {
      var kind = ITEM_KINDS[Math.floor(Math.random() * ITEM_KINDS.length)];
      S.item = { kind: kind, x: W / 2 + rnd(-230, 230), y: -60, vy: 1.2, st: 'fall', t: 0, sway: rnd(0, 6) };
      mkWord(ITEM_NAME[kind] + ' 상자!', W / 2, 250, false); sfx('reload', 0);
    }
    return;
  }
  it.t += dt;
  if (it.st === 'fall') {
    it.y += it.vy * dt; it.vy = Math.min(3.2, it.vy + 0.02 * dt);
    var top = G;
    S.blocks.forEach(function (b) { var gd = b.gd; if (gd.dead) return; if (Math.abs(b.position.x - it.x) < gd.w / 2 + 20 && b.position.y - gd.h / 2 > it.y - 10) top = Math.min(top, b.position.y - gd.h / 2); });
    if (it.y >= top - 2) { it.y = top - 2; it.st = 'ground'; it.t = 0; sfx('land', 0.05); }
  } else if (it.t > 720) { S.item = null; S.itemT = rnd(780, 1080); return; }
  // 줍기
  for (var i = 0; i < S.fighters.length; i++) {
    var f = S.fighters[i];
    if (f.dead || f.state === 'rag' || f.state === 'cannon') continue;
    if (Math.abs(f.x - it.x) < 56 && f.y > it.y - 60 && f.y - f.bh < it.y + 30) { applyItem(f.team, it.kind, f); S.item = null; S.itemT = rnd(780, 1080); return; }
  }
}
function mySide(team, x) { return team === 0 ? x < W / 2 : x > W / 2; }
function applyItem(team, kind, f) {
  mkWord(ITEM_NAME[kind] + '!', f.x, f.y - 300, true); sfx('select', 0);
  for (var i = 0; i < 14; i++) S.parts.push({ k: 'spark', x: f.x, y: f.y - 150, vx: rnd(-8, 8), vy: rnd(-10, 2), life: 18, max: 18, c: '#ffd23c', w: rnd(2, 4) });
  if (kind === 'steel') {
    // 내 성의 나무(없으면 돌) 블록 5개를 쇠로
    var mine = S.blocks.filter(function (b) { return !b.gd.dead && mySide(team, b.position.x) && (b.gd.mat === 'wood' || b.gd.mat === 'stone'); });
    mine.sort(function (a, b) { return (a.gd.mat === 'wood' ? 0 : 1) - (b.gd.mat === 'wood' ? 0 : 1) || Math.random() - 0.5; });
    mine.slice(0, 5).forEach(function (b) {
      var gd = b.gd; gd.mat = 'iron'; gd.hp = gd.max = MAT.iron.hp; gd.burn = 0; gd.hitT = 10;
      if (b.parent === b) { if (!b.isStatic) Body.setDensity(b, MAT.iron.density); wake(b); } else { S.dirty.push(b.parent); wake(b.parent); }   // 붙은 덩어리는 다시 만들어 무게 반영
      for (var j = 0; j < 8; j++) S.parts.push({ k: 'spark', x: b.position.x + rnd(-gd.w / 2, gd.w / 2), y: b.position.y + rnd(-gd.h / 2, gd.h / 2), vx: rnd(-3, 3), vy: rnd(-5, 0), life: 20, max: 20, c: '#d8e4f0', w: 3 });
    });
    sfx('iron', 0);
  } else if (kind === 'supply') {
    // 내 성 위로 돌 블록 4개가 떨어짐 (왕 바로 위는 피함)
    var kx = S.kings[team].x, cand = S.blocks.filter(function (b) { return !b.gd.dead && mySide(team, b.position.x) && Math.abs(b.position.x - kx) > 120; }).map(function (b) { return b.position.x; });
    if (!cand.length) cand = [kx - 160, kx + 160, kx - 220, kx + 220];
    for (var n = 0; n < 4; n++) {
      (function (n2) {
        var x = clamp(cand[Math.floor(Math.random() * cand.length)] + rnd(-12, 12), 40, W - 40);
        S.delayed.push({ t: n2 * 18, fn: function () { var bb = makeBlock(x, -40, U * 1.5 - 0.5, U - 0.3, 'stone'); Body.setVelocity(bb, { x: 0, y: 4 }); } });
      })(n);
    }
    mkWord('보급!', kx, 200, false);
  } else if (kind === 'shield') {
    var k = S.kings[team]; k.shieldT = 600; sfx('shield', 0);
  } else {
    S.cannons[team].special = kind; sfx('reload', 0);
  }
}
// 분열탄: 내려오기 시작하면 3개로 갈라짐
function splitBall(b) {
  var gd = b.gd; gd.didSplit = true;
  var v = getV(b);
  [-0.28, 0.28].forEach(function (da) {
    var c = Math.cos(da), s2 = Math.sin(da);
    var nb = S.matter.add.circle(b.position.x, b.position.y, 12, {
      sleepThreshold: NOSLEEP, density: 0.012, frictionAir: 0, friction: 0.3, restitution: 0.25,
      collisionFilter: { group: TEAMGROUP[gd.team], category: CAT.BALL, mask: CAT.GROUND | CAT.BLOCK | CAT.FIGHTER | CAT.RAG | CAT.BALL | CAT.DEBRIS | CAT.KING | CAT.CANNON | CAT.PROJ }
    });
    Body.setVelocity(nb, { x: (v.x * c - v.y * s2) * 0.97, y: (v.x * s2 + v.y * c) * 0.97 });
    addBody(nb, { kind: 'ball', bomb: true, small: true, fire: gd.fire, team: gd.team, age: 0, rest: 0, trail: [], r: 12 });
    S.balls.push(nb);
  });
  S.parts.push({ k: 'ring', x: b.position.x, y: b.position.y, life: 8, max: 8, c: '#ffd23c', sc: 0.4 });
  mkWord('분열!', b.position.x, b.position.y - 60, false); sfx('tick', 0);
}
// 화염탄: 주변 나무 블록에 불을 붙임 (돌·쇠는 안 탐)
function igniteAround(x, y, r) {
  S.blocks.forEach(function (b) {
    var gd = b.gd; if (gd.dead || gd.mat !== 'wood' || gd.frozen > 0) return;
    if (Math.abs(b.position.x - x) < r + gd.w / 2 && Math.abs(b.position.y - y) < r + gd.h / 2) { if (!(gd.burn > 0)) mkWord('활활', b.position.x, b.position.y - 50, false); gd.burn = 360; }
  });
  for (var i = 0; i < 10; i++) S.parts.push({ k: 'flame', x: x + rnd(-20, 20), y: y + rnd(-20, 20), vx: rnd(-2, 2), vy: rnd(-3, -1), life: 22, max: 22, c: Math.random() < 0.5 ? '#ff5a1e' : '#ffd23c', s: rnd(10, 16) });
  sfx('boom_s', 0.05);
}
function burnTick(b, dt) {
  var gd = b.gd;
  if (gd.frozen > 0 || gd.mat !== 'wood') { gd.burn = 0; return; }
  gd.burn -= dt; gd.hp -= 0.2 * dt;
  if (S.frame % 3 === 0) S.parts.push({ k: 'flame', x: b.position.x + rnd(-gd.w / 2, gd.w / 2), y: b.position.y + rnd(-gd.h / 2, gd.h / 4), vx: rnd(-0.6, 0.6), vy: rnd(-2.5, -1), life: 20, max: 20, c: Math.random() < 0.5 ? '#ff7a1e' : '#ffd23c', s: rnd(7, 12) });
  // 옆 나무로 번짐
  if (S.frame % 30 === 0) S.blocks.forEach(function (o) {
    var og = o.gd; if (o === b || og.dead || og.mat !== 'wood' || og.burn > 0 || og.frozen > 0) return;
    if (Math.abs(o.position.x - b.position.x) < (gd.w + og.w) / 2 + 8 && Math.abs(o.position.y - b.position.y) < (gd.h + og.h) / 2 + 8 && Math.random() < 0.3) og.burn = 360;
  });
  if (gd.hp <= 0) breakBlock(b);
}
// 왕 보호막: 10초 동안 데미지 무시, 상대 포탄을 튕겨냄
function updateShields(dt) {
  S.kings.forEach(function (k) {
    if (!(k.shieldT > 0)) return;
    k.shieldT -= dt;
    if (k.shieldT <= 0) { k.shieldT = 0; mkWord('보호막 끝', k.x, k.y - 230, false); return; }
    var c = shieldCenter(k), R = 150;
    S.balls.forEach(function (b) {
      var gd = b.gd; if (gd.dead || gd.team === k.team) return;
      var dx = b.position.x - c.x, dy = b.position.y - c.y, d = Math.hypot(dx, dy);
      if (d > R + gd.r || d < 1) return;
      var nx = dx / d, ny = dy / d, v = getV(b), dot = v.x * nx + v.y * ny;
      if (dot < 0) Body.setVelocity(b, { x: v.x - 2 * dot * nx, y: v.y - 2 * dot * ny });
      Body.setPosition(b, { x: c.x + nx * (R + gd.r + 1), y: c.y + ny * (R + gd.r + 1) });
      gd.hit = true; k.shieldHit = 8;
      if (gd.bomb && !gd.exploded) { gd.exploded = true; explode(b.position.x, b.position.y, 150, { blockDmg: 95, actorDmg: 34, push: 15, team: -1, ragR: 110, word: '콰광!', color: '#ff5a1e' }); killBall(b); }
      else sfx('clang', 0.05);
    });
    if (k.shieldHit > 0) k.shieldHit -= dt;
  });
}
function shieldCenter(k) { var p = k.rag ? k.rag.segs[0].position : { x: k.x, y: k.y - 90 }; return { x: p.x, y: p.y }; }
function drawShields(g) {
  S.kings.forEach(function (k) {
    if (!(k.shieldT > 0)) return;
    var c = shieldCenter(k), R = 150, blink = k.shieldT < 120 && Math.floor(S.frame / 5) % 2 === 0;
    if (blink) return;
    g.fillStyle(0x6ac8ff, k.shieldHit > 0 ? 0.28 : 0.14); g.fillCircle(c.x, c.y, R);
    g.lineStyle(k.shieldHit > 0 ? 6 : 4, 0x2a8ae8, 0.85); g.strokeCircle(c.x, c.y, R);
    g.lineStyle(2, 0xffffff, 0.7); g.beginPath(); g.arc(c.x, c.y, R - 12, -2.6, -1.6); g.strokePath();
  });
}
function drawItem(g) {
  var it = S.item; if (!it) return;
  var x = it.x + (it.st === 'fall' ? Math.sin(it.t * 0.05 + it.sway) * 10 : 0), y = it.y;
  if (it.st === 'ground' && it.t > 600 && Math.floor(S.frame / 5) % 2 === 0) return;
  if (it.st === 'fall') {
    g.lineStyle(2, 0x333333, 1); g.lineBetween(x - 24, y - 50, x - 50, y - 120); g.lineBetween(x + 24, y - 50, x + 50, y - 120); g.lineBetween(x, y - 50, x, y - 128);
    g.fillStyle(0xffffff, 1); g.beginPath(); g.arc(x, y - 112, 60, Math.PI, 0); g.closePath(); g.fillPath();
    g.lineStyle(3, 0x222222, 1); g.beginPath(); g.arc(x, y - 112, 60, Math.PI, 0); g.closePath(); g.strokePath();
    g.fillStyle(0xe8321e, 1); g.beginPath(); g.arc(x, y - 112, 60, Math.PI * 1.4, Math.PI * 1.6); g.lineTo(x, y - 112); g.closePath(); g.fillPath();
  } else {
    var gl = 0.25 + 0.2 * Math.sin(S.frame * 0.15); g.fillStyle(0xffd23c, gl); g.fillCircle(x, y - 25, 52);
  }
  g.fillStyle(0x8a5a2a, 1); g.fillRect(x - 28, y - 52, 56, 52); g.lineStyle(3, 0x2a1a0a, 1); g.strokeRect(x - 28, y - 52, 56, 52);
  g.lineStyle(2, 0x5a3a1a, 1); g.lineBetween(x - 28, y - 26, x + 28, y - 26);
  var cx = x, cy = y - 26;
  if (it.kind === 'steel') { g.fillStyle(0x9aa4b2, 1); g.fillRect(cx - 16, cy - 14, 32, 28); g.fillStyle(0x3a4048, 1); [[-11, -9], [11, -9], [-11, 9], [11, 9]].forEach(function (q) { g.fillCircle(cx + q[0], cy + q[1], 3); }); }
  else if (it.kind === 'supply') { g.fillStyle(0xcfccc2, 1); g.fillRect(cx - 18, cy + 2, 17, 12); g.fillRect(cx + 1, cy + 2, 17, 12); g.fillRect(cx - 9, cy - 12, 17, 12); g.lineStyle(2, 0x1a1a1a, 1); g.strokeRect(cx - 18, cy + 2, 17, 12); g.strokeRect(cx + 1, cy + 2, 17, 12); g.strokeRect(cx - 9, cy - 12, 17, 12); }
  else if (it.kind === 'shield') { g.fillStyle(0x6ac8ff, 0.8); g.beginPath(); g.arc(cx, cy + 12, 20, Math.PI, 0); g.closePath(); g.fillPath(); g.lineStyle(3, 0x2a8ae8, 1); g.beginPath(); g.arc(cx, cy + 12, 20, Math.PI, 0); g.strokePath(); g.fillStyle(0xffd23c, 1); g.fillRect(cx - 5, cy + 2, 10, 10); }
  else if (it.kind === 'split') { g.fillStyle(0x222222, 1); g.fillCircle(cx, cy - 8, 7); g.fillCircle(cx - 12, cy + 9, 6); g.fillCircle(cx + 12, cy + 9, 6); g.lineStyle(2, 0xffd23c, 1); g.lineBetween(cx, cy - 1, cx - 10, cy + 4); g.lineBetween(cx, cy - 1, cx + 10, cy + 4); }
  else if (it.kind === 'fire') { g.fillStyle(0xff5a1e, 1); g.fillTriangle(cx - 13, cy + 14, cx + 13, cy + 14, cx, cy - 18); g.fillStyle(0xffd23c, 1); g.fillTriangle(cx - 7, cy + 14, cx + 7, cy + 14, cx, cy - 4); }
}

