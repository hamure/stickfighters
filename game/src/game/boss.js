// 보스전: 화면 반을 차지하는 「암흑 거인」을 혼자 또는 둘이서 잡기 (웨이브 모드 틀 위에서)
//  · 체력 기반 (1인 3200 · 2인 4600) · 작은 공격엔 안 밀림 (데미지가 쌓이면 비틀)
//  · 1단계: 대검 · 발구르기 충격파 · 돌진 / 2단계(66%↓): + 점프 내려찍기 · 불덩이 / 3단계(33%↓): 분노(빨라짐) + 낙석
import { sfx, tone, voice } from '../core/audio.js';
import { W, WALL_L, WALL_R } from '../core/const.js';
import { EMPTY, mkInput, BTN } from '../core/controls.js';
import { clamp, rnd } from '../core/util.js';
import { DEFS, MOBT } from '../data/characters.js';
import { resolveHit } from './combat.js';
import { floorAtX, grounded, hurtbox, isInvul, setState } from './fighter.js';
import { burst, fxHit, mkWord } from './fx.js';
import { UPD } from './entities.js';
import { achUnlock } from './achieve.js';
import { game } from './state.js';

DEFS.kboss = Object.assign({}, DEFS.mboss, { name: '암흑 거인', color: '#2e1a40', walk: 3.4, back: 3, range: 250, cd: [30, 60] });
MOBT.kboss = { key: 'kboss', hits: 99999, sc: 2.3 };
export const BOSS_NAME = '암흑 거인';

export function bossMode() { return !!(game.wave && game.wave.bossMode); }
export function theBoss() { return game.mobs.find((m) => m.isBoss) || null; }
export function bossPhase(m) { const r = m.hp / m.maxHp; return r > 0.66 ? 1 : r > 0.33 ? 2 : 3; }

// 보스 등장 (wave.js spawnMob 으로 만든 뒤 꾸밈)
export function setupBoss(m) {
  const two = game.wave.two;
  m.isBoss = true; m.maxHp = m.hp = m.lag = two ? 4600 : 3200; m.stag = 0; m.cast = null; m.bcd = 120; m.phaseN = 1;
  m.x = W / 2 + 300; m.y = -400; m.vy = 6; m.facing = -1;
  game.ov = { text: BOSS_NAME, t: 0, kind: 'big' }; game.shake = 30; sfx('boom'); sfx('rumble');
}
// 플레이어 공격이 보스에 맞음 (combat.js mobHit 에서 넘어옴)
export function bossHit(att, def, p, srcX, hx, hy) {
  if (def.mobDead || def.bossInv > 0) { if (def.bossInv > 0) fxHit(hx, hy, '', false); return 'none'; }
  const dmg = Math.max(4, Math.round((p.dmg || 30) * (att.dmgMul || 1) * (att.revived ? 1.2 : 1) * (att.buffT > 0 ? 1.3 : 1) * (def.awake ? 0.8 : 1)));
  def.hp = Math.max(0, def.hp - dmg); def.flash = 6; def.stag += dmg;
  att.gauge = Math.min(1000, att.gauge + (p.superHit ? 6 : 20));
  def.comboTaken = (def.comboTaken || 0) + 1; if (def.comboTaken >= 2) { att.comboN = def.comboTaken; att.comboT = 80; }
  game.hitstop = Math.max(game.hitstop, Math.min(8, p.stop || 4)); game.shake = Math.max(game.shake, p.big ? 12 : 4);
  fxHit(hx, hy, p.word, !!p.big); sfx(p.sfx || 'punch');
  if (game.training) return 'hit';
  if (def.hp <= 0) { bossDie(def, att); return 'hit'; }
  const after = bossPhase(def);
  if (after > (def.phaseN || 1)) { phaseUp(def, after); return 'hit'; }   // 단계는 내려가지 않음 (큰 한 방에 1→3 도 가능)
  if (def.stag >= 240 && !def.cast) { def.stag = 0; setState(def, 'hit'); def.sf = 0; def.stun = 34; def.vx = (srcX > def.x ? -1 : 1) * 4; def.move = null; def.mkey = null; game.words.push(mkWord('비틀!', def.x, def.y - 680, true)); }
  return 'hit';
}
function phaseUp(m, n) {
  m.phaseN = n; m.cast = { k: 'roar', t: 0 }; m.bossInv = 70; m.move = null; m.mkey = null; setState(m, 'idle');
  game.ov = { text: n === 2 ? '2단계!' : '분노!', t: 0, kind: 'big' }; game.shake = 26; sfx('rumble'); sfx('boom');
  if (n === 3) { m.awake = true; m.def = Object.assign({}, m.def, { walk: 4.6 }); }
}
function bossDie(m, att) {
  m.mobDead = true; m.hp = 0; m.cast = null;
  setState(m, 'air'); m.vy = -12; m.vx = (att && att.x < m.x ? 1 : -1) * 6; m.airInvul = true;
  game.timeScale = 0.35; game.slowAcc = 0; game.flash = 10; game.shake = 40; sfx('boom'); sfx('boom'); sfx('crunch');
  for (let i = 0; i < 40; i++) game.parts.push({ k: 'spark', x: m.x + rnd(-120, 120), y: m.y - rnd(100, 600), vx: rnd(-14, 14), vy: rnd(-14, 6), life: 30, max: 30, c: i % 2 ? '#ffd23c' : '#b07aff', w: 7 });
  const w = game.wave; w.phase = 'won'; w.t = 0; w.winT = game.frame - (w.startF || game.frame);
  game.ov = { text: '보스 격파!', t: 0, kind: 'big' };
  if (!game.aiBoth) {
    achUnlock('boss');
    if (w.winT < 120 * 60) achUnlock('boss_fast');
    if (!w.two) achUnlock('boss_solo');
  }
}
// ---------------------------------------------------------------- 보스 생각
const P_SWAVE = { dmg: 70, hs: 20, bs: 12, kb: 10, launch: -12, stop: 8, word: '쿵', sfx: 'boom_s', big: true, chip: 8, noScale: true };
const P_CHARGE = { dmg: 85, hs: 24, bs: 14, kb: 16, knock: true, launch: -14, stop: 10, word: '콰직', sfx: 'boom', big: true, chip: 10, noScale: true };
const P_LAND = { dmg: 65, hs: 20, bs: 12, kb: 12, launch: -15, stop: 9, word: '쿠웅', sfx: 'boom', big: true, chip: 8, noScale: true };
function pickTarget(m) {
  let best = null, bd = 1e9;
  game.f.forEach((f) => { if (f.hp <= 0) return; const d = Math.abs(f.x - m.x); if (d < bd) { bd = d; best = f; } });
  return best;
}
export function bossAI(m) {
  const out = mkInput(); if (m.mobDead || game.wave.phase !== 'fight') return out;
  const t = pickTarget(m); if (!t) return out;
  if (m.bossInv > 0) m.bossInv--;
  if (m.cast) { castStep(m, t); return EMPTY; }
  const ph = m.phaseN, fast = ph === 3 ? 0.65 : ph === 2 ? 0.85 : 1;
  if (m.state !== 'idle' && m.state !== 'walk') return out;
  const dir = t.x >= m.x ? 1 : -1, dist = Math.abs(t.x - m.x), held = {};
  if (m.bcd > 0) m.bcd--;
  if (m.bcd <= 0) {
    const opts = ['stomp', 'charge'].concat(ph >= 2 ? ['leap', 'fire', 'leap'] : []).concat(ph >= 3 ? ['rain', 'fire'] : []);
    const k = opts[Math.floor(Math.random() * opts.length)];
    m.facing = dir; m.cast = { k, t: 0 }; m.bcd = Math.round(rnd(110, 170) * fast);
    return EMPTY;
  }
  if (dist < 330 * (m.sc / 2.3)) { if (Math.random() < 0.06) held[Math.random() < 0.5 ? 'l' : 'h'] = true; }
  else held[dir > 0 ? 'right' : 'left'] = true;
  const A = m.bai || (m.bai = { prev: {} });
  BTN.forEach((b) => { out[b] = !!held[b]; if (out[b] && !A.prev[b]) out['p' + b] = true; });
  A.prev = {}; BTN.forEach((b) => { A.prev[b] = out[b]; });
  return out;
}
function hitPlayers(m, test, P, sx) {
  game.f.forEach((d) => {
    if (d.hp <= 0 || isInvul(d)) return; const hb = hurtbox(d); if (!hb || !test(hb, d)) return;
    resolveHit(m, d, P, sx == null ? m.x : sx, hb[0] + hb[2] / 2, hb[1] + hb[3] * 0.5);
  });
}
function castStep(m, t) {
  const c = m.cast; c.t++; m.vx = 0; m.state = 'idle';
  const k = m.sc;
  if (c.k === 'roar') {
    m.poseOver = 'ARMS_OUT';
    if (c.t % 10 === 0) game.parts.push({ k: 'ring', x: m.x, y: m.y - 300 * k / 2.3, life: 16, max: 16, c: m.phaseN === 3 ? '#ff3a2a' : '#b07aff' });
    if (c.t === 10) game.f.forEach((d) => { if (d.hp > 0) { d.vx = (d.x >= m.x ? 1 : -1) * 18; d.vy = -8; setState(d, 'air'); } });
    if (c.t > 60) end(m);
    return;
  }
  if (c.k === 'stomp') {
    m.poseOver = c.t < 28 ? 'SKY' : 'CROUCH';
    if (c.t < 28 && c.t % 6 === 0) game.words.push(mkWord('!', m.x, m.y - 700, false));
    if (c.t === 28) {
      game.shake = 22; sfx('boom'); burst(m.x, m.y, 20, '#8a6a4a');
      [-1, 1].forEach((d) => game.ents.push({ type: 'bswave', owner: m.idx, src: m, x: m.x + d * 120, dir: d, t: 0, sp: m.phaseN === 3 ? 17 : 14 }));
    }
    if (m.phaseN >= 2 && c.t === 58) { game.shake = 16; sfx('boom_s'); [-1, 1].forEach((d) => game.ents.push({ type: 'bswave', owner: m.idx, src: m, x: m.x + d * 120, dir: d, t: 0, sp: 11 })); }
    if (c.t > (m.phaseN >= 2 ? 76 : 50)) end(m);
    return;
  }
  if (c.k === 'charge') {
    if (c.t < 30) { m.poseOver = 'CROUCH'; m.facing = t.x >= m.x ? 1 : -1; if (c.t % 8 === 0) game.words.push(mkWord('!!', m.x, m.y - 700, false)); return; }
    m.poseOver = 'LUNGE'; const sp = m.phaseN === 3 ? 30 : 25;
    m.x = clamp(m.x + m.facing * sp, WALL_L + 60, WALL_R - 60);
    if (c.t % 2 === 0) game.parts.push({ k: 'dust', x: m.x - m.facing * 100, y: m.y - rnd(0, 60), vx: -m.facing * 6, vy: rnd(-2, 0), life: 18, max: 18, s: rnd(1.4, 2.4) });
    if (!c.hit) hitPlayers(m, (hb) => Math.abs(hb[0] + hb[2] / 2 - m.x) < 150 * k / 2.3 && hb[1] + hb[3] > m.y - 500 * k / 2.3, P_CHARGE);
    if (c.t > 30 + 40 || m.x <= WALL_L + 61 || m.x >= WALL_R - 61) { game.shake = 14; sfx('thud'); end(m); }
    return;
  }
  if (c.k === 'leap') {
    if (c.t < 20) { m.poseOver = 'CROUCH'; return; }
    if (c.t === 20) { const tx = clamp(t.x, WALL_L + 80, WALL_R - 80); c.tx = tx; m.vy = -30; c.vx = (tx - m.x) / 46; setState(m, 'jump'); m.y -= 2; sfx('whoosh'); }
    m.state = 'jump'; m.poseOver = 'JUMP'; m.x = clamp(m.x + c.vx, WALL_L + 60, WALL_R - 60);
    if (c.t > 24 && grounded(m)) {
      game.shake = 30; sfx('boom'); burst(m.x, m.y, 28, '#8a6a4a'); game.parts.push({ k: 'ring', x: m.x, y: m.y - 20, life: 16, max: 16, c: '#ffd23c' });
      hitPlayers(m, (hb) => Math.abs(hb[0] + hb[2] / 2 - m.x) < 320 && hb[1] + hb[3] > m.y - 260, P_LAND);
      m.state = 'idle'; end(m);
    }
    if (c.t > 140) end(m);
    return;
  }
  if (c.k === 'fire') {
    m.poseOver = c.t < 24 ? 'CAST' : 'PUSH';
    if (c.t === 24 || (m.phaseN === 3 && c.t === 44)) {
      const n = m.phaseN === 3 ? 5 : 3;
      for (let i = 0; i < n; i++) {
        const tx = clamp(t.x + (i - (n - 1) / 2) * 230, WALL_L + 40, WALL_R - 40), T = 46, sx = m.x + m.facing * 120, sy = m.y - 560 * k / 2.3;
        game.ents.push({ type: 'bsfire', owner: m.idx, x: sx, y: sy, vx: (tx - sx) / T, vy: -14, t: 0 });
      }
      sfx('fire'); tone('sawtooth', 200, 500, 0.3, 0.06);
    }
    if (c.t > (m.phaseN === 3 ? 64 : 44)) end(m);
    return;
  }
  if (c.k === 'rain') {
    m.poseOver = 'SKY';
    if (c.t % 11 === 0 && c.t < 130) {
      const f = game.f[Math.floor(Math.random() * game.f.length)], x = clamp((f ? f.x : W / 2) + rnd(-260, 260), WALL_L + 40, WALL_R - 40);
      game.ents.push({ type: 'evmeteor', owner: -1, boss: m.idx, rock: true, x, y: -140, gy: floorAtX(x), warn: 42, t: 0, r: 85, dmg: 40 });
    }
    if (c.t > 150) end(m);
  }
}
function end(m) { m.cast = null; m.poseOver = null; m.state = 'idle'; }
const U = {
  // 땅을 타고 가는 충격파 (점프로 피함)
  bswave(e) {
    e.t++; e.x += e.dir * e.sp;
    if (e.t % 2 === 0) game.parts.push({ k: 'dust', x: e.x, y: floorAtX(clamp(e.x, WALL_L, WALL_R)) - 10, vx: e.dir * 2, vy: rnd(-4, -1), life: 16, max: 16, s: rnd(1, 1.8) });
    if (e.x < -100 || e.x > W + 100) { e.dead = true; return; }
    const m = e.src, gy = floorAtX(clamp(e.x, WALL_L, WALL_R));
    if (!m) { e.dead = true; return; }
    game.f.forEach((d) => {
      if (e.done && e.done.indexOf(d.idx) >= 0) return;
      if (d.hp <= 0 || isInvul(d) || d.y < gy - 40) return;
      const hb = hurtbox(d); if (!hb || Math.abs(hb[0] + hb[2] / 2 - e.x) > 60) return;
      (e.done || (e.done = [])).push(d.idx);
      resolveHit(m, d, P_SWAVE, e.x - e.dir * 20, e.x, gy - 60);
    });
  },
  // 포물선 불덩이 → 바닥에서 폭발
  bsfire(e) {
    e.t++; e.vy += 0.62; e.x += e.vx; e.y += e.vy;
    if (e.t % 2 === 0) game.parts.push({ k: 'flame', x: e.x, y: e.y, vx: rnd(-1, 1), vy: rnd(-2, 0), life: 14, max: 14, s: rnd(8, 14), c: Math.random() < 0.5 ? '#ff6a1e' : '#b07aff' });
    const gy = floorAtX(clamp(e.x, WALL_L, WALL_R)); let hit = e.y >= gy - 10;
    const m = game.mobs.find((x) => x.idx === e.owner);
    if (!hit) game.f.forEach((d) => { const hb = hurtbox(d); if (hb && d.hp > 0 && e.x > hb[0] - 20 && e.x < hb[0] + hb[2] + 20 && e.y > hb[1] && e.y < hb[1] + hb[3]) hit = true; });
    if (!hit) return;
    e.dead = true; burst(e.x, Math.min(e.y, gy - 10), 20, '#ff8a2a'); game.shake = Math.max(game.shake, 10); sfx('boom_s');
    if (m) hitPlayers(m, (hb) => { const nx = clamp(e.x, hb[0], hb[0] + hb[2]), ny = clamp(Math.min(e.y, gy - 30), hb[1], hb[1] + hb[3]); return Math.hypot(nx - e.x, ny - Math.min(e.y, gy - 30)) < 100; }, { dmg: 48, hs: 18, bs: 12, kb: 9, launch: -11, stop: 7, word: '화르륵', sfx: 'fire', big: true, chip: 6, noScale: true }, e.x);
  }
};
// 웨이브 감독 대신 (보스전)
export function bossDirector() {
  const w = game.wave; w.t++;
  if (w.phase === 'intro') {
    if (w.t === 40) { const m = spawnFn('kboss', 1); if (m) setupBoss(m); }
    if (w.t === 130) { game.ov = { text: 'FIGHT!', t: 0, kind: 'fight' }; voice('fight'); sfx('boom_s'); }
    if (w.t >= 150) { w.phase = 'fight'; w.t = 0; w.startF = game.frame; }
    return;
  }
  if (w.phase === 'won' && w.t === 150) { game.mode = 'wover'; game.t = 60; game.timeScale = 1; }
}
let spawnFn = null;
export function installBoss(spawnMob) { spawnFn = (type, side) => { spawnMob(type, side); return game.mobs[game.mobs.length - 1]; }; Object.assign(UPD, U); }
