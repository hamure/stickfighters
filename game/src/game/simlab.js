// 게임 안 캐릭터 편집기용: AI끼리 대결(승률) · 훈련장 · 시험 주행 시작
import { audio } from '../core/audio.js';
import { applyRoster } from '../chars/roster.js';
import { applyVehicles } from '../chars/vehicles.js';
import { allStages, prepareStage } from '../stage/library.js';
import { newMatch } from './fighter.js';
import { simStep } from './world.js';
import { mount } from './vehicle.js';
import { game } from './state.js';

const KEEP = ['sel', 'ai', 'aiLv', 'aiBoth', 'wave', 'waveMode', 'wave2', 'vbattle', 'plats', 'spawns', 'mode', 'f', 'training', 'ents', 'parts', 'words', 'lines', 'item', 'minions', 'timeScale', 'cine', 'focus', 'wins', 'round', 'revived', 'winner', 'timer', 'mobs', 'buf'];
// keyA 가 이긴 판 수 (한 판 = 한 라운드, 양쪽 자리를 번갈아)
export function runAiMatches(keyA, keyB, n, onProgress) {
  applyRoster(); applyVehicles();
  const keep = {}; KEEP.forEach((k) => { keep[k] = game[k]; });
  const muted = audio.muted; audio.muted = true;
  game.plats = []; game.spawns = null; game.vbattle = false; game.wave = null; game.waveMode = false; game.training = null;
  game.ai = true; game.aiBoth = true; game.aiLv = 2;
  const res = { win: 0, lose: 0, draw: 0, frames: [] };
  let i = 0, fr = 0, side = 0, live = false;
  return new Promise((resolve) => {
    const finish = () => { KEEP.forEach((k) => { game[k] = keep[k]; }); setTimeout(() => { audio.muted = muted; }, 400); resolve(res); };
    const tick = () => {
      try {
        const t0 = performance.now();
        while (performance.now() - t0 < 24) {
          if (!live) {
            if (i >= n) { finish(); return; }
            side = i % 2; game.sel = side ? [keyB, keyA] : [keyA, keyB]; newMatch(); game.mode = 'fight'; fr = 0; live = true;
          }
          simStep(true); game.frame++; fr++;
          if (game.mode !== 'fight' || fr > 60 * 100) {
            let w = game.winner;
            if (game.mode === 'fight') { const a = game.f[0].hp / game.f[0].maxHp, b = game.f[1].hp / game.f[1].maxHp; w = a > b ? 0 : b > a ? 1 : -1; }
            if (w < 0) res.draw++; else if (w === side) res.win++; else res.lose++;
            res.frames.push(fr);
            i++; live = false; if (onProgress) onProgress(i, res.win);
          }
        }
      } catch (e) { console.warn(e); finish(); return; }
      setTimeout(tick, 0);
    };
    setTimeout(tick, 0);
  });
}
// 훈련장 (veh 를 주면 시험 주행): 허수아비 상대 · 시간 무제한 · 기 무한
export async function startTraining(key, veh) {
  applyRoster(); applyVehicles();
  const prep = await prepareStage(allStages()[0]);
  game.stagePrep = prep; game.stage = prep.stage.id; game.plats = prep.plats; game.spawns = prep.spawns; game.stageHalo = prep.halo;
  game.ai = false; game.aiBoth = false; game.vbattle = false; game.wave = null; game.waveMode = false; game.wave2 = false;
  game.training = { combo: 0, last: 0, lastT: -999, max: 0, boxes: false, veh: veh || null };
  game.sel = [key, key === 'grey' ? 'orange' : 'grey'];
  newMatch(); game.mode = 'fight'; game.t = 0; game.ov = null;
  if (veh) mount(game.f[0], veh);
}
