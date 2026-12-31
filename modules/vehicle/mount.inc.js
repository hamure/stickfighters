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

