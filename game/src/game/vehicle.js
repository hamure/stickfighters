// 탈것 아이템: 스케이트보드 · 자전거 · 자동차 · 오토바이 (이 순서로 빠름)
//  · 관성: 앞 = 가속, 앞앞 = 잠깐 2배 가속, 뒤 = 감속 → 멈추면 후진, 손 떼면 서서히 멈춤, 위 = 점프
//  · 화면 끝에 닿으면 반대편으로 나와서 계속 달림
//  · 약 = 원래 약공격, 강/특수 = 탈것 기술, ↓↓ = 내리기, 필살 = 내려서 사용
//  · 달리면서 부딪히면 속도만큼 데미지 · 탄 채로 맞으면 막기 대신 데미지 절반, 탈것 내구도 감소
//  · 띄우기/넘어뜨리기에 맞으면 떨어짐 (탈것은 잠깐 남아 다시 탈 수 있음) · 20초 뒤 사라짐
import { sfx, tone } from '../core/audio.js';
import { W, WALL_L, WALL_R } from '../core/const.js';
import { clamp, rectHit, rnd } from '../core/util.js';
import { M, POISON_T } from '../data/characters.js';
import { resolveHit } from './combat.js';
import { floorAtX, grounded, hurtbox, isInvul, setState } from './fighter.js';
import { burst, mkWord, shatter } from './fx.js';
import { SPAWN } from './spawn.js';
import { UPD, netStuck, projBlockedByShield, projClash } from './entities.js';
import { game } from './state.js';
import { koStart } from './world.js';
import { VB_HP, lowHp, vbAmmo, vbLost, vbRideHit } from './vbattle.js';
import { VKINDS, VEH, VMOVES, VAA, TOP_H, BK, perkOf } from '../data/vehicles.js';
export { VKINDS, VEH, VMOVES, VAA };

const RIDE_TIME = 20 * 60;
const RIDE_ST = { idle: 1, walk: 1, crouch: 1, jump: 1, attack: 1, hit: 1, block: 1, dizzy: 1, counter: 1, dash: 1 };
export function moveOf(f, key) { return (f.ride && (key === 'vaa' ? VAA : VMOVES[f.ride.kind][key])) || f.def.moves[key]; }
// 타고 있을 때의 버튼 → 기술
export function rideReq(f, inp, air) {
  if (!f.ride) return null;
  if (f.ride.turn > 0) return 'none';   // 방향 전환 중: 무방비
  const k0 = rideKey(f, inp, air);
  if (k0 && k0 !== 'none' && VCD_KEYS[k0]) {
    const R = f.ride; R.cd = R.cd || {};
    if (R.cd[k0] > 0) return 'none';
    const cm = moveOf(f, k0); R.cd[k0] = (cm && cm.cdF) || 180;   // 발사 후 3초(편집한 무기는 정한 시간) 동안 같은 기술은 안 나감
  }
  return k0;
}
const VCD_KEYS = { vl: 1, vh: 1, vs: 1, vaa: 1 };
function rideKey(f, inp, air) {
  if (inp.psp || (inp.ph && inp.s) || (inp.ps && inp.h)) { if (game.vbattle || game.vrace) return 'none'; if (f.gauge >= 1000 && grounded(f)) return 'sp'; }
  if (inp.ps) releaseHang(f);
  if (VEH[f.ride.kind].fly) { if (inp.pl) return 'vl'; if (inp.ph) return 'vh'; if (inp.ps) return 'vs'; return 'none'; }
  if (game.vbattle && inp.ph && inp.up) return 'vaa';   // 탈것 대전: 위+강 = 대공 사격
  if (inp.ph) return (!air || VMOVES[f.ride.kind].vh.air) ? 'vh' : null;
  if (inp.ps) return (!air || VMOVES[f.ride.kind].vs.air) ? 'vs' : null;
  if (inp.pl) return air ? 'jl' : 'l';
  return 'none';
}

// ---------------------------------------------------------------- 타기 / 내리기
export function mount(f, kind, keep) {
  if (f.ride) dismount(f, 'vanish');
  const S = VEH[kind];
  f.ride = { kind, ammo: keep && keep.ammo != null ? keep.ammo : (S.ammo || 0), dir: f.facing, v: 0, hp: keep ? keep.hp : S.hp, max: S.hp, t: keep ? keep.t : RIDE_TIME, boost: 0, ramCd: 0, crank: 0, tilt: 0, flip: 0, drift: 0, lastFwd: -99, lastDown: -99, wasAir: false };
  if (keep) f.ride.dir = keep.dir;
  if (game.vrace) f.ride.t = Infinity;
  if (game.vbattle && !f.minion && !f.mob) {
    const R = f.ride; R.vb = true; R.t = Infinity; R.max = VB_HP[kind];
    R.hp = keep && keep.vb ? keep.hp : R.max; R.nitro = keep && keep.nitro != null ? keep.nitro : 50; R.fuel = keep && keep.fuel != null ? keep.fuel : 100;
    if (!keep || keep.ammo == null) R.ammo = vbAmmo(kind);
  }
  f.move = null; f.mkey = null; f.poseOver = null;
  if (S.fly) { setState(f, 'idle'); f.vx = 0; if (f.vy > 0) f.vy = 0; }   // 하늘 탈것은 공중에서도 바로 조종
  else if (grounded(f)) { setState(f, 'idle'); f.vx = 0; } else if (f.state === 'attack') setState(f, 'jump');
  game.words.push(mkWord(S.name + '!', f.x, f.y - 430 * f.sc, true)); sfx('select'); tone('square', 300, 700, 0.12, 0.06);
  burst(f.x, f.y - 60, 12, '#4ac8c8');
}
// how: 'park' = 그 자리에 남김 · 'break' = 부서짐 · 'vanish' = 사라짐
export function dismount(f, how) {
  const R = f.ride; if (!R) return;
  if (game.vrace && how === 'park') { how = 'vanish'; burst(f.x, f.y - 60, 14, '#ffffff'); }   // 레이스: 떨어진 탈것은 남기지 않음 (잠시 뒤 새로 태움)
  f.ride = null;
  const fl = floorAtX(f.x);
  if (how === 'park') {
    game.ents.push({ type: 'vpark', owner: -1, kind: R.kind, x: f.x, y: VEH[R.kind].fly ? f.y : fl, vy: 0, dir: R.dir, hp: R.hp, t: R.t, ammo: R.ammo, vb: R.vb, nitro: R.nitro, fuel: R.fuel, delay: 45, v: R.v * 0.6 });
  } else if (how === 'break') {
    if (R.vb) vbLost(f, f.lastAtt);
    if (VEH[R.kind].fly) { heliBreak(f, R); return; }
    game.words.push(mkWord(VEH[R.kind].name + ' 박살!', f.x, f.y - 380, false));
    shatter(f.x, fl - 60, 14); burst(f.x, fl - 60, 18, '#e8321e'); sfx('crunch');
    if (BK(R.kind) === 'car' || BK(R.kind) === 'moto') {
      // 자동차·오토바이는 펑! 주변(타던 사람 빼고)에 데미지
      game.shake = Math.max(game.shake, 20); game.flash = 3; sfx('boom'); burst(f.x, fl - 80, 30, '#ffb41e');
      allFighters().forEach((d) => {
        if (d === f || d.hp <= 0 || isInvul(d)) return;
        if (Math.abs(d.x - f.x) < 260 && Math.abs(d.y - fl) < 300) resolveHit(f, d, { dmg: 45, hs: 20, bs: 14, kb: 12, knock: true, launch: -12, stop: 8, word: '펑!', sfx: 'boom', big: true, chip: 10, noScale: true }, f.x, d.x, d.y - 150);
      });
    }
  } else {
    burst(f.x, fl - 40, 10, '#cccccc'); sfx('whoosh');
  }
}
function allFighters() {
  const list = game.f.slice();
  (game.minions || []).forEach((m) => { if (!m.minionDead) list.push(m); });
  if (game.wave) (game.mobs || []).forEach((m) => { if (!m.mobDead) list.push(m); });
  return list;
}
function foesOf(f) {
  if (game.wave) return f.mob ? game.f.filter((p) => p.hp > 0) : (game.mobs || []).filter((m) => !m.mobDead);
  const team = f.minion ? f.team : f.idx;
  return allFighters().filter((d) => d !== f && (d.minion ? d.team !== team : d.idx !== team));
}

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

// ---------------------------------------------------------------- 아이템
export function randomVehicle() { return VKINDS[Math.floor(Math.random() * VKINDS.length)]; }
export function installVehicles() { Object.assign(SPAWN, SP, HSP, CSP); Object.assign(UPD, U, HU, CU); }
