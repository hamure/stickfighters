// v1 game.js 에서 옮겨 온 모듈 (Phaser 버전에 맞게 정리)
import { noise, sfx, tone } from '../core/audio.js';
import { GROUND } from '../core/const.js';
import { rnd, sgn } from '../core/util.js';
import { floorOf, grounded, isInvul, setState } from './fighter.js';
import { fxBlock, fxHit, mkWord, shatter } from './fx.js';
import { game } from './state.js';
import { koStart } from './world.js';
import { minionHurt } from './replica.js';
import { isFlying, rideHit } from './vehicle.js';
import { gamblerOnHit, takenMul } from './gambler.js';
import { armorHolds, charxAfterHit, critMul, hpFloor } from './charx.js';
import { bossHit } from './boss.js';
import { achUnlock, human } from './achieve.js';

let mobSplash = false;
export function counterStrike(def, att) {
  def.facing = att.x > def.x ? 1 : -1;
  def.move = def.def.moves.h; def.mkey = 'h'; def.state = 'attack'; def.sf = 0; def.mf = 10; def.hitDone = true; def.hitConfirm = false; def.vx = 0; def.trail = [];
  if (att.hp <= 0 || game.mode !== 'fight') return;
  if (att.mob) { mobHit(def, att, { hs: 45, kb: 3, stop: 10, word: '', big: true, sfx: 'clang' }, def.x, att.x, att.y - 220 * att.sc); if (def.state !== 'cdash') game.words.push(mkWord('반격!', (def.x + att.x) / 2, Math.min(def.y, att.y) - 430, true)); return; }
  if (att.minion) minionHurt(att);
  att.hp = Math.max(0, att.hp - 90 * (def.dmgMul || 1)); att.flash = 10; att.move = null; att.mkey = null;
  var ax = att.x, ay = att.y - 220 * att.sc;
  game.hitstop = Math.max(game.hitstop, 18); game.flash = 4; game.shake = Math.max(game.shake, 16);
  fxHit(ax, ay, '', true);
  if (def.state !== 'cdash') game.words.push(mkWord('반격!', (def.x + att.x) / 2, Math.min(def.y, att.y) - 430, true));
  sfx('clang'); sfx('boom_s');
  if (att.hp <= 0) { setState(att, 'air'); att.vy = -15; att.vx = (att.x > def.x ? 1 : -1) * 8; koStart(def, att); }
  else { setState(att, 'dizzy'); att.sf = 0; att.stun = 120; att.vx = 0; var gw = mkWord('그로기!', att.x, att.y - 120, false); gw.max = 60; game.words.push(gw); }
}
export function mobKill(def) {
  if (def.mobDead) return;
  def.mobDead = true; def.hp = 0;
  if (game.wave) game.wave.killed++;
  game.words.push(mkWord('처치!', def.x, def.y - 380 * def.sc, false));
}
export function mobShieldHit(def, hx, hy) {
  def.shield--; fxBlock(hx, hy); sfx('clang');
  if (def.shield <= 0) { game.words.push(mkWord('방패 파괴!', def.x, def.y - 420 * def.sc, true)); shatter(def.x, def.y - 200 * def.sc, 12); sfx('crunch'); game.shake = Math.max(game.shake, 12); }
}
export function mobHit(att, def, p, srcX, hx, hy) {
  if (def.isBoss) return bossHit(att, def, p, srcX, hx, hy);
  if (def.mobDead) return 'none';
  var dirAway = srcX > def.x ? -1 : 1, boss = def.mobType === 'boss';
  att.gauge = Math.min(1000, att.gauge + (p.superHit ? 15 : 45));
  if (def.shield > 0) {
    mobShieldHit(def, hx, hy);
    if (def.state !== 'seized') { setState(def, 'block'); def.sf = 0; def.stun = 12; def.vx = dirAway * 6; def.move = null; def.mkey = null; }
    game.hitstop = Math.max(game.hitstop, 5); game.shake = Math.max(game.shake, 6);
  } else {
    def.hits++; def.flash = 8; def.move = null; def.mkey = null;
    def.comboTaken++; if (def.comboTaken >= 2) { att.comboN = def.comboTaken; att.comboT = 80; }
    var wasAir = !grounded(def);
    if (def.hits >= def.maxHits) {
      mobKill(def);
      setState(def, 'air'); def.vy = -15; def.vx = dirAway * 9; def.y = Math.min(def.y, floorOf(def) - 1); def.airInvul = true;
    } else if (p.wallBlast && !boss) {
      setState(def, 'air'); def.y = Math.min(def.y, floorOf(def) - 1); def.wallBlast = true; def.airInvul = true; def.vx = dirAway * 44; def.vy = -9;
    } else if (!boss && (wasAir || p.launch || p.knock)) {
      setState(def, 'air'); def.vy = p.launch || (wasAir ? Math.min(def.vy, -8) : -9); def.vx = dirAway * (p.kb != null ? p.kb : 6) * 0.75; def.y = Math.min(def.y, floorOf(def) - 1);
      def.juggle++; if (def.juggle >= 4) def.airInvul = true;
    } else {
      setState(def, 'hit'); def.sf = 0; def.stun = boss ? Math.min(12, p.hs || 14) : (p.hs || 14); def.vx = dirAway * (p.kb != null ? p.kb : 6) * (boss ? 0.4 : 1);
    }
    if (p.freeze && !def.mobDead) { setState(def, 'dizzy'); def.sf = 0; def.stun = p.freeze; def.vx = 0; def.frozen = true; }
    game.hitstop = Math.max(game.hitstop, p.stop || 5);
    game.shake = Math.max(game.shake, p.big ? 16 : 5);
    fxHit(hx, hy, p.word, !!p.big);
    sfx(p.sfx || 'punch');
  }
  if (p.superHit && !mobSplash) {
    mobSplash = true;
    game.mobs.slice().forEach(function (m) { if (m !== def && !m.mobDead && Math.abs(m.x - hx) < 260 && !isInvul(m)) mobHit(att, m, p, srcX, m.x, m.y - 180 * m.sc); });
    mobSplash = false;
  }
  return def.shield > 0 || (def.state === 'block') ? 'block' : 'hit';
}
export function resolveHit(att, def, p, srcX, hx, hy) {
  if (game.mode !== 'fight' || isInvul(def) || def.dummy) return 'none';
  if (def.mob) return mobHit(att, def, p, srcX, hx, hy);
  var riding = !!def.ride;
  if (riding) p = rideHit(def, p, att);   // 탈것: 막기 대신 데미지 절반
  var fromRight = srcX > def.x;
  var holdBack = fromRight ? def.inp.left : def.inp.right;
  var dirAway = fromRight ? -1 : 1;
  var canGuard = !p.grab && !riding && grounded(def) && (def.state === 'idle' || def.state === 'walk' || def.state === 'crouch' || def.state === 'block') &&
    holdBack && !(p.low && !def.inp.down);
  var cNeutral = def.state === 'idle' || def.state === 'walk' || def.state === 'crouch' || def.state === 'block' || def.state === 'dash';
  // 반격은 가까운 공격에만 (원거리 공격 반격은 없앰, 패리는 그대로)
  var canCounter = !riding && att !== def && def.state === 'counter' && def.sf <= 13 && Math.abs(att.x - def.x) <= 280 * def.sc;
  if (canCounter) {
    def.lastBackPress = def.lastAtkPress = -99; def.invul = 30; def.comboTaken = 0;
    def.facing = att.x > def.x ? 1 : -1;
    def.gauge = Math.min(1000, def.gauge + 100);
    var far = Math.abs(att.x - def.x) > 280 * def.sc;
    att.move = null; att.mkey = null;
    if (far) {
      // ranged attack countered: dash to the attacker first
      setState(att, 'hit'); att.sf = 0; att.stun = 40; att.vx = 0;
      setState(def, 'cdash'); def.sf = 0; def.vx = 0; def.cdTarget = att.x - def.facing * 125 * Math.max(def.sc, att.sc); def.cdAtt = att.idx; def.cdTgt = att;
      game.hitstop = Math.max(game.hitstop, 8); game.flash = 3;
      game.words.push(mkWord('반격!', def.x, def.y - 430 * def.sc, true));
      for (var dq = 0; dq < 10; dq++) game.parts.push({ k: 'dust', x: def.x - def.facing * rnd(10, 60), y: GROUND - rnd(5, 30), vx: -def.facing * rnd(3, 9), vy: rnd(-3, 0), life: 22, max: 22, s: rnd(0.8, 1.5) });
      sfx('dash'); sfx('whoosh');
    } else counterStrike(def, att);
    return 'parry';
  }
  var canParry = !p.grab && !riding && game.frame - def.lastBackPress <= 24 && grounded(def) &&
    (def.state === 'idle' || def.state === 'walk' || def.state === 'crouch' || def.state === 'block' || def.state === 'dash');
  if (canParry) {
    def.lastBackPress = -99; def.invul = 12; def.comboTaken = 0;
    def.crouchBlock = def.inp.down; setState(def, 'block'); def.sf = 0; def.stun = 8; def.vx = 0;
    def.gauge = Math.min(1000, def.gauge + 60);
    if (p === att.move && att !== def) { att.move = null; att.mkey = null; setState(att, 'hit'); att.sf = 0; att.stun = 28; att.vx = -dirAway * 5; att.flash = 6; }
    game.hitstop = Math.max(game.hitstop, 14); game.flash = 3;
    for (var pi = 0; pi < 22; pi++) { var pa = rnd(0, Math.PI * 2), ps = rnd(8, 24); game.parts.push({ k: 'spark', x: hx, y: hy, vx: Math.cos(pa) * ps, vy: Math.sin(pa) * ps, life: 16, max: 16, c: '#7fe6ff', w: 6 }); }
    game.parts.push({ k: 'ring', x: hx, y: hy, life: 10, max: 10, c: '#7fe6ff' });
    game.words.push(mkWord('패리!', hx, hy - 150, true));
    tone('triangle', 1500, 1500, 0.35, 0.35); tone('triangle', 2250, 2250, 0.45, 0.25, 0.04); noise(0.06, 0.4, 'highpass', 4000, 4000, 1);
    return 'parry';
  }
  if (canGuard) {
    var chip = Math.round((p.chip || 0) * (game.curEnt && game.curEnt.halfDmg ? 0.5 : 1));
    def.hp = Math.max(1, def.hp - chip);
    def.crouchBlock = def.inp.down;
    setState(def, 'block'); def.sf = 0; def.stun = p.bs || 10; def.vx = dirAway * (p.kb != null ? p.kb : 6) * 0.8;
    att.gauge = Math.min(1000, att.gauge + 14); def.gauge = Math.min(1000, def.gauge + 10);
    def.comboTaken = 0;
    game.hitstop = Math.max(game.hitstop, 3);
    fxBlock(hx, hy); sfx('block');
    return 'block';
  }
  var scale = p.noScale ? 1 : Math.max(p.superHit ? 0.8 : 0.4, 1 - 0.12 * def.comboTaken);
  var half = game.curEnt && game.curEnt.halfDmg ? 0.5 : 1;   // 튕겨낸 발사체는 반 데미지
  var crit = critMul(p);
  var dmg = Math.round(p.dmg * half * scale * (att.sc > 1.5 ? 1.3 : 1) * (att.revived ? 1.2 : 1) * (att.dmgMul || 1) * takenMul(def) * (att.buffT > 0 ? 1.3 : 1) * crit);
  if (def.minion) minionHurt(def); else def.hp = Math.max(hpFloor(def), def.hp - dmg);
  if (crit > 1) { var cw = mkWord('치명타!', hx, hy - 220, true); cw.fill = '#ff3a3a'; cw.stroke = '#3a0000'; game.words.push(cw); }
  def.comboTaken++;
  if (def.comboTaken >= 2) { att.comboN = def.comboTaken; att.comboT = 80; }
  att.gauge = Math.min(1000, att.gauge + dmg * 0.9); def.gauge = Math.min(1000, def.gauge + dmg * 0.6);
  if (armorHolds(def)) {
    // 슈퍼아머: 데미지만 받고 하던 동작은 계속
    def.flash = 8; game.hitstop = Math.max(game.hitstop, p.stop || 5); game.shake = Math.max(game.shake, p.big ? 12 : 4);
    fxHit(hx, hy, p.word && att.def && att.def.hitWord ? att.def.hitWord : p.word, !!p.big, att.def && att.def.hitWord ? att.def.hitColor : null); sfx(p.sfx || 'punch');
    charxAfterHit(att, def, p, dmg); gamblerOnHit(att);
    return 'hit';
  }
  def.flash = 8; def.move = null; def.mkey = null;
  var wasAir = !grounded(def) && !(def.ride && isFlying(def));
  if (def.state === 'dizzy' && !p.wallBlast && def.hp > 0) {
    def.vx = 0;
  } else if (wasAir || p.launch || p.knock || p.wallBlast || def.hp <= 0) {
    setState(def, 'air');
    def.vy = p.launch || (wasAir ? Math.min(def.vy, -8) : -9);
    if (def.hp <= 0) def.vy = Math.min(def.vy, -15);
    def.vx = dirAway * (p.kb != null ? p.kb : 6) * 0.75;
    def.juggle++; if (def.juggle >= 4) def.airInvul = true;
    def.y = Math.min(def.y, GROUND - 1);
    if (p.wallBlast) { def.wallBlast = true; def.airInvul = true; def.vx = (Math.abs(def.x - att.x) < 1 ? dirAway : sgn(def.x - att.x)) * 44; def.vy = -9; game.words.push(mkWord('날아간다!', hx, hy - 160, false)); }
  } else {
    setState(def, 'hit'); def.sf = 0; def.stun = p.hs || 14; def.vx = dirAway * (p.kb != null ? p.kb : 6);
  }
  if (p.freeze && def.hp > 0) { setState(def, 'dizzy'); def.sf = 0; def.stun = p.freeze; def.vx = 0; def.frozen = true; }
  game.hitstop = Math.max(game.hitstop, p.stop || 5);
  game.shake = Math.max(game.shake, p.big ? 16 : 5);
  fxHit(hx, hy, p.word && att.def && att.def.hitWord ? att.def.hitWord : p.word, !!p.big, att.def && att.def.hitWord ? att.def.hitColor : null);
  sfx(p.sfx || 'punch');
  charxAfterHit(att, def, p, dmg);
  if (att.comboN >= 10 && human(att)) achUnlock('combo10');
  if (def.hp <= 0) { game.koCause = p.ram ? 'ram' : p.ev ? 'event' : game.koCause; koStart(att, def); }
  gamblerOnHit(att);
  return 'hit';
}

// ---------------------------------------------------------------- spawners & entities
