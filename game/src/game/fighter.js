// v1 game.js 에서 옮겨 온 모듈 (Phaser 버전에 맞게 정리)
import { sfx, tone, voice } from '../core/audio.js';
import { cmdMove } from './hayate.js';
import { flareReq } from './flare.js';
import { dismount, heliBox, isFlying, moveOf, rideReq } from './vehicle.js';
import { vbRoundStart } from './vbattle.js';
import { gamblerSetup } from './gambler.js';
import { charxSetup } from './charx.js';
import { applyPal, applyRule, eventsInit, pickRoundRule } from './rules.js';
import { raceStart } from './race.js';
import { achAdd, human } from './achieve.js';
import { GRAV, GROUND, WALL_L, WALL_R } from '../core/const.js';
import { EMPTY } from '../core/controls.js';
import { clamp, rectHit } from '../core/util.js';
import { DEFS } from '../data/characters.js';
import { P } from '../data/poses.js';
import { AI_LV } from './ai.js';
import { resolveHit } from './combat.js';
import { SPAWN, countEnts, countSkill } from './spawn.js';
import { baseOf } from '../chars/roster.js';
import { game } from './state.js';
let hitSeq = 1;
import { rifle, scheduleItem } from './world.js';
import { GTHROW, WPLACE } from '../data/characters.js';
import { wallBlocksMelee } from './wall.js';

export function makeFighter(idx, key) {
  var d = DEFS[key];
  return {
    idx: idx, key: key, def: d, x: idx === 0 ? 560 : 1360, y: GROUND, vx: 0, vy: 0, facing: idx === 0 ? 1 : -1,
    hp: 1000, maxHp: 1000, lag: 1000, lagHold: 0, gauge: 0, state: 'idle', sf: 0, stun: 0, move: null, mkey: null, mf: 0,
    hitDone: false, hitConfirm: false, chainN: 0, invul: 0, airInvul: false, juggle: 0, comboTaken: 0, comboN: 0, comboT: 0,
    flash: 0, poisonT: 0, rifle: null, lastBackPress: -99, lastAtkPress: -99, sc: 1, giantT: 0, wallBlast: false, ghosts: [], trail: [], lastFwd: -99, lastBack: -99, dashDir: 0, inp: EMPTY, pts: null
  };
}
export function newMatch() {
  game.wave = null; game.mobs = []; game.minions = [];
  game.wins = [0, 0]; game.round = 1; game.revived = [false, false];
  game.f = [makeFighter(0, game.sel[0]), makeFighter(1, game.sel[1])];
  startRound();
}
export function startRound() {
  var g0 = game.f[0].gauge, g1 = game.f[1].gauge;
  game.tsunami = null; game.asx = null; game.camZoom = null; pickRoundRule();   // 규칙 룰렛 (미러 매치는 캐릭터를 만들기 전에 정해야 함)
  game.f = [makeFighter(0, game.sel[0]), makeFighter(1, game.rule === 'mirror' ? game.sel[0] : game.sel[1])];
  game.f[0].gauge = g0; game.f[1].gauge = g1; game.minions = [];
  if (plats().length) { game.f[0].x = 200; game.f[1].x = 1720; }
  applySpawn(game.f[0], 'P1'); applySpawn(game.f[1], 'P2');
  var LV = AI_LV[game.aiLv];
  if (game.ai && (LV.mul || LV.hpMul)) { var mb = game.f[1]; mb.maxHp = mb.hp = mb.lag = 1000 * (LV.hpMul || LV.mul); mb.dmgMul = LV.dmgMul || LV.mul; }
  game.f.forEach(gamblerSetup);   // 겜블러: 체력 2/3 · 데미지 절반
  game.f.forEach(charxSetup);     // 편집한 캐릭터: 능력치 · 패시브 · 키
  game.f.forEach(applyPal);       // 업적으로 연 색 팔레트
  applyRule(); eventsInit();
  game.focus = null;
  game.ents = []; game.parts = []; game.words = []; game.lines = [];
  game.timer = 150 * 60; game.hitstop = 0; game.timeScale = 1; game.cine = null; game.buf = []; game.winner = -1;
  game.mode = 'intro'; game.t = 0; game.ov = null; game.timeout = false;
  game.item = null; game.cracks = []; scheduleItem();
  if (game.vbattle) vbRoundStart();
  if (game.vrace) raceStart();
}
export function applySpawn(f, label) {
  var sp = game.spawns && game.spawns[label];
  if (!sp) return;
  f.x = clamp(sp.x, WALL_L, WALL_R); f.y = Math.min(GROUND, sp.y);
}
export function setState(f, s) { if (f.state !== s) { f.state = s; f.sf = 0; } }
export var NOPLAT = [];
export function plats() { return game.plats || NOPLAT; }
export function floorOf(f) {
  var fl = GROUND, P = plats(), hw = 30 * (f.sc || 1);
  for (var i = 0; i < P.length; i++) { var q = P[i]; if (f.x > q.x0 - hw && f.x < q.x1 + hw && f.y <= q.top + 2 && q.top < fl) fl = q.top; }
  return fl;
}
export function floorAtX(x) {
  var fl = GROUND, P = plats();
  for (var i = 0; i < P.length; i++) { var q = P[i]; if (x > q.x0 - 26 && x < q.x1 + 26 && q.top < fl) fl = q.top; }
  return fl;
}
export function blockPush(f, px) {
  var P = plats(), hw = 30 * (f.sc || 1);
  for (var i = 0; i < P.length; i++) {
    var q = P[i];
    if (!q.thin && f.y > q.top + 2 && f.y - 300 * (f.sc || 1) < q.bottom && f.x + hw > q.x0 && f.x - hw < q.x1) {
      if (px <= (q.x0 + q.x1) / 2) f.x = q.x0 - hw; else f.x = q.x1 + hw;
    }
  }
}
export function grounded(f) { return f.y >= floorOf(f) - 0.5; }
export function toNeutral(f) {
  f.frozen = false;
  f.move = null; f.mkey = null; f.chainN = 0;
  if (grounded(f) || (f.ride && isFlying(f))) { setState(f, f.inp.down && !f.ride ? 'crouch' : 'idle'); f.vx = 0; } else setState(f, 'jump');
}
export function faceOpp(f, o) { if (o.dummy) return; if (Math.abs(o.x - f.x) > 4) f.facing = o.x > f.x ? 1 : -1; }

// ---------------------------------------------------------------- moves
export function requested(f, inp) {
  var air = !grounded(f) && f.state !== 'attack' || (f.state === 'attack' && f.move && (f.move.air || (f.move.rise && !grounded(f))));
  if (inp.psp || (inp.ph && inp.s) || (inp.ps && inp.h)) {
    if (f.gauge >= 1000 && grounded(f)) return 'sp';
  }
  var rr = rideReq(f, inp, air); if (rr === 'none') return null; if (rr) return rr;
  var flr = flareReq(f, inp, air); if (flr === 'none') return null; if (flr) return flr;
  if (air && f.dpAir && f.def.moves.hslam && inp.down && (inp.pl || inp.ph)) return 'hslam';
  if (!air) { var cm = cmdMove(f, inp); if (cm && f.def.moves[cm]) return cm; }
  if (inp.ps && inp.up) return 'us';
  if (inp.ps && !air) return inp.up ? 'us' : inp.down ? 'ds' : 's';
  if (inp.ph) return air ? 'jh' : inp.down ? 'ch' : 'h';
  if (inp.pl) return air ? 'jl' : inp.down ? 'cl' : 'l';
  return null;
}
export function startMove(f, key) {
  if (key === 'sp' && f.ride) dismount(f, 'park');
  var mv = moveOf(f, key);
  if (key === 'h' && f.grenade) { mv = GTHROW; key = 'gthrow'; }
  else if (key === 'h' && f.wallItem) { mv = WPLACE; key = 'wplace'; }
  if (key === 'l' || key === 'cl') f.chainN++; else f.chainN = 0;
  setState(f, 'attack'); f.state = 'attack'; f.sf = 0;
  f.move = mv; f.mkey = key; f.mf = 0; f.chargeT = null; f.hitDone = false; f.hitConfirm = false; f.hitId = ++hitSeq; f.trail = [];
  f.altAnim = mv.anim2 && f.chainN % 2 === 0;
  if (!mv.air) f.vx = 0;
  if (mv.startSfx) sfx(mv.startSfx);
  if (mv.voice) voice(mv.voice);
  if (key === 'dpl' || key === 'dph' || key === 'us') { if (f.def.moves.hslam) f.dpAir = true; }
  if (key === 'hslam') f.dpAir = false;
  if (mv.multi && mv.parts && mv.parts[0]) f.move = mv.parts[0];
  if (key === 'sp') {
    f.gauge = 0; game.cine = { owner: f.idx, t: 0, len: mv.cine, title: mv.title };
    if (human(f)) achAdd('super10');
    sfx('super'); game.flash = 6;
  }
}
export var BUSY = { gravity: { s: 'gstone', ds: 'gfield', us: 'glift' }, assassin: { s: 'aknife', us: 'akfall' }, water: { s: 'wbubble', ds: 'wwave', us: 'wgeyser' }, bomber: { s: 'bbomb', ds: 'bchain', h: 'brocket' }, flare: { h: 'fwave' }, hayate: { s: 'hadoken' }, replica: { s: 'rcThrow', ds: 'rcPunch', us: 'rcUp' }, mecha: { s: 'drone', ds: 'mine' }, volt: { s: 'ballbolt', us: 'thunder' }, nature: { s: 'net', us: 'vspike', ds: 'tree' }, orange: { s: 'fireball' }, grey: { s: 'shard', ds: 'spikewave' }, ice: { s: 'javelin', us: 'cage', ds: 'vortex' } };
export function projBusy(f, r) {
  var mv = f.def.moves[r]; if (mv && mv.custom) return countSkill(f.idx, r) > 0;
  var bk = baseOf(f.key), b = BUSY[bk], mx = (BUSY_MAX[bk] && BUSY_MAX[bk][r]) || 1; return !!(b && b[r] && countEnts(b[r], f.idx) >= mx); }
// 동시에 둘 수 있는 개수 (기본 1개)
export var BUSY_MAX = { mecha: { ds: 3 }, bomber: { s: 2, h: 2 }, water: { s: 2 } };
export function tryAttack(f, o, inp) {
  var r = requested(f, inp);
  if (!r) return false;
  if (projBusy(f, r) || !moveOf(f, r)) return false;
  startMove(f, r); return true;
}
export function runMove(f, o, inp) {
  var mv = f.move, mf = f.mf;
  if (!mv) { toNeutral(f); return; }   // 기술 없이 공격 상태로 남는 경우 (멈춤 방지)
  if (mv.charge && mf === mv.charge) {
    if (mf === mv.charge && f.chargeT == null) f.chargeT = 0;
    if (inp.s && f.chargeT < 60) { f.chargeT++; if (f.chargeT % 12 === 0) tone('sine', 400 + f.chargeT * 12, 400 + f.chargeT * 12, 0.05, 0.08); if (grounded(f)) f.vx *= 0.6; return; }
  }
  if (mv.gthrow && mf === 6 && inp.h && (f.chargeT || 0) < 60) {
    f.chargeT = (f.chargeT || 0) + 1; if (f.chargeT % 12 === 0) tone('sine', 300 + f.chargeT * 10, 300 + f.chargeT * 10, 0.05, 0.08);
    if (grounded(f)) f.vx *= 0.6; return;
  }
  if (mv.vx) {
    var moved = false;
    for (var i = 0; i < mv.vx.length; i++) if (mf >= mv.vx[i][0] && mf < mv.vx[i][1]) { f.vx = mv.vx[i][2] * f.facing; moved = true; }
    if (!moved && grounded(f)) f.vx *= 0.6;
  } else if (grounded(f)) f.vx *= 0.6;
  if (mv.hover && mf >= mv.hover[0] && mf < mv.hover[1] && f.vy > -GRAV) f.vy = -GRAV + 0.35;
  if (mv.freeCancel && mf >= mv.freeCancel[0]) { var fcr = requested(f, inp); if (fcr && mv.freeCancel[1].indexOf(fcr) >= 0) { startMove(f, fcr); return; } }
  if (mv.rise && mf === mv.rise[0]) { f.vy = mv.rise[1] * Math.sqrt(f.sc || 1); f.y -= 1; }
  if (mv.spawn && mf === mv.spawn.f) { var n0 = game.ents.length; SPAWN[mv.spawn.fn](f, o); for (var si = n0; si < game.ents.length; si++) if (!game.ents[si].srcK) game.ents[si].srcK = f.mkey; }
  if (mv.kiCharge && mf < mv.kiCharge && f.pts && mf % 2 === 0) {
    for (var kq = 0; kq < 2; kq++) { var ka = Math.random() * 6.28, kr = 50 + Math.random() * 30; game.parts.push({ k: 'spark', x: f.pts[8] + Math.cos(ka) * kr, y: f.pts[9] + Math.sin(ka) * kr, vx: -Math.cos(ka) * kr / 7, vy: -Math.sin(ka) * kr / 7 - 3, life: 8, max: 8, c: kq ? '#ffffff' : '#7fd0ff', w: 4 }); }
  }
  if (mv.fist && mf >= mv.fist[0] && mf < mv.fist[1] && f.pts) game.parts.push({ k: 'flame', x: f.pts[8] + (Math.random() - 0.5) * 16, y: f.pts[9] + (Math.random() - 0.5) * 16, vx: (Math.random() - 0.5) * 2, vy: -1 - Math.random() * 2, life: 14, max: 14, s: 8 + Math.random() * 6, c: '#8fd8ff' });
  if (mv.multi) {
    var base = mv.partsBase || mv;
    for (var wi = 0; wi < base.multi.length; wi++) if (mf === base.multi[wi][0]) { f.move = mv = base.parts[wi] || base; f.hitDone = false; f.hitId = ++hitSeq; }
    for (var wj = 0; wj < base.multi.length; wj++) if (!f.hitDone && mf >= base.multi[wj][0] && mf < base.multi[wj][1]) { checkMelee(f, o); if (f.state !== 'attack') return; }
  } else if (mv.hit && !f.hitDone && mf >= mv.hit[0] && mf < mv.hit[1]) { checkMelee(f, o); if (f.state !== 'attack') return; }
  if (f.hitConfirm && mv.chain && mf >= mv.cancel) {
    var r = requested(f, inp);
    if (r && mv.chain.indexOf(r) >= 0 && !((r === 'l' || r === 'cl') && f.chainN >= 3)) {
      if (!projBusy(f, r)) {
        startMove(f, r); return;
      }
    }
  }
  f.mf++;
  if (f.mf >= mv.total) { if ((mv.air || mv.rise) && !grounded(f) && !(f.ride && isFlying(f))) { f.move = null; setState(f, 'jump'); } else toNeutral(f); }
}
export function moveBox(f) {
  var b = f.move.box, k = f.sc;
  return f.facing === 1 ? [f.x + b[0] * k, f.y + b[1] * k, b[2] * k, b[3] * k] : [f.x - (b[0] + b[2]) * k, f.y + b[1] * k, b[2] * k, b[3] * k];
}
export function hurtbox(f) {
  var r = hurtbox0(f); if (!r || f.sc === 1) return r;
  var k = f.sc; return [f.x + (r[0] - f.x) * k, f.y + (r[1] - f.y) * k, r[2] * k, r[3] * k];
}
export function hurtbox0(f) {
  var s = f.state;
  if (f.ride && isFlying(f) && s !== 'seized') return heliBox(f);   // 헬기는 기체 전체가 맞는 곳
  if (s === 'down' || s === 'getup' || s === 'ko' || s === 'seized') return null;
  if (s === 'crouch' || (s === 'block' && f.crouchBlock) || (s === 'attack' && f.move && f.move.crouch)) return [f.x - 45, f.y - 190, 90, 190];
  if (s === 'air') return [f.x - 70, f.y - 270, 140, 220];
  if (s === 'jump' || (s === 'attack' && f.move && f.move.air)) return [f.x - 42, f.y - 300, 84, 250];
  if (s === 'attack' && f.mkey === 'ds' && baseOf(f.key) === 'orange' && !f.move.custom) return [f.x - 40, f.y - 250, 110, 250];
  return [f.x - 45, f.y - 325, 90, 325];
}
export function isInvul(f) {
  if (f.invul > 0 || f.airInvul) return true;
  if (f.state === 'down' || f.state === 'getup' || f.state === 'ko' || f.state === 'seized') return true;
  if (f.state === 'attack' && f.move && f.move.invul && f.mf >= f.move.invul[0] && f.mf < f.move.invul[1]) return true;
  return false;
}
export function checkMelee(f, o) {
  if (wallBlocksMelee(f, o)) return;
  if (game.wave && !f.mob) {
    if (f.hitList == null || f.hitListId !== f.hitId) { f.hitList = []; f.hitListId = f.hitId; }
    var any = false;
    game.mobs.slice().forEach(function (m) {
      if (f.state !== 'attack' || m.mobDead || f.hitList.indexOf(m) >= 0) return;
      var hb2 = hurtbox(m); if (!hb2) return;
      var ab2 = moveBox(f); if (!rectHit(ab2, hb2)) return;
      var r2 = resolveHit(f, m, f.move, f.x, (Math.max(ab2[0], hb2[0]) + Math.min(ab2[0] + ab2[2], hb2[0] + hb2[2])) / 2, (Math.max(ab2[1], hb2[1]) + Math.min(ab2[1] + ab2[3], hb2[1] + hb2[3])) / 2);
      if (r2 !== 'none') { f.hitList.push(m); any = true; }
    });
    if (any) f.hitConfirm = true;
    return;
  }
  // 래플리커 분신(AI)도 맞을 수 있다 (같은 편은 제외)
  if (game.minions && game.minions.length) {
    var team = f.minion ? f.team : f.idx;
    if (f.hitList == null || f.hitListId !== f.hitId) { f.hitList = []; f.hitListId = f.hitId; }
    game.minions.slice().forEach(function (m) {
      if (f.state !== 'attack' || m === o || m.team === team || m.minionDead || f.hitList.indexOf(m) >= 0) return;
      var hb3 = hurtbox(m); if (!hb3) return;
      var ab3 = moveBox(f); if (!rectHit(ab3, hb3)) return;
      var r3 = resolveHit(f, m, f.move, f.x, (Math.max(ab3[0], hb3[0]) + Math.min(ab3[0] + ab3[2], hb3[0] + hb3[2])) / 2, (Math.max(ab3[1], hb3[1]) + Math.min(ab3[1] + ab3[3], hb3[1] + hb3[3])) / 2);
      if (r3 !== 'none') { f.hitList.push(m); if (r3 !== 'parry') f.hitConfirm = true; }
    });
    if (f.state !== 'attack') return;
  }
  var hb = hurtbox(o); if (!hb) return;
  var ab = moveBox(f);
  if (!rectHit(ab, hb)) return;
  var x0 = Math.max(ab[0], hb[0]), x1 = Math.min(ab[0] + ab[2], hb[0] + hb[2]);
  var y0 = Math.max(ab[1], hb[1]), y1 = Math.min(ab[1] + ab[3], hb[1] + hb[3]);
  var r = resolveHit(f, o, f.move, f.x, (x0 + x1) / 2, (y0 + y1) / 2);
  if (r !== 'none') { f.hitDone = true; if (r !== 'parry') f.hitConfirm = true; }
}
export function thinUnder(f) {
  var P = plats(), hw = 30 * (f.sc || 1);
  for (var i = 0; i < P.length; i++) { var q = P[i]; if (q.thin && f.x > q.x0 - hw && f.x < q.x1 + hw && Math.abs(f.y - q.top) < 1) return q; }
  return null;
}

