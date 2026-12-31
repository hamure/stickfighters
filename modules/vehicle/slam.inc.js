// ---------------------------------------------------------------- 기술 효과
function slamWave(f) {
  game.shake = Math.max(game.shake, 18); sfx('boom');
  for (let i = 0; i < 14; i++) game.parts.push({ k: 'dust', x: f.x + rnd(-200, 200), y: f.y - rnd(4, 30), vx: rnd(-9, 9), vy: rnd(-5, 0), life: 24, max: 24, s: rnd(1, 1.8) });
  game.parts.push({ k: 'ring', x: f.x, y: f.y - 20, life: 12, max: 12, c: '#e8321e' });
  foesOf(f).forEach((d) => {
    if (Math.abs(d.x - f.x) < 240 * f.sc && grounded(d)) resolveHit(f, d, { dmg: 70, hs: 20, bs: 12, kb: 9, knock: true, launch: -14, stop: 8, word: '쿵!', sfx: 'boom', big: true, chip: 8, low: true }, f.x, d.x, d.y - 60);
  });
}
const SP = {
  vDrift(f) { if (!f.ride) return; if (f.ride.vb) f.ride.nitro = Math.min(100, f.ride.nitro + 20); f.ride.drift = 26; f.ride.v *= 0.3; sfx('whoosh'); tone('sawtooth', 900, 300, 0.3, 0.05); },
  vBoost(f) { if (!f.ride) return; const R = f.ride; R.boost = 110; R.v = R.dir * VEH[R.kind].max * 2; sfx('dash'); sfx('boom_s'); game.words.push(mkWord('부스터!', f.x, f.y - 400, false)); },
  vWheelie(f) { if (!f.ride) return; if (f.ride.vb) f.ride.nitro = Math.min(100, f.ride.nitro + 15); f.ride.tilt = 26; sfx('whoosh'); },
  vSlam(f) { if (!f.ride) return; f.ride.slam = true; setState(f, 'attack'); f.vy = -27; f.y -= 1; sfx('jump'); },
  vFlip(f) { if (!f.ride) return; if (f.ride.vb) f.ride.nitro = Math.min(100, f.ride.nitro + 25); f.ride.flip = 22; if (grounded(f)) { f.vy = -15; f.y -= 1; } sfx('whoosh'); },
  vWheelieBoost(f) { if (!f.ride) return; const R = f.ride; R.tilt = 30; R.boost = 40; R.v = R.dir * VEH[R.kind].max * 1.6; sfx('dash'); },
  vThrow(f) {
    if (!f.ride) return;
    const k = f.sc;
    game.ents.push({ type: 'vboard', owner: f.minion ? f.team : f.idx, x: f.x + f.facing * 80 * k, y: f.y - 230 * k, vx: 20 * f.facing, vy: -3, rot: 0, life: 120, r: 50 * k });
    if (!f.ride.vb) f.ride = null;   // 탈것 대전에서는 예비 보드를 던지고 계속 탐
    sfx('whoosh');
  },
  vSmoke(f) {
    if (!f.ride) return;
    const R = f.ride;
    game.ents.push({ type: 'vsmoke', c: (VEH[R.kind].fx || {}).smoke, owner: f.minion ? f.team : f.idx, src: f, x: f.x - R.dir * 170 * f.sc, y: f.y - 120, r: 170 * f.sc, t: 0, max: 180 });
    sfx('whoosh'); tone('sawtooth', 120, 80, 0.4, 0.06);
  }
};
const P_BOARD = { dmg: 70, hs: 20, bs: 12, kb: 10, stop: 7, word: '퍽!', sfx: 'clang', chip: 8, big: true };
const U = {
  vpark(e) {
    e.t--; if (e.delay > 0) e.delay--;
    if (Math.abs(e.v) > 0.1) { e.x = clamp(e.x + e.v, WALL_L, WALL_R); e.v *= 0.94; }
    const fl = floorAtX(e.x);
    if (e.y < fl) { e.vy = (e.vy || 0) + 0.9; e.y = Math.min(fl, e.y + e.vy); if (e.y >= fl) { sfx('thud'); game.shake = Math.max(game.shake, 10); } } else e.y = fl;
    if (e.t <= 0) { e.dead = true; burst(e.x, e.y - 40, 10, '#cccccc'); return; }
    if (e.delay > 0) return;
    for (let i = 0; i < game.f.length; i++) {
      const f = game.f[i];
      if (f.ride || f.hp <= 0 || f.dummy || !grounded(f) || (f.state !== 'idle' && f.state !== 'walk')) continue;
      if (e.y < floorAtX(e.x) - 2) break;
      if (Math.abs(f.x - e.x) < 60) { f.facing = e.dir; mount(f, e.kind, { hp: e.hp, t: e.t, dir: e.dir, ammo: e.ammo, vb: e.vb, nitro: e.nitro, fuel: e.fuel }); e.dead = true; return; }
    }
  },
  vboard(e) {
    if (e.delay > 0) { e.delay--; return; }
    if (netStuck(e, e.r)) return;
    e.x += e.vx; e.vy += 0.25; e.y += e.vy; e.rot += 0.5 * Math.sign(e.vx); e.life--;
    if (e.life <= 0 || e.x < -100 || e.x > W + 100 || e.y > floorAtX(e.x)) { e.dead = true; burst(e.x, Math.min(e.y, floorAtX(e.x)) - 10, 8, '#e8321e'); return; }
    if (projBlockedByShield(e, e.r * 0.5) || projClash(e, e.r * 0.5)) { e.dead = true; return; }
    const o = game.f[e.owner];
    for (const d of foesOf(o || game.f[0])) {
      const hb = hurtbox(d);
      if (hb && e.x + e.r * 0.6 > hb[0] && e.x - e.r * 0.6 < hb[0] + hb[2] && e.y + 20 > hb[1] && e.y - 20 < hb[1] + hb[3]) {
        if (resolveHit(o || game.f[0], d, e.dm ? Object.assign({}, P_BOARD, { dmg: Math.round(70 * e.dm) }) : P_BOARD, e.x, e.x, e.y) !== 'none') { e.dead = true; shatter(e.x, e.y, 8); return; }
      }
    }
  },
  vbomb(e) {
    e.t++; e.crank += e.vx * 0.06;
    e.x += e.vx;
    if (e.thrown) { e.vy += e.heli ? 0.35 : 0.6; e.y += e.vy; e.rot += (e.heli ? 0.04 : 0.25) * e.dir; if (e.heli && e.t % 2 === 0) game.parts.push({ k: 'dust', x: e.x, y: e.y - 60, vx: rnd(-1, 1), vy: rnd(-2, -0.5), life: 26, max: 26, s: rnd(1, 1.8) }); }
    else { e.y = floorAtX(clamp(e.x, WALL_L, WALL_R)); if (e.t % 2 === 0) game.parts.push({ k: 'flame', x: e.x - e.dir * 120, y: e.y - rnd(30, 90), vx: -e.dir * 3, vy: rnd(-2, 0), life: 14, max: 14, s: rnd(8, 14), c: Math.random() < 0.5 ? '#ff8a2a' : '#ffd23c' }); }
    if (e.t % 8 === 0) tone('square', 900, 900, 0.04, 0.05);
    const o = e.src || game.f[e.owner];
    if (e.x < WALL_L - 20 || e.x > WALL_R + 20 || e.t > 110 || (e.thrown && e.y >= floorAtX(clamp(e.x, WALL_L, WALL_R)))) { bombBoom(e); return; }
    for (const d of foesOf(o)) {
      const hb = hurtbox(d); if (!hb || isInvul(d)) continue;
      const cy = e.thrown ? e.y : e.y - 70;
      if (e.x + 60 > hb[0] && e.x - 60 < hb[0] + hb[2] && cy + 60 > hb[1] && cy - 60 < hb[1] + hb[3]) { bombBoom(e); return; }
    }
  },
  vsmoke(e) {
    e.t++;
    if (e.t >= e.max) { e.dead = true; return; }
    if (e.t % 4 === 0) game.parts.push({ k: 'dust', x: e.x + rnd(-e.r, e.r) * 0.7, y: e.y + rnd(-60, 60), vx: rnd(-1, 1), vy: rnd(-1.5, -0.3), life: 30, max: 30, s: rnd(1.6, 2.6) });
    const o = e.src && !e.src.dead ? e.src : game.f[e.owner];
    foesOf(o).forEach((d) => {
      if (Math.abs(d.x - e.x) < e.r && Math.abs((d.y - 150) - e.y) < e.r) { d.poisonT = Math.max(d.poisonT || 0, Math.min(POISON_T, 50)); }
    });
  }
};


