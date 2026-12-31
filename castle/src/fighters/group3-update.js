Object.assign(UPD2, {
  rclone: function (e, dt) {
    if (e.t < 0) return true;
    if (e.mode === 'dash') {
      if (e.t < 18) { e.x += e.dir * 14 * dt; e.pose = 'DASH'; }
      else { e.pose = e.t < 26 ? 'PUNCH_H' : 'PUNCH_H2'; if ((Math.floor(e.t) === 20 || Math.floor(e.t) === 30) && !e['h' + Math.floor(e.t)]) { e['h' + Math.floor(e.t)] = 1; cloneHit(e, e.t > 25 ? 7 : 4, 22, e.t > 25); } }
    } else if (e.mode === 'flurry') {
      e.pose = Math.floor(e.t / 3) % 2 ? 'PUNCH_H' : 'PUNCH_H2';
      if (Math.floor(e.t) % 3 === 0 && !e['h' + Math.floor(e.t)] && e.hits < 15) { e['h' + Math.floor(e.t)] = 1; e.hits++; cloneHit(e, e.hits === 15 ? 6 : 0.8, e.hits === 15 ? 30 : 6, e.hits === 15); if (e.hits % 3 === 0) sfx('punch', 0.02); }
    } else if (e.mode === 'drop') {
      e.pose = 'DIVE'; e.vy += GF * 1.6 * dt; e.y += e.vy * dt;
      var gy = floorY(e.x, e.y - 40);
      if (e.y >= gy) {
        foesIn(e.team, e.x, gy - 60, 90).forEach(function (a) { projHit(a, sgn(a.x - e.x) || e.dir, { dmg: 8, kb: 5, knock: true, hs: 20, stop: 6, word: '쾅', sfx: 'boom_s', big: true }, a.x, a.y - 50); });
        blocksIn(e.x, gy - 20, 60, e.team).forEach(function (b) { hitBlock(b, 30, b.position.x, b.position.y, '#8ae6ff'); });
        S.parts.push({ k: 'ring', x: e.x, y: gy - 10, life: 12, max: 12, c: '#8ae6ff', sc: 0.8 }); shake(4);
        return false;
      }
    } else if (e.mode === 'ally') {
      var o = foeFighter(e.team), k = foeKing(e.team);
      var tx = o && Math.abs(o.x - e.x) < 700 ? o.x : k.x;
      e.dir = sgn(tx - e.x) || e.dir;
      var wall = blocksIn(e.x + e.dir * 34, G - 90, 22, e.team).length;
      var near = Math.abs(tx - e.x) < 60 || wall;
      e.cd -= dt;
      if (!near) { e.x += e.dir * 3.2 * dt; e.pose = ['WALK1', 'WALK2', 'WALK3', 'WALK4'][Math.floor(e.t / 6) % 4]; }
      else if (e.cd <= 0) { e.cd = 26; e.hits++; e.pose = e.hits % 2 ? 'PUNCH_H' : 'PUNCH_H2'; cloneHit(e, e.hits % 4 === 0 ? 5 : 2.5, 18, e.hits % 4 === 0); }
      else if (e.cd < 16) e.pose = 'IDLE';
    } else e.pose = e.pose || 'IDLE';
    return e.t < e.life;
  },
  rrock: function (e, dt) {
    e.x += e.vx * dt; e.y += e.vy * dt; e.vy += GF * dt; e.rot += 0.2 * dt;
    var a = foesIn(e.team, e.x, e.y, 20)[0];
    if (a) { projHit(a, sgn(e.vx), { dmg: 9, kb: 5, knock: true, hs: 20, stop: 7, word: '쾅', sfx: 'boom_s', big: true }, e.x, e.y); return false; }
    var bl = blocksIn(e.x, e.y, 18, e.team);
    if (bl.length || e.y > G - 10) { bl.forEach(function (b) { hitBlock(b, 40, e.x, e.y, '#9a948a'); }); for (var i = 0; i < 6; i++) S.parts.push({ k: 'chip', x: e.x, y: e.y, vx: rnd(-5, 5), vy: rnd(-7, -2), life: 24, max: 24, rot: rnd(0, 6), sp: 0.2, s: rnd(6, 10), c: '#9a948a' }); sfx('stone'); return false; }
    return e.t < e.life;
  },
  aknife: function (e, dt) {
    e.x += e.vx * dt; e.y += e.vy * dt; e.vy += GF * 0.8 * dt; e.rot += 0.5 * dt;
    var a = foesIn(e.team, e.x, e.y, 12)[0];
    if (a) { projHit(a, sgn(e.vx), { dmg: 6, kb: 2, hs: 18, stop: 4, word: '푹', sfx: 'clang' }, e.x, e.y); return false; }
    var bl = blocksIn(e.x, e.y, 8, e.team);
    if (bl.length || e.y > G) { bl.forEach(function (b) { hitBlock(b, 14, e.x, e.y, '#dddddd'); }); return false; }
    return e.t < e.life;
  },
  arain: function (e, dt) {
    if (e.t < 0) return true;
    e.vy += GF * 1.4 * dt; e.y += e.vy * dt;
    var a = foesIn(e.team, e.x, e.y, 14)[0];
    if (a) { projHit(a, sgn(a.x - e.x) || 1, { dmg: 6, kb: 2, hs: 20, stop: 4, word: '푹', sfx: 'clang', unblock: true }, e.x, e.y); return false; }
    var bl = blocksIn(e.x, e.y, 8, -1);
    if (bl.length || e.y > G) { bl.forEach(function (b) { hitBlock(b, 18, e.x, e.y, '#dddddd'); }); return false; }
    return e.t < 200;
  },
  amini: function (e, dt) {
    var f = e.owner;
    if (f.dead || f.state !== 'attack' || f.mkey !== 'sp') return false;
    if (Math.floor(e.t) % 2 === 0 && !e['b' + Math.floor(e.t)] && e.n < 44) {
      e['b' + Math.floor(e.t)] = 1; e.n++;
      var gx = f.pts ? f.pts[8] : f.x + f.facing * 40, gy = f.pts ? f.pts[9] : f.y - 110;
      E2({ type: 'mbullet', team: f.team, x: gx + f.facing * 30, y: gy + rnd(-6, 6), vx: 26 * f.facing, vy: rnd(-1.4, 1.4), t: 0, life: 60 });
      if (e.n % 2 === 0) sfx('gun', 0.02);
      S.parts.push({ k: 'flame', x: gx + f.facing * 34, y: gy, vx: 0, vy: 0, life: 4, max: 4, c: '#ffd23c', s: 12 });
    }
    return e.n < 44;
  },
  mbullet: function (e, dt) {
    for (var s = 0; s < 3; s++) {
      e.x += e.vx / 3 * dt; e.y += e.vy / 3 * dt;
      var a = foesIn(e.team, e.x, e.y, 6)[0];
      if (a) { damageActor(a, a.isKing ? 0.8 : 1.2); a.flash = 4; if (!a.isKing && !a.rag && a.state !== 'frozen') { a.state = 'hit'; a.sf = 0; a.stun = 8; a.vx = sgn(e.vx) * 1.5; a.move = null; } sfx('bhit', 0.03); return false; }
      var bl = blocksIn(e.x, e.y, 4, e.team);
      if (bl.length) { hitBlock(bl[0], 7, e.x, e.y, '#ffe98a'); return false; }
    }
    return e.t < e.life;
  },
  fireball: function (e, dt) {
    e.x += e.vx * dt;
    if (S.frame % 2 === 0) { e.trail.unshift([e.x, e.y]); if (e.trail.length > 6) e.trail.pop(); }
    var a = foesIn(e.team, e.x, e.y, e.r)[0];
    if (a) { projHit(a, sgn(e.vx), { dmg: 9, kb: 4, hs: 18, stop: 6, word: '화르륵!', sfx: 'fire' }, e.x, e.y); return false; }
    var bl = blocksIn(e.x, e.y, e.r, e.team);
    if (bl.length) { bl.forEach(function (b) { hitBlock(b, 26, e.x, e.y, '#ff7a1e'); if (b.gd.mat === 'wood') b.gd.burn = Math.max(b.gd.burn || 0, 240); }); S.parts.push({ k: 'ring', x: e.x, y: e.y, life: 10, max: 10, c: '#ff7a1e', sc: 0.5 }); return false; }
    return e.t < e.life;
  },
  shard: function (e, dt) {
    if (e.t < 0) return true;
    e.x += e.vx * dt;
    var a = foesIn(e.team, e.x, e.y, 12)[0];
    if (a) { projHit(a, sgn(e.vx), { dmg: 4, kb: 2, hs: 14, stop: 3, word: '콰직', sfx: 'crunch' }, e.x, e.y); return false; }
    var bl = blocksIn(e.x, e.y, 10, e.team);
    if (bl.length) { bl.forEach(function (b) { hitBlock(b, 16, e.x, e.y, '#ffffff'); }); return false; }
    return e.t < e.life;
  },
  cspikes: function (e, dt) {
    if (e.t >= e.n * 6 && e.n < 6) {
      var x = e.x0 + e.dir * (70 + e.n * 56);
      if (x > 20 && x < W - 20) { E2({ type: 'vspike', team: e.team, x: x, t: 0, warn: 0, crystal: true }); }
      e.n++;
    }
    return e.n < 6;
  },
  cloud: function (e, dt) {
    if (e.t >= 20 + e.n * 4 && e.n < 22) {
      E2({ type: 'arain', team: e.team, x: clamp(e.x + rnd(-240, 240), 20, W - 20), y: -40, vy: 2, t: 0, rot: 0, crystal: true });
      e.n++;
    }
    return e.n < 22 || e.t < 140;
  },
  javelin: function (e, dt) {
    e.x += e.vx * dt; e.y += e.vy * dt; e.vy += GF * 0.25 * dt;
    var a = foesIn(e.team, e.x, e.y, 12)[0];
    if (a) { projHit(a, sgn(e.vx), { dmg: 8, kb: 3, hs: 18, stop: 6, word: '푹!', sfx: 'clang', freeze: 40 }, e.x, e.y); return false; }
    var bl = blocksIn(e.x, e.y, 10, e.team);
    if (bl.length || e.y > G) { bl.forEach(function (b) { hitBlock(b, 26, e.x, e.y, '#bfe9ff'); freezeBlock(b, 300); }); return false; }
    return e.t < e.life;
  },
  cage: function (e, dt) {
    if (e.t >= e.warn && !e.hit) {
      e.hit = true;
      S.actors.forEach(function (a) { if (a.team === e.team || a.dead) return; var R = hurtRect(a); if (R.x1 > e.x - 60 && R.x0 < e.x + 60) { freezeActor(a, 70); damageActor(a, 4); mkWord('꽁꽁!', a.x, a.y - 160, false); } });
      blocksIn(e.x, G - 100, 70, e.team).forEach(function (b) { freezeBlock(b, 360); hitBlock(b, 10, b.position.x, b.position.y, '#bfe9ff'); });
      sfx('freeze', 0);
    }
    return e.t < e.warn + 30;
  },
  vortex: function (e, dt) {
    S.actors.forEach(function (a) {
      if (a.team === e.team || a.dead || a.isKing) return; var c = actorCenter(a), dx = e.x - c.x;
      if (Math.abs(dx) < 260 && Math.abs(c.y - e.y) < 200) {
        if (a.rag) a.rag.parts.forEach(function (p) { var v = getV(p); Body.setVelocity(p, { x: v.x + sgn(dx) * 0.4, y: v.y - 0.1 }); });
        else if (a.state !== 'frozen') Body.setVelocity(a.body, { x: getV(a.body).x + sgn(dx) * 1.6, y: getV(a.body).y });
        if (Math.floor(e.t) % 15 === 0 && Math.abs(dx) < 90) { damageActor(a, 1.6); a.flash = 4; }
      }
    });
    if (Math.floor(e.t) === 60) blocksIn(e.x, e.y, 120, -1).forEach(function (b) { freezeBlock(b, 400); });
    if (Math.floor(e.t) === e.life - 2 && !e.end) { e.end = true; foesIn(e.team, e.x, e.y, 110).forEach(function (a) { freezeActor(a, 60); }); }
    return e.t < e.life;
  },
  glacier: function (e, dt) {
    if (e.t < 40) { var k = foeKing(e.team); e.x = lerp(e.x, k.rag ? k.rag.segs[0].position.x : k.x, 0.05); return true; }
    e.vy += 0.9 * dt; e.y += e.vy * dt;
    var gy = floorY(e.x, -200);
    if (e.y + 70 >= gy) {
      blocksIn(e.x, gy - 80, 150, -1).forEach(function (b) { freezeBlock(b, 600); });
      explode(e.x, gy - 40, 230, { blockDmg: 120, actorDmg: 30, push: 18, team: e.team, ragR: 170, word: '콰직', color: '#bfe9ff' });
      foesIn(e.team, e.x, gy - 80, 200).forEach(function (a) { freezeActor(a, 80); });
      for (var i = 0; i < 24; i++) S.parts.push({ k: 'chip', x: e.x + rnd(-80, 80), y: gy - 60, vx: rnd(-9, 9), vy: rnd(-12, -3), life: 30, max: 30, rot: rnd(0, 6), sp: rnd(-0.3, 0.3), s: rnd(8, 16), c: '#cfeeff' });
      return false;
    }
    return true;
  },
  sigil: function (e, dt) {
    var k = foeKing(e.team);
    if (e.t < 60) { e.x = lerp(e.x, k.rag ? k.rag.segs[0].position.x : k.x, 0.05); return true; }
    if (!e.boom) {
      e.boom = true; var gy = floorY(e.x, -200);
      explode(e.x, gy - 120, 230, { blockDmg: 110, actorDmg: 32, push: 18, team: e.team, ragR: 170, word: '콰광!', color: '#e8321e' });
      blocksIn(e.x, gy - 120, 200, -1).forEach(function (b) { if (b.gd.mat === 'wood' && !b.gd.dead) b.gd.burn = Math.max(b.gd.burn || 0, 300); });
    }
    return e.t < 76;
  }
});
// vspike를 수정 가시로도 쓰기
(function () {
  var old = UPD2.vspike;
  UPD2.vspike = function (e, dt) {
    if (e.crystal && e.t >= e.warn && !e.hit) { e.hit = true; strikeUp(e.team, e.x, 26, { dmg: 7, kb: 2, launch: -11, hs: 18, stop: 6, word: '콰직', sfx: 'spike', color: '#ffffff' }, [26, 14], 260); return true; }
    if (e.crystal) return e.t < e.warn + 20;
    return old(e, dt);
  };
  var oldD = DRW2.vspike;
  DRW2.vspike = function (g, e) {
    if (!e.crystal) return oldD(g, e);
    var gy = floorY(e.x, -100), q = e.t - e.warn, h = 170 * Math.min(1, q / 4) * (q > 12 ? Math.max(0, 1 - (q - 12) / 8) : 1);
    g.fillStyle(0xffffff, 1); g.fillTriangle(e.x - 18, gy, e.x + 18, gy, e.x, gy - h); g.lineStyle(3, 0x111111, 1); g.strokeTriangle(e.x - 18, gy, e.x + 18, gy, e.x, gy - h);
    g.lineStyle(1, 0x111111, 1); g.lineBetween(e.x, gy, e.x, gy - h * 0.9);
  };
})();
