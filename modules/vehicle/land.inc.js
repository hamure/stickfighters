// ---------------------------------------------------------------- 탈것 편집기 무기
const PM = (p) => 0.6 + 0.2 * ((p || 3) - 1);   // 위력 1~5 → 0.6~1.4배
function landWave(f) {
  const k = f.sc || 1; game.shake = Math.max(game.shake, 14); sfx('boom_s');
  game.parts.push({ k: 'ring', x: f.x, y: f.y - 10, life: 14, max: 14, c: '#ffd23c' });
  for (let i = 0; i < 14; i++) game.parts.push({ k: 'dust', x: f.x + rnd(-160, 160) * k, y: f.y - rnd(2, 20), vx: rnd(-8, 8), vy: rnd(-4, 0), life: 22, max: 22, s: rnd(1, 1.8) });
  game.words.push(mkWord('쿵!', f.x, f.y - 300 * k, false));
  foesOf(f).forEach((d) => { if (d.hp > 0 && grounded(d) && !isInvul(d) && Math.abs(d.x - f.x) < 300 * k) resolveHit(f, d, { dmg: 35, hs: 16, bs: 10, kb: 9, knock: true, launch: -10, stop: 6, word: '', sfx: 'boom_s', chip: 4, noScale: true }, f.x, d.x, d.y - 60); });
}
const CSP = {
  cvWeapon(f) {
    const w = f.move && f.move.cw, R = f.ride; if (!w || !R) return;
    const S = VEH[R.kind], k = f.sc || 1, own = f.minion ? f.team : f.idx, m = heliMuzzle(f), dm = PM(w.pow), fx = S.fx || {}, fly = !!S.fly;
    let n = w.n || 1;
    const needAmmo = () => { if (R.ammo > 0) return true; game.words.push(mkWord(S.plane || w.id === 'bomb' || w.id === 'carpet' ? '폭탄 없음' : '미사일 없음', f.x, f.y - 380 * k, false)); tone('square', 200, 150, 0.1, 0.05); return false; };
    switch (w.id) {
      case 'gun':
        for (let i = 0; i < n; i++) game.ents.push({ type: 'hbullet', owner: own, x: m.x, y: m.y, vx: R.dir * 26 + R.v, vy: fly ? (S.plane ? f.vy + 1 : 4) : 0, delay: i * 3, life: 50, dmg: Math.round(6 * dm) });
        sfx('bhit'); break;
      case 'missile': case 'homing': {
        if (!needAmmo()) return;
        n = Math.min(n, R.ammo); R.ammo -= n; const big = w.id === 'missile', o = foesOf(f)[0];
        const pk = R.vb && perkOf(R.kind) === 'missile' ? 1.25 : 1;
        for (let i = 0; i < n; i++) game.ents.push({ type: 'hmissile', owner: own, dm: dm * pk, tc: fx.trail, big, home: !big, tgt: o ? o.idx : -1, x: m.x - R.dir * 40 * k, y: m.y + 10 + (i % 2) * 14, vx: R.dir * (big ? 7 : 6) + R.v, vy: big ? 1.5 : -2 - i, sp: big ? 17 : 13, delay: i * (big ? 8 : 5), life: 130, t: 0, smoke: 0 });
        if (!big && o) game.words.push(mkWord('미사일 경보!', o.x, o.y - 400, false));
        sfx('whoosh'); tone('sawtooth', 300, 900, 0.25, 0.06); break;
      }
      case 'bomb':
        if (!needAmmo()) return;
        R.ammo--; game.ents.push({ type: 'hbomb', owner: own, x: f.x, y: f.y - 30, vx: R.v * 0.8, vy: Math.max(1, f.vy), big: true, dm }); sfx('whoosh'); break;
      case 'carpet':
        if (!needAmmo()) return;
        n = Math.min(n, R.ammo); R.ammo -= n;
        game.ents.push({ type: 'hcarpet', owner: f.idx, n: 5 - n, t: 0, big: !!S.plane, dm }); releaseHang(f); game.words.push(mkWord('융단 폭격!', f.x, f.y - 380 * k, false)); break;
      case 'flak':
        for (let i = 0; i < n; i++) game.ents.push({ type: 'vflak', owner: own, dm, x: f.x + R.dir * 40 * k, y: f.y - 200 * k, vx: R.dir * (7 + i * 3) + R.v * 0.5, vy: -19 + i * 2, t: 0, delay: i * 6 });
        sfx('boom_s'); tone('square', 700, 300, 0.12, 0.06); break;
      case 'flare': HSP.hFlare(f); break;
      case 'board':
        for (let i = 0; i < n; i++) game.ents.push({ type: 'vboard', owner: own, dm, delay: i * 7, x: f.x + R.dir * 80 * k, y: f.y - 230 * k, vx: 20 * R.dir + R.v * 0.3, vy: -3, rot: 0, life: 120, r: 50 * k });
        sfx('whoosh'); break;
      case 'mine':
        for (let i = 0; i < n; i++) { const x = clamp(f.x - R.dir * ((S.half + 40) * k + i * 80), WALL_L, WALL_R); game.ents.push({ type: 'cvmine', owner: own, dm, x, y: fly ? f.y : floorAtX(x), vy: 0, t: -i * 4, life: 900 }); }
        sfx('clang'); game.words.push(mkWord('지뢰!', f.x, f.y - 360 * k, false)); break;
      case 'shock':
        game.ents.push({ type: 'cvshock', owner: own, src: f, dm, t: 0, r: (S.half + 140) * k, x: f.x, y: f.y - 120 * k });
        sfx('zap'); break;
      case 'net':
        for (let i = 0; i < n; i++) game.ents.push({ type: 'cvnet', owner: own, dm, x: m.x, y: m.y, vx: R.dir * 22 + R.v * 0.5, vy: fly ? 5 : -1.5, delay: i * 8, life: 70, t: 0 });
        sfx('whoosh'); break;
    }
  }
};
function foesHit(o, test, P, sx) {
  let hit = null;
  foesOf(o).forEach((d) => { if (hit || d.hp <= 0 || isInvul(d)) return; const hb = hurtbox(d); if (hb && test(hb)) { const r = resolveHit(o, d, P, sx, hb[0] + hb[2] / 2, hb[1] + hb[3] * 0.5); if (r !== 'none') hit = { d, r }; } });
  return hit;
}
const CU = {
  cvmine(e) {
    e.t++; e.life--;
    const fl = floorAtX(clamp(e.x, WALL_L, WALL_R));
    if (e.y < fl) { e.vy += 0.8; e.y = Math.min(fl, e.y + e.vy); }
    if (e.life <= 0) { e.dead = true; burst(e.x, e.y - 10, 6, '#888888'); return; }
    if (e.t < 30) return;
    const o = game.f[e.owner] || game.f[0];
    for (const d of foesOf(o)) { const hb = hurtbox(d); if (hb && e.x + 40 > hb[0] && e.x - 40 < hb[0] + hb[2] && e.y > hb[1] && e.y - 60 < hb[1] + hb[3]) { e.dead = true; boomAt(o, e.x, e.y - 30, 120, Math.round(45 * e.dm), true); return; } }
  },
  cvshock(e) {
    e.t++; const f = e.src; if (f && !f.dead) { e.x = f.x; e.y = f.y - 120 * (f.sc || 1); }
    if (e.t > 26) { e.dead = true; return; }
    if (e.t === 6 || e.t === 16) {
      const o = game.f[e.owner] || game.f[0];
      foesOf(o).forEach((d) => {
        if (d.hp <= 0 || isInvul(d)) return; const hb = hurtbox(d); if (!hb) return;
        const nx = clamp(e.x, hb[0], hb[0] + hb[2]), ny = clamp(e.y, hb[1], hb[1] + hb[3]);
        if ((nx - e.x) * (nx - e.x) + (ny - e.y) * (ny - e.y) > e.r * e.r) return;
        const r = resolveHit(o, d, { dmg: Math.round(28 * e.dm), hs: 18, bs: 10, kb: 4, stop: 6, word: '지지직!', sfx: 'zap', chip: 4, noScale: true }, e.x, nx, ny);
        if (r === 'hit' && d.hp > 0 && e.t === 16) { setState(d, 'dizzy'); d.sf = 0; d.stun = 36; d.vx = 0; if (d.ride) d.ride.v *= 0.3; }
      });
    }
  },
  cvnet(e) {
    if (e.delay > 0) { e.delay--; return; }
    e.t++; e.life--; e.x += e.vx; e.vy += 0.18; e.y += e.vy;
    const fl = floorAtX(clamp(e.x, WALL_L, WALL_R));
    if (e.life <= 0 || e.x < -60 || e.x > W + 60 || e.y >= fl) { e.dead = true; return; }
    const o = game.f[e.owner] || game.f[0];
    const h = foesHit(o, (hb) => e.x + 30 > hb[0] && e.x - 30 < hb[0] + hb[2] && e.y + 30 > hb[1] && e.y - 30 < hb[1] + hb[3], { dmg: Math.round(20 * e.dm), hs: 20, bs: 10, kb: 0, stop: 4, word: '그물!', sfx: 'whoosh', chip: 2, noScale: true }, e.x);
    if (h) { e.dead = true; if (h.r === 'hit' && h.d.hp > 0) { setState(h.d, 'dizzy'); h.d.sf = 0; h.d.stun = 70; h.d.vx = 0; if (h.d.ride) h.d.ride.v = 0; } }
  }
};

