// ---------------------------------------------------------------- spawners & entities
function countEnts(type, owner) { var n = 0; game.ents.forEach(function (e) { if (e.type === type && e.owner === owner && !e.dead) n++; }); return n; }
var SPAWN = {
  fireball: function (f) {
    game.ents.push({ type: 'fireball', owner: f.idx, x: f.x + f.facing * 125 * f.sc, y: f.y - 255 * f.sc, vx: 16 * f.facing, r: 24 * f.sc, life: 150, trail: [] });
    sfx('fire');
  },
  shards: function (f) {
    for (var i = 0; i < 3; i++)
      game.ents.push({ type: 'shard', owner: f.idx, x: f.x + f.facing * 110 * f.sc, y: f.y - (262 + (i === 1 ? 26 : i === 2 ? -22 : 0)) * f.sc, vx: 21 * f.facing, delay: i * 6, rot: i, size: 28 * f.sc });
  },
  spikes: function (f) {
    game.ents.push({ type: 'spikewave', owner: f.idx, x0: f.x, dir: f.facing, t: 0, n: 0, grp: { done: false } });
  },
  shield: function (f) {
    game.ents.forEach(function (e) { if (e.type === 'shield' && e.owner === f.idx) e.life = 0; });
    game.ents.push({ type: 'shield', owner: f.idx, x: clamp(f.x + f.facing * 135, WALL_L + 30, WALL_R - 30), dir: f.facing, life: 200, hp: 3, t: 0 });
    sfx('shield');
  },
  javelin: function (f) {
    game.ents.push({ type: 'javelin', owner: f.idx, x: f.x + f.facing * 90 * f.sc, y: f.y - 270 * f.sc, vx: 26 * f.facing });
    sfx('whoosh');
  },
  cage: function (f) {
    var o = game.f[1 - f.idx];
    game.ents.push({ type: 'cage', owner: f.idx, x: clamp(o.x, WALL_L + 40, WALL_R - 40), t: 0 });
    tone('sine', 1200, 1800, 0.25, 0.15);
  },
  vortex: function (f) {
    game.ents.push({ type: 'vortex', owner: f.idx, x: f.x + f.facing * 170, y: GROUND - 170, vx: 5 * f.facing, t: 0, hits: 0 });
    noise(1.4, 0.35, 'bandpass', 300, 900, 2, 0, 0.2);
  },
  glacier: function (f) {
    var o = game.f[1 - f.idx];
    game.ents.push({ type: 'glacier', owner: f.idx, cine: true, t: 0, x: o.x, py: -900, pvy: 0, phit: false, landed: false });
    tone('sine', 1500, 2400, 0.8, 0.12);
  },
  sigil: function (f) { game.ents.push({ type: 'sigil', owner: f.idx, t: 0, cine: true, x: f.x, y: f.y - 300, dir: f.facing, hits: 0 }); },
  cloud: function (f) {
    var o = game.f[1 - f.idx];
    game.ents.push({ type: 'cloud', owner: f.idx, t: 0, cine: true, x: o.x, y: 170 });
    sfx('rumble');
  }
};
function enemyOf(e) { return game.f[1 - e.owner]; }
function circleRect(cx, cy, r, b) {
  var nx = clamp(cx, b[0], b[0] + b[2]), ny = clamp(cy, b[1], b[1] + b[3]);
  return (cx - nx) * (cx - nx) + (cy - ny) * (cy - ny) < r * r;
}
function projBlockedByShield(e, rad) {
  for (var i = 0; i < game.ents.length; i++) {
    var s = game.ents[i];
    if (s.type === 'shield' && !s.dead && s.owner !== e.owner && Math.abs(e.x - s.x) < 40 + rad && e.y > GROUND - 340) {
      s.hp--; s.hitT = 8; burst(e.x, e.y, 10, '#888'); sfx('block'); return true;
    }
  }
  return false;
}
function projClash(e, rad) {
  for (var i = 0; i < game.ents.length; i++) {
    var p = game.ents[i];
    if (p === e || p.dead || p.owner === e.owner || (p.type !== 'fireball' && p.type !== 'shard' && p.type !== 'javelin') || p.delay > 0) continue;
    var pr = p.type === 'fireball' ? p.r : 18;
    if (Math.abs(p.x - e.x) < pr + rad && Math.abs(p.y - e.y) < pr + rad) {
      p.dead = true; burst((p.x + e.x) / 2, (p.y + e.y) / 2, 14, '#ffb020'); sfx('crunch'); return true;
    }
  }
  return false;
}
var UPD = {
  javelin: function (e) {
    e.x += e.vx;
    if (e.x < -80 || e.x > W + 80) { e.dead = true; return; }
    if (projBlockedByShield(e, 14) || projClash(e, 16)) { e.dead = true; return; }
    var d = enemyOf(e), hb = hurtbox(d);
    if (hb && circleRect(e.x + sgn(e.vx) * 60, e.y, 14, hb)) {
      if (resolveHit(game.f[e.owner], d, P_JAV, e.x, e.x + sgn(e.vx) * 60, e.y) !== 'none') { e.dead = true; shatter(e.x, e.y, 4); }
    }
  },
  cage: function (e) {
    e.t++;
    if (e.t === 18) {
      sfx('shield'); sfx('crunch'); game.shake = Math.max(game.shake, 8);
      var d = enemyOf(e);
      if (Math.abs(d.x - e.x) < 95 && d.y > GROUND - 160) resolveHit(game.f[e.owner], d, P_CAGE, e.x, d.x, d.y - 200);
    }
    if (e.t > 86) { e.dead = true; shatter(e.x, GROUND - 150, 10); }
  },
  vortex: function (e) {
    e.t++; e.x += e.vx;
    if (e.t > 110 || e.x < WALL_L - 60 || e.x > WALL_R + 60 || e.hits >= 4) { e.dead = true; return; }
    var d = enemyOf(e);
    if (!isInvul(d) && Math.abs(d.x - e.x) < 240 && Math.abs(d.x - e.x) > 12 && d.state !== 'attack') d.x += sgn(e.x - d.x) * 3.2;
    if (e.t % 12 === 0 && Math.abs(d.x - e.x) < 105 && d.y > GROUND - 340) {
      var pp = Object.assign({}, P_VORTEX, { word: e.hits === 0 ? '휘잉!' : '' });
      if (resolveHit(game.f[e.owner], d, pp, e.x, d.x, e.y) !== 'none') e.hits++;
    }
  },
  glacier: function (e) {
    var o = enemyOf(e); e.t++;
    if (e.t < 48) { e.x = lerp(e.x, o.x, 0.1); return; }
    var bt = e.t - 48;
    if (bt < 40) e.x = lerp(e.x, o.x, 0.04);
    if (bt < 30 && bt % 5 === 0) game.ents.push({ type: 'icespear', owner: e.owner, x: clamp(e.x + rnd(-130, 130), WALL_L, WALL_R), y: -40, vy: rnd(30, 36) });
    if (bt === 38) { e.px = e.x; e.pvy = 30; tone('sine', 300, 80, 0.6, 0.3); }
    if (bt >= 38 && !e.landed) {
      e.pvy += 4; e.py += e.pvy;
      var d = enemyOf(e), hb = hurtbox(d);
      if (!e.phit && hb && rectHit([e.px - 70, e.py - 600, 140, 600], hb)) { e.phit = true; resolveHit(game.f[e.owner], d, P_PILLAR, e.px, d.x, d.y - 200); }
      if (e.py >= GROUND) { e.py = GROUND; e.landed = true; game.shake = Math.max(game.shake, 20); sfx('boom'); burst(e.px, GROUND - 10, 20, '#bff4ff'); }
    }
    if (bt > 110) e.dead = true;
  },
  icespear: function (e) {
    e.vy += 0.6; e.y += e.vy;
    var d = enemyOf(e), hb = hurtbox(d);
    if (hb && rectHit([e.x - 12, e.y - 80, 24, 90], hb)) {
      if (resolveHit(game.f[e.owner], d, P_ICESPEAR, e.x, e.x, e.y) !== 'none') { e.dead = true; shatter(e.x, e.y, 4); return; }
    }
    if (e.y >= GROUND) { e.dead = true; shatter(e.x, GROUND - 6, 4); sfx('tick'); }
  },
  bullet: function (e) {
    e.x += e.vx;
    if (e.x < -60 || e.x > W + 60) { e.dead = true; return; }
    if (projBlockedByShield(e, 6)) { e.dead = true; return; }
    var d = enemyOf(e), hb = hurtbox(d);
    if (hb && circleRect(e.x, e.y, 8, hb)) {
      var hn = e.grp.hits;
      var r = resolveHit(game.f[e.owner], d, hn >= 14 ? P_BULLET_KB : hn >= 10 ? P_BULLET6 : P_BULLET, e.x, e.x, e.y);
      if (r === 'none') return;
      e.dead = true;
      if (r === 'hit') e.grp.hits++;
    }
  },
  fireball: function (e) {
    e.trail.unshift([e.x, e.y]); if (e.trail.length > 7) e.trail.pop();
    e.x += e.vx; e.life--;
    if (e.life <= 0 || e.x < -60 || e.x > W + 60) { e.dead = true; return; }
    if (projBlockedByShield(e, e.r) || projClash(e, e.r)) { e.dead = true; return; }
    var d = enemyOf(e), hb = hurtbox(d);
    if (hb && circleRect(e.x, e.y, e.r, hb)) {
      if (resolveHit(game.f[e.owner], d, P_FIREBALL, e.x, e.x, e.y) !== 'none') { e.dead = true; burst(e.x, e.y, 16, '#ff5020'); }
    }
  },
  shard: function (e) {
    if (e.delay > 0) { e.delay--; if (e.delay === 0) sfx('shard'); return; }
    e.x += e.vx; e.rot += 0.35;
    if (e.x < -60 || e.x > W + 60) { e.dead = true; return; }
    if (projBlockedByShield(e, 14) || projClash(e, 14)) { e.dead = true; return; }
    var d = enemyOf(e), hb = hurtbox(d);
    if (hb && circleRect(e.x, e.y, e.size * 0.65, hb)) {
      if (resolveHit(game.f[e.owner], d, P_SHARD, e.x, e.x, e.y) !== 'none') { e.dead = true; shatter(e.x, e.y, 5); }
    }
  },
  spikewave: function (e) {
    e.t++;
    if (e.t % 4 === 1 && e.n < 6) {
      var x = e.x0 + e.dir * (170 + e.n * 115);
      if (x < WALL_L - 20 || x > WALL_R + 20) e.n = 6;
      else { game.ents.push({ type: 'spike', owner: e.owner, x: x, t: 0, grp: e.grp, lean: rnd(-0.15, 0.15) }); e.n++; sfx('spike'); burst(x, GROUND - 4, 4, '#999'); }
    }
    if (e.n >= 6 && e.t > 30) e.dead = true;
  },
  spike: function (e) {
    e.t++;
    var h = e.t < 6 ? e.t / 6 : e.t < 18 ? 1 : Math.max(0, 1 - (e.t - 18) / 7);
    e.h = h;
    if (e.t > 26) { e.dead = true; return; }
    if (h > 0.5 && !e.grp.done) {
      var d = enemyOf(e), hb = hurtbox(d), r = [e.x - 40, GROUND - 190 * h, 80, 190 * h];
      if (hb && rectHit(r, hb)) {
        if (resolveHit(game.f[e.owner], d, P_SPIKE, e.x, e.x, GROUND - 140) !== 'none') e.grp.done = true;
      }
    }
  },
  shield: function (e) {
    e.t++; e.life--; if (e.hitT) e.hitT--;
    if (e.life <= 0 || e.hp <= 0) { e.dead = true; shatter(e.x, GROUND - 160, 14); sfx('crunch'); }
  },
  sigil: function (e) {
    var o = game.f[e.owner];
    e.dir = o.facing; e.x = o.x + o.facing * 150 * o.sc; e.y = o.y - 300 * o.sc; e.t++;
    if (e.t === 48) { sfx('laser'); game.shake = Math.max(game.shake, 10); }
    if (e.t >= 48) {
      e.bt = e.t - 48;
      e.prog = Math.min(1, e.bt / 8);
      // destroy shields in path
      game.ents.forEach(function (s) { if (s.type === 'shield' && s.owner !== e.owner && (s.x - e.x) * e.dir > 0) s.hp = 0; });
      if (e.bt % 6 === 0 && e.bt <= 66) laserHit(e, e.bt >= 66);
      if (e.bt > 78) e.dead = true;
    }
  },
  cloud: function (e) {
    var o = enemyOf(e); e.t++;
    e.x = lerp(e.x, o.x, e.t < 48 ? 0.08 : 0.035);
    if (e.t >= 48) {
      var bt = e.t - 48;
      if (bt % 4 === 0 && bt < 88) {
        game.ents.push({ type: 'crystal', owner: e.owner, x: clamp(e.x + rnd(-230, 230), WALL_L, WALL_R), y: e.y + 30, vy: rnd(24, 32), rot: rnd(-0.5, 0.5), spin: rnd(-0.08, 0.08), s: rnd(0.8, 1.25) });
        if (bt === 0) { game.words.push(mkWord('콰콰콰!', W / 2, 300, true)); }
      }
      if (bt === 92) game.ents.push({ type: 'crystal', owner: e.owner, x: o.x, y: e.y + 30, vy: 30, rot: 0, spin: 0, s: 2.6, big: true });
      if (bt > 110) e.dead = true;
    }
  },
  crystal: function (e) {
    e.vy += 0.6; e.y += e.vy; e.rot += e.spin;
    var d = enemyOf(e), hb = hurtbox(d), r = [e.x - 20 * e.s, e.y - 60 * e.s, 40 * e.s, 80 * e.s];
    if (hb && rectHit(r, hb)) {
      var res = resolveHit(game.f[e.owner], d, e.big ? P_CRYSTAL_F : P_CRYSTAL, e.x, e.x, e.y);
      if (res !== 'none') { e.dead = true; shatter(e.x, e.y, 6); return; }
    }
    if (e.y >= GROUND) { e.dead = true; shatter(e.x, GROUND - 6, e.big ? 16 : 5); sfx(e.big ? 'crunch' : 'tick'); }
  }
};
function laserBeams(e) {
  var ex = e.dir > 0 ? W + 60 : -60, p = e.prog || 0;
  var b1 = [e.x, e.y - 40, lerp(e.x, ex, p), lerp(e.y - 40, GROUND - 255, p)];
  var b2 = [e.x, e.y + 40, lerp(e.x, ex, p), lerp(e.y + 40, GROUND - 40, p)];
  return [b1, b2];
}
function laserHit(e, final) {
  var d = enemyOf(e), hb = hurtbox(d); if (!hb) return;
  var beams = laserBeams(e), hit = false, hx = 0, hy = 0, ow = game.f[e.owner];
  beams = beams.map(function (b) { return [ow.x, b[1], b[2], b[3]]; });
  beams.forEach(function (b) {
    var L = Math.hypot(b[2] - b[0], b[3] - b[1]), n = Math.ceil(L / 14);
    for (var i = 0; i <= n && !hit; i++) {
      var x = lerp(b[0], b[2], i / n), y = lerp(b[1], b[3], i / n);
      if (x > hb[0] - 14 && x < hb[0] + hb[2] + 14 && y > hb[1] - 14 && y < hb[1] + hb[3] + 14) { hit = true; hx = x; hy = y; }
    }
  });
  if (!hit) return;
  e.hits++;
  var p = final ? P_LASER_F : P_LASER;
  if (!final && e.hits % 3 !== 1) p = Object.assign({}, P_LASER, { word: '' });
  resolveHit(game.f[e.owner], d, p, e.x, hx, hy);
}

