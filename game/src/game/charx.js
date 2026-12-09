// 캐릭터 편집기 확장 기능의 게임 쪽
//  · 능력치 배율 · 패시브(이단 점프·공중 대시·흡혈·자동 회복·기 자동 충전·슈퍼아머·피해 반감)
//  · 새 기술 종류(설치·순간이동·반사막·분신·자기 강화) · 새 효과(출혈·화상·느려짐·흡혈) · 치명타
//  · 필살기 만들기(난무·거대 빔·메테오·잡기 연출) · 훈련장(허수아비·데미지 숫자·히트박스)
import { sfx, tone } from '../core/audio.js';
import { GROUND, W, WALL_L, WALL_R } from '../core/const.js';
import { clamp, rectHit, rnd } from '../core/util.js';
import { POISON_T } from '../data/characters.js';
import { skillHit, skillSfx } from '../chars/roster.js';
import { resolveHit } from './combat.js';
import { floorAtX, grounded, hurtbox, isInvul, setState } from './fighter.js';
import { burst, mkWord } from './fx.js';
import { SPAWN, CSKILL_EXT, oppOf } from './spawn.js';
import { UPD } from './entities.js';
import { directDmg, spawnMinion, minionHurt } from './replica.js';
import { missionHit } from './mission.js';
import { game } from './state.js';

// ---------------------------------------------------------------- 라운드 시작: 능력치 · 패시브
export function charxSetup(f) {
  const d = f.def; if (!d || !d.mul) return;
  const m = d.mul, pv = d.passive;
  f.maxHp = f.hp = f.lag = Math.round(f.maxHp * m.hp * (pv === 'armor' ? 0.6 : 1));
  f.dmgMul = (f.dmgMul || 1) * m.atk;
  f.tkMul = (2 - m.def) * (pv === 'armor' ? 0.5 : 1) * (pv === 'superarmor' ? 1.2 : 1);
  f.spMul = m.spd; f.jpMul = Math.sqrt(m.jump); f.kiMul = m.ki; f.kbMul = 2 - m.weight;
  if (d.hgt && d.hgt !== 1) { f.baseSc = (f.baseSc || 1) * d.hgt; f.sc = f.baseSc; }
  f._g = f.gauge;
}
// 매 프레임
export function charxWatch(f, inp) {
  const d = f.def || {}, pv = d.passive, fight = game.mode === 'fight';
  if (f.kiMul && f.kiMul !== 1 && f.gauge > f._g) f.gauge = Math.min(1000, f._g + (f.gauge - f._g) * f.kiMul);
  if (pv === 'kiauto' && fight && game.frame % 6 === 0 && f.hp > 0) f.gauge = Math.min(1000, f.gauge + 2);
  f._g = f.gauge;
  if (pv === 'regen' && fight && f.hp > 0 && f.hp < f.maxHp && game.frame - (f.hurtT == null ? -999 : f.hurtT) > 180 && game.frame % 6 === 0) { f.hp = Math.min(f.maxHp, f.hp + 3); f.lag = Math.max(f.lag, f.hp); }
  if (f.buffT > 0) { f.buffT--; if (game.frame % 4 === 0) game.parts.push({ k: 'spark', x: f.x + rnd(-50, 50) * f.sc, y: f.y - rnd(20, 300) * f.sc, vx: 0, vy: rnd(-3, -1), life: 16, max: 16, c: f.buffC || '#ff5a3a', w: 5 }); }
  if (f.slowT > 0) f.slowT--;
  if (f.burnT > 0) {
    f.burnT--; if (f.hp > 1 && fight) f.hp = Math.max(1, f.hp - 0.5);
    if (f.burnT % 5 === 0) game.parts.push({ k: 'flame', x: f.x + rnd(-40, 40) * f.sc, y: f.y - rnd(40, 260) * f.sc, vx: rnd(-0.5, 0.5), vy: rnd(-3, -1), life: 18, max: 18, s: rnd(6, 10), c: '#ff6a1e' });
  }
  if (f.cbleed && f.cbleed.n > 0) {
    const b = f.cbleed; b.t++;
    if (b.t % 30 === 0) { b.n--; if (f.hp > 1 && fight) { f.hp = Math.max(1, f.hp - b.dmg); const w = mkWord('출혈 ' + b.dmg, f.x, f.y - 340 * f.sc, false); w.fill = '#ff3a3a'; w.size = 60; game.words.push(w); } for (let i = 0; i < 6; i++) game.parts.push({ k: 'spark', x: f.x, y: f.y - 180 * f.sc, vx: rnd(-5, 5), vy: rnd(-6, 2), life: 14, max: 14, c: '#c8141e', w: 4 }); }
  }
  if (f.cloneT > 0 && --f.cloneT <= 0 && f.minion && !f.minionDead) { f.hits = (f.maxHits || 3) - 1; minionHurt(f); }
  // 이단 점프 · 공중 대시
  if (grounded(f)) { f.usedDJ = false; f.usedAD = false; }
  if (f.state === 'jump' && !f.ride && inp) {
    if (pv === 'djump' && inp.pup && !f.usedDJ && f.sf > 4) { f.usedDJ = true; f.vy = (d.jump || -30) * 0.85 * (f.jpMul || 1); sfx('jump'); burst(f.x, f.y, 8, '#ffffff'); }
    if (pv === 'airdash') {
      const fwdP = f.facing === 1 ? inp.pright : inp.pleft;
      if (fwdP) { if (game.frame - (f.cxFwd || -99) < 14 && !f.usedAD) { f.usedAD = true; f.vx = 20 * f.facing; f.vy = Math.min(f.vy, -4); sfx('dash'); for (let i = 0; i < 6; i++) game.parts.push({ k: 'dust', x: f.x - f.facing * 40, y: f.y - 150 * f.sc, vx: -f.facing * rnd(3, 8), vy: rnd(-1, 1), life: 16, max: 16, s: rnd(0.7, 1.2) }); } f.cxFwd = game.frame; }
    }
  }
  if (game.training && f.idx === 1 && !f.minion) trainDummy(f);
  if (game.training && f.idx === 0 && !f.minion && !game.training.mission) f.gauge = 1000;
}
// 맞힌 뒤 효과 (combat.js 에서 부름)
export function charxAfterHit(att, def, p, dmg) {
  def.hurtT = game.frame;
  if (def.kbMul && def.kbMul !== 1) def.vx *= def.kbMul;
  const sk = p && p.cs;
  if (sk && def.hp > 0 && !def.mob && !def.minion) {
    if (sk.effect === 'poison') { def.poisonT = POISON_T; game.words.push(mkWord('독!', def.x, def.y - 380 * def.sc, false)); }
    else if (sk.effect === 'stun') { setState(def, 'dizzy'); def.sf = 0; def.stun = 60; def.vx = 0; }
    else if (sk.effect === 'bleed') def.cbleed = { n: 5, t: 0, dmg: Math.max(4, Math.round(sk.dmg * 0.12)) };
    else if (sk.effect === 'burn') { def.burnT = 120; game.words.push(mkWord('화상!', def.x, def.y - 380 * def.sc, false)); }
    else if (sk.effect === 'slow') { def.slowT = 120; game.words.push(mkWord('느려짐!', def.x, def.y - 380 * def.sc, false)); }
    else if (sk.effect === 'drain' && att && att.hp > 0) { const h = Math.round(dmg * 0.3); att.hp = Math.min(att.maxHp, att.hp + h); att.lag = Math.max(att.lag, att.hp); }
  }
  if (game.rule === 'vampire' && att && att.hp > 0 && dmg > 0 && !att.mob) { att.hp = Math.min(att.maxHp, att.hp + Math.round(dmg * 0.25)); att.lag = Math.max(att.lag, att.hp); }
  if (att && att.def && att.def.passive === 'drain' && att.hp > 0 && dmg > 0) { att.hp = Math.min(att.maxHp, att.hp + Math.round(dmg * 0.1)); att.lag = Math.max(att.lag, att.hp); }
  if (game.training && def === game.f[1]) {
    const tr = game.training; tr.combo = (game.frame - tr.lastT < 60 ? tr.combo : 0) + dmg; tr.lastT = game.frame; tr.last = dmg; tr.max = Math.max(tr.max || 0, tr.combo);
    const w = mkWord(String(dmg), def.x + rnd(-40, 40), def.y - 360 * def.sc, false); w.fill = '#ffe23c'; w.size = 70; w.max = 40; game.words.push(w);
  }
  if (game.mission) missionHit(att, def, p, dmg);   // 훈련 콤보가 갱신된 뒤에 셈
}
// 슈퍼아머: 강공격·특수 도중엔 안 밀림
const ARMOR_KEYS = { h: 1, ch: 1, jh: 1, s: 1, us: 1, ds: 1, cmf: 1, cmb: 1 };
export function armorHolds(def) { return def.def && def.def.passive === 'superarmor' && def.state === 'attack' && def.move && ARMOR_KEYS[def.mkey] && def.hp > 0; }
export function critMul(p) {
  const sk = p && p.cs; if (!sk || !sk.crit) return 1;
  return Math.random() * 100 < sk.crit ? 1.5 : 1;
}
// 쓰러지지 않는 경우: 훈련장·미션 허수아비 · 탈것 레이스
export function hpFloor(d) { return (game.training && d === game.f[1]) || (game.vrace && !d.mob) ? 1 : 0; }
export function speedX(f) { return (f.spMul || 1) * (f.slowT > 0 ? 0.6 : 1) * (f.buffT > 0 ? 1.2 : 1); }
// 훈련장 허수아비: 체력이 줄면 잠시 뒤 다시 꽉 참
function trainDummy(f) {
  if (f.hp < f.maxHp && game.frame - (f.hurtT || 0) > 90) { f.hp = f.maxHp; f.lag = f.maxHp; }
  f.gauge = 0;
}

// ---------------------------------------------------------------- 새 기술 종류
function own(f) { return f.minion ? f.team : f.idx; }
const PROJ = ['brocket', 'bbomb', 'hadoken', 'fwave', 'gshot', 'gcoin', 'tbullet', 'rrock', 'cskill', 'fireball', 'shard', 'javelin', 'bullet', 'ballbolt', 'rocket', 'mbeam', 'hbullet', 'hmissile', 'vboard', 'cvnet'];
const EXT = {
  trap(f, sk) {
    const mine = game.ents.filter((e) => e.type === 'ctrap' && !e.dead && e.owner === own(f));
    for (let i = 0; i < sk.count; i++) {
      if (mine.length >= 3) { const old = mine.shift(); old.dead = true; }
      const x = clamp(f.x + f.facing * (150 + i * 120) * f.sc, WALL_L + 20, WALL_R - 20), e = { type: 'ctrap', owner: own(f), sk, x, y: floorAtX(x), t: -i * 6, life: 720, r: Math.max(24, sk.size) * f.sc };
      game.ents.push(e); mine.push(e);
    }
  },
  warp(f, sk) {
    const o = oppOf(f.idx); if (!o) return;
    burst(f.x, f.y - 160 * f.sc, 14, sk.color);
    const side = o.x >= f.x ? 1 : -1, nx = clamp(o.x + side * 130 * Math.max(f.sc, o.sc), WALL_L, WALL_R);
    f.x = nx; f.y = Math.min(f.y, floorAtX(nx)); f.facing = o.x >= f.x ? 1 : -1; f.vx = 0;
    burst(f.x, f.y - 160 * f.sc, 18, sk.color); tone('sine', 1800, 400, 0.15, 0.08);
    const hb = hurtbox(o), box = [f.x + (f.facing > 0 ? 0 : -190 * f.sc), f.y - 300 * f.sc, 190 * f.sc, 300 * f.sc];
    if (hb && rectHit(hb, box) && !isInvul(o)) resolveHit(f, o, skillHit(sk), f.x, hb[0] + hb[2] / 2, hb[1] + hb[3] * 0.4);
  },
  reflect(f, sk) { game.ents.push({ type: 'creflect', owner: own(f), src: f, sk, t: 0, max: 60, r: 180 * f.sc, x: f.x, y: f.y - 170 * f.sc }); },
  clone(f, sk) {
    const m = spawnMinion(f.idx, f.x - f.facing * 90 * f.sc, f.facing); if (!m) return;
    m.def = Object.assign({}, m.def, { color: sk.color || f.def.color }); m.cloneT = 360; m.sc = m.baseSc = f.sc;
    burst(m.x, m.y - 160, 12, sk.color);
  },
  buff(f, sk) {
    f.buffT = 300; f.buffC = sk.color;
    const w = mkWord('강화!', f.x, f.y - 420 * f.sc, true); w.fill = sk.color; game.words.push(w);
    game.parts.push({ k: 'ring', x: f.x, y: f.y - 160 * f.sc, life: 14, max: 14, c: sk.color }); tone('triangle', 400, 1200, 0.3, 0.1);
  }
};
const U = {
  ctrap(e) {
    e.t++; e.life--;
    if (e.life <= 0) { e.dead = true; burst(e.x, e.y - 10, 6, e.sk.color); return; }
    if (e.t < 24) return;
    const o = game.f[e.owner], d = oppOf(e.owner), hb = hurtbox(d);
    if (hb && e.x + e.r > hb[0] && e.x - e.r < hb[0] + hb[2] && e.y > hb[1] && e.y - e.r * 2 < hb[1] + hb[3] && !isInvul(d)) {
      e.dead = true; burst(e.x, e.y - 30, 22, e.sk.color); game.shake = Math.max(game.shake, 9); sfx(skillSfx(e.sk)[1]);
      resolveHit(o, d, Object.assign(skillHit(e.sk), { low: true }), e.x, e.x, e.y - 60);
    }
  },
  creflect(e) {
    e.t++; const f = e.src; if (f) { e.x = f.x; e.y = f.y - 170 * f.sc; }
    if (e.t > e.max || !f || f.hp <= 0) { e.dead = true; return; }
    game.ents.forEach((p) => {
      if (p === e || p.dead || p.owner === e.owner || p.owner === -1 || PROJ.indexOf(p.type) < 0 || (p.type === 'cskill' && p.kind !== 'shot')) return;
      if (Math.abs(p.x - e.x) < e.r && Math.abs(p.y - e.y) < e.r) {
        p.owner = e.owner; p.halfDmg = true; p._tgt = null; if (p.vx) p.vx = -p.vx; if (p.dir != null) p.dir = -p.dir; if (p.trail) p.trail = []; if (p.home) { p.home = false; }
        if (p.tgt != null) p.tgt = 1 - e.owner;
        burst(p.x, p.y, 10, e.sk.color); sfx('clang');
        game.words.push(mkWord('반사!', p.x, p.y - 80, false));
      }
    });
  },
  // 필살기 만들기
  csuper(e) {
    const o = game.f[e.owner], d = oppOf(e.owner), sx = e.sx;
    if (!o || !d) { endSuper(e, o, d); return; }
    e.t++;
    if (sx.zoom) game.focus = { x: e.fx != null ? e.fx : d.x, y: e.fy != null ? e.fy : d.y - 200, t: e.t, c: sx.color };
    if (sx.kind === 'barrage' || sx.kind === 'grabx') grabSuper(e, o, d, sx);
    else if (sx.kind === 'beam') beamSuper(e, o, d, sx);
    else meteorSuper(e, o, d, sx);
  },
  cmeteor(e) {
    if (e.delay > 0) { e.delay--; return; }
    e.vy += 1.4; e.y += e.vy; e.x += e.vx; e.rot += 0.2;
    if (e.t++ % 2 === 0) game.parts.push({ k: 'flame', x: e.x + rnd(-14, 14), y: e.y - 30, vx: rnd(-1, 1), vy: rnd(-3, -1), life: 16, max: 16, s: rnd(8, 14), c: e.c });
    const fl = floorAtX(clamp(e.x, WALL_L, WALL_R)), o = game.f[e.owner], d = oppOf(e.owner), hb = hurtbox(d);
    let hit = e.y >= fl - 10;
    if (!hit && hb && e.x + e.r > hb[0] && e.x - e.r < hb[0] + hb[2] && e.y + e.r > hb[1] && e.y - e.r < hb[1] + hb[3]) hit = true;
    if (hit) {
      e.dead = true; burst(e.x, Math.min(e.y, fl - 10), 20, e.c); game.shake = Math.max(game.shake, 12); sfx('boom');
      if (hb && Math.abs(hb[0] + hb[2] / 2 - e.x) < e.r + hb[2] / 2 + 60 && hb[1] + hb[3] > Math.min(e.y, fl) - 200 && !isInvul(d)) resolveHit(o, d, { dmg: e.dmg, hs: 22, bs: 14, kb: 6, launch: e.last ? -20 : -9, stop: 8, word: e.last ? '피니시!' : '쾅', sfx: 'boom', big: true, chip: Math.round(e.dmg / 3), superHit: true, noScale: true }, e.x, e.x, Math.min(e.y, fl) - 100);
    }
  }
};
function endSuper(e, o, d) {
  e.dead = true; game.timeScale = 1; game.focus = null;
  if (o) { o.poseOver = null; if (o.state === 'attack' && o.move && o.move.super) o.mf = Math.max(o.mf, o.move.total - 2); }
  if (d && d.state === 'seized') { setState(d, 'air'); d.vy = -14; d.vx = (d.x >= (o ? o.x : 0) ? 1 : -1) * 12; d.airInvul = true; }
}
const POSES = ['PUNCH_H', 'KICK_H', 'SLASH_H', 'PUNCH_H2', 'AIRK', 'PALM'];
function grabSuper(e, o, d, sx) {
  const per = e.per;
  if (e.ph === 'go') {
    o.poseOver = 'LUNGE';
    o.x = clamp(o.x + o.facing * 34, WALL_L, WALL_R);
    if (e.t % 2 === 0) game.parts.push({ k: 'dust', x: o.x - o.facing * 40, y: o.y - rnd(20, 200) * o.sc, vx: -o.facing * 6, vy: 0, life: 12, max: 12, s: rnd(0.8, 1.3) });
    const hb = hurtbox(d), ab = [o.x - 90 * o.sc, o.y - 320 * o.sc, 180 * o.sc, 320 * o.sc];
    if (hb && rectHit(hb, ab) && d.hp > 0 && !isInvul(d)) {
      e.ph = 'hit'; e.t = 0; setState(d, 'seized'); d.vx = d.vy = 0; d.move = null; d.mkey = null; d.airInvul = false; d.wallBlast = false;
      e.fx = d.x; e.fy = d.y - 200; if (sx.slow) game.timeScale = 0.55; game.slowAcc = 0;
      game.words.push(mkWord(sx.kind === 'grabx' ? '잡았다!' : '걸렸다!', d.x, d.y - 420, true)); sfx('whoosh');
      return;
    }
    if (e.t > (sx.kind === 'grabx' ? 14 : 24) || o.x <= WALL_L + 1 || o.x >= WALL_R - 1) { game.words.push(mkWord('빗나감…', o.x, o.y - 380, false)); endSuper(e, o, d); }
    return;
  }
  // 연타
  const gap = Math.max(5, Math.floor(70 / sx.hits));
  if (sx.kind === 'grabx') {
    const lift = Math.min(1, e.t / 20);
    d.x = o.x + o.facing * 90 * o.sc; d.y = Math.min(floorAtX(d.x), GROUND) - lift * 220; o.poseOver = 'SKY';
  } else { d.x = clamp(o.x + o.facing * 110 * o.sc, WALL_L, WALL_R); o.poseOver = POSES[Math.floor(e.t / gap) % POSES.length]; }
  if (e.t % gap === 0 && e.n < sx.hits) {
    e.n++;
    const last = e.n >= sx.hits, hb = hurtbox(d) || [d.x - 40, d.y - 300, 80, 300], hx = hb[0] + hb[2] / 2 + rnd(-30, 30), hy = hb[1] + hb[3] * rnd(0.2, 0.7);
    if (last && sx.kind === 'grabx') { d.y = floorAtX(d.x); game.shake = 30; }
    directDmg(o, d, per, last ? '피니시!' : e.n + 'HIT', last, hx, hy);
    for (let i = 0; i < (last ? 30 : 10); i++) game.parts.push({ k: 'spark', x: hx, y: hy, vx: rnd(-14, 14), vy: rnd(-14, 8), life: 18, max: 18, c: i % 2 ? sx.color : '#ffffff', w: last ? 7 : 5 });
    if (last || d.hp <= 0) { endSuper(e, o, d); return; }
  }
  if (e.t > 400) endSuper(e, o, d);
}
function beamSuper(e, o, d, sx) {
  o.poseOver = 'HADO';
  const dur = 110, gap = Math.max(6, Math.floor(dur / sx.hits));
  e.bx = o.pts ? o.pts[8] : o.x + o.facing * 100 * o.sc; e.by = o.pts ? o.pts[9] : o.y - 230 * o.sc;
  if (e.t === 1) { sfx('boom'); game.flash = 4; if (sx.slow) { game.timeScale = 0.7; game.slowAcc = 0; } }
  e.fx = (e.bx + (o.facing > 0 ? W : 0)) / 2; e.fy = e.by;
  const hb = hurtbox(d), h = 150 * o.sc, box = o.facing > 0 ? [e.bx, e.by - h / 2, W - e.bx, h] : [0, e.by - h / 2, e.bx, h];
  if (e.t % gap === 0 && e.n < sx.hits) {
    e.n++;
    const last = e.n >= sx.hits;
    if (hb && rectHit(hb, box) && !isInvul(d)) resolveHit(o, d, { dmg: e.per, hs: 26, bs: 16, kb: last ? 16 : 1, launch: last ? -18 : undefined, stop: last ? 14 : 2, word: last ? '피니시!' : '', sfx: last ? 'boom' : 'zap', big: last, chip: Math.round(e.per / 3), superHit: true, noScale: true, wallBlast: last }, o.x, hb[0] + hb[2] / 2, e.by);
  }
  if (e.t >= dur) endSuper(e, o, d);
}
function meteorSuper(e, o, d, sx) {
  o.poseOver = 'SKY';
  const gap = Math.max(6, Math.floor(110 / sx.hits));
  if (e.t === 1 && sx.slow) { game.timeScale = 0.8; game.slowAcc = 0; }
  if (e.t % gap === 1 && e.n < sx.hits) {
    e.n++;
    const tx = clamp(d.x + rnd(-120, 120), WALL_L + 30, WALL_R - 30);
    game.ents.push({ type: 'cmeteor', owner: e.owner, x: tx - o.facing * 260, y: -140, vx: o.facing * 8, vy: 10, r: 46, rot: 0, t: 0, c: sx.color, dmg: e.per, last: e.n >= sx.hits, cine: true });
    tone('sawtooth', 600, 200, 0.2, 0.05);
  }
  e.fx = d.x; e.fy = d.y - 200;
  if (e.n >= sx.hits && !game.ents.some((m) => m.type === 'cmeteor' && !m.dead)) endSuper(e, o, d);
  if (e.t > 260) endSuper(e, o, d);
}
const SP = {
  csuper(f) {
    const mv = f.move, sx = mv && mv.csx; if (!sx) return;
    game.ents.push({ type: 'csuper', owner: f.idx, sx, t: 0, n: 0, ph: sx.kind === 'barrage' || sx.kind === 'grabx' ? 'go' : 'run', per: mv.perHit || 40 });
  }
};
export function installCharX() { Object.assign(SPAWN, SP); Object.assign(UPD, U); Object.assign(CSKILL_EXT, EXT); }
