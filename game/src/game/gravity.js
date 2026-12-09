// 그래비터: 보라색 · 중력을 다루는 캐릭터 (머리 둘레를 도는 중력 고리 · 늘 살짝 떠 있음)
//  · 강 = 인력 장타: 손끝 중력으로 상대를 끌어당긴 뒤 묵직한 장타 (2연타)
//  · 점프 강 = 중력 낙하: 아래로 짓누르는 발차기
//  · 특수 = 중력석: 보라 연기가 감긴 돌을 던짐 → 맞으면 돌이 위로 떠올랐다가 상대 위치로 다시 떨어짐 (2번 맞음)
//  · ↓+특수 = 중력장: 내 주변 공간의 중력을 강화 → 안에 있는 적을 바닥으로 끌어내리며 계속 피해 · 끝에 쾅
//  · ↑+특수 = 반중력: 상대 발밑에 보라 고리 → 걸리면 둥실 떠올랐다가 중력이 돌아오며 바닥에 내리꽂힘
//  · 필살 = 중력 붕괴: 맵 전체에 중력 → 모든 것을 짓누름 (날아다니던 것도 떨어짐 · 마지막에 크게 쾅)
import { sfx, tone } from '../core/audio.js';
import { W, WALL_L, WALL_R } from '../core/const.js';
import { clamp, rnd } from '../core/util.js';
import { resolveHit } from './combat.js';
import { floorAtX, hurtbox, isInvul, setState, grounded } from './fighter.js';
import { mkWord } from './fx.js';
import { SPAWN, enemyOf, oppOf } from './spawn.js';
import { UPD, projBlockedByShield, projClash } from './entities.js';
import { directDmg } from './replica.js';
import { game } from './state.js';

const PURPLE = ['#b07aff', '#8a4ae0', '#d8b8ff', '#5a2aa0'];
const P_STONE = { dmg: 35, hs: 18, bs: 10, kb: 2, stop: 6, word: '쿵!', sfx: 'punch', chip: 5 };
const P_STONE2 = { dmg: 55, hs: 22, bs: 12, kb: 3, knock: true, launch: -6, stop: 8, word: '쿠웅!', sfx: 'boom_s', big: true, chip: 8 };
const P_FIELD = { dmg: 10, hs: 16, bs: 8, kb: 0, stop: 2, word: '', sfx: 'punch', chip: 3 };
const P_FIELD_END = { dmg: 40, hs: 22, bs: 12, kb: 8, knock: true, launch: -7, stop: 8, word: '꾸욱!', sfx: 'boom_s', big: true, chip: 8 };
export const CRUSH_T = 130;   // 필살 짓누르는 시간 (프레임)

function hand(f) { const p = f.pts; return p ? { x: p[8], y: p[9] } : { x: f.x + f.facing * 100 * f.sc, y: f.y - 230 * f.sc }; }
function owned(f) { return f.minion ? f.team : f.idx; }
function motes(x, y, n, r, up) {
  for (let i = 0; i < n; i++) { const a = rnd(0, Math.PI * 2), d = rnd(0, r || 40); game.parts.push({ k: 'spark', x: x + Math.cos(a) * d, y: y + Math.sin(a) * d, vx: rnd(-1.5, 1.5), vy: up ? rnd(-4, -1) : rnd(1, 5), life: 20, max: 20, c: PURPLE[i % 4], w: 4 }); }
}
function ringFx(x, y, c) { game.parts.push({ k: 'ring', x, y, life: 12, max: 12, c: c || 'rgba(176,122,255,0.9)' }); }
function dust(x, n, s) { const fl = floorAtX(clamp(x, WALL_L, WALL_R)); for (let i = 0; i < n; i++) game.parts.push({ k: 'dust', x: x + rnd(-40, 40), y: fl - rnd(2, 20), vx: rnd(-6, 6), vy: rnd(-3, 0), life: 22, max: 22, s: rnd(0.7, 1.3) * (s || 1) }); }
function crack(x) {   // 바닥 금 (천천히 사라짐)
  const cs = game.ents.filter((e) => e.type === 'gcrack'); if (cs.length >= 14) cs[0].dead = true;
  game.ents.push({ type: 'gcrack', owner: -1, x: clamp(x, WALL_L + 20, WALL_R - 20), y: floorAtX(clamp(x, WALL_L, WALL_R)), t: 0, life: 260, s: rnd(0.8, 1.4), seed: Math.floor(rnd(1, 99999)) });
}
function hum(f0) { tone('sine', f0 || 90, (f0 || 90) * 0.7, 0.25, 0.06); tone('triangle', (f0 || 90) * 2, (f0 || 90) * 1.4, 0.2, 0.03); }
function boxHit(e, x0, y0, x1, y1, P, srcX) {
  const d = enemyOf(e), hb = hurtbox(d);
  if (!hb || !d || d.hp <= 0 || isInvul(d)) return null;
  const lx = Math.min(x0, x1), rx = Math.max(x0, x1), ty = Math.min(y0, y1), by = Math.max(y0, y1);
  if (rx < hb[0] || lx > hb[0] + hb[2] || by < hb[1] || ty > hb[1] + hb[3]) return null;
  const o = game.f[e.owner] || game.f[0];
  const r = resolveHit(o, d, P, srcX, clamp((lx + rx) / 2, hb[0], hb[0] + hb[2]), clamp((ty + by) / 2, hb[1], hb[1] + hb[3]));
  return r === 'none' ? null : { r, d };
}

// ---------------------------------------------------------------- 생성
const SP = {
  // 특수: 중력석
  gStone(f) {
    const h = hand(f);
    game.ents.push({ type: 'gstone', owner: owned(f), x: h.x, y: h.y - 6, vx: 16 * f.facing, vy: -5, r: 26 * f.sc, rot: 0, ph: 'fly', t: 0, tgt: -1 });
    motes(h.x, h.y, 6, 20, true); sfx('whoosh'); hum(140);
  },
  // ↓+특수: 중력장 (내 주변)
  gField(f) {
    game.ents.push({ type: 'gfield', owner: owned(f), f: f.idx, x: f.x, y: f.y, r: 330 * f.sc, t: 0, life: 66, ended: false });
    ringFx(f.x, f.y - 150); sfx('boom_s'); hum(70); game.shake = Math.max(game.shake, 6);
  },
  // ↑+특수: 반중력 (상대 발밑)
  gLift(f) {
    const o = oppOf(f.idx), x = clamp(o ? o.x : f.x + f.facing * 420, WALL_L + 60, WALL_R - 60);
    game.ents.push({ type: 'glift', owner: owned(f), x, y: floorAtX(x), t: 0, warn: 20, ph: 'warn', vi: -1, r: 110 * f.sc });
    hum(200); tone('sine', 400, 900, 0.3, 0.04);
  },
  // 필살: 중력 붕괴
  gCrush(f) {
    game.ents.push({ type: 'gcrush', owner: f.idx, t: 0, hitMobs: [] });
    game.words.push(Object.assign(mkWord('중력 붕괴', W / 2, 300, true), { fill: '#d8b8ff', stroke: '#2a0a4a', max: 70 }));
    sfx('boom'); hum(50); game.flash = 6;
  }
};

// ---------------------------------------------------------------- 움직임
const U = {
  gcrack(e) { e.t++; if (--e.life <= 0) e.dead = true; },
  gstone(e) {
    e.t++; e.rot += 0.2;
    if (e.t % 2 === 0) game.parts.push({ k: 'smoke', x: e.x - (e.vx || 0) * 0.5 + rnd(-8, 8), y: e.y + rnd(-8, 8), vx: rnd(-0.5, 0.5), vy: rnd(-1, 0), life: 18, max: 18, s: rnd(0.6, 1), c: '#7a4ac0' });
    if (e.ph === 'fly') {
      e.vy += 0.35; e.x += e.vx; e.y += e.vy;
      const fl = floorAtX(clamp(e.x, WALL_L, WALL_R));
      if (e.y > fl - 10 || e.x < WALL_L - 60 || e.x > WALL_R + 60) { e.dead = true; dust(e.x, 8); crack(e.x); sfx('punch'); return; }
      if (projBlockedByShield(e, e.r) || projClash(e, e.r)) { e.dead = true; motes(e.x, e.y, 10, 20); return; }
      const res = boxHit(e, e.x - e.r, e.y - e.r, e.x + e.r, e.y + e.r, P_STONE, e.x - e.vx);
      if (res) {
        if (res.r === 'hit' && game.f.indexOf(res.d) >= 0) { e.ph = 'rise'; e.t = 0; e.tgt = game.f.indexOf(res.d); e.y0 = e.y; ringFx(e.x, e.y); hum(220); }
        else { e.dead = true; motes(e.x, e.y, 10, 20); }
      }
      return;
    }
    const d = game.f[e.tgt];
    if (e.ph === 'rise') {
      // 돌이 위로 떠오름 (상대 머리 위로 따라감)
      e.y += (Math.max(80, (d ? d.y - 640 * d.sc : 200)) - e.y) * 0.1; if (d) e.x += (d.x - e.x) * 0.12;
      if (e.t % 3 === 0) motes(e.x, e.y + 30, 2, 30, true);
      if (e.t >= 34) { e.ph = 'drop'; e.t = 0; e.vy = 6; tone('sine', 300, 80, 0.3, 0.05); }
      return;
    }
    if (e.ph === 'drop') {
      e.vy += 2.6; e.y += e.vy; if (d) e.x += (d.x - e.x) * 0.25;
      const fl = floorAtX(clamp(e.x, WALL_L, WALL_R));
      const res = boxHit(e, e.x - e.r * 1.2, e.y - e.r * 1.2, e.x + e.r * 1.2, e.y + e.r * 1.2, P_STONE2, e.x);
      if (res || e.y > fl - 10) {
        e.dead = true; dust(e.x, 14, 1.3); crack(e.x); game.shake = Math.max(game.shake, 12); sfx('boom_s'); ringFx(e.x, Math.min(e.y, fl - 20));
      }
    }
  },
  gfield(e) {
    e.t++; e.life--;
    const f = game.f[e.f]; if (f) { e.x = f.x; e.y = f.y; }
    const victims = enemiesIn(e, e.r);
    victims.forEach((d) => {
      // 중력 강화: 바닥으로 끌어내리고 가운데로 조금씩 당김 (점프 불가)
      if (!grounded(d)) d.vy = Math.max(d.vy, 0) + 3.2;
      d.vx += clamp(e.x - d.x, -1, 1) * 0.9;
      if (d.state === 'air' && d.vy < 0) d.vy = 2;
      if (e.t % 12 === 6 && !e.ended) { const hb = hurtbox(d); if (hb && !isInvul(d)) resolveHit(game.f[e.owner] || game.f[0], d, P_FIELD, e.x, hb[0] + hb[2] / 2, hb[1] + hb[3] * 0.5); }
    });
    if (e.t % 4 === 0) { for (let i = 0; i < 2; i++) { const a = rnd(0, Math.PI * 2), r = rnd(0.4, 1) * e.r; game.parts.push({ k: 'spark', x: e.x + Math.cos(a) * r, y: e.y - 150 + Math.sin(a) * r * 0.6, vx: 0, vy: rnd(4, 9), life: 14, max: 14, c: PURPLE[i % 4], w: 3 }); } }
    if (e.t % 16 === 0) hum(60 + e.t);
    if (e.life <= 0) {
      e.dead = true;
      // 끝: 쾅 (중력 해제 충격)
      enemiesIn(e, e.r).forEach((d) => { const hb = hurtbox(d); if (hb && !isInvul(d)) resolveHit(game.f[e.owner] || game.f[0], d, P_FIELD_END, e.x, hb[0] + hb[2] / 2, hb[1] + hb[3] * 0.6); });
      dust(e.x - e.r * 0.5, 8); dust(e.x + e.r * 0.5, 8); crack(e.x - e.r * 0.6); crack(e.x + e.r * 0.6);
      ringFx(e.x, e.y - 100); game.shake = Math.max(game.shake, 14); sfx('boom');
    }
  },
  glift(e) {
    e.t++;
    if (e.ph === 'warn') {
      if (e.t % 5 === 0) motes(e.x, e.y - 10, 2, e.r * 0.8, true);
      if (e.t >= e.warn) {
        e.ph = 'pull'; e.t = 0; hum(300); tone('sine', 300, 1200, 0.35, 0.05);
        const d = enemyOf(e);
        if (d && d.hp > 0 && !isInvul(d) && Math.abs(d.x - e.x) < e.r + 30 && game.f.indexOf(d) >= 0) {
          // 걸림: 둥실 떠오름 (조작 불가)
          if (d.ride) d.ride = null;
          setState(d, 'seized'); d.vx = 0; d.vy = 0; d.move = null; d.mkey = null;
          e.vi = game.f.indexOf(d); e.y0 = d.y; e.x0 = d.x;
          game.words.push(mkWord('둥실~', d.x, d.y - 380 * d.sc, false));
        } else { e.ph = 'miss'; }
      }
      return;
    }
    if (e.ph === 'miss') { if (e.t > 18) e.dead = true; return; }
    const d = game.f[e.vi];
    if (!d || d.hp <= 0 || d.state !== 'seized') { e.dead = true; return; }
    if (e.ph === 'pull') {
      const q = Math.min(1, e.t / 38);
      d.y = e.y0 - 300 * (q * q * (3 - 2 * q)); d.x = e.x0 + Math.sin(e.t * 0.3) * 6; d.vx = d.vy = 0; d.sf = 0;
      if (e.t % 3 === 0) motes(d.x, d.y - 100, 2, 60, true);
      if (e.t >= 46) {
        // 중력이 돌아오며 바닥에 내리꽂힘
        e.ph = 'slam'; e.t = 0;
        setState(d, 'air'); d.vy = 34; d.vx = 0; d.airInvul = false;
        const o = game.f[e.owner] || game.f[0];
        directDmg(o, d, 72, '쾅!', true, d.x, d.y - 200 * d.sc);
        tone('sawtooth', 200, 60, 0.3, 0.06);
      }
      return;
    }
    if (e.ph === 'slam') {
      if (grounded(d) || e.t > 30) { e.dead = true; dust(d.x, 16, 1.4); crack(d.x); game.shake = Math.max(game.shake, 16); sfx('boom'); ringFx(d.x, d.y - 20); if (d.state !== 'down' && d.hp > 0) setState(d, 'down'); }
    }
  },
  gcrush(e) {
    e.t++;
    const o = game.f[e.owner], t = e.t;
    if (t % 3 === 0) game.shake = Math.max(game.shake, t < CRUSH_T - 10 ? 7 : 3);
    if (t % 10 === 0) hum(40 + (t % 30));
    // 날아다니던 것들도 모두 떨어지거나 부서짐
    game.ents.forEach((en) => { if (en === e || en.type === 'gcrush' || en.type === 'wpuddle' || en.type === 'akstuck') return; if (en.vy != null) en.vy += 2.5; else if (en.owner !== -1 && en.owner !== e.owner) en.dead = true; });
    const fight = !game.wave;
    const targets = fight ? game.f.filter((d) => d && d !== o && d.hp > 0) : game.mobs.filter((m) => !m.mobDead && m.hp > 0);
    targets.forEach((d) => {
      // 짓누름: 바닥에 붙이고 움직이지 못하게
      if (fight) {
        if (d.ride) d.ride = null;
        // 바닥에 닿으면 납작하게 깔림 (쓰러진 채로 못 일어남) · 공중이면 빠르게 끌어내림
        if (grounded(d) && d.state !== 'air') { if (d.state !== 'down') setState(d, 'down'); d.sf = 4; d.vx *= 0.3; }
        else { if (d.state !== 'air') setState(d, 'air'); d.vy = Math.max(d.vy, 0) + 4; d.vx *= 0.8; }
      }
      if (t % 10 === 0 && t < CRUSH_T) {
        const n = d.isBoss ? 16 : 12;
        if (fight) { d.hp = Math.max(1, d.hp - Math.round(n * (o ? o.dmgMul || 1 : 1) * (d.tkMul || 1))); d.flash = 4; d.hurtT = game.frame; if (o) o.gauge = Math.min(1000, o.gauge + 2); }
        else directDmg(o, d, n, '', false, d.x, d.y - 200 * d.sc);
        dust(d.x, 3, 0.8);
        if (t % 20 === 0) crack(d.x + rnd(-200, 200));
      }
    });
    if (t % 6 === 0) dust(rnd(WALL_L, WALL_R), 2, 0.8);
    if (t === CRUSH_T) {
      // 마지막: 크게 쾅
      game.flash = 8; game.shake = 30; sfx('boom'); sfx('boom_s');
      for (let i = 0; i < 6; i++) crack(WALL_L + (WALL_R - WALL_L) * (i + 0.5) / 6);
      targets.forEach((d) => {
        if (fight) { setState(d, 'air'); d.vy = -6; d.vx = 0; directDmg(o, d, 110, '짓눌렸다!', true, d.x, d.y - 260 * d.sc); }
        else directDmg(o, d, d.isBoss ? 160 : 200, '짓눌렸다!', true, d.x, d.y - 200 * d.sc);
        dust(d.x, 20, 1.5);
      });
    }
    if (t >= CRUSH_T + 24) e.dead = true;
  }
};
function enemiesIn(e, r) {
  const out = [];
  game.f.forEach((d) => { if (d && d.idx !== e.owner && !(d.minion && d.team === e.owner) && d.hp > 0 && Math.abs(d.x - e.x) < r && d.y > e.y - r * 1.4) out.push(d); });
  if (game.wave) game.mobs.forEach((m) => { if (!m.mobDead && m.hp > 0 && Math.abs(m.x - e.x) < r) out.push(m); });
  return out;
}

export function installGravity() { Object.assign(SPAWN, SP); Object.assign(UPD, U); }

