function bulletsHit(e, P) {
  const o = game.f[e.owner];
  for (const d of foesOf(o || game.f[0])) {
    const hb = hurtbox(d);
    if (hb && e.x > hb[0] && e.x < hb[0] + hb[2] && e.y > hb[1] && e.y < hb[1] + hb[3] && !isInvul(d)) { resolveHit(o || game.f[0], d, P, e.x - Math.sign(e.vx) * 30, e.x, e.y); return true; }
  }
  return false;
}
function heliMuzzle(f) { const R = f.ride, sz = VEH[R.kind].size || 1, g = BK(R.kind) === 'gunship', pl = BK(R.kind) === 'plane', gr = !VEH[R.kind].fly; if (gr) return { x: f.x + R.dir * 120 * sz * f.sc, y: f.y - 150 * sz * f.sc }; return { x: f.x + R.dir * (pl ? 210 : g ? 190 : 120) * sz * f.sc, y: f.y - (pl ? 110 : g ? 64 : 70) * sz * f.sc }; }
function boomAt(o, x, y, R, dmg, big) {
  game.shake = Math.max(game.shake, big ? 16 : 5); sfx(big ? 'boom' : 'boom_s');
  burst(x, y, big ? 24 : 10, '#ffb41e'); if (big) game.parts.push({ k: 'ring', x, y, life: 12, max: 12, c: '#ff8a2a' });
  foesOf(o).forEach((d) => {
    if (d.hp <= 0 || isInvul(d)) return;
    const hb = hurtbox(d); if (!hb) return;
    const nx = clamp(x, hb[0], hb[0] + hb[2]), ny = clamp(y, hb[1], hb[1] + hb[3]);
    if ((nx - x) * (nx - x) + (ny - y) * (ny - y) <= R * R) resolveHit(o, d, big ? { dmg, hs: 22, bs: 14, kb: 12, knock: true, launch: -12, stop: 9, word: '콰광!', sfx: 'boom', big: true, chip: 10, noScale: true } : { dmg, hs: 14, bs: 9, kb: 5, stop: 3, word: '', sfx: 'boom_s', chip: 3, noScale: true }, x, nx, ny);
  });
}
const HSP = {
  // 땅 탈것 대공 사격 (탈것 대전, 위+강): 비스듬히 위로, 하늘 탈것 근처에서 터짐
  vFlak(f) {
    if (!f.ride) return;
    const R = f.ride, k = f.sc || 1;
    for (let i = 0; i < 2; i++) game.ents.push({ type: 'vflak', owner: f.minion ? f.team : f.idx, x: f.x + R.dir * 40 * k, y: f.y - 200 * k, vx: R.dir * (7 + i * 3) + R.v * 0.5, vy: -19 + i * 2, t: 0, delay: i * 6 });
    sfx('boom_s'); tone('square', 700, 300, 0.12, 0.06);
  },
  hGun(f) {
    if (!f.ride) return;
    const R = f.ride, g = R.kind === 'gunship', pl = R.kind === 'plane', m = heliMuzzle(f), n = 5;   // 연발은 5발까지
    for (let i = 0; i < n; i++) game.ents.push({ type: 'hbullet', owner: f.minion ? f.team : f.idx, x: m.x, y: m.y, vx: R.dir * 26 + R.v, vy: pl ? f.vy + 1 : g ? 7 : 3, delay: i * 3, life: 50, dmg: g ? 8 : pl ? 6 : 5 });
    sfx('bhit');
  },
  hMissile(f) {
    if (!f.ride) return;
    const R = f.ride, g = R.kind === 'gunship';
    if (R.ammo <= 0) { game.words.push(mkWord('미사일 없음', f.x, f.y - 380, false)); tone('square', 200, 150, 0.1, 0.05); return; }
    const n = g ? 2 : 4; R.ammo = Math.max(0, R.ammo - n);
    const o = foesOf(f)[0];
    for (let i = 0; i < n; i++) {
      const m = heliMuzzle(f);
      game.ents.push({ type: 'hmissile', owner: f.minion ? f.team : f.idx, dm: R.vb && perkOf(R.kind) === 'missile' ? 1.25 : 1, big: g, home: !g, tgt: o ? o.idx : -1, tc: (VEH[R.kind].fx || {}).trail, x: m.x - R.dir * 40, y: m.y + 20 + (i % 2) * 14, vx: R.dir * (g ? 7 : 6) + R.v, vy: g ? 1.5 : -2 - i, sp: g ? 17 : 13, delay: i * (g ? 8 : 5), life: 130, t: 0, smoke: [] });
    }
    if (!g && o) game.words.push(mkWord('미사일 경보!', o.x, o.y - 400, false));
    sfx('whoosh'); tone('sawtooth', 300, 900, 0.25, 0.06);
  },
  // 폭격기: 폭탄 1발 (강) · 폭탄 5발 연속 (특수)
  pBomb(f) {
    if (!f.ride) return; const R = f.ride;
    if (R.ammo <= 0) { game.words.push(mkWord('폭탄 없음', f.x, f.y - 380, false)); return; }
    R.ammo--; game.ents.push({ type: 'hbomb', owner: f.idx, x: f.x, y: f.y - 30, vx: R.v * 0.8, vy: Math.max(1, f.vy), big: true }); sfx('whoosh');
  },
  pCarpet(f) {
    if (!f.ride) return; const R = f.ride;
    if (R.ammo <= 0) { game.words.push(mkWord('폭탄 없음', f.x, f.y - 380, false)); return; }
    const n = Math.min(5, R.ammo); R.ammo -= n;
    game.ents.push({ type: 'hcarpet', owner: f.idx, n: 5 - n, t: 0, big: true }); releaseHang(f); game.words.push(mkWord('융단 폭격!', f.x, f.y - 380, false));
  },
  // 공격헬기 특수: 융단 폭격
  hCarpet(f) { if (!f.ride) return; game.ents.push({ type: 'hcarpet', owner: f.idx, n: 0, t: 0 }); releaseHang(f); sfx('whoosh'); },
  // 정찰헬기 특수: 플레어 (날아오는 미사일·발사체를 없앰)
  hFlare(f) { if (!f.ride) return; game.ents.push({ type: 'hflare', owner: f.idx, t: 0 }); releaseHang(f); game.words.push(mkWord('플레어!', f.x, f.y - 380, false)); tone('triangle', 1600, 2400, 0.2, 0.06); }
};
function releaseHang(f) {
  game.ents.forEach((e) => { if (e.type === 'hhang' && !e.dead && e.owner === f.idx) { const d = game.f[e.di]; e.dead = true; if (d && d.state === 'seized') { d.poseOver = null; setState(d, 'jump'); d.vy = 2; } game.words.push(mkWord('떨어졌다!', d.x, d.y - 380, false)); } });
}
// 탈것 위 높이 (매달렸을 때 서는 곳)
const ENEMY_PROJ = ['brocket', 'bbomb', 'bbomb2', 'vflak', 'hmissile', 'hbullet', 'fireball', 'hadoken', 'fwave', 'shard', 'javelin', 'ballbolt', 'rrock', 'tbullet', 'vboard', 'hbomb', 'grenade'];
const HU = {
  vflak(e) {
    if (e.delay > 0) { e.delay--; return; }
    e.t++; e.x += e.vx; e.y += e.vy; e.vy += 0.25;
    if (e.t % 2 === 0) game.parts.push({ k: 'dust', x: e.x, y: e.y, vx: 0, vy: 0, life: 12, max: 12, s: 0.5 });
    const o = game.f[e.owner] || game.f[0];
    let boom = e.t > 46 || e.x < -40 || e.x > W + 40 || e.y > floorAtX(clamp(e.x, WALL_L, WALL_R));
    if (!boom) for (const d of foesOf(o)) { const hb = hurtbox(d); if (!hb) continue; const cx = hb[0] + hb[2] / 2, cy = hb[1] + hb[3] / 2; if (Math.abs(cx - e.x) < hb[2] / 2 + 40 && Math.abs(cy - e.y) < hb[3] / 2 + 40) { boom = true; break; } }
    if (boom) { e.dead = true; boomAt(o, e.x, e.y, 100, Math.round(30 * (e.dm || 1)), false); game.parts.push({ k: 'ring', x: e.x, y: e.y, life: 10, max: 10, c: '#ffb41e' }); }
  },
  hbullet(e) {
    if (e.delay > 0) { e.delay--; return; }
    e.x += e.vx; e.y += e.vy; e.life--;
    if (e.life <= 0 || e.x < -40 || e.x > W + 40 || e.y > floorAtX(clamp(e.x, WALL_L, WALL_R))) { if (e.y > 0 && e.x > 0 && e.x < W) game.parts.push({ k: 'dust', x: e.x, y: Math.min(e.y, floorAtX(clamp(e.x, WALL_L, WALL_R))) - 4, vx: 0, vy: -1, life: 10, max: 10, s: 0.6 }); e.dead = true; return; }
    if (bulletsHit(e, { dmg: e.dmg, hs: 10, bs: 6, kb: 1.2, stop: 1, word: '', sfx: 'bhit', chip: 1, noScale: true })) e.dead = true;
  },
  hmissile(e) {
    if (e.delay > 0) { e.delay--; return; }
    e.t++; e.life--;
    let sp = Math.hypot(e.vx, e.vy); sp += (e.sp - sp) * 0.08;
    let a = Math.atan2(e.vy, e.vx);
    if (e.home) {
      const d = game.f[e.tgt];
      if (d && d.hp > 0) { const hb = hurtbox(d); if (hb) { const ta = Math.atan2(hb[1] + hb[3] / 2 - e.y, hb[0] + hb[2] / 2 - e.x); let da = ta - a; while (da > Math.PI) da -= Math.PI * 2; while (da < -Math.PI) da += Math.PI * 2; a += clamp(da, -0.06, 0.06); } }
    }
    if (e.lost > 0) e.lost--;
    e.vx = Math.cos(a) * sp; e.vy = Math.sin(a) * sp; e.x += e.vx; e.y += e.vy;
    if (e.t % 2 === 0) game.parts.push({ k: 'dust', x: e.x - e.vx, y: e.y - e.vy, vx: rnd(-0.5, 0.5), vy: rnd(-1, 0), life: 18, max: 18, s: e.big ? rnd(0.8, 1.2) : rnd(0.5, 0.8) });
    const o = game.f[e.owner] || game.f[0];
    const fl = floorAtX(clamp(e.x, WALL_L, WALL_R));
    const md = Math.round((e.big ? (game.vbattle ? 75 : 60) : 15) * (e.dm || 1));
    if (e.life <= 0 || e.x < -60 || e.x > W + 60 || e.y < -200 || e.y >= fl - 4) { e.dead = true; boomAt(o, e.x, Math.min(e.y, fl - 4), e.big ? 150 : 60, md, e.big); return; }
    for (const d of foesOf(o)) {
      const hb = hurtbox(d);
      if (hb && e.x > hb[0] - 10 && e.x < hb[0] + hb[2] + 10 && e.y > hb[1] - 10 && e.y < hb[1] + hb[3] + 10) { e.dead = true; boomAt(o, e.x, e.y, e.big ? 150 : 60, md, e.big); return; }
    }
  },
  hcarpet(e) {
    const o = game.f[e.owner]; e.t++;
    if (!o || !o.ride || e.n >= 5) { e.dead = true; return; }
    if (e.t % 8 === 1) { e.n++; game.ents.push({ type: 'hbomb', owner: o.idx, x: o.x - o.ride.dir * 40, y: o.y - 20, vx: o.ride.v * 0.6, vy: 2, big: e.big, dm: e.dm }); sfx('whoosh'); }
  },
  hbomb(e) {
    e.vy += 0.7; e.x += e.vx; e.y += e.vy;
    const o = game.f[e.owner] || game.f[0], fl = floorAtX(clamp(e.x, WALL_L, WALL_R));
    let hit = e.y >= fl - 6;
    if (!hit) for (const d of foesOf(o)) { const hb = hurtbox(d); if (hb && e.x > hb[0] && e.x < hb[0] + hb[2] && e.y > hb[1] && e.y < hb[1] + hb[3]) { hit = true; break; } }
    if (hit) { e.dead = true; boomAt(o, e.x, Math.min(e.y, fl - 6), e.big ? 140 : 120, Math.round((e.big ? 48 : 40) * (e.dm || 1)), true); }
  },
  hflare(e) {
    const o = game.f[e.owner]; e.t++;
    if (!o || e.t > 70) { e.dead = true; return; }
    if (e.t % 3 === 0) for (let i = 0; i < 2; i++) game.parts.push({ k: 'spark', x: o.x + rnd(-60, 60), y: o.y - rnd(40, 120), vx: rnd(-7, 7), vy: rnd(-4, 2), life: 26, max: 26, c: Math.random() < 0.5 ? '#ffd23c' : '#ff8a2a', w: 6 });
    const own = o.minion ? o.team : o.idx;
    game.ents.forEach((p) => {
      if (p.dead || p.owner === own || p.owner === -1 || ENEMY_PROJ.indexOf(p.type) < 0) return;
      if (Math.abs(p.x - o.x) < 340 && Math.abs(p.y - (o.y - 140)) < 340) {
        if (p.type === 'hmissile' && p.home) { p.lost = 120; p.home = false; p.vy -= 6; }   // 유도 미사일은 빗나감
        else if (p.type !== 'hmissile' || !p.lost) { p.dead = true; burst(p.x, p.y, 8, '#ffd23c'); }
      }
    });
  },
  hhang(e) {
    const f = game.f[e.owner], d = game.f[e.di]; e.t++;
    const drop = (why) => { e.dead = true; if (d && d.state === 'seized') { d.poseOver = null; setState(d, 'jump'); d.vy = 2; } if (why) game.words.push(mkWord(why, d.x, d.y - 380, false)); };
    if (!f || !d || d.hp <= 0 || f.hp <= 0) { drop(); return; }
    if (!f.ride || (!e.top && !isFlying(f)) || e.t > 240) { drop('떨어졌다!'); return; }
    const fl = floorAtX(f.x);
    if (e.top) { d.x = clamp(f.x - f.ride.dir * 40 * f.sc, WALL_L, WALL_R); d.y = f.y - TOP_H[BK(f.ride.kind)] * (VEH[f.ride.kind].size || 1) * f.sc; }
    else {
      d.x = clamp(f.x + e.dx, WALL_L, WALL_R); d.y = Math.min(fl, f.y + 300 * (d.sc || 1));
      if (fl - f.y < 100) { drop('떨어졌다!'); return; }
    }
    const inp = d.inp || {};
    if (inp.pl || inp.ph || inp.ps) {
      e.n++; tone('square', 400 + e.n * 60, 400 + e.n * 60, 0.04, 0.05);
      if (e.n % 2 === 0) { const w = mkWord(e.n + ' / 8', d.x, d.y - 330, false); w.size = 70; w.max = 14; game.words.push(w); }
    }
    if (e.n >= 8 && f.ride && f.ride.vb) {
      // 탈것 대전: 조종사를 끌어내리고 그 탈것을 빼앗아 탐 (빼앗긴 쪽은 목숨은 그대로, 3초 뒤 재출격)
      e.dead = true;
      const R = f.ride, keep = { hp: R.hp, vb: true, nitro: R.nitro, fuel: R.fuel, ammo: R.ammo, dir: R.dir, t: Infinity };
      f.ride = null; setState(f, 'air'); f.vy = -9; f.vx = (f.x >= d.x ? 1 : -1) * 7;
      d.poseOver = null; d.x = f.x; d.y = e.top ? Math.min(d.y + TOP_H[BK(R.kind)] * (VEH[R.kind].size || 1) * f.sc, floorAtX(d.x)) : f.y; setState(d, grounded(d) ? 'idle' : 'jump'); d.vy = 0;
      d.facing = keep.dir; mount(d, R.kind, keep); d.vbPending = false;
      game.words.push(mkWord('빼앗았다!', d.x, d.y - 440, true)); sfx('clang'); game.shake = Math.max(game.shake, 14);
      return;
    }
    if (e.n >= 8) {
      // 조종사를 끌어내림: 헬기는 떨어지고, 조종사는 데미지
      e.dead = true;
      d.poseOver = null; setState(d, 'jump'); d.vy = -8;
      dismount(f, 'park'); setState(f, 'air'); f.vy = -6; f.vx = (f.x >= d.x ? 1 : -1) * 6;
      directHit(d, f, 40);
      game.words.push(mkWord('끌어내렸다!', f.x, f.y - 420, true)); sfx('clang'); game.shake = Math.max(game.shake, 14);
    }
  }
};
function directHit(att, d, n) {
  d.hp = Math.max(0, d.hp - n); d.flash = 8; burst(d.x, d.y - 180, 12, '#ffffff'); sfx('punch');
  if (d.hp <= 0 && game.mode === 'fight') koStart(att, d);
}
