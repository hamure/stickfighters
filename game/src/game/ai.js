// v1 game.js 에서 옮겨 온 모듈 (Phaser 버전에 맞게 정리)
import { GROUND } from '../core/const.js';
import { raceAI } from './race.js';
import { BTN, mkInput } from '../core/controls.js';
import { clamp, sgn } from '../core/util.js';
import { grounded, projBusy, thinUnder } from './fighter.js';
import { game } from './state.js';
import { baseOf } from '../chars/roster.js';
import { VEH, VMOVES, isFlying } from './vehicle.js';

export var AI_LV = [
  { name: '쉬움', desc: '천천히 움직이고 거의 막지 않아요', react: 30, block: 0.08, aggr: 0.35, combo: 0, spec: 0.08, parry: 0, counter: 0, dodge: 0.1, sup: 0.3, revive: 0, col: '#3cdc5a' },
  { name: '중간', desc: '가끔 막고 연속기도 써요', react: 16, block: 0.3, aggr: 0.5, combo: 0.35, spec: 0.2, parry: 0, counter: 0, dodge: 0.3, sup: 0.6, revive: 0.5, col: '#4aa8ff' },
  { name: '어려움', desc: '잘 막고 피하며 연속기를 노려요', react: 9, block: 0.55, aggr: 0.62, combo: 0.65, spec: 0.3, parry: 0.06, counter: 0.03, dodge: 0.55, sup: 0.9, revive: 1, col: '#fac828' },
  { name: '챌린저', desc: '패리·반격까지 쓰는 고수', react: 4, block: 0.78, aggr: 0.75, combo: 0.9, spec: 0.38, parry: 0.16, counter: 0.09, dodge: 0.8, sup: 1, revive: 1, col: '#ff6a3a' },
  { name: '마스터', desc: '챌린저 실력 + 체력·공격력 2배', react: 4, block: 0.8, aggr: 0.78, combo: 0.9, spec: 0.38, parry: 0.18, counter: 0.1, dodge: 0.8, sup: 1, revive: 1, mul: 2, col: '#c040ff' },
  { name: '임파서블', desc: '최강 AI + 체력 3배 · 공격력 2.5배', react: 3, block: 0.85, aggr: 0.82, combo: 0.95, spec: 0.4, parry: 0.22, counter: 0.12, dodge: 0.85, sup: 1, revive: 1, hpMul: 3, dmgMul: 2.5, col: '#ff2a5a' }
];
export var PREF = { gravity: 300, assassin: 200, water: 300, bomber: 380, gambler: 260, flare: 230, hayate: 200, replica: 190, orange: 170, ice: 250, grey: 190, nature: 300, volt: 210, mecha: 220 };
export var PROJ_T = ['brocket', 'bbomb', 'bbomb2', 'hadoken', 'fwave', 'gshot', 'gcoin', 'tbullet', 'rrock', 'cskill', 'fireball', 'shard', 'javelin', 'bullet', 'ballbolt', 'rocket', 'mbeam'];
export function plabel(i) { return (game.ai && i === 1) ? 'AI ' + AI_LV[game.aiLv].name : '플레이어' + (i + 1); }
export function St(hold, press, n) { return { hold: hold || {}, press: press, n: n || 1 }; }
export function H1(k) { var h = {}; h[k] = true; return h; }
export function aiSpecial(f, A, dist, kind) {
  if (projBusy(f, kind)) { A.queue.push(St({}, null, 6)); return; }
  if (baseOf(f.key) === 'hayate' && (kind === 'us' || kind === 'ds')) {
    var fw = f.facing === 1 ? 'right' : 'left', bk = f.facing === 1 ? 'left' : 'right', dd = kind === 'us' ? fw : bk, hd = { down: true }; hd[dd] = true;
    A.queue.push(St({ down: true }, ['down'], 1), St({ down: true }, null, 2), St(hd, [dd], 1), St(H1(dd), [Math.random() < 0.5 ? 'l' : 'h'], 1), St({}, null, 16)); return;
  }
  if (kind === 'us') { A.queue.push(St({ up: true }, ['s'], 1), St({}, null, 14)); return; }
  if (kind === 'ds') { A.queue.push(St({ down: true }, ['s'], 1), St({}, null, 14)); return; }
  if (baseOf(f.key) === 'nature' && !f.def.moves.s.custom) { var ch = clamp(Math.round((dist - 220) / 680 * 60), 0, 60); A.queue.push(St({ s: true }, ['s'], 1), St({ s: true }, null, ch + 6), St({}, null, 12)); return; }
  A.queue.push(St({}, ['s'], 1), St({}, null, 14));
}
export function aiDecide(f, o, A, L, dir, dist) {
  if (o.y > f.y + 110 && thinUnder(f) && Math.random() < 0.6) { A.queue.push(St({}, ['down'], 2), St({}, null, 8)); return; }
  var fwd = dir > 0 ? 'right' : 'left', back = dir > 0 ? 'left' : 'right', pref = (PREF[baseOf(f.key)] || 180) * f.sc, R = Math.random;
  if (game.item && game.item.st === 'ground' && R() < 0.45) { A.queue.push(St(H1(game.item.x > f.x ? 'right' : 'left'), null, 18)); return; }
  if (f.gauge >= 1000 && R() < L.sup * 0.5 && dist < 1000) { A.queue.push(St({}, ['sp'], 1), St({}, null, 10)); return; }
  if (o.y < f.y - 100 && grounded(o) && dist < 420 && R() < 0.5 + L.aggr * 0.4) { A.queue.push(St(H1(fwd), ['up'], 1), St(H1(fwd), null, 26), St({}, ['l'], 1), St({}, null, 10)); return; }
  if (baseOf(f.key) === 'hayate' && o.y < GROUND - 90 && !grounded(o) && dist < 300 && R() < L.aggr) { aiSpecial(f, A, dist, 'us'); return; }
  if (o.y < GROUND - 100 && !grounded(o) && dist < 280 && R() < L.aggr) { A.queue.push(St({}, ['h'], 1), St({}, null, 8)); return; }
  for (var i = 0; i < game.ents.length; i++) {
    var n = game.ents[i];
    if (n.type === 'net' && n.owner !== f.idx && (n.x - f.x) * dir > 0 && Math.abs(n.x - f.x) < 240 && Math.abs(n.x - f.x) > 110 && dist > Math.abs(n.x - f.x)) {
      if (R() < L.dodge) { A.queue.push(St(H1(fwd), ['up'], 1), St(H1(fwd), null, 34)); return; }
    }
  }
  if (dist > pref + 90) {
    if (R() < L.spec) { aiSpecial(f, A, dist, 's'); return; }
    if (R() < 0.12 + L.aggr * 0.15) { A.queue.push(St({}, [fwd], 1), St({}, null, 2), St({}, [fwd], 1), St({}, null, 10)); return; }
    if (R() < 0.07) { A.queue.push(St(H1(fwd), ['up'], 1), St(H1(fwd), null, 16), St(H1(fwd), ['h'], 1), St(H1(fwd), null, 22)); return; }
    A.queue.push(St(H1(fwd), null, 10 + Math.floor(R() * 14))); return;
  }
  if (R() < L.aggr) {
    var c = R();
    if (c < L.combo * 0.6) A.queue.push(St({}, ['l'], 1), St({}, null, 6), St({}, ['l'], 1), St({}, null, 6), St({}, ['h'], 1), St({}, null, 12));
    else if (c < 0.55) A.queue.push(St({}, [R() < 0.5 ? 'l' : 'h'], 1), St({}, null, 12));
    else if (c < 0.7) A.queue.push(St({ down: true }, ['down'], 1), St({ down: true }, [R() < 0.5 ? 'l' : 'h'], 1), St({ down: true }, null, 14));
    else if (R() < L.spec * 1.6) aiSpecial(f, A, dist, R() < 0.5 ? 'us' : 'ds');
    else A.queue.push(St({}, ['l'], 1), St({}, null, 10));
    return;
  }
  if (R() < 0.5) A.queue.push(St(H1(back), null, 10 + Math.floor(R() * 12)));
  else A.queue.push(St({}, null, 8));
}
export function aiDefend(f, o, A, L, dir) {
  var back = dir > 0 ? 'left' : 'right', fwd = dir > 0 ? 'right' : 'left', R = Math.random;
  for (var i = 0; i < game.ents.length; i++) {
    var e = game.ents[i];
    if (e.owner === f.idx || e.dead || !e.vx || PROJ_T.indexOf(e.type) < 0 || e.delay > 0 || e.stuck > 0) continue;
    var d = (f.x - e.x) * sgn(e.vx);
    if (d <= 0 || d > 340) continue;
    if (!e.aiSeen) e.aiSeen = {};
    if (e.aiSeen[f.idx]) continue;
    e.aiSeen[f.idx] = true;
    var tt = Math.max(0, Math.floor((d - 60) / Math.abs(e.vx))), r = R();
    if (r < L.parry) { A.queue = [St({}, null, Math.max(1, tt - 6)), St({}, [back], 1), St({}, null, 12)]; return; }
    r -= L.parry;
    if (r < L.dodge) {
      if (e.y < GROUND - 230 && R() < 0.6) A.queue = [St({ down: true }, ['down'], tt + 18)];
      else A.queue = [St({}, null, Math.max(1, tt - 10)), St(H1(fwd), ['up'], 1), St(H1(fwd), null, 30)];
      return;
    }
    r -= L.dodge;
    if (r < L.block) { A.queue = [St(H1(back), null, tt + 16)]; return; }
  }
  if (o.state === 'attack' && o.move && o.move.hit && !o.hitDone && o.mf < o.move.hit[0] && A.lastSeen !== o.hitId) {
    var reach = (o.move.box ? (o.move.box[0] + o.move.box[2]) * o.sc : 0) + 70;
    if (Math.abs(o.x - f.x) < reach) {
      A.lastSeen = o.hitId;
      var until = o.move.hit[0] - o.mf, r2 = R();
      if (r2 < L.counter) { A.queue = [St({}, null, Math.max(1, until - 4)), St({}, [back, 'l'], 1), St({}, null, 16)]; return; }
      r2 -= L.counter;
      if (r2 < L.parry) { A.queue = [St({}, [back], 1), St({}, null, until + 6)]; return; }
      r2 -= L.parry;
      if (r2 < L.block) { var hb = H1(back); if (o.move.low) hb.down = true; A.queue = [St(hb, null, until + (o.move.hit[1] - o.move.hit[0]) + 10)]; return; }
    }
  }
}
// 탈것을 탔을 때: 앞으로 달리며 들이받기 · 가까우면 강 · 멀면 니트로 · 하늘 상대에게는 대공 · 하늘 탈것은 높이 맞추며 사격/폭격
function isFlareMove(m) { return !!(m && ((m.spawn && m.spawn.fn === 'hFlare') || (m.cw && m.cw.id === 'flare'))); }
export function aiRide(f, o, A, L, dist) {
  var R = f.ride, S = VEH[R.kind], fwd = R.dir > 0 ? 'right' : 'left', back = R.dir > 0 ? 'left' : 'right', Rn = Math.random;
  var ahead = (o.x - f.x) * R.dir > 0, hold = {}, press = null, n = 8 + Math.floor(Rn() * 10), lowv = R.vb ? R.hp <= R.max * 0.2 : R.hp === 1;
  hold[fwd] = true;
  if (R.turn > 0) { A.queue.push(St({}, null, 10)); return; }
  // 상대가 뒤에 있고 멀면 가끔 방향 전환 (뒤뒤)
  if (!ahead && dist > 450 && Rn() < 0.12) { A.queue.push(St({}, [back], 1), St({}, null, 2), St({}, [back], 1), St({}, null, 4)); return; }
  if (S.fly) {
    var want = S.plane ? o.y - 330 : o.y - 260, dy = want - f.y;
    if (S.plane) { if (Math.abs(R.v) > 8 && (dy < -30 || f.y > 760)) hold.up = true; else if (dy > 160) hold.down = true; }
    else { if (dy < -30) hold.up = true; else if (dy > 90) hold.down = true; }
    if (R.vb && R.fuel != null && R.fuel < 12) { delete hold.up; hold.down = true; }
    var level = Math.abs((o.y - 150) - (f.y - 120)) < 230;
    if (S.plane) { if (Math.abs(o.x - f.x) < 140 && R.ammo > 0 && Rn() < 0.7) press = [Rn() < 0.25 ? 's' : 'h']; else if (ahead && level && dist < 700) press = ['l']; }
    else if (ahead && dist < 900 && level) press = [R.ammo > 0 && Rn() < 0.35 ? 'h' : 'l'];
    else if (!ahead && dist < 320 && Rn() < 0.3) press = ['s'];
    if (isFlareMove(VMOVES[R.kind].vs) && game.ents.some(function (e) { return e.type === 'hmissile' && !e.dead && e.owner !== f.idx && Math.abs(e.x - f.x) < 400; })) press = ['s'];
    if (lowv && ahead && dist < 500) { A.queue.push(St(hold, ['down'], 2), St(hold, null, 3), St(hold, ['down'], 2)); return; }
  } else {
    if (lowv && ahead && dist < 520) { A.queue.push(St(hold, ['down'], 2)); return; }
    if (!ahead && dist < 260 && Rn() < 0.4) { hold = H1(back); }
    if (ahead && dist < 300 && Rn() < 0.75) press = ['h'];
    else if (game.vbattle && isFlying(o) && f.y - o.y > 150 && dist < 700 && Rn() < 0.5) { hold.up = true; press = ['h']; }
    else if (ahead && dist > 520 && Rn() < 0.2 && (!R.vb || R.nitro >= 35)) { A.queue.push(St(hold, null, 2), St(hold, [fwd], 1), St(hold, null, 2), St(hold, [fwd], 1), St(hold, null, 6)); return; }
    else if (Rn() < 0.08) press = ['s'];
    else if (Rn() < 0.05) press = ['up'];
  }
  A.queue.push(St(hold, press, n));
}
export function aiInput(f, o) {
  if (game.vrace && f.ride && game.mode === 'fight') return raceAI(f);
  var L = AI_LV[game.aiLv];
  if (!f.ai) f.ai = { queue: [], prev: {}, think: 30, lastSeen: -1 };
  var A = f.ai, out = mkInput(), held = {}, dir = o.x >= f.x ? 1 : -1, dist = Math.abs(o.x - f.x), s = f.state;
  var actionable = s === 'idle' || s === 'walk' || s === 'crouch' || s === 'block' || s === 'dash' || s === 'jump';
  if (s === 'hit' || s === 'air' || s === 'down' || s === 'getup' || s === 'dizzy' || s === 'ko' || s === 'win' || s === 'seized') A.queue = [];
  // 매달려 있으면 연타
  if (s === 'seized' && game.ents.some(function (e) { return e.type === 'hhang' && !e.dead && e.di === f.idx; }) && game.frame % 6 < 3) { out.pl = true; out.l = true; return out; }
  if (actionable && game.mode === 'fight') aiDefend(f, o, A, L, dir);
  if (A.queue.length) {
    var st = A.queue[0];
    for (var k in st.hold) held[k] = true;
    if (st.press && !st.done) { st.press.forEach(function (b) { held[b] = true; out['p' + b] = true; }); st.done = true; }
    if (--st.n <= 0) A.queue.shift();
  } else if (actionable && game.mode === 'fight') {
    if (--A.think <= 0) { if (f.ride) aiRide(f, o, A, L, dist); else aiDecide(f, o, A, L, dir, dist); A.think = Math.max(1, Math.floor(L.react * (0.6 + Math.random() * 0.8))); }
  }
  BTN.forEach(function (b) { out[b] = !!held[b]; if (out[b] && !A.prev[b]) out['p' + b] = true; });
  A.prev = {}; BTN.forEach(function (b) { A.prev[b] = out[b]; });
  return out;
}
export var DIFF_BTN = function (i) { return [460, 205 + i * 120, 1000, 104]; };
