// ---------------------------------------------------------------- skills (필살기)
var SPAWN = {
  flameRing: function (f) {
    explode(f.x, f.y - 60, 190, { blockDmg: 46, actorDmg: 16, push: 13, team: f.team, ragR: 140, word: '쾅', color: '#ff5a1e' });
  },
  crystalWall: function (f) {
    S.blocks.forEach(function (b) { if (b.gd.mat === 'crystal' && b.gd.owner === f.team && !b.gd.dead) breakBlock(b); });
    var x = clamp(f.x + f.facing * 82, 30, W - 30);
    makeBlock(x, f.y - 86, 26, 170, 'crystal', { isStatic: true, life: 420, owner: f.team });
    for (var i = 0; i < 10; i++) S.parts.push({ k: 'chip', x: x + rnd(-14, 14), y: f.y - rnd(0, 170), vx: rnd(-3, 3), vy: rnd(-6, -1), life: 22, max: 22, rot: rnd(0, 6), sp: rnd(-0.3, 0.3), s: rnd(5, 9), c: '#ffffff' });
    mkWord('결정 방패!', x, f.y - 210, false); sfx('shield');
  },
  frostNova: function (f) {
    var cx = f.x, cy = f.y - 60, R = 230;
    S.actors.forEach(function (a) {
      if (a.team === f.team || a.dead) return;
      var p = a.rag ? a.rag.segs[0].position : { x: a.x, y: a.y - 60 };
      if (Math.hypot(p.x - cx, p.y - cy) < R) { freezeActor(a, 120); damageActor(a, 8); }
    });
    S.blocks.forEach(function (b) { if (!b.gd.dead && Math.hypot(b.position.x - cx, b.position.y - cy) < R) freezeBlock(b, 480); });
    S.parts.push({ k: 'ring', x: cx, y: cy, life: 14, max: 14, c: '#8fd0ff', sc: 1.4 });
    S.parts.push({ k: 'ring', x: cx, y: cy, life: 10, max: 10, c: '#ffffff', sc: 1.0 });
    for (var i = 0; i < 26; i++) { var an = rnd(0, Math.PI * 2), s = rnd(4, 12); S.parts.push({ k: 'chip', x: cx, y: cy, vx: Math.cos(an) * s, vy: Math.sin(an) * s - 3, life: 30, max: 30, rot: rnd(0, 6), sp: rnd(-0.3, 0.3), s: rnd(5, 10), c: '#cfeeff' }); }
    mkWord('빙결!', cx, cy - 150, true); sfx('freeze', 0); sfx('crunch'); shake(6);
  }
};
function freezeActor(a, t) {
  if (a.dead) return;
  a.frozen = t;
  if (!a.isKing && !a.rag) {
    if (a.cannon || a.siege) leaveCannon(a);
    a.frozenPose = actorPose(a); a.state = 'frozen'; a.sf = 0; a.move = null; a.mkey = null;
  }
  if (a.isKing && a.body) { a.body.friction = 0.02; }
  sfx('freeze');
}
function shatterIce(x, y) {
  for (var i = 0; i < 10; i++) S.parts.push({ k: 'chip', x: x + rnd(-20, 20), y: y + rnd(-40, 40), vx: rnd(-6, 6), vy: rnd(-8, -1), life: 24, max: 24, rot: rnd(0, 6), sp: rnd(-0.3, 0.3), s: rnd(5, 9), c: '#cfeeff' });
  sfx('crunch');
}
function explode(x, y, R, o) {
  var hitActors = {};
  wakeAround(x, y, R + 60);
  var kicks = [];
  S.blocks.forEach(function (b) {
    var gd = b.gd; if (gd.dead) return;
    var dx = b.position.x - x, dy = b.position.y - y, d = Math.hypot(dx, dy);
    if (d > R) return;
    var f = Math.max(0.15, 1 - d / R), nx = d < 1 ? 0 : dx / d, ny = d < 1 ? -1 : dy / d;
    ny -= 0.35; var nl = Math.hypot(nx, ny) || 1; nx /= nl; ny /= nl;
    damageBlock(b, o.blockDmg * f); bondDamage(b, o.blockDmg * f * 0.8);
    var P = b.parent; if (P.isStatic || (P === b && gd.dead)) return;
    var J = o.push * f * Math.sqrt(3 / Math.max(b.mass, 1)) * b.mass, k = null;
    for (var i = 0; i < kicks.length; i++) if (kicks[i].P === P) k = kicks[i];
    if (!k) { k = { P: P, jx: 0, jy: 0, t: 0 }; kicks.push(k); }
    k.jx += nx * J; k.jy += ny * J; k.t += ((b.position.x - P.position.x) * ny - (b.position.y - P.position.y) * nx) * J;
  });
  kicks.forEach(function (k) {
    var P = k.P; wake(P); var v = getV(P);
    Body.setVelocity(P, { x: v.x + k.jx / P.mass, y: v.y + k.jy / P.mass });
    if (P.inertia && isFinite(P.inertia)) Body.setAngularVelocity(P, Body.getAngularVelocity(P) + clamp(k.t / P.inertia * 0.5, -0.25, 0.25));
  });
  allBodies().forEach(function (b) {
    var gd = b.gd; if (!gd) return;
    var dx = b.position.x - x, dy = b.position.y - y, d = Math.hypot(dx, dy);
    if (d > R) return;
    var f = Math.max(0.15, 1 - d / R);
    var nx = d < 1 ? 0 : dx / d, ny = d < 1 ? -1 : dy / d;
    ny -= 0.35; var nl = Math.hypot(nx, ny) || 1; nx /= nl; ny /= nl;
    var kick = function (mul) { wake(b); var v = getV(b); Body.setVelocity(b, { x: v.x + nx * mul, y: v.y + ny * mul }); };
    if (gd.kind === 'block' || gd.kind === 'cluster') {
      return;
    } else if (gd.kind === 'debris' || gd.kind === 'ball') {
      if (!b.isStatic) kick(o.push * f * 1.2);
    } else if (gd.kind === 'cannon' || gd.kind === 'ram' || gd.kind === 'catapult') {
      kick(o.push * f * 0.25);
    } else if (gd.kind === 'fighter' || gd.kind === 'king' || gd.kind === 'rag') {
      var a = gd.actor;
      if (a.team === o.team) return;
      if (gd.kind === 'rag') kick(o.push * f * 1.5);
      if (hitActors[a.id]) return; hitActors[a.id] = true;
      var close = d < (o.ragR || 0);
      if (gd.kind !== 'rag' && guarding(a) && !close) { damageActor(a, o.actorDmg * f * 0.3); fxBlock(a.x, a.y - 60); return; }
      damageActor(a, o.actorDmg * f, { ragdoll: close, vx: nx * o.push * f * 1.3, vy: ny * o.push * f * 1.3 - 3 });
      if (!close && !a.dead && !a.isKing && a.state !== 'rag' && a.state !== 'frozen') {
        if (a.cannon || a.siege) leaveCannon(a);
        a.state = 'hit'; a.sf = 0; a.stun = 18; a.vx = nx * o.push * f * 0.8; a.move = null;
      }
    }
  });
  var big = !o.small;
  S.parts.push({ k: 'blast', x: x, y: y, life: big ? 16 : 11, max: big ? 16 : 11, sc: R / 160 });
  S.parts.push({ k: 'ring', x: x, y: y, life: 12, max: 12, c: o.color || '#ff5a1e', sc: R / 150 });
  for (var i = 0; i < (big ? 30 : 14); i++) {
    var an = rnd(0, Math.PI * 2), sp = rnd(4, 16) * R / 150;
    S.parts.push({ k: Math.random() < 0.6 ? 'spark' : 'dust', x: x, y: y, vx: Math.cos(an) * sp, vy: Math.sin(an) * sp - 2, life: 22, max: 22, c: o.color || '#ff7a1e', w: rnd(3, 6), s: rnd(0.5, 1.1) });
  }
  if (o.word) mkWord(o.word, x, y - R * 0.8, big);
  sfx(big ? 'boom' : 'boom_s', 0.02); shake(big ? 12 : 5);
  if (big) hitstop(4);
}

