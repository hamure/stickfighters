// ---------------------------------------------------------------- 공통 도우미
function foeFighter(team, x) { if (S.def) return defFoeFighter(team, x); var o = S.fighters[1 - team]; return o && !o.dead ? o : null; }
function foeKing(team) { if (S.def) return defFoeKing(team); return S.kings[1 - team]; }
function actorCenter(a) {
  if (a.rag) { var p = a.rag.segs[0].position, q = a.rag.segs[1] ? a.rag.segs[1].position : p; return { x: (p.x + q.x) / 2, y: (p.y + q.y) / 2 }; }
  return { x: a.x, y: a.y - a.bh * 0.55 };
}
function hurtRect(a) {
  if (a.rag) {
    var x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    a.rag.parts.forEach(function (p) { x0 = Math.min(x0, p.position.x); x1 = Math.max(x1, p.position.x); y0 = Math.min(y0, p.position.y); y1 = Math.max(y1, p.position.y); });
    return { x0: x0 - 12, y0: y0 - 14, x1: x1 + 12, y1: y1 + 10 };
  }
  return { x0: a.x - a.bw / 2 - 8, y0: a.y - a.bh, x1: a.x + a.bw / 2 + 8, y1: a.y };
}
function circRect(x, y, r, R) { var cx = clamp(x, R.x0, R.x1), cy = clamp(y, R.y0, R.y1); return (x - cx) * (x - cx) + (y - cy) * (y - cy) <= r * r; }
function foesIn(team, x, y, r, set) {
  return S.actors.filter(function (a) { return a.team !== team && !a.dead && !(set && set[a.id]) && circRect(x, y, r, hurtRect(a)); });
}
function foesInCol(team, x, hw, set) {
  return S.actors.filter(function (a) { if (a.team === team || a.dead || (set && set[a.id])) return false; var R = hurtRect(a); return R.x1 > x - hw && R.x0 < x + hw; });
}
function blocksIn(x, y, r, team) {
  var bb = { min: { x: x - r, y: y - r }, max: { x: x + r, y: y + r } };
  return S.blocks.filter(function (b) { return !b.gd.dead && M.Bounds.overlaps(b.bounds, bb) && !(team >= 0 && mySide(team, b.position.x)); });
}
function hitBlock(b, dmg, x, y, col) {
  damageBlock(b, dmg); bondDamage(b, dmg * 0.7); wake(b.parent);
  for (var i = 0; i < 5; i++) S.parts.push({ k: 'spark', x: x, y: y, vx: rnd(-6, 6), vy: rnd(-7, 2), life: 12, max: 12, c: col || '#ffb41e', w: rnd(2, 4) });
  sfx(MAT[b.gd.mat].sfx, 0.05);
}
// 투사체·기술이 사람(전사·왕)을 맞힘. p: {dmg, kb, launch, hs, stop, word, sfx, big, freeze, unblock}
function projHit(a, dir, p, hx, hy) {
  if (a.dead || a.invul > 0) return false;
  if (a.isEnemy) {
    if (a.hitCd > 0) return false;
    if (a.shield > 0) { enemyShieldHit(a, dir, hx, hy); return 'block'; }
  }
  if (!a.isKing && guarding(a) && !p.unblock && a.facing === -dir) {
    damageActor(a, p.dmg * 0.15); a.vx = dir * (p.kb || 3) * 0.5; hitstop(2); fxBlock(hx, hy); sfx('block'); return 'block';
  }
  var toRag = !!(p.launch || p.knock) || a.state === 'rag';
  if (a.isKing && !p.launch && !p.knock) toRag = false;
  if (a.noRag) toRag = false;
  damageActor(a, p.dmg, { ragdoll: toRag, vx: dir * (p.kb || 4) * 1.3, vy: p.launch || -5 });
  if (!toRag && !a.dead && !a.isKing && a.state !== 'rag' && a.state !== 'frozen' && !a.armor) {
    if (a.cannon || a.siege) leaveCannon(a);
    a.state = 'hit'; a.sf = 0; a.stun = p.hs || 14; a.vx = dir * (p.kb || 3); a.move = null; a.mkey = null;
  }
  if (p.freeze && !a.dead) freezeActor(a, p.freeze);
  hitstop(p.stop || 3); if (p.big) shake(6);
  fxHit(hx, hy, p.word || '퍽', !!p.big); sfx(p.sfx || 'punch');
  return 'hit';
}
function aimAt(team, x, maxD) {
  var o = foeFighter(team, x);
  if (o && Math.abs(o.x - x) < maxD) return actorCenter(o);
  return actorCenter(foeKing(team));
}
// 땅(또는 블록 위) 높이
function floorY(x, fromY) {
  var y0 = fromY === undefined ? -200 : fromY;
  var hits = M.Query.ray(S.blocks.filter(function (b) { return !b.gd.dead; }), { x: x, y: y0 }, { x: x, y: G }, 4);
  var best = G;
  hits.forEach(function (h) { var b = h.bodyA.gd ? h.bodyA : h.bodyB; if (b.bounds.min.y < best && b.bounds.min.y >= y0) best = b.bounds.min.y; });
  return best;
}
// 위에서 내리치는 번개·광선: 기둥 안의 블록을 위에서부터 차례로 때림
function strikeColumn(team, x, hw, p, blockDmgs) {
  var col = S.blocks.filter(function (b) { return !b.gd.dead && b.bounds.max.x > x - hw && b.bounds.min.x < x + hw; })
    .sort(function (a, b) { return a.bounds.min.y - b.bounds.min.y; });
  var stopY = G;
  for (var i = 0; i < col.length && i < blockDmgs.length; i++) { hitBlock(col[i], blockDmgs[i], x, col[i].bounds.min.y, p.color); if (i === blockDmgs.length - 1) stopY = col[i].bounds.min.y; }
  foesInCol(team, x, hw).forEach(function (a) { var c = actorCenter(a); if (c.y < stopY + 40) projHit(a, sgn(c.x - x) || 1, p, c.x, c.y); });
  return col.length ? col[0].bounds.min.y : G;
}
function zap(x, y, n, col) { for (var i = 0; i < n; i++) S.parts.push({ k: 'spark', x: x, y: y, vx: rnd(-8, 8), vy: rnd(-8, 4), life: 12, max: 12, c: col || '#fff27a', w: rnd(2, 4) }); }
function E2(e) { S.ents.push(e); return e; }

