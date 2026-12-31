// ---------------------------------------------------------------- blocks
function damageBlock(b, dmg) {
  var gd = b.gd; if (!gd || gd.dead) return;
  if (gd.frozen > 0) dmg *= 1.5;
  gd.hp -= dmg; gd.hitT = 6;
  if (gd.hp <= 0) breakBlock(b);
}
function breakBlock(b) {
  var gd = b.gd; if (gd.dead) return;
  gd.dead = true;
  var P = b.parent, v = getV(P), m = MAT[gd.mat];
  if (P === b) S.matter.world.remove(b); else S.dirty.push(P);
  wakeAround(b.position.x, b.position.y, Math.max(gd.w, gd.h) / 2 + 90);
  spawnDebris(b.position.x, b.position.y, gd.w, gd.h, gd.mat, v);
  for (var i = 0; i < 6; i++) S.parts.push({ k: 'chip', x: b.position.x + rnd(-gd.w / 2, gd.w / 2), y: b.position.y + rnd(-gd.h / 2, gd.h / 2), vx: rnd(-5, 5), vy: rnd(-8, -2), life: 26, max: 26, rot: rnd(0, 6), sp: rnd(-0.3, 0.3), s: rnd(5, 10), c: m.fill });
  for (var j = 0; j < 3; j++) S.parts.push({ k: 'dust', x: b.position.x, y: b.position.y, vx: rnd(-2, 2), vy: rnd(-2, 0), life: 22, max: 22, s: rnd(0.4, 0.8) });
  sfx(gd.mat === 'iron' ? 'iron' : gd.mat === 'crystal' ? 'crunch' : 'crumble', 0.05);
  S.breaks.push({ t: S.frame, x: b.position.x, y: b.position.y });
  S.stats.blocks++;
}
function spawnDebris(x, y, w, h, mat, v) {
  var n = clamp(Math.round(w * h / 420), 2, 6);
  for (var i = 0; i < n; i++) {
    var s = rnd(6, 11), sides = Math.random() < 0.5 ? 3 : 4;
    var d = S.matter.add.polygon(x + rnd(-w / 2, w / 2) * 0.7, y + rnd(-h / 2, h / 2) * 0.7, sides, s, {
      density: 0.002, friction: 0.6, frictionAir: 0.01, restitution: 0.2,
      collisionFilter: { group: 0, category: CAT.DEBRIS, mask: CAT.GROUND | CAT.BLOCK | CAT.DEBRIS | CAT.BALL }
    });
    Body.setVelocity(d, { x: v.x + rnd(-3, 3), y: v.y + rnd(-5, 1) });
    Body.setAngularVelocity(d, rnd(-0.3, 0.3));
    addBody(d, { kind: 'debris', mat: mat, life: rnd(150, 240), max: 240 });
    S.debris.push(d);
  }
  while (S.debris.length > 150) { var old = S.debris.shift(); S.matter.world.remove(old); }
}
function freezeBlock(b, t) {
  var gd = b.gd; if (!gd || gd.dead) return;
  gd.frozen = t; b.parent.friction = 0.02; b.parent.frictionStatic = 0.05; wake(b.parent);
}

