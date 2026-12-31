// ---------------------------------------------------------------- 기술 움직임
var UPD2 = {
  ballbolt: function (e, dt) {
    e.x += e.vx * dt; e.y += Math.sin(e.t * 0.3) * 0.8;
    var hit = foesIn(e.team, e.x, e.y, e.r)[0];
    if (hit) { projHit(hit, sgn(e.vx), { dmg: 7, kb: 3, hs: 22, stop: 4, word: '찌릿!', sfx: 'zap' }, e.x, e.y); zap(e.x, e.y, 12); return false; }
    var bl = blocksIn(e.x, e.y, e.r, e.team);
    if (bl.length) { bl.forEach(function (b) { hitBlock(b, 26, e.x, e.y, '#fff27a'); }); zap(e.x, e.y, 12); return false; }
    return e.t < e.life && e.x > -40 && e.x < W + 40;
  },
  thunder: function (e, dt) {
    if (e.t >= e.warn && !e.struck) {
      e.struck = true;
      e.topY = strikeColumn(e.team, e.x, 30, { dmg: 10, kb: 4, launch: -9, hs: 20, stop: 8, word: '콰르릉!', sfx: 'boom', big: true, color: '#fff27a' }, [44, 22, 10]);
      zap(e.x, e.topY, 20); sfx('zap'); shake(6);
    }
    return e.t < e.warn + 12;
  },
  storm: function (e, dt) {
    var every = 11;
    if (e.t >= e.n * every + 6 && e.n < 9) {
      // 상대 성(왕 근처)과 전사를 번갈아 노림
      var x = e.n % 3 === 2 ? e.ox + rnd(-60, 60) : e.kx + rnd(-260, 260);
      E2({ type: 'thunder', team: e.team, x: clamp(x, 30, W - 30), t: 0, warn: 16, seed: Math.floor(rnd(1, 9999)), storm: true });
      var o = foeFighter(e.team); if (o) e.ox = o.x;
      e.n++;
    }
    return e.n < 9 || e.t < 9 * every + 40;
  },
  drone: function (e, dt) {
    var f = e.owner, tx = f.x - f.facing * 30, ty = f.y - 150 + Math.sin(e.t * 0.12) * 8;
    if (e.t > 150) { ty = -200; e.y -= 6 * dt; return e.y > -100; }
    e.x = lerp(e.x, tx, Math.min(1, 0.08 * dt)); e.y = lerp(e.y, ty, Math.min(1, 0.08 * dt));
    if (e.beam) { e.beam.t += dt; if (e.beam.t > 10) e.beam = null; }
    if (e.t >= 30 + e.shots * 40 && e.shots < 3) {
      e.shots++;
      var tg = aimAt(e.team, e.x, 900), dx = tg.x - e.x, dy = tg.y - e.y, L = Math.hypot(dx, dy) || 1;
      dx /= L; dy /= L;
      var px = e.x, py = e.y, end = null;
      for (var s = 0; s < 1400 && !end; s += 12) {
        px = e.x + dx * s; py = e.y + dy * s;
        if (py > G || px < 0 || px > W) { end = 'ground'; break; }
        var a = foesIn(e.team, px, py, 6)[0];
        if (a) { projHit(a, sgn(dx) || 1, { dmg: 4, kb: 2, hs: 12, stop: 2, word: '지잉!', sfx: 'zap' }, px, py); end = 'actor'; break; }
        var bl = blocksIn(px, py, 5, e.team);
        if (bl.length) { hitBlock(bl[0], 20, px, py, '#c8a8ff'); end = 'block'; break; }
      }
      e.beam = { x2: px, y2: py, t: 0 };
      tone('sawtooth', 1400, 600, 0.12, 0.06);
    }
    return true;
  },
  mine: function (e, dt) {
    if (e.t < 16) { var q = e.t / 16; e.x = lerp(e.sx, e.tx, q); e.y = lerp(e.sy, e.ty, q) - Math.sin(q * Math.PI) * 40; return true; }
    e.x = e.tx; e.y = e.ty;
    if (e.t < 40) return true;
    var a = S.actors.filter(function (q2) { return q2.team !== e.team && !q2.dead && !q2.rag && Math.abs(q2.x - e.x) < 30 && Math.abs(q2.y - e.y) < 24; })[0];
    if (a) {
      projHit(a, sgn(a.x - e.x) || 1, { dmg: 7, kb: 1, hs: 70, stop: 8, word: '빠직!', sfx: 'zap', unblock: true }, a.x, a.y - 40);
      zap(e.x, e.y - 10, 24, '#c8ffff'); return false;
    }
    return e.t < 1200;
  },
  orbital: function (e, dt) {
    var aimT = 50, fire = 70;
    if (e.t < aimT) { e.x = lerp(e.x, e.tx, Math.min(1, 0.03 * dt)); return true; }
    if (e.t < aimT + fire) {
      if (Math.floor(e.t) % 5 === 0 && !e['f' + Math.floor(e.t)]) {
        e['f' + Math.floor(e.t)] = 1;
        var last = e.t + 5 >= aimT + fire;
        strikeColumn(e.team, e.x, 34, { dmg: last ? 12 : 2.5, kb: last ? 6 : 1, launch: last ? -14 : 0, hs: 10, stop: last ? 10 : 1, word: last ? '콰광!' : '', sfx: last ? 'boom' : 'zap', big: last, color: '#c8a8ff' }, [16, 10, 6]);
        if (Math.random() < 0.5) shake(3);
      }
      return true;
    }
    return e.t < aimT + fire + 14;
  },
  hadoken: function (e, dt) {
    e.x += e.vx * dt;
    if (S.frame % 2 === 0) { e.trail.unshift([e.x, e.y]); if (e.trail.length > 6) e.trail.pop(); }
    var p = e.big ? { dmg: 14, kb: 7, launch: -13, hs: 24, stop: 9, word: '파앗!', sfx: 'boom', big: true, unblock: true } : { dmg: 9, kb: 4, hs: 18, stop: 6, word: '파앗!', sfx: 'boom_s' };
    var hits = foesIn(e.team, e.x, e.y, e.r, e.done);
    for (var i = 0; i < hits.length; i++) { projHit(hits[i], sgn(e.vx), p, e.x, e.y); if (!e.big) return false; e.done[hits[i].id] = 1; }
    var bl = blocksIn(e.x, e.y, e.r, e.team);
    if (bl.length) {
      if (!e.big) { bl.forEach(function (b) { hitBlock(b, 32, e.x, e.y, '#8fd8ff'); }); S.parts.push({ k: 'ring', x: e.x, y: e.y, life: 10, max: 10, c: '#8fd8ff', sc: 0.5 }); return false; }
      bl.forEach(function (b) { if (!e.done['b' + b.id]) { e.done['b' + b.id] = 1; hitBlock(b, 70, e.x, e.y, '#8fd8ff'); } });
    }
    return e.t < e.life && e.x > -60 && e.x < W + 60;
  },
  brocket: function (e, dt) {
    e.sp = Math.min(17, e.sp * Math.pow(1.075, dt));
    var a = Math.atan2(e.vy, e.vx); e.vx = Math.cos(a) * e.sp; e.vy = Math.sin(a) * e.sp + 0.02;
    e.x += e.vx * dt; e.y += e.vy * dt;
    if (S.frame % 2 === 0) S.parts.push({ k: 'flame', x: e.x - Math.cos(a) * 18, y: e.y - Math.sin(a) * 18, vx: rnd(-0.5, 0.5), vy: rnd(-0.5, 0.5), life: 12, max: 12, c: Math.random() < 0.5 ? '#ffd23c' : '#ff6a1e', s: rnd(6, 10) });
    var hit = foesIn(e.team, e.x, e.y, 14).length || blocksIn(e.x, e.y, 10, e.team).length || e.y >= G - 4;
    if (hit) { boomAt(e.team, e.x, e.y, 80, 38, 9, '펑!', true); return false; }
    return e.t < e.life && e.x > -60 && e.x < W + 60;
  },
  pbomb: function (e, dt) {
    var b = e.body, p = b.position;
    if (b.gd.dead) return false;
    var near = foesIn(e.team, p.x, p.y, 26).length;
    var hitB = b.gd.hitBlock && !mySide(e.team, b.gd.hitBlock.position.x);
    if (near || hitB || e.t >= e.fuse || p.y > H + 100) {
      S.matter.world.remove(b); b.gd.dead = true;
      if (p.y < H) boomAt(e.team, p.x, p.y, 110, 70, 14, '쾅!', false);
      return false;
    }
    return true;
  },
  bchain: function (e, dt) {
    if (e.t >= e.n * 9 && e.n < 6) {
      var x = e.x0 + e.dir * (70 + e.n * 62);
      if (x > 20 && x < W - 20) {
        var y = floorY(x, e.y - 40);
        boomAt(e.team, x, y - 6, 66, 40, 7, e.n === 5 ? '쾅쾅!' : '', true);
        for (var i = 0; i < 6; i++) S.parts.push({ k: 'chip', x: x + rnd(-12, 12), y: y, vx: rnd(-3, 3), vy: rnd(-9, -4), life: 26, max: 26, rot: rnd(0, 6), sp: rnd(-0.3, 0.3), s: rnd(5, 9), c: '#8a6a3a' });
      }
      e.n++;
    }
    return e.n < 6;
  },
  nuke: function (e, dt) {
    var k = foeKing(e.team);
    if (e.t < e.fall) { e.x = lerp(e.x, k.rag ? k.rag.segs[0].position.x : k.x, Math.min(1, 0.02 * dt)); if (Math.floor(e.t) % 60 === 0 && !e['s' + Math.floor(e.t)]) { e['s' + Math.floor(e.t)] = 1; tone('square', 880, 660, 0.25, 0.07); } return true; }
    e.y += (14 + (e.t - e.fall) * 1.4) * dt;
    var gy = floorY(e.x, -100);
    if (e.y >= gy - 20) {
      explode(e.x, gy - 20, 300, { blockDmg: 150, actorDmg: 40, push: 20, team: e.team, ragR: 260, word: '핵폭발!', color: '#ff3a1e' });
      S.parts.push({ k: 'blast', x: e.x, y: gy - 60, life: 26, max: 26, sc: 3.2 });
      shake(22); hitstop(8);
      return false;
    }
    return true;
  }
};
function updateEnts(dt) {
  if (!S.ents) S.ents = [];
  S.ents = S.ents.filter(function (e) {
    if (e.dead) { if (e.body && !e.body.gd.dead) { S.matter.world.remove(e.body); e.body.gd.dead = true; } return false; }
    e.t += dt;
    return UPD2[e.type] ? UPD2[e.type](e, dt) !== false : false;
  });
}

