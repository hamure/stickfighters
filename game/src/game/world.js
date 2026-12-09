// v1 game.js 에서 옮겨 온 모듈 (Phaser 버전에 맞게 정리)
import { noise, sfx, tone, voice } from '../core/audio.js';
import { GRAV, GROUND, W, WALL_L, WALL_R } from '../core/const.js';
import { EMPTY, INP } from '../core/controls.js';
import { clamp, ease, rectHit, rnd, seeded, sgn } from '../core/util.js';
import { CINFO, MOBT, POISON_T, POISON_TOTAL } from '../data/characters.js';
import { PO, lerpPose, poseAt } from '../data/poses.js';
import { aiInput } from './ai.js';
import { counterStrike } from './combat.js';
import { UPD, poison } from './entities.js';
import { blockPush, faceOpp, floorAtX, floorOf, grounded, hurtbox, plats, runMove, setState, thinUnder, toNeutral, tryAttack } from './fighter.js';
import { burst, mkWord, shatter, updateFx } from './fx.js';
import { allF, oppOf } from './spawn.js';
import { baseOf, weaponFor } from '../chars/roster.js';
import { tsunamiStep } from './water.js';
import { asxStep } from './assassin.js';
import { game } from './state.js';
import { wavePlayerDown, waveStep } from './wave.js';
import { physicsStep } from './physics.js';
import { lockInput, minionCleanup, minionStep } from './replica.js';
import { cmdBlocksCounter, hayateWatch, seizeWatch, trackCmd } from './hayate.js';
import { bleedAll, flareWatch } from './flare.js';
import { gamblerWatch, speedMul } from './gambler.js';
import { charxWatch } from './charx.js';
import { eventStep, itemDelay, revInp, viewColor } from './rules.js';
import { raceStep } from './race.js';
import { missionStep } from './mission.js';
import { achRoundWin } from './achieve.js';
import { VB_CRATES, CRATE_NAME, vbCrate, vbStep } from './vbattle.js';
import { VEH, VKINDS, isFlying, mount, rideAdjust, rideControl, rideStep, rideView, rideWrap } from './vehicle.js';
import { grantWall, wallClamp } from './wall.js';

export function updateFighter(f, o, inp) {
  charxWatch(f, inp);
  trackCmd(f, inp);
  hayateWatch(f);
  flareWatch(f); bleedAll(f); gamblerWatch(f);
  if (f.cloneLock > 0) { f.cloneLock--; inp = lockInput(inp); f.inp = inp; }
  f.sf++;
  if (f.invul > 0) f.invul--;
  if (f.flash > 0) f.flash--;
  if (f.poisonT > 0) {
    f.poisonT--;
    if (f.hp > 1 && game.mode === 'fight') f.hp = Math.max(1, f.hp - POISON_TOTAL / POISON_T);
    if (f.poisonT % 6 === 0) game.parts.push({ k: 'flame', x: f.x + rnd(-40, 40) * f.sc, y: f.y - rnd(0, 60), vx: rnd(-0.4, 0.4), vy: rnd(-2, -0.8), life: 22, max: 22, s: rnd(4, 8), c: '#b45ae6' });
  }
  if (f.giantT > 0) { f.giantT--; if (f.giantT === 0) { tone('sine', 900, 200, 0.4, 0.3); game.words.push(mkWord('원래대로', f.x, f.y - 420, false)); } }
  f.sc += ((f.giantT > 0 ? 2 : (f.baseSc || 1)) - f.sc) * 0.15; if (Math.abs(f.sc - Math.round(f.sc)) < 0.003) f.sc = Math.round(f.sc);
  var fwdP = f.facing === 1 ? inp.pright : inp.pleft, backP = f.facing === 1 ? inp.pleft : inp.pright;
  if (backP) f.lastBackPress = game.frame;
  if (inp.pl || inp.ph) f.lastAtkPress = game.frame;
  var cStart = !f.mob && !cmdBlocksCounter(f) && grounded(f) && game.frame - f.lastBackPress <= 6 && game.frame - f.lastAtkPress <= 6 && (inp.pl || inp.ph || backP);
  if (cStart && (f.state === 'idle' || f.state === 'walk' || f.state === 'crouch' ||
      (f.state === 'attack' && f.mf <= 6 && f.move && !f.move.super && !f.move.air && !f.move.spawn))) {
    f.move = null; f.mkey = null; setState(f, 'counter'); f.sf = 0; f.vx = 0; f.lastAtkPress = -99;
    tone('triangle', 900, 1400, 0.08, 0.15);
  }
  switch (f.state) {
    case 'idle': case 'walk': case 'crouch':
      if (f.ride) { rideControl(f, inp, function () { return tryAttack(f, o, inp); }); break; }
      faceOpp(f, o);
      f.comboTaken = 0; f.juggle = 0; f.airInvul = false;
      if (tryAttack(f, o, inp)) break;
      var fwd = f.facing === 1 ? inp.right : inp.left, back = f.facing === 1 ? inp.left : inp.right;
      if (inp.up) {
        var slow = f.poisonT > 0 ? 2 / 3 : 1;
        setState(f, 'jump'); f.vy = f.def.jump * (f.awake ? 1.2 : 1) * (f.jpMul || 1); f.vx = (fwd ? 7.5 * f.facing : back ? -6.5 * f.facing : 0) * slow * speedMul(f); f.y -= 1; sfx('jump'); break;
      }
      if (fwdP) { if (game.frame - f.lastFwd < 14) { setState(f, 'dash'); f.dashDir = 1; f.vx = 19 * f.facing * (f.poisonT > 0 ? 2 / 3 : 1); sfx('dash'); f.lastFwd = -99; break; } f.lastFwd = game.frame; }
      if (backP) { if (game.frame - f.lastBack < 14) { setState(f, 'dash'); f.dashDir = -1; f.vx = -17 * f.facing * (f.poisonT > 0 ? 2 / 3 : 1); f.invul = 8; sfx('dash'); f.lastBack = -99; break; } f.lastBack = game.frame; }
      if (inp.down) { setState(f, 'crouch'); f.vx = 0; }
      else if (fwd) { setState(f, 'walk'); f.vx = f.def.walk * speedMul(f) * f.facing * (f.poisonT > 0 ? 2 / 3 : 1); f.walkDir = 1; }
      else if (back) { setState(f, 'walk'); f.vx = -f.def.back * speedMul(f) * f.facing * (f.poisonT > 0 ? 2 / 3 : 1); f.walkDir = -1; }
      else { setState(f, 'idle'); f.vx = 0; }
      break;
    case 'dash':
      f.vx *= 0.88;
      if (f.dashDir === 1 && f.sf > 6 && tryAttack(f, o, inp)) break;
      if (f.sf >= (f.dashDir === 1 ? 16 : 14)) toNeutral(f);
      break;
    case 'jump':
      tryAttack(f, o, inp);
      break;
    case 'attack':
      runMove(f, o, inp);
      break;
    case 'hit':
      f.vx *= 0.82;
      if (f.sf >= f.stun) toNeutral(f);
      break;
    case 'block':
      f.vx *= 0.8;
      if (f.sf >= f.stun) toNeutral(f);
      break;
    case 'air':
      break;
    case 'down':
      f.vx *= 0.8;
      if (f.sf >= 42) { setState(f, 'getup'); }
      break;
    case 'getup':
      if (f.sf >= 18) { f.invul = 6; f.juggle = 0; f.airInvul = false; f.comboTaken = 0; toNeutral(f); }
      break;
    case 'counter': f.vx = 0; if (f.sf >= 26) toNeutral(f); break;
    case 'cdash':
      var tgt = f.cdTgt || game.f[f.cdAtt], dxx = f.cdTarget - f.x, spd = Math.max(55, Math.abs(dxx) / 6);
      f.vx = 0;
      if (Math.abs(dxx) <= spd || f.sf > 16) { f.x = f.cdTarget; game.lines.push({ x: tgt.x, y: tgt.y - 200, t: 0, max: 10, seed: Math.floor(rnd(1, 99999)) }); counterStrike(f, tgt); }
      else { f.x += sgn(dxx) * spd; if (f.sf % 2 === 0) game.parts.push({ k: 'dust', x: f.x - sgn(dxx) * 40, y: GROUND - rnd(5, 40), vx: -sgn(dxx) * 4, vy: rnd(-2, 0), life: 16, max: 16, s: rnd(0.6, 1.2) }); }
      break;
    case 'dizzy': f.vx = 0; if (f.sf >= f.stun) { f.comboTaken = 0; toNeutral(f); } break;
    case 'seized': f.vx = 0; f.vy = 0; seizeWatch(f); break;
    case 'ko': f.vx *= 0.85; break;
    case 'win': f.vx = 0; break;
  }
  if (f.ride) rideStep(f);
  // ---- 물리(앞부분): 발판 내려가기, 중력. 실제 이동·충돌은 physicsStep(Arcade) 이 맡는다
  if (f.inp && f.inp.pdown && (f.state === 'idle' || f.state === 'walk' || f.state === 'crouch' || f.state === 'block') && grounded(f)) {
    var tq = thinUnder(f); if (tq) { f.y = tq.top + 4; f.vy = 2; f.dropT = 14; setState(f, 'jump'); }
  }
  f.wasAir = !grounded(f) || f.vy < 0;
  if (f.state !== 'seized' && !f.buried && f.wasAir && !(f.ride && isFlying(f))) f.vy += f.wallBlast ? 0.3 : GRAV * (game.gravMul || 1);
  else if (f.state !== 'seized' && f.vy > 0 && !(f.ride && isFlying(f))) f.vy = 0;   // 하늘 탈것은 아래로 내려갈 수 있게
  if (f.chute > 0) { f.chute--; if (f.vy > 2.6) f.vy = 2.6; if (grounded(f) && f.chute < 190) f.chute = 0; }
}
// 물리(뒷부분): 착지 전환, 벽 충돌(벽꽝)
export function postPhysics(f) {
  if (f.state !== 'seized' && !f.buried && f.wasAir && f.vy >= 0 && (grounded(f) || f.onFloor)) {
    if (grounded(f)) f.y = floorOf(f); f.vy = 0;
    if (f.state === 'air') {
      if (f.hp <= 0) setState(f, 'ko'); else setState(f, 'down');
      f.vx *= 0.4; sfx('thud'); game.shake = Math.max(game.shake, 6);
      for (var i = 0; i < 8; i++) game.parts.push({ k: 'dust', x: f.x + rnd(-80, 80), y: f.y - 10, vx: rnd(-4, 4), vy: rnd(-3, 0), life: 22, max: 22, s: rnd(0.8, 1.4) });
    } else if (f.state === 'jump' || (f.state === 'attack' && f.move && f.move.air)) {
      sfx('land'); f.move = null; toNeutral(f);
    }
  }
  if (f.wallBlast) {
    var lim = 45 * (f.sc - 1);
    if (f.x <= WALL_L + lim || f.x >= WALL_R - lim || f.blockedSide) {
      var side = f.blockedSide ? f.blockedSide : f.x <= WALL_L + lim ? -1 : 1;
      if (!f.blockedSide) f.x = side < 0 ? WALL_L + lim : WALL_R - lim;
      f.wallBlast = false; f.vx = -side * 7; f.vy = -13;
      var wy = f.y - 180 * f.sc, wx = f.blockedSide ? f.x + side * 40 : side < 0 ? 8 : W - 8;
      game.hitstop = Math.max(game.hitstop, 10); game.shake = Math.max(game.shake, 24); game.flash = 3;
      burst(wx, wy, 26, '#ffb41e'); shatter(wx, wy, 10);
      game.lines.push({ x: wx, y: wy, t: 0, max: 12, seed: Math.floor(rnd(1, 99999)) });
      game.words.push(mkWord('쾅', side < 0 ? Math.max(260, wx + 200) : Math.min(W - 260, wx - 200), wy - 60, true));
      if (!f.blockedSide) game.cracks.push({ side: side, y: wy, t: 0, seed: Math.floor(rnd(1, 99999)) });
      sfx('boom'); sfx('crunch');
    }
  }
  if (f.state === 'ko' || f.state === 'down') f.vx *= 0.9;
}
export function solidF(a) { return a.state !== 'seized' && a.state !== 'down' && a.state !== 'ko' && a.state !== 'getup' && a.state !== 'cdash' && !(a.state === 'attack' && a.move && a.move.phase); }
export function separateWave() {
  var L = allF().filter(function (f) { return solidF(f) && !(f.mob && f.mobDead); });
  for (var i = 0; i < L.length; i++) for (var j = i + 1; j < L.length; j++) {
    var a = L[i], b = L[j]; if (Math.abs(a.y - b.y) >= 230) continue;
    var dx = b.x - a.x, ov = 42 * (a.sc + b.sc) * (a.mob && b.mob ? 0.7 : 1) - Math.abs(dx);
    if (ov > 0) { var sd = Math.abs(dx) < 1 ? (a.facing || 1) : sgn(dx); a.x -= sd * ov / 2; b.x += sd * ov / 2; }
  }
  game.ents.forEach(function (e) {
    if (e.type !== 'shield' || e.dead) return;
    game.mobs.forEach(function (f) { if (f.state !== 'cdash' && f.y > GROUND - 330 && Math.abs(f.x - e.x) < 72) { var side = Math.abs(f.x - e.x) < 1 ? e.dir : sgn(f.x - e.x); f.x = e.x + side * 72; } });
  });
  allF().forEach(function (f) { if (!f.wallBlast) f.x = clamp(f.x, WALL_L + 45 * (f.sc - 1), WALL_R - 45 * (f.sc - 1)); if (f.state !== 'seized' && !f.wallBlast && f.state !== 'cdash') blockPush(f, f.x); });
}
export function separate() {
  if (game.wave) { separateWave(); return; }
  var a = game.f[0], b = game.f[1];
  var solidA = a.state !== 'seized' && a.state !== 'down' && a.state !== 'ko' && a.state !== 'getup' && a.state !== 'cdash' && !(a.state === 'attack' && a.move && a.move.phase);
  var solidB = b.state !== 'seized' && b.state !== 'down' && b.state !== 'ko' && b.state !== 'getup' && b.state !== 'cdash' && !(b.state === 'attack' && b.move && b.move.phase);
  if (solidA && solidB && Math.abs(a.y - b.y) < 230) {
    var dx = b.x - a.x, ov = 42 * (a.sc + b.sc) - Math.abs(dx);
    if (ov > 0) {
      var s = Math.abs(dx) < 1 ? (a.facing) : sgn(dx);
      a.x -= s * ov / 2; b.x += s * ov / 2;
    }
  }
  game.ents.forEach(function (e) {
    if (e.type !== 'shield' || e.dead) return;
    (game.wave ? game.mobs : [game.f[1 - e.owner]]).forEach(function (f) {
      if (f.state !== 'cdash' && f.y > GROUND - 330 && Math.abs(f.x - e.x) < 72) {
        var side = Math.abs(f.x - e.x) < 1 ? e.dir : sgn(f.x - e.x);
        f.x = e.x + side * 72;
      }
    });
  });
  [a, b].forEach(function (f) { if (!f.wallBlast) f.x = clamp(f.x, WALL_L + 45 * (f.sc - 1), WALL_R - 45 * (f.sc - 1)); if (f.state !== 'seized' && !f.wallBlast && f.state !== 'cdash') blockPush(f, f.x); });
  // corner: if both squeezed, push attacker
  var gap = 42 * (a.sc + b.sc);
  if (Math.abs(a.x - b.x) < gap && Math.abs(a.y - b.y) < 230 && solidA && solidB) {
    if (a.x <= WALL_L + 45 * (a.sc - 1) + 1) b.x = a.x + gap; else if (b.x <= WALL_L + 45 * (b.sc - 1) + 1) a.x = b.x + gap;
    if (a.x >= WALL_R - 45 * (a.sc - 1) - 1) b.x = a.x - gap; else if (b.x >= WALL_R - 45 * (b.sc - 1) - 1) a.x = b.x - gap;
  }
}

// ---------------------------------------------------------------- pose / view
export function fighterPose(f) {
  if (f.poseOver && PO[f.poseOver]) return PO[f.poseOver];
  var s = f.state;
  var stc = f.def && f.def.stance;
  if (s === 'idle') return stc ? lerpPose(PO[stc], PO[stc + '2'], (Math.sin(game.frame / 9) + 1) / 2) : lerpPose(PO.IDLE, PO.IDLE2, (Math.sin(game.frame / 9) + 1) / 2);
  if (s === 'walk') {
    var seq = f.walkDir === 1 ? ['WALK1', 'WALK2', 'WALK3', 'WALK4'] : ['WALK4', 'WALK3', 'WALK2', 'WALK1'];
    var ph = (f.sf / 7) % 4, i = Math.floor(ph);
    var wp = lerpPose(PO[seq[i]], PO[seq[(i + 1) % 4]], ph - i);
    if (stc) { var sp2 = PO[stc].p, np = wp.p.slice(); for (var q = 4; q < 12; q++) np[q] = sp2[q]; wp = { hy: wp.hy, p: np }; }
    return wp;
  }
  if (s === 'crouch') return PO.CROUCH;
  if (s === 'jump') return f.vy < -10 ? lerpPose(PO.IDLE, PO.JUMP, clamp(f.sf / 6, 0, 1)) : PO.JUMP;
  if (s === 'dash') return f.dashDir === 1 ? PO.DASH : PO.BDASH;
  if (s === 'attack' && f.move) return poseAt(f.altAnim ? f.move.anim2 : f.move.anim, f.mf);
  if (s === 'hit') return lerpPose(PO.HIT, PO.IDLE, ease(clamp((f.sf - 4) / Math.max(1, f.stun - 4), 0, 1)));
  if (s === 'block') return f.crouchBlock ? PO.CBLOCK : PO.BLOCK;
  if (s === 'air') return PO.AIRHIT;
  if (s === 'seized') return f.buried ? PO.UPSIDE : PO.AIRHIT;
  if (s === 'counter') return PO.BLOCK;
  if (s === 'cdash') return PO.DASH;
  if (s === 'dizzy') return lerpPose(PO.HIT, PO.IDLE2, 0.5 + 0.35 * Math.sin(f.sf / 7));
  if (s === 'down' || s === 'ko') return PO.DOWN;
  if (s === 'getup') return f.sf < 9 ? lerpPose(PO.DOWN, PO.CROUCH, ease(f.sf / 9)) : lerpPose(PO.CROUCH, PO.IDLE, ease((f.sf - 9) / 9));
  if (s === 'win') return lerpPose(PO.IDLE, PO[f.def.win], ease(clamp(f.sf / 14, 0, 1)));
  return PO.IDLE;
}
export function worldPts(f) {
  var pose = rideAdjust(f, fighterPose(f)), k = f.sc, hx = f.x, hy = f.y - pose.hy * k, pts = [hx, hy];
  var wig = (game.hitstop > 0 && f.flash > 0) ? rnd(-5, 5) : 0;
  var fc = f.facing;
  if (f.state === 'attack' && f.move && f.move.spinKick && f.mf >= 4 && f.mf < (f.move.spinEnd || 38) && Math.floor(f.mf / 4) % 2 === 1) fc = -fc;   // 용권선풍각: 돌기
  for (var i = 0; i < 20; i += 2) pts.push(hx + pose.p[i] * fc * k + wig, hy + pose.p[i + 1] * k);
  if (f.spin) {
    // 오류겐에 맞을 때 몸이 돈다 (몸 가운데 기준)
    var a = f.spin * Math.PI / 180, cs = Math.cos(a), sn = Math.sin(a), cx = (pts[0] + pts[2]) / 2, cy = (pts[1] + pts[3]) / 2;
    for (var j = 0; j < pts.length; j += 2) { var dx = pts[j] - cx, dy = pts[j + 1] - cy; pts[j] = cx + dx * cs - dy * sn; pts[j + 1] = cy + dx * sn + dy * cs; }
  }
  return pts;
}
export function weaponOf(f) {
  if (f.state === 'attack' && f.move && f.move.wpnSeq) { var ws = null; f.move.wpnSeq.forEach(function (q) { if (f.mf >= q[0]) ws = q[1]; }); return ws; }   // 기술 도중 무기 바꾸기 (칼 → 권총)
  if (f.state === 'attack' && f.move && f.move.wpn && (f.move.wpnUntil == null || f.mf < f.move.wpnUntil)) return f.move.wpn;
  if (f.state === 'win' && f.def.winWpn) return f.def.winWpn;
  if (f.def.hold) return f.def.hold;
  return null;
}
export function updateViews() {
  allF().forEach(function (f) {
    var pts = worldPts(f);
    f.pts = pts;
    var fast = (f.state === 'attack' && f.move && (f.move.ghost || f.move.wpn)) || f.state === 'dash' || f.state === 'cdash' || f.state === 'air';
    if (fast && (f.state === 'cdash' || game.frame % 2 === 0) && game.hitstop === 0) { f.ghosts.unshift(pts.slice()); if (f.ghosts.length > (f.state === 'cdash' ? 6 : 4)) f.ghosts.pop(); }
    else if (!fast && game.frame % 2 === 0 && f.ghosts.length) f.ghosts.pop();
    var w = weaponOf(f), wd = weaponFor(f.key, w);
    if (w && wd && wd !== '@art' && f.move && f.move.trail && f.mf >= f.move.hit[0] - 4 && f.mf <= f.move.hit[1] + 2) {
      var tip = weaponTip(pts, wd, f.sc);
      f.trail.unshift(tip); if (f.trail.length > 7) f.trail.pop();
    } else if (f.trail.length && game.hitstop === 0) f.trail.pop();
    // lag bar
    if (f.hp < f.lag) { if (f.lagHold < 24) f.lagHold++; else f.lag = Math.max(f.hp, f.lag - 9); } else { f.lag = f.hp; f.lagHold = 0; }
    if (f.comboT > 0 && game.hitstop === 0) f.comboT--;
    if (f.revived && game.frame % 3 === 0 && f.state !== 'ko') {
      game.parts.push({ k: 'flame', x: f.x + rnd(-50, 50) * f.sc, y: f.y - rnd(20, 300) * f.sc, vx: rnd(-0.6, 0.6), vy: rnd(-3.5, -1.5), life: 26, max: 26, s: rnd(6, 13) * f.sc, c: CINFO[f.key].flame });
    }
  });
}
export function weaponTip(p, w, k) {
  k = k || 1;
  var ex = p[6], ey = p[7], hx = p[8], hy = p[9], dx = hx - ex, dy = hy - ey, L = Math.hypot(dx, dy) || 1;
  dx /= L; dy /= L; var len = (w === 'sword' || w === 'spear' ? 205 : w === 'dagger' || w === 'knife' ? 95 : w === 'msword' ? 185 : w === 'mace' ? 140 : w === 'gsword' ? 280 : 190) * k;
  return [hx + dx * len, hy + dy * len, hx + dx * 55 * k, hy + dy * 55 * k];
}
export function buildScene() {
  return {
    fs: allF().map(function (f) {
      var aura = null;
      if (f.state === 'attack' && f.move && f.move.aura && f.mf >= f.move.aura[0] && f.mf < f.move.aura[1]) aura = { t: f.mf - f.move.aura[0] };
      var vineLen = 0;
      if (f.state === 'attack' && f.move && f.move.vine) {
        var vm = f.move, vh0 = vm.hit[0], vh1 = vm.hit[1];
        vineLen = f.mf < vh0 - 2 ? 0 : f.mf < vh0 ? (f.mf - vh0 + 2) / 2 : f.mf < vh1 ? 1 : Math.max(0, 1 - (f.mf - vh1) / 6);
        vineLen *= (vm.air ? 260 : 390) * f.sc;
      }
      var chg = (f.state === 'attack' && f.move && f.move.charge && f.chargeT != null && f.mf <= f.move.charge) ? f.chargeT : -1;
      var arcLen = 0;
      if (f.state === 'attack' && f.move && f.move.arc && f.mf >= f.move.hit[0] - 1 && f.mf <= f.move.hit[1]) arcLen = (f.move.air ? 250 : 300) * f.sc;
      var pistonLen = 0;
      if (f.state === 'attack' && f.move && f.move.piston) {
        var pm = f.move, ph0 = pm.hit[0], ph1 = pm.hit[1];
        pistonLen = f.mf < ph0 - 2 ? 0 : f.mf < ph0 ? (f.mf - ph0 + 2) / 2 : f.mf < ph1 ? 1 : Math.max(0, 1 - (f.mf - ph1) / 5);
        pistonLen *= (pm.air ? 150 : 185) * f.sc;
      }
      var jetOn = !!(f.state === 'attack' && f.move && f.move.jet && f.mf >= f.move.jet[0] && f.mf < f.move.jet[1]);
      return { mob: (f.mob || f.minion) && !f.isBoss ? { hits: f.hits, max: f.maxHits, sh: f.shield || 0, shMax: f.mob ? MOBT[f.mobType].shield || 0 : 0, dead: !!(f.mobDead || f.minionDead) } : null, alpha: (f.koT ? Math.max(0, 1 - f.koT / 70) : 1) * (f.minion ? 0.82 : 1), hf: f.facing, piston: pistonLen, pistonDown: !!(f.move && f.move.air), jet: jetOn, buried: !!f.buried, arc: arcLen, arcDown: !!(f.move && f.move.air), vine: vineLen, vineDown: !!(f.move && f.move.air), charge: chg, chargeX: chg >= 0 ? clamp(f.x + f.facing * (220 + chg / 60 * 680) * f.sc, WALL_L + 50, WALL_R - 50) : 0, poison: f.poisonT, key: f.key, awake: !!f.awake, ride: rideView(f), chute: f.chute > 0 && f.state !== 'ko' && !grounded(f), fx: f.x, fy: f.y, frozen: !!(f.frozen && f.state === 'dizzy'), bubble: !!(f.bubbleUntil > game.frame && f.state === 'dizzy'), rifle: f.rifle ? f.rifle.dir || (oppOf(f.idx).x > f.x ? 1 : -1) : 0, grenade: !!f.grenade && !(f.state === 'attack' && f.mkey === 'gthrow' && f.mf >= 9), gch: f.state === 'attack' && f.mkey === 'gthrow' && f.mf <= 6 && f.chargeT ? f.chargeT / 60 : 0, revived: !!f.revived, counter: f.state === 'counter' && f.sf <= 13, dizzy: f.state === 'dizzy' ? f.sf : -1, sc: f.sc, giant: f.giantT, pts: f.pts, ghosts: f.ghosts, color: viewColor(f), wpn: weaponFor(f.key, weaponOf(f)), trail: f.trail, flash: f.flash, aura: aura, idx: f.idx };
    }),
    item: game.item, cracks: game.cracks, ents: game.ents, parts: game.parts, words: game.words, lines: game.lines,
    cine: game.cine ? { owner: game.cine.owner, t: game.cine.t, len: game.cine.len, title: game.cine.title } : null
  };
}

// ---------------------------------------------------------------- flow
export function koStart(att, def) {
  if (game.wave) { if (!def.mob) wavePlayerDown(def); return; }
  if (def.minion) return;
  var wi = att.minion ? att.team : att.idx;
  if (att === def || (att.minion && att.team === def.idx)) wi = 1 - def.idx;   // 자기 수류탄에 쓰러짐
  game.mode = 'ko'; game.t = 0; game.winner = wi; game.wins[wi]++;
  achRoundWin(game.f[wi], def); game.koCause = null;
  game.timeScale = 0.3; game.slowAcc = 0; game.koIndex = game.buf.length; game.flash = 4; game.revReq = false;
  game.ov = { text: 'K.O.!', t: 0, kind: 'ko' };
  sfx('boom'); setTimeout(function () { voice('ko'); }, 200);
}
export function timeOver() {
  game.mode = 'ko'; game.t = 0; game.timeout = true;
  var a = game.f[0].hp, b = game.f[1].hp;
  game.winner = a > b ? 0 : b > a ? 1 : -1;
  if (game.winner >= 0) game.wins[game.winner]++;
  game.ov = { text: 'TIME OVER', t: 0, kind: 'big' }; voice('time');
}
// 아이템 간격: 예전(3~30초)보다 20% 빨리 → 2.4~24초
export function scheduleItem() { game.nextItem = itemDelay(Math.floor((game.vbattle ? rnd(3, 10) : rnd(2.4, 24)) * 60)); }
// 섞은 주머니에서 하나씩 꺼내기: 한 바퀴 동안 모든 종류가 한 번씩, 바로 앞과 같은 것은 연속으로 안 나옴
var BAGS = {};
function fromBag(name, list) {
  var b = BAGS[name] || (BAGS[name] = { left: [], last: null });
  b.left = b.left.filter(function (x) { return list.indexOf(x) >= 0; });   // 지워진 탈것은 빼기
  if (!b.left.length) {
    b.left = list.slice();
    for (var i = b.left.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = b.left[i]; b.left[i] = b.left[j]; b.left[j] = t; }
    if (b.left.length > 1 && b.left[b.left.length - 1] === b.last) { var tmp = b.left[0]; b.left[0] = b.left[b.left.length - 1]; b.left[b.left.length - 1] = tmp; }
  }
  b.last = b.left.pop();
  return b.last;
}
export function rifle(f) {
  f.rifle = { n: 15, cd: 14, grp: { hits: 0, done: false } };
  burst(f.x, f.y - 200, 14, '#c8b450');
  game.words.push(mkWord('소총!', f.x, f.y - 430, true)); sfx('reload');
}
export function rifleFire(f, o) {
  var r = f.rifle; if (!r) return;
  if (--r.cd > 0) return;
  var s = f.state;
  if (s === 'down' || s === 'ko' || s === 'air' || s === 'getup' || s === 'dizzy' || s === 'win') { r.cd = 1; return; }
  var dir = o.x > f.x ? 1 : -1, hp = worldPts(f), bx = hp[8] + dir * 100 * f.sc, by = hp[9] - 2 * f.sc;
  r.dir = dir;
  game.ents.push({ type: 'bullet', owner: f.idx, x: bx, y: by, vx: 34 * dir, grp: r.grp });
  game.parts.push({ k: 'spark', x: bx, y: by, vx: dir * 14, vy: rnd(-3, 3), life: 6, max: 6, c: '#ffe070', w: 8 });
  sfx('gun'); r.n--; r.cd = 5; r.dir = dir;
  if (r.n <= 0) f.rifle = null;
}
export function grenade(f) {
  f.grenade = { n: 1 };
  burst(f.x, f.y - 200, 14, '#6a8a3a');
  game.words.push(mkWord('수류탄!', f.x, f.y - 430, true)); sfx('reload');
}
export function giant(f) {
  f.giantT = 600; game.flash = 3; game.hitstop = Math.max(game.hitstop, 6);
  burst(f.x, f.y - 200, 24, '#ffd23c');
  game.words.push(mkWord('거대화!', f.x, f.y - 450, true));
  tone('square', 200, 900, 0.5, 0.18); tone('sine', 300, 1200, 0.5, 0.3); tone('triangle', 1320, 1320, 0.25, 0.25, 0.45);
}
export function updateItem() {
  if (!game.item) {
    if (--game.nextItem <= 0) {
      if (game.vbattle) {
        var ck = fromBag('crate', VB_CRATES);
        game.item = { kind: 'crate', ck: ck, x: rnd(320, 1600), y: -60, vy: 3.4, st: 'fall', t: 0, life: 600 };
        game.words.push(mkWord(CRATE_NAME[ck] + '!', W / 2, 260, false)); sfx('select');
        return;
      }
      var kind = fromBag('item', ['rifle', 'giant', 'grenade', 'wall', 'vehicle']);
      game.item = { kind: kind, vk: kind === 'vehicle' ? fromBag('veh', VKINDS) : null, x: rnd(320, 1600), y: -60, vy: 3.4, st: 'fall', t: 0, life: 600 };
      game.words.push(mkWord(kind === 'vehicle' ? VEH[game.item.vk].name + ' 상자!' : kind === 'rifle' ? '소총 상자!' : kind === 'giant' ? '거대화 상자!' : kind === 'wall' ? '벽 상자!' : '수류탄 상자!', W / 2, 260, false)); sfx('select');
    }
    return;
  }
  var it = game.item; it.t++;
  if (it.st === 'fall') { it.y += it.vy; if (it.y >= floorAtX(it.x) - 40) { it.y = floorAtX(it.x) - 40; it.st = 'ground'; sfx('land'); } }
  else if (--it.life <= 0) { game.item = null; scheduleItem(); return; }
  for (var i = 0; i < game.f.length; i++) {
    var f = game.f[i], hb = hurtbox(f);
    if (f.hp > 0 && hb && rectHit(hb, [it.x - 40, it.y - 40, 80, 80])) { if (it.kind === 'crate') { if (f.minion || f.mob) continue; vbCrate(f, it.ck); } else if (it.kind === 'vehicle') { if (f.minion || f.mob || (f.state !== 'idle' && f.state !== 'walk' && f.state !== 'crouch' && f.state !== 'jump' && f.state !== 'dash')) continue; mount(f, it.vk); } else if (it.kind === 'giant') giant(f); else if (it.kind === 'grenade') grenade(f); else if (it.kind === 'wall') grantWall(f); else rifle(f); game.item = null; scheduleItem(); return; }
  }
}
// 오류가 나도 게임이 멈추지 않게: 문제가 된 파이터는 기본 상태로, 엔티티는 지움
export function safeUpdate(f, o, inp) {
  try { updateFighter(f, o, inp); } catch (err) {
    if (window.console) console.error('[updateFighter]', err);
    f.move = null; f.mkey = null; f.poseOver = null; f.spin = 0;
    if (f.state === 'attack' || f.state === 'seized') { setState(f, grounded(f) ? 'idle' : 'jump'); }
  }
}
export function safeEnt(e) {
  try { if (UPD[e.type]) UPD[e.type](e); else e.dead = true; } catch (err) { if (window.console) console.error('[ent ' + e.type + ']', err); e.dead = true; }
}
export function simStep(control) {
  if (game.hitstop > 0) { game.hitstop--; return; }
  if (game.timeScale < 1) { game.slowAcc += game.timeScale; if (game.slowAcc < 1) return; game.slowAcc -= 1; }
  if (game.cine) {
    var c = game.cine, ow = game.f[c.owner];
    c.t++;
    runMove(ow, oppOf(c.owner), EMPTY);
    game.ents.forEach(function (e) { if (e.cine && !e.dead) UPD[e.type](e); });
    updateFx();
    if (c.t >= c.len) game.cine = null;
    return;
  }
  if (game.tsunami) { tsunamiStep(); updateFx(); return; }   // 워터 필살: 쓰나미 탈출 중엔 세상이 멈춤
  if (game.wave) { waveStep(control); return; }
  var a = game.f[0], b = game.f[1];
  a.inp = control ? (game.aiBoth ? aiInput(a, b) : INP[0]) : EMPTY; b.inp = control && !game.training ? (game.ai ? aiInput(b, a) : INP[1]) : EMPTY;
  if (game.asx) { a.inp = EMPTY; b.inp = EMPTY; asxStep(); }   // 어쌔신 처형 중: 둘 다 조작 불가
  if (game.revCtl) { a.inp = revInp(a.inp); if (!game.ai) b.inp = revInp(b.inp); }
  safeUpdate(a, b, a.inp); safeUpdate(b, a, b.inp);
  minionStep(control);
  var mins = game.minions || [];
  physicsStep([a, b].concat(mins)); postPhysics(a); postPhysics(b); mins.forEach(postPhysics);
  wallClamp([a, b].concat(mins));
  rideWrap(a); rideWrap(b);
  if (game.vbattle) { vbStep(a); vbStep(b); }
  if (game.mode === 'fight') { rifleFire(a, b); rifleFire(b, a); }
  separate();
  var n = game.ents.length;
  for (var i = 0; i < n; i++) { var e = game.ents[i]; if (!e.dead) { game.curEnt = e; safeEnt(e); } }
  game.curEnt = null;
  game.ents = game.ents.filter(function (e) { return !e.dead; });
  minionCleanup();
  if (control && game.mode === 'fight' && !game.training && !game.vrace) updateItem();
  if (control) eventStep();
  if (game.vrace) raceStep();
  if (game.mission) missionStep();
  updateFx();
  if (control && game.mode === 'fight' && !game.vbattle && !game.training && !game.vrace && !game.asx) { game.timer--; if (game.timer <= 0) { game.timer = 0; timeOver(); } }
}
export function canRevive() {
  if (game.mode !== 'ko' || game.timeout || game.winner < 0 || game.vrace || game.mission) return false;
  var d = 1 - game.winner; return game.f[d].hp <= 0 && game.f[d].gauge >= 1000;
}
export function segsOf(p) {
  var L = [[0, 1, 2, 3], [2, 3, 10, 11], [10, 11, 12, 13], [0, 1, 18, 19], [18, 19, 20, 21], [0, 1, 14, 15], [14, 15, 16, 17], [2, 3, 6, 7], [6, 7, 8, 9]];
  return L.map(function (q) { return [p[q[0]], p[q[1]], p[q[2]], p[q[3]]]; });
}
export function startRevive(d) {
  var f = game.f[d], o = game.f[1 - d];
  plats().forEach(function (q) { if (f.x > q.x0 - 40 && f.x < q.x1 + 40) f.x = (f.x - q.x0 < q.x1 - f.x) ? q.x0 - 50 : q.x1 + 50; });
  f.x = clamp(f.x, WALL_L, WALL_R); f.y = GROUND;
  game.wins[game.winner]--; game.winner = -1; game.revived[d] = true; f.gauge = 0;
  game.mode = 'revive'; game.t = 0; game.ov = null; game.timeScale = 1; game.hitstop = 0; game.ents = [];
  var stand = PO.IDLE, hx = f.x, hy = GROUND - stand.hy, tp = [hx, hy];
  f.facing = o.x > f.x ? 1 : -1;
  for (var i = 0; i < 20; i += 2) tp.push(hx + stand.p[i] * f.facing, hy + stand.p[i + 1]);
  var dn = PO.DOWN, dhy = GROUND - dn.hy, from = [f.x, dhy];
  for (var di = 0; di < 20; di += 2) from.push(f.x + dn.p[di] * f.facing, dhy + dn.p[di + 1]);
  var r = seeded(77 + d);
  var frags = segsOf(from).map(function (sg, i) {
    var a = r() * Math.PI * 2, dist = 80 + r() * 140;
    return { a: sg, b: segsOf(tp)[i], ox: Math.cos(a) * dist, oy: Math.sin(a) * dist - 60, rot: (r() - 0.5) * 3 };
  });
  var head = { a: [from[4], from[5]], b: [tp[4], tp[5]], ox: (r() - 0.5) * 200, oy: -120 - r() * 80 };
  var branches = [];
  (function grow(x, y, ang, len, depth, t0) {
    var x2 = x + Math.cos(ang) * len, y2 = y + Math.sin(ang) * len;
    branches.push([x, y, x2, y2, t0, t0 + 10]);
    if (depth <= 0) return;
    var n = depth > 2 ? 3 : 2;
    for (var k = 0; k < n; k++) grow(x2, y2, ang + (r() - 0.5) * 1.8, len * (0.6 + r() * 0.25), depth - 1, t0 + 10);
  })(f.x, GROUND - 190, -Math.PI / 2, 70, 4, 0);
  for (var b = 0; b < 4; b++) {
    (function grow(x, y, ang, len, depth, t0) {
      var x2 = x + Math.cos(ang) * len, y2 = y + Math.sin(ang) * len;
      branches.push([x, y, x2, y2, t0, t0 + 10]);
      if (depth <= 0) return;
      for (var k = 0; k < 2; k++) grow(x2, y2, ang + (r() - 0.5) * 1.6, len * 0.7, depth - 1, t0 + 10);
    })(f.x, GROUND - 190, b * Math.PI / 2 + 0.4, 60, 3, 6);
  }
  var shards = [];
  for (var s2 = 0; s2 < 16; s2++) shards.push({ a: s2 / 16 * Math.PI * 2 + r() * 0.3, sp: 9 + r() * 10, rot: r() * 6, sz: 0.7 + r() * 0.7 });
  var bk = (CINFO[f.key] && CINFO[f.key].revive) || baseOf(f.key);
  game.rev = { i: d, from: from, to: tp, frags: frags, head: head, branches: branches, shards: shards, len: bk === 'bomber' ? 118 : bk === 'water' ? 112 : bk === 'assassin' ? 116 : bk === 'gambler' ? 120 : bk === 'flare' ? 120 : bk === 'replica' ? 128 : bk === 'orange' ? 150 : bk === 'ice' ? 125 : bk === 'nature' ? 130 : bk === 'volt' ? 110 : bk === 'mecha' ? 125 : 160, color: f.def.color, key: bk, ckey: f.key };
  if (bk === 'bomber') { tone('square', 1200, 1200, 0.05, 0.05); } else if (bk === 'gambler') { tone('triangle', 1600, 2400, 0.8, 0.06); } else if (bk === 'flare') { sfx('whoosh'); tone('triangle', 1400, 600, 0.6, 0.08); } else if (bk === 'replica') { sfx('whoosh'); } else if (bk === 'mecha') { tone('sine', 300, 1200, 0.5, 0.1); } else if (bk === 'volt') { tone('sawtooth', 80, 60, 0.6, 0.12); } else if (bk === 'nature') { sfx('sprout'); } else if (bk === 'ice') { tone('sine', 1800, 2600, 0.6, 0.12); } else if (bk === 'orange') { sfx('rumble'); } else { tone('sawtooth', 55, 40, 1.6, 0.18); noise(1.6, 0.25, 'lowpass', 300, 120, 1, 0, 0.5); }
}
export function finishRevive() {
  var rv = game.rev, f = game.f[rv.i], o = game.f[1 - rv.i];
  f.hp = Math.round(f.maxHp / 3); f.lag = f.hp; f.revived = true;
  f.state = 'idle'; f.sf = 0; f.y = GROUND; f.vx = f.vy = 0; f.invul = 60; f.airInvul = false; f.juggle = 0; f.comboTaken = 0;
  f.wallBlast = false; f.move = null; f.ghosts = []; f.trail = []; f.poisonT = 0; f.buried = false;
  if (o.state === 'win' || o.state === 'ko') { o.state = 'idle'; o.sf = 0; }
  if (Math.abs(o.x - f.x) < 320) o.x = clamp(f.x + (o.x >= f.x ? 320 : -320), WALL_L, WALL_R);
  if (Math.abs(o.x - f.x) < 320) o.x = clamp(f.x + (o.x >= f.x ? -320 : 320), WALL_L, WALL_R);
  if (game.vbattle) { f.vlives = 1; f.vbPending = true; f.vbWait = 30; f.ride = null; }
  game.mode = 'fight'; game.rev = null; game.ov = null; game.koIndex = game.buf.length;
}
export function updateRevive() {
  var rv = game.rev, t = ++game.t, d = rv.i;
  if (rv.key === 'bomber') {
    if (t < 16 && t % 6 === 0) tone('square', 1300, 1300, 0.04, 0.05);
    if (t >= 16 && t <= 81 && (t - 16) % 5 === 0) { sfx('boom_s'); game.shake = Math.max(game.shake, 9); }
    if (t === 84) { sfx('boom'); sfx('boom'); game.flash = 6; game.shake = 20; game.words.push(mkWord('부활!', game.f[d].x, GROUND - 470, true)); voice('fight'); }
  } else if (rv.key === 'water') {
    if (t === 4 || t === 18 || t === 32) tone('sine', 120, 80, 0.3, 0.07);
    if (t === 18 || t === 32 || t === 46) { sfx('boom_s'); tone('sine', 340, 120, 0.3, 0.07); game.shake = Math.max(game.shake, 8); }
    if (t === 66) { sfx('boom'); sfx('select'); game.flash = 5; game.shake = 14; game.words.push(mkWord('부활!', game.f[d].x, GROUND - 470, true)); voice('fight'); }
  } else if (rv.key === 'assassin') {
    if (t >= 8 && t < 76 && t % 3 === 0) { sfx('gun'); }
    if (t >= 12 && t < 80 && t % 4 === 1) tone('square', 1800 + (t % 7) * 60, 1500, 0.03, 0.03);
    if (t === 82) { sfx('reload'); }
    if (t === 92) { sfx('gun'); sfx('boom_s'); game.flash = 5; game.shake = 12; game.words.push(mkWord('부활!', game.f[d].x, GROUND - 470, true)); voice('fight'); }
  } else if (rv.key === 'mecha') {
    if (t === 26) { sfx('zap'); sfx('boom_s'); game.flash = 4; game.shake = 10; }
    if (t > 26 && t < 66 && t % 8 === 0) tone('sawtooth', 110, 140, 0.12, 0.06);
    if (t === 45) tone('sine', 400, 1600, 0.4, 0.08);
    if (t === 66) sfx('whoosh');
    if (t === 84) { sfx('boom'); sfx('clang'); game.flash = 6; game.shake = 16; game.words.push(mkWord('부활!', game.f[d].x, GROUND - 470, true)); voice('fight'); }
  } else if (rv.key === 'volt') {
    if (t === 20) { sfx('zap'); sfx('boom_s'); game.flash = 3; }
    if (t > 20 && t < 60 && t % 6 === 0) sfx('zap');
    if (t === 60) { sfx('boom'); game.flash = 6; game.shake = 16; game.words.push(mkWord('부활!', game.f[d].x, GROUND - 470, true)); voice('fight'); }
  } else if (rv.key === 'nature') {
    if (t === 30 || t === 50) sfx('sprout');
    if (t === 80) { sfx('boom_s'); sfx('select'); game.flash = 5; game.shake = 12; game.words.push(mkWord('부활!', game.f[d].x, GROUND - 470, true)); voice('fight'); }
  } else if (rv.key === 'ice') {
    if (t > 28 && t < 70 && t % 7 === 0) sfx('tick');
    if (t === 70) { sfx('crunch'); sfx('boom_s'); sfx('shield'); game.flash = 5; game.shake = 14; game.words.push(mkWord('부활!', game.f[d].x, GROUND - 470, true)); voice('fight'); }
  } else if (rv.key === 'orange') {
    if (t === 25) { sfx('crunch'); sfx('crunch'); }
    if (t === 50) sfx('whoosh');
    if (t === 85 || t === 97) tone('sine', 70, 45, 0.25, 0.9);
    if (t === 110) { sfx('super'); game.flash = 5; game.shake = 14; game.words.push(mkWord('부활!', game.f[d].x, GROUND - 470, true)); voice('fight'); }
  } else {
    if (t > 20 && t < 90 && t % 6 === 0) sfx('tick');
    if (t === 95) { sfx('boom'); sfx('clang'); game.flash = 6; game.shake = 16; game.words.push(mkWord('부활!', game.f[d].x, GROUND - 470, true)); voice('fight'); }
  }
  game.words.forEach(function (w) { w.t++; }); game.words = game.words.filter(function (w) { return w.t < w.max; });
  if (t >= rv.len) finishRevive();
}
export function startReplay() {
  var s = Math.max(0, game.koIndex - 150), e = Math.min(game.buf.length, game.koIndex + 110);
  game.replay = { frames: game.buf.slice(s, e), i: 0, sub: 0 };
  game.mode = 'replay'; game.ov = null; voice('replay');
}

// ---------------------------------------------------------------- drawing: world
