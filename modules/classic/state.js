// ---------------------------------------------------------------- game state
var game = {
  mode: 'menu', sel: ['orange', 'grey'], menuSel: 0, cs: null, t: 0, frame: 0, round: 1, timer: 150 * 60, hitstop: 0, timeScale: 1, slowAcc: 0, shake: 0, flash: 0,
  cine: null, ov: null, f: [], ents: [], parts: [], words: [], lines: [], wins: [0, 0], buf: [], scene: null,
  koIndex: 0, winner: -1, replay: null, paused: false, pauseFrom: null
};
var hitSeq = 1;
function makeFighter(idx, key) {
  var d = DEFS[key];
  return {
    idx: idx, key: key, def: d, x: idx === 0 ? 560 : 1360, y: GROUND, vx: 0, vy: 0, facing: idx === 0 ? 1 : -1,
    hp: 1000, maxHp: 1000, lag: 1000, lagHold: 0, gauge: 0, state: 'idle', sf: 0, stun: 0, move: null, mkey: null, mf: 0,
    hitDone: false, hitConfirm: false, chainN: 0, invul: 0, airInvul: false, juggle: 0, comboTaken: 0, comboN: 0, comboT: 0,
    flash: 0, rifle: null, lastBackPress: -99, lastAtkPress: -99, sc: 1, giantT: 0, wallBlast: false, ghosts: [], trail: [], lastFwd: -99, lastBack: -99, dashDir: 0, inp: EMPTY, pts: null
  };
}
function newMatch() {
  game.wins = [0, 0]; game.round = 1; game.revived = [false, false];
  game.f = [makeFighter(0, game.sel[0]), makeFighter(1, game.sel[1])];
  startRound();
}
function startRound() {
  var g0 = game.f[0].gauge, g1 = game.f[1].gauge;
  game.f = [makeFighter(0, game.sel[0]), makeFighter(1, game.sel[1])];
  game.f[0].gauge = g0; game.f[1].gauge = g1;
  game.ents = []; game.parts = []; game.words = []; game.lines = [];
  game.timer = 150 * 60; game.hitstop = 0; game.timeScale = 1; game.cine = null; game.buf = []; game.winner = -1;
  game.mode = 'intro'; game.t = 0; game.ov = null; game.timeout = false;
  game.item = null; game.cracks = []; scheduleItem();
}
function setState(f, s) { if (f.state !== s) { f.state = s; f.sf = 0; } }
function grounded(f) { return f.y >= GROUND - 0.5; }
function toNeutral(f) {
  f.frozen = false;
  f.move = null; f.mkey = null; f.chainN = 0;
  if (grounded(f)) { setState(f, f.inp.down ? 'crouch' : 'idle'); f.vx = 0; } else setState(f, 'jump');
}
function faceOpp(f, o) { if (Math.abs(o.x - f.x) > 4) f.facing = o.x > f.x ? 1 : -1; }

