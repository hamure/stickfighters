Object.assign(UPD2, {
  net: function (e, dt) {
    if (e.t > 12) foesIn(e.team, e.x, e.y - 50, 60, e.done).forEach(function (a) {
      if (a.isKing) return; e.done[a.id] = 1; a.poisonT = 180; a.slowT = 120; mkWord('독!', a.x, a.y - 160, false); sfx('crunch');
    });
    return e.t < e.life;
  },
  vspike: function (e, dt) {
    if (e.t >= e.warn && !e.hit) { e.hit = true; strikeUp(e.team, e.x, 30, { dmg: 10, kb: 2, launch: -12, hs: 20, stop: 8, word: '쑥!', sfx: 'crunch', big: true, color: '#7ad83a' }, [40, 24, 12], 300); shake(4); }
    return e.t < e.warn + 26;
  },
  tree: function (e, dt) {
    if (e.t >= e.warn && !e.hit) { e.hit = true; strikeUp(e.team, e.x, 60, { dmg: 12, kb: 5, launch: -15, hs: 22, stop: 10, word: '쾅', sfx: 'boom', big: true, color: '#7ad83a' }, [60, 50, 40, 30, 20], 420); shake(8); }
    return e.t < e.warn + 90;
  },
  wrath: function (e, dt) {
    // 상대 성 아래에서 덩굴이 차례로 솟고, 상대 전사는 덩굴에 붙잡혀 내리꽂힘
    if (e.t >= e.n * 9 + 4 && e.n < 7) {
      var x = clamp(e.kx + (e.n - 3) * 70 * e.dir, 30, W - 30);
      E2({ type: 'vspike', team: e.team, x: x, t: 0, warn: 10, big: true });
      e.n++;
    }
    if (Math.floor(e.t) === 20 && !e.grab) {
      e.grab = true; var o = foeFighter(e.team);
      if (o && !o.invul) { projHit(o, e.dir, { dmg: 14, kb: 2, launch: -16, hs: 30, stop: 10, word: '꽉!', sfx: 'crunch', big: true, unblock: true }, o.x, o.y - 60); }
    }
    return e.n < 7 || e.t < 7 * 9 + 40;
  },
  fwave: function (e, dt) {
    e.x += e.vx * dt;
    foesIn(e.team, e.x, e.y, 34, e.done).forEach(function (a) { e.done[a.id] = 1; projHit(a, sgn(e.vx), { dmg: 7, kb: 4, hs: 16, stop: 5, word: '슥!', sfx: 'clang' }, e.x, e.y); });
    var bl = blocksIn(e.x, e.y, 30, e.team);
    if (bl.length) { bl.forEach(function (b) { hitBlock(b, 22, e.x, e.y, '#8ab4ff'); }); return false; }
    return e.t < e.life;
  },
  flring: function (e, dt) {
    if (e.t >= 6 && Math.floor(e.t) % 6 === 0 && !e['h' + Math.floor(e.t)] && e.t < 30) {
      e['h' + Math.floor(e.t)] = 1; var last = e.t >= 24;
      foesIn(e.team, e.x, e.y, 150).forEach(function (a) { projHit(a, sgn(a.x - e.x) || 1, { dmg: last ? 6 : 2.5, kb: last ? 6 : 1, knock: last, hs: 12, stop: 2, word: last ? '참격!' : '슥', sfx: 'clang', big: last }, a.x, a.y - 60); });
      blocksIn(e.x, e.y, 130, -1).forEach(function (b) { hitBlock(b, 9, b.position.x, b.position.y, '#8ab4ff'); });
      sfx('clang', 0.03);
    }
    return e.t < 36;
  },
  flsuper: function (e, dt) {
    if (e.t >= e.n * 2.2 && e.n < 44) {
      var last = e.n === 43, r = seeded(e.seed + e.n), x = e.x + (r() - 0.5) * 200, y = e.y + (r() - 0.5) * 160;
      foesIn(e.team, e.x, e.y, 130).forEach(function (a) {
        if (last) projHit(a, sgn(a.x - e.x) || 1, { dmg: 10, kb: 8, launch: -14, hs: 24, stop: 12, word: '참격!', sfx: 'boom', big: true, unblock: true }, a.x, a.y - 60);
        else if (e.n % 3 === 0) { damageActor(a, 0.9); a.flash = 4; if (!a.isKing && !a.rag && a.state !== 'frozen') { a.state = 'hit'; a.sf = 0; a.stun = 10; a.vx = 0; a.move = null; } }
      });
      if (e.n % 2 === 0) blocksIn(x, y, 40, -1).forEach(function (b) { hitBlock(b, 12, x, y, '#8ab4ff'); });
      if (e.n % 3 === 0) sfx('clang', 0.02);
      e.n++;
    }
    return e.n < 44 || e.t < 44 * 2.2 + 16;
  },
  gshot: function (e, dt) {
    for (var s = 0; s < 3; s++) {
      e.x += e.vx / 3 * dt; e.y += e.vy / 3 * dt;
      var a = foesIn(e.team, e.x, e.y, 6)[0];
      if (a) { projHit(a, sgn(e.vx), { dmg: 4.5, kb: 2, hs: 12, stop: 2, word: '탕!', sfx: 'bhit' }, e.x, e.y); return false; }
      var bl = blocksIn(e.x, e.y, 4, e.team);
      if (bl.length) { hitBlock(bl[0], 12, e.x, e.y, '#ffe98a'); return false; }
    }
    return e.t < e.life && e.y < G;
  },
  gcoin: function (e, dt) {
    e.x += e.vx * dt; e.y += e.vy * dt; e.vy += GF * dt; e.spin += 0.4 * dt;
    var p = e.heads ? { dmg: 12, kb: 6, knock: true, hs: 20, stop: 8, word: '잭팟!', sfx: 'coin', big: true } : { dmg: 3, kb: 2, hs: 10, stop: 2, word: '팅!', sfx: 'coin' };
    var a = foesIn(e.team, e.x, e.y, 14)[0];
    if (a) { projHit(a, sgn(e.vx), p, e.x, e.y); return false; }
    var bl = blocksIn(e.x, e.y, 12, e.team);
    if (bl.length) { bl.forEach(function (b) { hitBlock(b, e.heads ? 45 : 10, e.x, e.y, '#ffd23c'); }); return false; }
    return e.t < e.life && e.y < G;
  },
  grico: function (e, dt) {
    if (!e.shot) {
      e.y += e.vy * dt; e.vy += 0.5 * dt;
      if (e.t >= 20) {
        e.shot = true; var tg = aimAt(e.team, e.x, 1000);
        e.tx = tg.x; e.ty = tg.y; e.sx = e.owner.pts ? e.owner.pts[8] : e.x; e.sy = e.owner.pts ? e.owner.pts[9] : e.y;
        var a = foesIn(e.team, tg.x, tg.y, 30)[0];
        if (a) projHit(a, sgn(tg.x - e.x) || 1, { dmg: 9, kb: 3, hs: 22, stop: 8, word: '팅!', sfx: 'gun', unblock: true }, tg.x, tg.y);
        sfx('gun');
      }
      return true;
    }
    return e.t < 30;
  },
  gmine: function (e, dt) {
    if (e.t < 20) return true;
    var a = S.actors.filter(function (q) { return q.team !== e.team && !q.dead && !q.rag && !q.isKing && Math.abs(q.x - e.x) < 26 && Math.abs(q.y - e.y) < 24; })[0];
    if (a) { projHit(a, sgn(a.x - e.x) || 1, { dmg: 5, kb: 3, knock: true, hs: 20, stop: 6, word: '딸랑!', sfx: 'coin', unblock: true }, a.x, a.y - 30); return false; }
    return e.t < 1200;
  },
  gult: function (e, dt) {
    // 상대 왕을 향해 3발 — 줄 위의 블록을 모두 꿰뚫음
    if (e.t >= 20 + e.n * 26 && e.n < 3) {
      var f = e.owner, k = foeKing(e.team), o = foeFighter(e.team);
      var tg = e.n === 1 && o ? actorCenter(o) : actorCenter(k), sx = f.pts ? f.pts[8] : f.x, sy = f.pts ? f.pts[9] : f.y - 110;
      var dx = tg.x - sx, dy = tg.y - sy, L = Math.hypot(dx, dy) || 1, hitB = {};
      for (var s = 0; s < L + 60; s += 10) {
        var px = sx + dx / L * s, py = sy + dy / L * s;
        blocksIn(px, py, 4, -1).forEach(function (b) { if (!hitB[b.id]) { hitB[b.id] = 1; hitBlock(b, 26, px, py, '#ffd23c'); } });
      }
      foesIn(e.team, tg.x, tg.y, 30).forEach(function (a) { projHit(a, sgn(dx) || 1, { dmg: 8, kb: 5, knock: e.n === 2, hs: 24, stop: 10, word: '탕!', sfx: 'boom', big: true, unblock: true }, tg.x, tg.y); });
      e.line = { x1: sx, y1: sy, x2: tg.x, y2: tg.y, t: 0 }; sfx('gun'); shake(5);
      e.n++;
    }
    if (e.line) e.line.t += dt;
    return e.n < 3 || e.t < 20 + 3 * 26 + 10;
  },
  wjet: function (e, dt) {
    var f = e.owner; if (f.state !== 'attack' || f.mkey !== 'h') return false;
    e.x = f.x + f.facing * 46; e.y = f.y - 112; e.len = Math.min(330, e.t * 40); e.dir = f.facing;
    var cx = e.x + e.dir * e.len / 2;
    S.actors.forEach(function (a) {
      if (a.team === e.team || a.dead) return; var R = hurtRect(a);
      if (R.x1 < Math.min(e.x, e.x + e.dir * e.len) || R.x0 > Math.max(e.x, e.x + e.dir * e.len) || R.y0 > e.y + 30 || R.y1 < e.y - 30) return;
      if (!e.done[a.id]) { e.done[a.id] = 1; projHit(a, e.dir, { dmg: 6, kb: 9, knock: true, hs: 18, stop: 5, word: '촥!', sfx: 'whoosh' }, a.x, e.y); }
    });
    if (Math.floor(e.t) % 4 === 0) blocksIn(cx, e.y, e.len / 2, e.team).filter(function (b) { return Math.abs(b.position.y - e.y) < 30; }).forEach(function (b) {
      hitBlock(b, 4, b.position.x, e.y, '#6ac8ff');
      if (!b.parent.isStatic) { var v = getV(b.parent); Body.setVelocity(b.parent, { x: v.x + e.dir * 0.8, y: v.y }); }
    });
    return e.t < 22;
  },
  wdrop: function (e, dt) {
    e.x += e.vx * dt; e.y += e.vy * dt; e.vy += GF * dt;
    var a = foesIn(e.team, e.x, e.y, 14)[0];
    if (a) { projHit(a, sgn(e.vx), { dmg: 6, kb: 3, hs: 14, stop: 4, word: '촥', sfx: 'whoosh' }, e.x, e.y); return false; }
    var bl = blocksIn(e.x, e.y, 10, e.team);
    if (bl.length || e.y > G) { bl.forEach(function (b) { hitBlock(b, 14, e.x, e.y, '#6ac8ff'); }); for (var i = 0; i < 6; i++) S.parts.push({ k: 'spark', x: e.x, y: e.y, vx: rnd(-4, 4), vy: rnd(-5, 0), life: 12, max: 12, c: '#6ac8ff', w: 3 }); return false; }
    return e.t < e.life;
  },
  wbubble: function (e, dt) {
    e.x += e.vx * dt; e.y += Math.sin(e.t * 0.12) * 0.6;
    var a = foesIn(e.team, e.x, e.y, e.r)[0];
    if (a) {
      if (!a.isKing && !a.rag && a.invul <= 0) { freezeActor(a, 80); a.bubble = true; damageActor(a, 4); mkWord('뽀글!', a.x, a.y - 160, false); sfx('boing'); }
      else projHit(a, sgn(e.vx), { dmg: 5, kb: 2, hs: 12, stop: 3, word: '뽀글!', sfx: 'boing' }, e.x, e.y);
      return false;
    }
    var bl = blocksIn(e.x, e.y, e.r - 4, e.team);
    if (bl.length) { bl.forEach(function (b) { hitBlock(b, 18, e.x, e.y, '#6ac8ff'); }); return false; }
    return e.t < e.life;
  },
  geyser: function (e, dt) {
    if (e.t >= e.warn && !e.hit) { e.hit = true; strikeUp(e.team, e.x, 34, { dmg: 10, kb: 2, launch: -15, hs: 20, stop: 8, word: '촤악!', sfx: 'whoosh', big: true, color: '#6ac8ff' }, [36, 24, 14], 380); shake(4); }
    return e.t < e.warn + 36;
  },
  wwave: function (e, dt) {
    e.x += e.dir * 8 * dt;
    var gy = G;
    foesIn(e.team, e.x, gy - 40, 46, e.done).forEach(function (a) { e.done[a.id] = 1; projHit(a, e.dir, { dmg: 6, kb: 5, knock: true, hs: 18, stop: 5, word: '촤악!', sfx: 'whoosh' }, a.x, a.y - 30); });
    blocksIn(e.x, gy - 30, 32, e.team).forEach(function (b) { if (!e.done['b' + b.id]) { e.done['b' + b.id] = 1; hitBlock(b, 20, b.position.x, b.position.y, '#6ac8ff'); } });
    return e.t < e.life && e.x > -40 && e.x < W + 40;
  },
  tsunami: function (e, dt) {
    e.x += e.dir * 10 * dt;
    var top = G - 330;
    S.actors.forEach(function (a) {
      if (a.team === e.team || a.dead || e.done[a.id]) return; var c = actorCenter(a);
      if (Math.abs(c.x - e.x) < 60 && c.y > top) { e.done[a.id] = 1; projHit(a, e.dir, { dmg: a.isKing ? 10 : 15, kb: 10, launch: -10, hs: 30, stop: 8, word: '촤아악!', sfx: 'boom', big: true, unblock: true }, c.x, c.y); }
    });
    blocksIn(e.x, G - 165, 165, e.team).forEach(function (b) {
      if (Math.abs(b.position.x - e.x) > 50 || e.done['b' + b.id]) return; e.done['b' + b.id] = 1;
      hitBlock(b, 34, b.position.x, b.position.y, '#6ac8ff');
      if (!b.parent.isStatic && !b.gd.dead) { var v = getV(b.parent); Body.setVelocity(b.parent, { x: v.x + e.dir * 3, y: v.y - 1 }); }
    });
    if (S.frame % 3 === 0) S.parts.push({ k: 'spark', x: e.x + rnd(-30, 30), y: top + rnd(0, 60), vx: e.dir * rnd(2, 6), vy: rnd(-6, -1), life: 16, max: 16, c: '#ffffff', w: 3 });
    return e.x > -260 && e.x < W + 260 && e.t < 260;
  }
});

