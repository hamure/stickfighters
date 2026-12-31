// ---------------------------------------------------------------- impacts (충격량 데미지)
function onCollision(ev) {
  var pairs = ev.pairs;
  for (var i = 0; i < pairs.length; i++) {
    var pr = pairs[i], a = pr.bodyA.gd ? pr.bodyA : pr.bodyA.parent, b = pr.bodyB.gd ? pr.bodyB : pr.bodyB.parent;
    if (!a.gd || !b.gd) continue;
    var ka = a.gd.kind, kb = b.gd.kind;
    if ((ka === 'ground' || ka === 'wall') && (kb === 'ground' || kb === 'wall')) continue;
    var va = getV(a.parent), vb = getV(b.parent), n = pr.collision.normal;
    var rel = Math.abs((va.x - vb.x) * n.x + (va.y - vb.y) * n.y);
    var sp0 = pr.collision.supports && pr.collision.supports[0];
    S.impacts.push({ a: a, b: b, relN: rel, va: va, vb: vb, x: sp0 ? sp0.x : (a.position.x + b.position.x) / 2, y: sp0 ? sp0.y : (a.position.y + b.position.y) / 2 });
  }
}
function processImpacts() {
  var list = S.impacts; S.impacts = [];
  for (var i = 0; i < list.length; i++) { var im = list[i]; side(im.a, im.b, im.vb, im); side(im.b, im.a, im.va, im); }
}
function side(self, other, ov, im) {
  var g = self.gd, og = other.gd; if (!g || g.dead) return;
  switch (g.kind) {
    case 'pbomb': if (og.kind === 'block') g.hitBlock = other; return;
    case 'block': {
      if (og.kind === 'fighter' || og.kind === 'king') return;
      if (og.kind === 'ram') {
        var ro = og.ref, rsp = Math.abs(ov.x);
        if (rsp < 1.8 || (self.position.x - other.position.x) * ov.x <= 0 || ro.hitCd > 0) return;
        ro.hitCd = 10;
        var rd = (rsp - 1.2) * 16;
        Body.setVelocity(other, { x: -sgn(ov.x) * Math.max(2.4, Math.min(3.5, rsp * 0.55)), y: ov.y });   // 쿵 하고 튕겨 나옴
        damageBlock(self, rd); bondDamage(self, rd * 1.2); sfx(MAT[g.mat].sfx, 0.05); S.stats.ram++;
        if (rd > 40 && S.frame - (S.lastRam || -99) > 20) { S.lastRam = S.frame; fxHit(im.x, im.y, '들이받기!', false); shake(5); }
        return;
      }
      var thr = MAT[g.mat].thr; if (im.relN < thr) return;
      var mterm = other.isStatic ? Math.min(self.mass, 8) * 0.6 : og.kind === 'rag' ? (og.actor.humanT > 0 ? 7 : Math.min(other.mass, 2)) : Math.min(other.mass, 10);
      var dmg = (im.relN - thr * 0.5) * mterm * 0.55;
      if (og.kind === 'ball') S.stats.ballHits++;
      damageBlock(self, dmg); bondDamage(self, dmg * 0.9);
      if (dmg > 6) {
        sfx(MAT[g.mat].sfx, 0.06);
        if (dmg > 14) S.parts.push({ k: 'dust', x: im.x, y: im.y, vx: rnd(-1, 1), vy: rnd(-1.5, 0), life: 18, max: 18, s: rnd(0.4, 0.7) });
      }
      break;
    }
    case 'ball':
      if (og.kind !== 'ground' && og.kind !== 'wall') g.hit = true;   // 땅·벽 말고 무언가에 맞음
      if (g.fire && (g.fireN || 0) < 4 && im.relN > 2) { g.fireN = (g.fireN || 0) + 1; igniteAround(im.x, im.y, og.kind === 'block' ? 80 : 60); }
      if (g.bomb && g.age > 2 && !g.exploded) {
        g.exploded = true;
        if (g.small) explode(self.position.x, self.position.y, 100, { blockDmg: 55, actorDmg: 20, push: 11, team: -1, ragR: 70, word: '쾅', color: '#ff5a1e', small: true });
        else explode(self.position.x, self.position.y, 150, { blockDmg: 95, actorDmg: 34, push: 15, team: -1, ragR: 110, word: '콰광!', color: '#ff5a1e' });
        killBall(self);
      } else if (im.relN > 7) sfx('thud', 0.08);
      break;
    case 'fighter': case 'king': impactActor(g.actor, other, ov, im, false); break;
    case 'rag': impactActor(g.actor, other, ov, im, true); break;
  }
}
function impactActor(a, other, ov, im, isRagPart) {
  if (a.dead || a.impactCd > 0 || a.invul > 0) return;
  var og = other.gd || {};
  if (og.kind === 'rag' && og.actor === a) return;
  if (isRagPart && a.humanT > 0) return;
  var osp = spd(ov), dmg = 0;
  var mover = og.kind === 'ball' || og.kind === 'block' || og.kind === 'debris' || og.kind === 'rag' || og.kind === 'cannon' || og.kind === 'ram' || og.kind === 'catapult';
  if (mover && osp > 4.5) dmg = im.relN * Math.min(other.mass, 10) * 0.3;
  if (og.kind === 'debris') dmg *= 0.5;
  if (og.kind === 'rag') dmg *= og.actor.humanT > 0 ? 2.2 : 0.6;
  if (isRagPart && (other.isStatic || og.kind === 'block') && im.relN > 11) dmg = Math.max(dmg, (im.relN - 11) * 1.4);
  if (dmg < 2.5) return;
  a.impactCd = 8;
  var k = Math.min(osp, 20) * 0.45, nl = osp || 1;
  var big = dmg >= 14;
  damageActor(a, dmg, { ragdoll: big, vx: ov.x / nl * k, vy: ov.y / nl * k - 3, physicsDid: isRagPart });
  if (big) {
    fxHit(im.x, im.y, og.kind === 'ball' ? '쾅' : '쿵!', true);
    hitstop(5); shake(8);
    if (a.isKing && S.phase === 'fight' && !a.dead) slowmo(0.45, 22, a);
    if (og.kind === 'ball') S.stats.ballActor++;
  } else if (dmg > 5) { sfx('punch', 0.06); }
}
function killBall(b) { if (b.gd.dead) return; b.gd.dead = true; S.matter.world.remove(b); }

