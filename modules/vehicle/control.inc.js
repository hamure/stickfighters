// ---------------------------------------------------------------- 매 프레임: 조작 (서 있기·걷기 대신)
export function rideControl(f, inp, tryAtk) {
  const R = f.ride, S = VEH[R.kind];
  f.facing = R.turn > 0 && R.turn < 90 ? -R.dir : R.dir;
  f.comboTaken = 0; f.juggle = 0; f.airInvul = false;
  if (S.fly) {
    // 헬기: ↓↓ = 땅에서는 내리기, 내구도 1칸이면 추락 공격 (↓ 한 번은 하강)
    if (inp.pdown) {
      if (game.frame - R.lastDown < 16) { R.lastDown = -99; if (lowHp(R)) { heliCrash(f); return; } if (grounded(f)) { dismount(f, 'park'); f.vx = 0; setState(f, 'idle'); return; } }
      else R.lastDown = game.frame;
    }
  }
  // 내구도 1칸: ↓ = 탈것을 폭탄처럼 날려 보냄
  else if (inp.pdown && lowHp(R)) { launchBomb(f); return; }
  if (!S.fly && inp.pdown && !game.vrace) { if (game.frame - R.lastDown < 16) { dismount(f, 'park'); f.vx = 0; setState(f, 'idle'); return; } R.lastDown = game.frame; }
  if (tryAtk()) return;
  const fwd = R.dir === 1 ? inp.right : inp.left, back = R.dir === 1 ? inp.left : inp.right, fwdP = R.dir === 1 ? inp.pright : inp.pleft, backP = R.dir === 1 ? inp.pleft : inp.pright;
  // 뒤뒤 = 반대 방향으로 돌기 (3초 동안 천천히 돌며 무방비)
  if (R.turn > 0) { R.v *= 0.96; setState(f, Math.abs(R.v) > 0.5 ? 'walk' : 'idle'); return; }
  if (backP) {
    if (game.frame - (R.lastBack || -99) < 16) { R.lastBack = -99; R.turn = 180; R.boost = 0; game.words.push(mkWord('방향 전환… 무방비!', f.x, f.y - 400 * f.sc, false)); sfx('whoosh'); return; }
    R.lastBack = game.frame;
  }
  if (fwdP) {
    if (game.frame - R.lastFwd < 16) {
      R.lastFwd = -99;
      if (R.vb && R.nitro < 35) { game.words.push(mkWord('니트로 부족', f.x, f.y - 380, false)); tone('square', 200, 150, 0.08, 0.04); }
      else { if (R.vb) R.nitro -= 35; R.boost = R.vb && perkOf(R.kind) === 'longboost' ? 150 : 90; sfx('dash'); game.words.push(mkWord(R.vb ? '니트로!' : '가속!', f.x, f.y - 400, false)); }
    } else R.lastFwd = game.frame;
  }
  if (R.slip > 0) { R.v *= 0.995; setState(f, Math.abs(R.v) > 0.5 ? 'walk' : 'idle'); return; }   // 기름: 조종 불가
  let s = R.v * R.dir;                     // 앞쪽 속도 (+ 앞, - 후진)
  const boost = R.boost > 0, max = S.max * (boost ? 2 : 1);
  if (fwd) s = Math.min(max, s + S.acc * (boost ? 2.2 : 1));
  else if (back) {
    if (s > 0.3) s = Math.max(0, s - S.brake);        // 감속
    else if (!(S.plane && !grounded(f))) s = Math.max(-S.max * 0.4, s - S.acc * 0.6); // 멈추면 후진 (비행기는 땅에서만)
  } else {
    s *= 0.988; if (Math.abs(s) < 0.06) s = 0;        // 관성으로 서서히
  }
  if (!boost && s > S.max) s = Math.max(S.max, s * 0.97);
  R.v = s * R.dir;
  if (!S.fly && inp.pup) { setState(f, 'jump'); f.vy = S.jump * Math.sqrt(f.sc || 1); f.y -= 1; sfx('jump'); return; }
  setState(f, Math.abs(s) > 0.5 ? 'walk' : 'idle');
}
// 매 프레임: 이동 · 박치기 · 시간 (updateFighter 의 상태 처리 뒤)
export function rideStep(f) {
  const R = f.ride; if (!R) return;
  const S = VEH[R.kind];
  if (!RIDE_ST[f.state]) { dismount(f, 'park'); return; }
  if (game.mode !== 'fight' && game.mode !== 'wave') { return; }
  R.t--;
  if (R.t <= 0) { game.words.push(mkWord(S.name + ' 끝', f.x, f.y - 380, false)); dismount(f, 'vanish'); return; }
  if (R.boost > 0) R.boost--;
  if (R.ramCd > 0) R.ramCd--;
  if (R.cd) for (const key in R.cd) if (R.cd[key] > 0) R.cd[key]--;
  if (R.turn > 0) { R.turn--; if (R.turn === 0) { R.dir = -R.dir; f.facing = R.dir; } }
  if (R.tilt > 0) R.tilt--;
  if (R.flip > 0) R.flip--;
  if (R.drift > 0) R.drift--;
  R.crank += R.v * 0.06;
  if (f.state === 'hit' || f.state === 'block' || f.state === 'dizzy') R.v = f.vx;
  else f.vx = R.v;
  if (S.fly) { heliStep(f, R, S); return; }
  // 공중에서 내려앉기 (자전거 내려찍기)
  const air = !grounded(f);
  if (R.wasAir && !air && R.slam) { R.slam = false; slamWave(f); }
  if (air) R.airT = (R.airT || 0) + 1;
  if (R.wasAir && !air && R.vb && perkOf(R.kind) === 'landing' && R.airT > 18) landWave(f);
  if (!air) R.airT = 0;
  if (R.wasAir && !air) { sfx('land'); for (let i = 0; i < 6; i++) game.parts.push({ k: 'dust', x: f.x + rnd(-60, 60), y: f.y - 8, vx: rnd(-4, 4), vy: rnd(-3, 0), life: 20, max: 20, s: rnd(0.8, 1.3) }); }
  R.wasAir = air;
  // 바퀴 먼지·속도선
  const sp = Math.abs(R.v);
  if (!air && sp > 6 && game.frame % 3 === 0) game.parts.push({ k: 'dust', x: f.x - R.dir * S.half * f.sc, y: f.y - rnd(4, 20), vx: -R.v * 0.3, vy: rnd(-2, 0), life: 18, max: 18, s: rnd(0.6, 1.1) });
  if (R.boost > 0 && game.frame % 2 === 0) game.parts.push({ k: 'flame', x: f.x - R.dir * S.half * f.sc, y: f.y - rnd(20, 60), vx: -R.dir * rnd(3, 6), vy: rnd(-1, 1), life: 14, max: 14, s: rnd(8, 14), c: Math.random() < 0.5 ? ((S.fx && S.fx.flame) || '#ff8a2a') : '#ffd23c' });
  // 탈것 대전: 맨몸 상대가 위에서 뛰어내려 내 탈것에 올라타면 매달리기 (스케이트보드는 너무 작아서 안 됨)
  if (R.vb && BK(R.kind) !== 'skate' && !game.ents.some((e) => e.type === 'hhang' && !e.dead)) {
    foesOf(f).forEach((d) => {
      if (d.ride || d.minion || d.mob || d.hp <= 0) return;
      if ((d.state === 'jump' || (d.state === 'attack' && d.move && d.move.air)) && d.vy > 0 && d.y < f.y - 60 * f.sc && d.y > f.y - (TOP_H[BK(R.kind)] * (S.size || 1) + 40) * f.sc && Math.abs(d.x - f.x) < S.half * 0.6 * f.sc) startHang(f, d, true);
    });
  }
  // 탈것끼리 충돌: 빠른 쪽이 느린 쪽을 떨어뜨리고, 느린 쪽의 속도만큼 흡수해서 느려짐
  if (R.ramCd <= 0 && f.state !== 'hit') {
    const mine = Math.abs(R.v), ha = hurtbox(f);
    foesOf(f).forEach((d) => {
      if (!f.ride || !d.ride || R.ramCd > 0 || isInvul(d)) return;
      const hb = hurtbox(d), theirs = Math.abs(d.ride.v);
      if (!ha || !hb || !rectHit(ha, hb) || mine < 3 || mine <= theirs + 1) return;
      if ((d.x - f.x) * R.v < 0 && Math.sign(d.ride.v) === Math.sign(R.v) && theirs > 0.5) return;   // 이미 지나쳐 멀어지는 중
      R.ramCd = 30;
      R.v = Math.sign(R.v) * Math.max(0, mine - theirs);
      knockOff(d, Math.sign(R.v || (d.x - f.x)), f);
      game.words.push(mkWord('충돌!', (f.x + d.x) / 2, Math.min(f.y, d.y) - 300 * f.sc, true));
      game.shake = Math.max(game.shake, 16); sfx('boom_s'); sfx('crunch'); burst((f.x + d.x) / 2, (f.y + d.y) / 2 - 80 * f.sc, 16, '#ffb41e');
    });
  }
  // 박치기
  if (sp >= 4 && R.ramCd <= 0 && f.state !== 'hit' && f.state !== 'block') {
    const k = f.sc || 1, box = R.v > 0 ? [f.x, f.y - 220 * k, (S.half + 40) * k, 220 * k] : [f.x - (S.half + 40) * k, f.y - 220 * k, (S.half + 40) * k, 220 * k];
    foesOf(f).forEach((d) => {
      if (R.ramCd > 0 || !f.ride) return;
      const hb = hurtbox(d); if (!hb || !rectHit(box, hb) || isInvul(d)) return;
      if ((d.x - f.x) * R.v <= 0) return;
      if (d.ride) return;   // 탈것끼리는 위의 충돌 규칙으로
      const big = sp >= 11;
      const p = { dmg: Math.round((10 + sp * S.ram) * (R.vb && perkOf(R.kind) === 'ram' ? 1.5 : 1)), ram: true, hs: 18, bs: 12, kb: 6 + sp * 0.6, stop: big ? 9 : 6, word: big ? '콰광!' : '쾅', sfx: big ? 'boom' : 'boom_s', chip: 6, big, noScale: true };
      if (big) { p.knock = true; p.launch = -12; }
      const r = resolveHit(f, d, p, f.x - R.dir * 50, (Math.max(box[0], hb[0]) + Math.min(box[0] + box[2], hb[0] + hb[2])) / 2, hb[1] + hb[3] * 0.5);
      if (r !== 'none') { R.ramCd = 30; if (f.ride) f.ride.v *= 0.45; }
    });
  }
}
// 화면 끝 → 반대편 (물리·벽 처리 뒤에 호출)
