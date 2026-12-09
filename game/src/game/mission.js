// 미션 모드: 캐릭터마다 과제 4개 · 별 1~3개 (빠를수록 별이 많음)
import { sfx, voice } from '../core/audio.js';
import { MISSION_DEFS } from '../data/fun.js';
import { applyRoster } from '../chars/roster.js';
import { allStages, prepareStage } from '../stage/library.js';
import { newMatch } from './fighter.js';
import { mkWord } from './fx.js';
import { setMissionStars } from './achieve.js';
import { game } from './state.js';

export const MISSION_CHARS = ['orange', 'ice', 'grey', 'nature', 'volt', 'mecha', 'replica', 'hayate', 'flare', 'gambler', 'bomber', 'water', 'assassin', 'gravity'];
const SPECIAL_KEYS = { s: 1, us: 1, ds: 1, cmf: 1, cmb: 1, js: 1 };
export async function startMission(key, i) {
  applyRoster();
  const D = MISSION_DEFS[i], prep = await prepareStage(allStages()[0]);
  game.stagePrep = prep; game.stage = prep.stage.id; game.plats = prep.plats; game.spawns = prep.spawns; game.stageHalo = prep.halo;
  game.vbattle = false; game.vrace = false; game.wave = null; game.waveMode = false; game.wave2 = false; game.aiBoth = false;
  const opp = MISSION_CHARS.filter((k) => k !== key)[Math.floor(Math.random() * (MISSION_CHARS.length - 1))];
  game.mission = { key, i, D, t: 0, cnt: 0, best: 0, done: false, res: null, endT: 0 };
  if (D.kind === 'beat') { game.training = null; game.ai = true; game.aiLv = 0; game.sel = [key, opp]; }
  else { game.ai = false; game.training = { combo: 0, last: 0, lastT: -999, max: 0, boxes: false, mission: true }; game.sel = [key, key === 'grey' ? 'orange' : 'grey']; }
  newMatch(); game.mode = 'fight'; game.t = 0; game.ov = { text: D.name, t: 0, kind: 'round' };
  if (D.kind === 'beat') game.timer = 99 * 60;
}
// 허수아비에 맞았을 때 (charx.js charxAfterHit 에서)
export function missionHit(att, def, p, dmg) {
  const M = game.mission; if (!M || M.done || def !== game.f[1] || att !== game.f[0]) return;
  const src = game.curEnt ? game.curEnt.srcK : att.mkey;
  if (M.D.kind === 'hits') M.cnt++;
  if (M.D.kind === 'special' && SPECIAL_KEYS[src]) M.cnt++;
  if (M.D.kind === 'combo') { const tr = game.training; M.cnt = tr ? tr.combo : 0; M.best = Math.max(M.best, M.cnt); }
  if (M.cnt >= M.D.n) finish(true);
}
export function missionStep() {
  const M = game.mission; if (!M || game.mode !== 'fight' && game.mode !== 'ko') return;
  if (M.done) { M.endT++; return; }
  if (game.mode === 'fight') M.t++;
  if (M.D.kind === 'beat' && game.mode === 'ko' && game.t > 40) finish(game.winner === 0);
  else if (M.t > M.D.limit * 60) finish(false);
}
function finish(ok) {
  const M = game.mission; M.done = true; M.endT = 0;
  const sec = M.t / 60;
  let stars = 0;
  if (ok) {
    stars = 1 + (sec <= M.D.t2 ? 1 : 0);
    if (M.D.kind === 'beat') stars += game.f[0].hp >= game.f[0].maxHp * 0.7 ? 1 : 0;
    else stars += sec <= M.D.t3 ? 1 : 0;
  }
  const better = ok && setMissionStars(M.key, M.i, stars);
  M.res = { ok, stars, sec, better };
  game.ov = null; game.timeScale = 1;
  if (ok) { sfx('super'); voice('perfect'); game.words.push(mkWord('미션 성공!', game.f[0].x, game.f[0].y - 420, true)); } else sfx('boom_s');
}
export function missionLeaveReady() { const M = game.mission; return M && M.done && M.endT > 150; }
