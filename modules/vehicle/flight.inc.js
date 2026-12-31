// ---------------------------------------------------------------- 탈것 폭탄 (내구도 1칸일 때 ↓)
function launchBomb(f) {
  const R = f.ride, S = VEH[R.kind], k = f.sc || 1, sp = Math.max(Math.abs(R.v), S.max) * 1.35;
  const thrown = BK(R.kind) === 'skate' || BK(R.kind) === 'bike';    // 가벼운 건 던지고, 무거운 건 몰아서 돌진
  game.ents.push({ type: 'vbomb', owner: f.minion ? f.team : f.idx, src: f, kind: R.kind, dir: R.dir, x: f.x + R.dir * 40 * k, y: thrown ? f.y - 160 * k : floorAtX(f.x),
    vx: R.dir * sp, vy: thrown ? -12 : 0, thrown, rot: 0, t: 0, crank: R.crank, k });
  f.ride = null; if (R.vb) vbLost(f);
  setState(f, 'jump'); f.vy = -15; f.vx = -R.dir * 6; f.y -= 1;
  game.words.push(mkWord(thrown ? '던져라!' : '돌격!', f.x, f.y - 420 * k, true)); sfx('whoosh'); sfx('dash');
}
function bombBoom(e) {
  e.dead = true;
  const y = e.thrown ? e.y : e.y - 60;
  game.shake = Math.max(game.shake, 28); game.flash = 5; game.hitstop = Math.max(game.hitstop, 6);
  sfx('boom'); sfx('crunch'); burst(e.x, y, 36, '#ffb41e'); burst(e.x, y, 20, '#e8321e'); shatter(e.x, y, 14);
  game.parts.push({ k: 'ring', x: e.x, y, life: 14, max: 14, c: '#ff8a2a' });
  game.words.push(mkWord('콰광!', e.x, y - 160, true));
  const o = e.src || game.f[e.owner];
  foesOf(o).forEach((d) => {
    if (d.hp <= 0 || isInvul(d)) return;
    if (Math.abs(d.x - e.x) < 280 && Math.abs((d.y - 150) - y) < 300) resolveHit(o, d, { dmg: 110, hs: 24, bs: 16, kb: 14, knock: true, launch: -16, stop: 10, word: '', sfx: 'boom', big: true, chip: 20, noScale: true }, e.x, d.x, d.y - 150);
  });
}
// ---------------------------------------------------------------- 헬기
export function isFlying(f) { return !!(f.ride && VEH[f.ride.kind].fly); }
export function heliBox(f) { const b = VEH[f.ride.kind].box; return [f.x - b[0], f.y - b[1], b[0] * 2, b[1]]; }
// 매 프레임: 위/아래 조종 · 높이 제한 · 로터 바람 · 짓밟기 · 매달리기
function heliStep(f, R, S) {
  const inp0 = f.inp || {}, gr = grounded(f), noFuel = R.vb && R.fuel <= 0;
  const inp = noFuel ? Object.assign({}, inp0, { up: false }) : inp0;
  let vy = f.vy;
  if (S.plane) {
    // 비행기: 제자리 이륙 불가 · 속도가 붙어야 조금씩 떠오름 · 느려지면 실속해서 떨어짐
    const sp = Math.abs(R.v), lift = sp >= 7;
    if (inp.up && lift) vy = Math.max(-5.5, vy - 0.32);
    else if (inp.down && !gr) vy = Math.min(10, vy + 0.6);
    else if (!gr) vy += ((lift ? 1.0 : 7) - vy) * (lift ? 0.05 : 0.06);
    if (!gr && !lift && game.frame % 20 === 0) game.words.push(mkWord('실속!', f.x, f.y - 360, false));
  } else
  if (inp.up) vy = Math.max(-9, vy - 0.7);
  else if (inp.down) vy = Math.min(11, vy + 0.9);
  else vy += (1.2 - vy) * 0.08;                // 손 떼면 천천히 내려옴
  if (f.y <= 430 && vy < 0) { vy = 0; f.y = 430; }
  if (gr && vy > 0) vy = 0;
  if (gr && vy < 0) f.y -= 1;
  f.vy = vy;
  const fl = floorAtX(f.x), alt = fl - f.y;
  if (!S.plane && game.frame % 3 === 0 && alt < 500) game.parts.push({ k: 'dust', x: f.x + rnd(-160, 160), y: fl - rnd(2, 16), vx: rnd(-6, 6), vy: rnd(-2, 0), life: 18, max: 18, s: rnd(0.8, 1.4) });
  foesOf(f).forEach((d) => {
    // 로터 바람: 바로 아래 있으면 밀려남
    if (!S.plane && alt < 480 && grounded(d) && Math.abs(d.x - f.x) < 170 && (d.state === 'idle' || d.state === 'walk')) d.x += (d.x >= f.x ? 1 : -1) * 2.2;
    // 짓밟기: 빠르게 내려앉으며 덮침
    if (!S.plane && vy > 6 && R.ramCd <= 0) {
      const hb = hurtbox(d);
      if (hb && rectHit([f.x - S.box[0] * 0.6 * f.sc, f.y - 30, S.box[0] * 1.2 * f.sc, 40], hb) && !isInvul(d)) {
        R.ramCd = 40;
        resolveHit(f, d, { dmg: 40, hs: 20, bs: 12, kb: 8, knock: true, launch: -10, stop: 7, word: '쿵!', sfx: 'boom_s', big: true, chip: 6, noScale: true }, f.x, d.x, hb[1] + 40);
      }
    }
    // 매달리기: 점프한 상대가 다리(스키드)를 잡음
    if (!d.minion && !d.mob && alt > 120 && (d.state === 'jump' || (d.state === 'attack' && d.move && d.move.air)) && !game.ents.some((e) => e.type === 'hhang' && !e.dead)) {
      const top = d.y - 300 * (d.sc || 1);   // 몸이 스키드 높이를 지나가면 잡음
      if (top < f.y + 10 && d.y > f.y && Math.abs(d.x - f.x) < S.box[0] * 0.7 * f.sc) startHang(f, d);
    }
  });
}
// 탈것에서 떨어뜨리기: 탈것은 그 자리에 남고(다시 탈 수 있음), 사람은 날아감 · 하늘이면 낙하산
function knockOff(d, dir, att) {
  const fly = isFlying(d), kind = d.ride.kind;
  dismount(d, 'park');
  const park = game.ents[game.ents.length - 1]; if (park && park.type === 'vpark' && park.kind === kind) park.ownerIdx = d.idx;
  d.lastAtt = att; d.move = null; d.mkey = null;
  setState(d, 'air'); d.vy = -12; d.vx = dir * 9; d.y -= 1;
  if (fly) d.chute = 200;
  game.words.push(mkWord('떨어졌다!', d.x, d.y - 380 * d.sc, false));
}
export function removeOwnPark(f) { game.ents.forEach((e) => { if (e.type === 'vpark' && !e.dead && e.ownerIdx === f.idx) { e.dead = true; burst(e.x, e.y - 30, 8, '#cccccc'); } }); }
function startHang(f, d, top) {
  d.move = null; d.mkey = null; setState(d, 'seized'); d.vx = d.vy = 0; d.poseOver = top ? 'CROUCH' : 'SKY';
  game.ents.push({ type: 'hhang', owner: f.idx, di: d.idx, n: 0, t: 0, top: !!top, dx: top ? -f.ride.dir * 40 : clamp(d.x - f.x, -90, 90) });
  game.words.push(mkWord('매달렸다! 연타!', d.x, d.y - 380, true)); sfx('clang');
}
function heliBreak(f, R) {
  const y = f.y - 140;
  game.words.push(mkWord(VEH[R.kind].name + ' 격추!', f.x, y - 200, true));
  game.shake = Math.max(game.shake, 26); game.flash = 4; sfx('boom'); sfx('crunch');
  burst(f.x, y, 34, '#ffb41e'); burst(f.x, y, 18, '#e8321e'); shatter(f.x, y, 16);
  allFighters().forEach((d) => { if (d !== f && d.hp > 0 && !isInvul(d) && Math.abs(d.x - f.x) < 260 && Math.abs((d.y - 150) - y) < 260) resolveHit(f, d, { dmg: 50, hs: 20, bs: 14, kb: 12, knock: true, launch: -12, stop: 8, word: '펑!', sfx: 'boom', big: true, chip: 10, noScale: true }, f.x, d.x, d.y - 150); });
  f.chute = 200;
}
// 내구도 1칸 ↓↓: 헬기를 버리고 낙하산 탈출, 헬기는 비스듬히 추락해 큰 폭발
function heliCrash(f) {
  const R = f.ride, k = f.sc || 1;
  game.ents.push({ type: 'vbomb', owner: f.minion ? f.team : f.idx, kind: R.kind, dir: R.dir, x: f.x, y: f.y - 60, vx: R.dir * 9, vy: 2, thrown: true, heli: true, rot: 0, t: 0, crank: 0, k });
  f.ride = null; if (R.vb) vbLost(f); setState(f, 'jump'); f.vy = -6; f.vx = -R.dir * 3; f.chute = 220;
  game.words.push(mkWord('탈출!', f.x, f.y - 420 * k, true)); sfx('whoosh');
}
