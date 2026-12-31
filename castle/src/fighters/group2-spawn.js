// 상대 발밑(가까우면) 또는 앞쪽 지점
function spotAt(f, maxD, ahead) {
  var o = foeFighter(f.team, f.x);
  if (o && Math.abs(o.x - f.x) < maxD) return clamp(o.rag ? o.rag.segs[0].position.x : o.x, 30, W - 30);
  return clamp(f.x + f.facing * ahead, 30, W - 30);
}
// 땅에서 솟는 공격: 아래 블록부터 차례로
function strikeUp(team, x, hw, p, blockDmgs, height) {
  var gy = floorY(x, G - 400 > 0 ? -200 : -200);
  var col = S.blocks.filter(function (b) { return !b.gd.dead && b.bounds.max.x > x - hw && b.bounds.min.x < x + hw && b.bounds.max.y > G - (height || 400); })
    .sort(function (a, b) { return b.bounds.max.y - a.bounds.max.y; });
  for (var i = 0; i < col.length && i < blockDmgs.length; i++) hitBlock(col[i], blockDmgs[i], x, col[i].bounds.max.y, p.color);
  S.actors.forEach(function (a) {
    if (a.team === team || a.dead) return;
    var R = hurtRect(a); if (R.x1 < x - hw || R.x0 > x + hw || R.y1 < G - (height || 400) - 40) return;
    var c = actorCenter(a); projHit(a, sgn(c.x - x) || 1, p, c.x, c.y);
  });
  return gy;
}
function statusTick(a, dt) {
  if (a.poisonT > 0) { a.poisonT -= dt; if (!a.dead && S.frame % 20 === 0) { a.hp = Math.max(1, a.hp - 0.8); a.flash = Math.max(a.flash, 3); S.parts.push({ k: 'flame', x: a.x + rnd(-10, 10), y: a.y - rnd(40, 120), vx: 0, vy: -1, life: 18, max: 18, c: '#b45aff', s: 6 }); } }
  if (a.slowT > 0) a.slowT -= dt;
  if (a.bubble && !(a.frozen > 0)) a.bubble = false;
}

Object.assign(SPAWN, {
  // ── 네이처
  net: function (f) {
    var x = clamp(f.x + f.facing * 150, 40, W - 40);
    E2({ type: 'net', team: f.team, x: x, y: floorY(x, f.y - 120), t: 0, life: 180, done: {} }); sfx('whoosh');
  },
  vspike: function (f) { var x = spotAt(f, 760, 300); E2({ type: 'vspike', team: f.team, x: x, t: 0, warn: 18 }); },
  tree: function (f) { var x = spotAt(f, 600, 260); E2({ type: 'tree', team: f.team, x: x, t: 0, warn: 22 }); sfx('crunch'); },
  wrath: function (f) {
    var k = foeKing(f.team);
    E2({ type: 'wrath', team: f.team, t: 0, n: 0, kx: k.x, dir: sgn(k.x - f.x) || 1 });
    mkWord('숲의 분노!', f.x, f.y - 260, true); shake(6);
  },
  // ── 플레어
  fwave: function (f) { E2({ type: 'fwave', team: f.team, x: f.x + f.facing * 50, y: f.y - 100, vx: 13 * f.facing, t: 0, life: 32, done: {} }); sfx('whoosh'); },
  flLand: function (f) {
    S.parts.push({ k: 'ring', x: f.x, y: f.y - 10, life: 12, max: 12, c: '#8ab4ff', sc: 0.9 });
    foesIn(f.team, f.x, f.y - 30, 110).forEach(function (a) { projHit(a, sgn(a.x - f.x) || 1, { dmg: 6, kb: 6, knock: true, hs: 18, stop: 6, word: '쾅', sfx: 'boom_s', big: true }, a.x, a.y - 40); });
    blocksIn(f.x, f.y - 20, 70, -1).forEach(function (b) { hitBlock(b, 26, b.position.x, b.position.y, '#8ab4ff'); });
    shake(5); sfx('boom_s');
  },
  flRing: function (f) { E2({ type: 'flring', team: f.team, x: f.x, y: f.y - 70, t: 0, done: {} }); sfx('whoosh'); },
  flSuper: function (f) {
    var o = foeFighter(f.team, f.x), k = foeKing(f.team);
    var tg = o && Math.abs(o.x - f.x) < 900 ? actorCenter(o) : actorCenter(k);
    E2({ type: 'flsuper', team: f.team, x: tg.x, y: tg.y, t: 0, n: 0, seed: Math.floor(rnd(1, 9999)) });
    mkWord('천공 44연참!', f.x, f.y - 260, true); shake(5);
  },
  // ── 겜블러
  gShot: function (f) {
    var air = !f.grounded;
    E2({ type: 'gshot', team: f.team, x: f.x + f.facing * 60, y: f.y - (air ? 96 : 116), vx: 24 * f.facing, vy: air ? 3 : 0, t: 0, life: 70 });
    sfx('gun'); S.parts.push({ k: 'flame', x: f.x + f.facing * 64, y: f.y - 116, vx: 0, vy: 0, life: 6, max: 6, c: '#ffd23c', s: 10 });
  },
  gCoin: function (f) {
    var heads = Math.random() < 0.5;
    E2({ type: 'gcoin', team: f.team, x: f.x + f.facing * 40, y: f.y - 130, vx: 9 * f.facing, vy: -6, t: 0, life: 110, heads: heads, spin: 0 });
    mkWord(heads ? '앞면!' : '뒷면…', f.x, f.y - 210, false); sfx('coin');
  },
  gRico: function (f) { E2({ type: 'grico', team: f.team, owner: f, x: f.x + f.facing * 20, y: f.y - 140, vy: -13, t: 0, shot: false }); sfx('coin'); },
  gMines: function (f) {
    S.ents.forEach(function (e) { if (e.type === 'gmine' && e.team === f.team) e.dead = true; });
    for (var i = 0; i < 3; i++) { var x = clamp(f.x + f.facing * (70 + i * 60), 30, W - 30); E2({ type: 'gmine', team: f.team, x: x, y: floorY(x, f.y - 60), t: -i * 4 }); }
    sfx('coin');
  },
  gUlt: function (f) { E2({ type: 'gult', team: f.team, owner: f, t: 0, n: 0 }); mkWord('코인 저격!', f.x, f.y - 260, true); },
  // ── 워터
  wJet: function (f) { E2({ type: 'wjet', team: f.team, owner: f, t: 0, done: {} }); sfx('whoosh'); },
  wDrop: function (f) { E2({ type: 'wdrop', team: f.team, x: f.x + f.facing * 40, y: f.y - 100, vx: 7 * f.facing, vy: 2, t: 0, life: 90 }); },
  wBubble: function (f) { E2({ type: 'wbubble', team: f.team, x: f.x + f.facing * 56, y: f.y - 110, vx: 4.6 * f.facing, t: 0, life: 170, r: 22 }); sfx('boing'); },
  wGeyser: function (f) { var x = spotAt(f, 760, 300); E2({ type: 'geyser', team: f.team, x: x, t: 0, warn: 20 }); },
  wWave: function (f) { E2({ type: 'wwave', team: f.team, x: f.x + f.facing * 40, dir: f.facing, t: 0, life: 80, done: {} }); sfx('whoosh'); },
  wTsunami: function (f) {
    var dir = sgn(foeKing(f.team).x - f.x) || 1;
    E2({ type: 'tsunami', team: f.team, x: dir > 0 ? f.x - 120 : f.x + 120, dir: dir, t: 0, done: {} });
    mkWord('쓰나미!', f.x, f.y - 260, true); shake(8); sfx('boom', 0);
  }
});

