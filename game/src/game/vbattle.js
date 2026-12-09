// 탈것 대전 (데스매치): 탈것이 곧 목숨
//  · 고른 탈것을 타고 시작, 탈것은 3대 (내구도는 데미지 점수) · 탄 사람은 데미지를 받지 않음
//  · 탈것이 부서지면 3초 동안 맨몸 → 같은 탈것으로 재출격 · 3대를 다 잃으면 패배 (맨몸으로 KO 돼도 패배)
//  · 니트로 게이지 (트릭·드리프트로 충전, 앞앞 부스터에 사용) · 하늘 탈것은 연료 (착륙하면 충전)
//  · 정비 상자 (수리·니트로·탄약·방패) · 경기장 장치 (점프대·부스터 패드·기름 웅덩이) · 탈것 빼앗기
import { sfx, tone } from '../core/audio.js';
import { burst, mkWord } from './fx.js';
import { grounded, setState } from './fighter.js';
import { game } from './state.js';
import { VEH, mount, removeOwnPark } from './vehicle.js';
import { VB_HP, VB_INFO, BK, perkOf } from '../data/vehicles.js';
export { VB_HP, VB_INFO };
import { koStart } from './world.js';

export const VB_LIVES = 3;
export const VB_CRATES = ['repair', 'nitro', 'ammo', 'shield'];
export const CRATE_NAME = { repair: '수리 상자', nitro: '니트로 상자', ammo: '탄약 상자', shield: '방패 상자' };
const RESPAWN = 180;

// ---------------------------------------------------------------- 라운드 시작
export function vbRoundStart() {
  game.f.forEach((f) => { f.vlives = VB_LIVES; f.vbPending = true; f.vbWait = 1; f.baseSc = f.sc = 0.3 * ((f.def && f.def.hgt) || 1); });   // 탈것 대전: 탈것·캐릭터 30% 크기
  game.vbDev = [
    { k: 'ramp', x: 520 }, { k: 'ramp', x: 1400 }, { k: 'boost', x: 960 },
    { k: 'oil', x: 250 }, { k: 'oil', x: 1670 }
  ];
}
export function vbPick(i) { return (game.vpick && game.vpick[i]) || 'car'; }
export function lowHp(R) { return R.vb ? R.hp <= R.max * 0.2 : R.hp === 1; }

// ---------------------------------------------------------------- 매 프레임 (싸움 중)
export function vbStep(f) {
  if (!game.vbattle || game.mode !== 'fight' || f.minion || f.mob) return;
  if (f.vlives == null) { f.vlives = VB_LIVES; f.vbPending = true; f.vbWait = 1; }
  const R = f.ride;
  if (!R) {
    // 맨몸: 재출격 대기
    if (f.hp <= 0 || f.vlives <= 0) return;
    if (!f.vbPending) { f.vbPending = true; f.vbWait = RESPAWN; }
    if (f.vbWait > 0) f.vbWait--;
    const ok = f.state === 'idle' || f.state === 'walk' || f.state === 'crouch' || f.state === 'jump';
    if (f.vbWait <= 0 && ok) {
      f.vbPending = false;
      removeOwnPark(f);
      mount(f, vbPick(f.idx));
      burst(f.x, f.y - 120, 22, '#ffd23c'); game.words.push(mkWord('출격!', f.x, f.y - 440, true));
    }
    return;
  }
  f.vbPending = false;
  const S = VEH[R.kind];
  if (R.shieldT > 0) R.shieldT--;
  if (perkOf(R.kind) === 'repair' && game.frame % 120 === 0 && R.hp < R.max) { R.hp = Math.min(R.max, R.hp + R.max * 0.02); if (game.frame % 360 === 0) burst(f.x, f.y - 100, 6, '#6ad0c8'); }
  if (R.slip > 0) R.slip--;
  if (f.devCd > 0) f.devCd--;
  // 니트로: 조금씩 저절로 + 땅 탈것은 공중에 떠 있는 동안(트릭) 충전
  R.nitro = Math.min(100, (R.nitro || 0) + 0.05);
  if (!S.fly && !grounded(f)) R.nitro = Math.min(100, R.nitro + (perkOf(R.kind) === 'trick' ? 0.9 : 0.45));
  // 연료: 하늘 탈것은 떠 있으면 줄고, 땅에서 충전
  if (S.fly) {
    if (!grounded(f)) R.fuel = Math.max(0, (R.fuel == null ? 100 : R.fuel) - (S.plane ? 0.08 : 0.11) * (perkOf(R.kind) === 'fuel' ? 2 / 3 : 1) / (S.fuelMul || 1));
    else R.fuel = Math.min(100, (R.fuel || 0) + 0.7);
    if (R.fuel <= 0 && game.frame % 40 === 0) game.words.push(mkWord('연료 없음!', f.x, f.y - 380, false));
  }
  // 경기장 장치
  if (grounded(f) && !(f.devCd > 0) && game.vbDev) {
    for (const d of game.vbDev) {
      const dx = Math.abs(f.x - d.x);
      if (d.k === 'ramp' && dx < 24 && Math.abs(R.v) > 3) {
        f.devCd = 30;
        if (S.fly) { f.vy = -10; f.y -= 1; }
        else { setState(f, 'jump'); f.vy = -20; f.y -= 1; R.nitro = Math.min(100, R.nitro + 10); }
        sfx('jump'); game.words.push(mkWord('점프대!', f.x, f.y - 400, false)); break;
      }
      if (d.k === 'boost' && dx < 32 && Math.abs(R.v) > 1) {
        f.devCd = 40; R.v = Math.sign(R.v) * S.max * 2; R.boost = 60; R.nitro = Math.min(100, R.nitro + 10);
        sfx('dash'); tone('square', 500, 1200, 0.15, 0.06); game.words.push(mkWord('부스터!', f.x, f.y - 400, false)); break;
      }
      if (d.k === 'oil' && dx < 36 && !S.fly && !(R.slip > 0)) {
        f.devCd = 20; R.slip = 50; R.drift = 26; sfx('whoosh'); game.words.push(mkWord('미끌!', f.x, f.y - 380, false)); break;
      }
    }
  }
}

// 탈것을 잃음 (부서짐 · 자폭): 목숨 하나 감소, 다 잃으면 패배
export function vbLost(f, att) {
  if (!game.vbattle || f.minion || f.mob) return;
  f.vlives = Math.max(0, (f.vlives || 1) - 1);
  f.vbPending = false;
  if (f.vlives <= 0) {
    if (game.mode !== 'fight') return;
    const o = att && att !== f ? att : game.f[1 - f.idx];
    f.hp = 0; f.lag = 0;
    if (f.state !== 'air') { setState(f, 'air'); f.vy = -14; f.vx = (f.x >= o.x ? 1 : -1) * 8; }
    koStart(o, f);
  } else {
    game.words.push(mkWord('남은 탈것 ' + f.vlives, f.x, f.y - 470, true));
  }
}

// 탄 채로 맞음 (탈것 대전): 탈 사람은 무사, 데미지만큼 내구도 감소
export function vbRideHit(def, p, att, anti) {
  const R = def.ride;
  if (R.shieldT > 0) { burst(def.x, def.y - 150, 8, '#8ab4ff'); return 0; }
  // 자전거: 앞바퀴를 든 동안 정면 공격을 막음
  if (perkOf(R.kind) === 'raminv' && p.ram) { game.words.push(mkWord('무적!', def.x, def.y - 360, false)); return 0; }
  if (perkOf(R.kind) === 'guard' && R.tilt > 0 && att && Math.sign(att.x - def.x) === R.dir) { game.words.push(mkWord('막았다!', def.x, def.y - 360, false)); sfx('block'); return 0; }
  const loss = p.dmg * (anti ? 2 : 1);
  R.hp = Math.max(0, R.hp - loss);
  return loss;
}

// ---------------------------------------------------------------- 정비 상자
export function vbCrate(f, kind) {
  const R = f.ride;
  game.words.push(mkWord(CRATE_NAME[kind] + '!', f.x, f.y - 420, true)); sfx('select');
  if (!R) { f.vbWait = 0; game.words.push(mkWord('바로 출격!', f.x, f.y - 360, false)); return; }   // 맨몸이면 바로 재출격
  if (kind === 'repair') R.hp = Math.min(R.max, R.hp + R.max * 0.35);
  else if (kind === 'nitro') R.nitro = 100;
  else if (kind === 'ammo') { R.ammo = VEH[R.kind].ammo ? vbAmmo(R.kind) : R.ammo; if (VEH[R.kind].fly) R.fuel = 100; }
  else if (kind === 'shield') R.shieldT = 300;
  burst(f.x, f.y - 100, 14, '#6ad0c8');
}
export function vbAmmo(kind) { const S = VEH[kind]; return Math.round((S.ammo || 0) * (perkOf(kind) === 'bombs' ? 1.6 : 1)); }

// 디버그·테스트용
export function vbDebug() { return game.f.map((f) => ({ lives: f.vlives, wait: f.vbWait, ride: f.ride ? f.ride.kind : null })); }
