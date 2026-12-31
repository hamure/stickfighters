export function rideWrap(f) {
  const R = f.ride; if (!R) return;
  let moved = false;
  if (f.x <= WALL_L + 1 && R.v < -0.5) { f.x = WALL_R - 2; moved = true; }
  else if (f.x >= WALL_R - 1 && R.v > 0.5) { f.x = WALL_L + 2; moved = true; }
  if (moved) { f.ghosts = []; f.trail = []; burst(f.x, f.y - 100, 8, '#4ac8c8'); }
}
// 탄 채로 맞음: 막기·패리 없이 데미지 절반, 탈것 내구도 감소, 띄우기·넘어뜨리기면 떨어짐
export function rideHit(def, p, att) {
  const R = def.ride, fly = VEH[R.kind].fly;
  let loss = p.big ? 2 : 1, mul = 0.5;
  // 대공: 아래에서 솟구치는 공격은 헬기에 2배
  if (fly && att && att !== def && att.y > def.y + 60 && (p.launch || (att.move && (att.move.rise || att.move.antiAir)))) {
    loss *= 2; mul = 1; game.words.push(mkWord('대공!', def.x, def.y - 360, true));
  }
  if (R.turn > 0) loss += 1;
  if (R.vb) {
    def.lastAtt = att;
    const anti = mul === 1;
    vbRideHit(def, R.turn > 0 ? Object.assign({}, p, { dmg: p.dmg * 1.5 }) : p, att, anti);
    const out = Object.assign({}, p, { dmg: 0, chip: 0 });
    delete out.launch; delete out.knock; delete out.wallBlast;
    if (R.hp <= 0) dismount(def, 'break');
    return out;
  }
  R.hp -= loss;
  const out = Object.assign({}, p, { dmg: p.dmg * mul, chip: 0 });
  if (fly) { delete out.launch; delete out.knock; delete out.wallBlast; if (R.hp <= 0) dismount(def, 'break'); return out; }
  if (R.hp <= 0) dismount(def, 'break');
  else if (p.launch || p.knock || p.wallBlast) { game.words.push(mkWord('떨어졌다!', def.x, def.y - 380, false)); dismount(def, 'park'); }
  return out;
}
const S0 = (R) => VEH[R.kind];
export function rideView(f) {
  const R = f.ride; if (!R) return null;
  return { turnQ: R.turn > 0 ? 1 - R.turn / 180 : 0, cd: R.cd ? { vl: R.cd.vl || 0, vh: R.cd.vh || 0, vs: R.cd.vs || 0 } : null, vb: !!R.vb, nitro: R.nitro, fuel: R.fuel, low: lowHp(R), shield: R.shieldT > 0, slip: R.slip > 0, ammo: R.ammo, pitch: S0(R).plane ? clamp((f.vy || 0) * 0.035, -0.3, 0.3) : S0(R).fly ? clamp(R.v / S0(R).max, -1, 1) * 0.12 : 0, kind: R.kind, dir: R.dir, v: R.v, hp: R.hp, max: R.max, t: R.t, crank: R.crank, tilt: R.tilt, flip: R.flip, drift: R.drift, boost: R.boost, air: !grounded(f) };
}
// 탄 자세: 다리를 탈것에 맞게 (위 몸은 원래 동작 그대로)
export function rideAdjust(f, pose) {
  const R = f.ride; if (!R || !RIDE_ST[f.state]) return pose;
  const S = VEH[R.kind], m = R.dir * f.facing, p = pose.p.slice();
  let L;
  const bk = BK(R.kind);
  if (bk === 'skate') L = [32, 60, 44, 118, -26, 62, -42, 118];
  else if (bk === 'car' || S.fly) L = [55, 0, 100, 30, 50, 4, 96, 34];
  else if (bk === 'moto') L = [56, 30, 28, 92, 50, 36, 24, 94];
  else {
    const a = R.crank, cx = 14, cy = 80, fa = [cx + Math.cos(a) * 24, cy + Math.sin(a) * 24], fb = [cx - Math.cos(a) * 24, cy - Math.sin(a) * 24];
    L = [fa[0] / 2 + 30, fa[1] / 2 - 14, fa[0], fa[1], fb[0] / 2 + 30, fb[1] / 2 - 14, fb[0], fb[1]];
  }
  for (let i = 0; i < 8; i += 2) { p[12 + i] = L[i] * m; p[13 + i] = L[i + 1]; }
  let hy = S.hip;
  if (bk === 'skate' && R.flip > 0) hy += 30;
  return { hy, p };
}

