// 전투 장면: VS 카드 → 라운드 소개 → 대전 → KO/부활/리플레이 → 결과 (웨이브 모드 포함)
import { W, H } from '../core/const.js';
import { FixedScene } from './base.js';
import { game } from '../game/state.js';
import { INP, sysPressed, startPressed, rvPressed, clearSys } from '../core/controls.js';
import { sfx, voice } from '../core/audio.js';
import { clone } from '../core/util.js';
import { CINFO } from '../data/characters.js';
import { AI_LV } from '../game/ai.js';
import { grounded, newMatch, setState, startRound } from '../game/fighter.js';
import { mkWord } from '../game/fx.js';
import { simStep, updateViews, buildScene, canRevive, startRevive, updateRevive, startReplay } from '../game/world.js';
import { physicsInit, physicsDestroy } from '../game/physics.js';
import { WorldRenderer } from '../draw/world.js';
import { drawHUD, drawOverlay, drawWaveOver } from '../draw/hud.js';
import { drawTsunamiView } from '../draw/water.js';
import { TS_WIPE_IN, TS_OUT_SHOW } from '../game/water.js';
function tsunamiFull() { const T = game.tsunami; return !!T && (T.done ? T.outT < TS_OUT_SHOW : T.t >= TS_WIPE_IN); }
import { drawRevive, drawRevivePrompt } from '../draw/revive.js';
import { drawVSCard, drawResult, drawPause, drawReplay, openSelect } from '../screens/legacy.js';
import { ctx } from '../gfx/ctx.js';
import { achMatchWin } from '../game/achieve.js';
import { missionLeaveReady } from '../game/mission.js';

let texSeq = 0;
export class FightScene extends FixedScene {
  constructor() { super('Fight'); }
  create() {
    this.initFixed();
    const prep = game.stagePrep;
    const id = 'stg' + (++texSeq);
    const keys = { front: prep.front ? id + '_front' : null, composite: id + '_comp' };
    if (prep.front) this.textures.addCanvas(keys.front, prep.front);
    const comp = document.createElement('canvas'); comp.width = prep.base.width; comp.height = prep.base.height;
    const cg = comp.getContext('2d'); cg.drawImage(prep.base, 0, 0); cg.drawImage(prep.back, 0, 0);
    this.textures.addCanvas(keys.composite, comp);
    this.texKeys = keys;
    physicsInit(this, game.plats);
    this.renderer = new WorldRenderer(this, prep, keys);
    this.hud = this.makeCanvasLayer(50);
    this.screen = this.makeCanvasLayer(80); // VS 카드·결과·일시정지 같은 전체 화면
    this.events.once('shutdown', () => this.cleanup());
    this.events.on('wake', () => { this.acc = 0; });
  }
  cleanup() {
    physicsDestroy();
    if (this.renderer) this.renderer.destroy();
    Object.values(this.texKeys).forEach((k) => { if (k && this.textures.exists(k)) this.textures.remove(k); });
    if (this.cameras && this.cameras.main) this.cameras.main.setScroll(0, 0);
  }
  tick() {
    const m = game.mode;
    if (game.training) {
      // 훈련장 · 시험 주행: Esc = 편집기로, B = 히트박스
      if (sysPressed('KeyB')) { game.training.boxes = !game.training.boxes; clearSys(); }
      if (sysPressed('Escape')) { const back = game.training.mission ? 'mission' : 'chared'; game.training = null; game.mission = null; game.mode = back; game.t = 0; clearSys(); return; }
      if (m === 'ko') { game.mode = 'fight'; game.f.forEach((f) => { if (f.hp <= 0) { f.hp = f.maxHp; setState(f, 'idle'); } }); game.timeScale = 1; game.ov = null; }
    }
    if (game.mission) {
      // 미션: Esc = 미션 고르기로 · 결과가 나오면 잠시 뒤 돌아감
      if (sysPressed('Escape') || missionLeaveReady() || (game.mission.done && game.mission.endT > 40 && startPressed())) { game.training = null; game.mission = null; game.mode = 'mission'; game.t = 0; game.timeScale = 1; clearSys(); return; }
      if (m === 'ko') { simStep(false); game.t++; return; }
    }
    if ((m === 'fight' || m === 'intro') && (sysPressed('Escape') || sysPressed('KeyP') || sysPressed('PadStart'))) {
      game.pauseFrom = m; game.mode = 'pause'; clearSys(); return;
    }
    switch (m) {
      case 'vscard':
        game.t++;
        if (game.t === 4) voice(CINFO[game.sel[0]].voice);
        if (game.t === 40) voice('versus');
        if (game.t === 70) voice(CINFO[game.sel[1]].voice);
        if (game.t === 22) { sfx('boom'); game.shake = 18; }
        if (game.t > 210 || (game.t > 60 && startPressed())) newMatch();
        break;
      case 'intro':
        game.t++;
        if (game.vrace) {
          // 레이스: 3 · 2 · 1 · 출발!
          if (game.t === 2 || game.t === 32 || game.t === 62) { game.ov = { text: String(3 - (game.t - 2) / 30), t: 0, kind: 'round' }; sfx('tick'); }
          if (game.t === 92) { game.ov = { text: '출발!', t: 0, kind: 'fight', label: '출발!' }; sfx('boom_s'); voice('fight'); }
          if (game.t >= 100) game.mode = 'fight';
          simStep(false);
          break;
        }
        if (game.t === 2) {
          const final = game.wins[0] === 1 && game.wins[1] === 1;
          game.ov = { text: final ? 'FINAL ROUND' : 'ROUND ' + game.round, t: 0, kind: 'round' };
          voice(final ? 'rf' : game.round === 1 ? 'r1' : 'r2');
        }
        if (game.t === 80) { game.ov = { text: 'FIGHT!', t: 0, kind: 'fight' }; voice('fight'); sfx('boom_s'); }
        if (game.t >= 112) game.mode = 'fight';
        simStep(false);
        break;
      case 'fight':
        simStep(true);
        if (game.turbo && game.mode === 'fight' && game.frame % 2 === 0) simStep(true);   // 규칙: 터보
        break;
      case 'wover':
        game.t++;
        if (game.t === 60) game.timeScale = 1;
        simStep(false);
        if (sysPressed('Escape')) { game.mode = 'menu'; game.t = 0; game.wave = null; break; }
        if (game.t > 90 && (startPressed() || INP[0].pl)) { sfx('select'); openSelect(); }
        break;
      case 'ko': {
        game.t++;
        if (game.t === 70) game.timeScale = 1;
        simStep(false);
        if (game.t >= 150 && game.winner >= 0) {
          const w = game.f[game.winner];
          if (w.state !== 'win' && grounded(w) && w.state !== 'attack' && w.state !== 'air' && w.state !== 'down') {
            setState(w, 'win'); w.vx = 0;
            const wl = CINFO[w.key] && CINFO[w.key].winLine;
            if (wl) { const wd = mkWord(wl, w.x, w.y - 470 * (w.sc || 1), false); wd.max = 120; wd.size = 76; wd.rot = 0; game.words.push(wd); }
          }
        }
        if (game.t === 165 && !game.vrace) {
          if (game.winner < 0) { game.ov = { text: 'DRAW', t: 0, kind: 'big' }; voice('draw'); }
          else if (game.f[game.winner].hp >= game.f[game.winner].maxHp) { game.ov = { text: 'PERFECT!', t: 0, kind: 'big' }; voice('perfect'); }
        }
        const dead = game.winner >= 0 ? 1 - game.winner : -1;
        if (dead >= 0 && !(game.ai && dead === 1) && rvPressed(dead)) game.revReq = true;
        if (game.ai && dead === 1 && game.t === 50 && canRevive() && Math.random() < AI_LV[game.aiLv].revive) game.revReq = true;
        if (canRevive() && game.t >= 20 && game.t < 230 && game.revReq) { game.revReq = false; startRevive(dead); break; }
        if (game.t >= 250) {
          if (game.winner >= 0 && game.wins[game.winner] >= 2) { achMatchWin(game.f[game.winner]); startReplay(); }
          else { game.round++; startRound(); }
        }
        break;
      }
      case 'revive':
        updateRevive();
        break;
      case 'replay': {
        const rp = game.replay;
        rp.sub++; if (rp.sub >= 2) { rp.sub = 0; rp.i++; }
        if (rp.i >= rp.frames.length || (rp.i > 20 && startPressed())) {
          game.mode = 'result'; game.t = 0; voice(CINFO[game.f[game.winner].key].win);
        }
        break;
      }
      case 'result':
        game.t++;
        if (sysPressed('Escape')) { game.mode = 'menu'; game.t = 0; break; }
        if (game.t > 270 || (game.t > 40 && startPressed())) { sfx('select'); openSelect(); }
        break;
      case 'pause':
        if (sysPressed('Tab')) { game.keysFrom = 'pause'; game.mode = 'keys'; game.kb = { row: 0, col: 0, binding: false, msg: '' }; break; }
        if (sysPressed('Escape') || sysPressed('KeyP') || sysPressed('PadStart') || sysPressed('Enter')) game.mode = game.pauseFrom;
        else if (sysPressed('KeyQ')) { game.mode = 'menu'; game.t = 0; game.wave = null; }
        break;
    }
    if (game.ov) game.ov.t++;
    if (game.flash > 0) game.flash--;
    game.shake *= 0.82; if (game.shake < 0.5) game.shake = 0;
    const mm = game.mode;
    if (mm === 'intro' || mm === 'fight' || mm === 'ko' || mm === 'wover') {
      updateViews();
      game.scene = buildScene();
      if (!game.wave) game.buf.push(clone(game.scene));
      if (game.buf.length > 480) { game.buf.shift(); game.koIndex--; }
    }
  }
  draw() {
    const m = game.mode === 'pause' ? game.pauseFrom : game.mode;
    const full = m === 'vscard' || m === 'result';
    if (full) {
      this.renderer.render(null);
      if (this.cameras && this.cameras.main) this.cameras.main.setScroll(0, 0);
      this.drawLayer(this.hud, () => {});
      this.drawLayer(this.screen, m === 'vscard' ? drawVSCard : drawResult);
      return;
    }
    if (m === 'replay') {
      const rp = game.replay, sc = rp.frames[Math.min(rp.i, rp.frames.length - 1)];
      this.renderer.render(sc);
      if (this.cameras && this.cameras.main) this.cameras.main.setScroll(0, 0);
      this.drawLayer(this.hud, () => {});
      this.drawLayer(this.screen, drawReplay);
      return;
    }
    if (m === 'revive' && game.rev) {
      const sc0 = game.scene, sc1 = {};
      for (const k in sc0) sc1[k] = sc0[k];
      sc1.fs = sc0.fs.filter((v) => v.idx !== game.rev.i); sc1.words = [];
      this.renderer.render(sc1, drawRevive);
    } else if (tsunamiFull()) this.renderer.render(null);   // 쓰나미 탈출: 상대만 보이는 화면 (물이 차오르고 빠지는 동안엔 대전 화면 위에 물)
    else this.renderer.render(game.scene);
    this.drawLayer(this.hud, () => {
      if (!game.scene) return;
      if (game.tsunami) drawTsunamiView();
      drawHUD(); drawOverlay();
      if (m === 'ko') drawRevivePrompt();
      if (m === 'wover') drawWaveOver();
    });
    this.drawLayer(this.screen, () => { if (game.mode === 'pause') drawPause(); });
    this.applyZoom();
  }
  // 카메라 확대 (어쌔신 필살 연출): 대전 화면만 확대하고 체력바 같은 화면 고정 그림은 그대로
  applyZoom() {
    const cam = this.cameras && this.cameras.main; if (!cam) return;
    const Z = game.mode === 'fight' || game.mode === 'pause' ? game.camZoom : null, z = Z ? Z.z : 1;
    cam.setZoom(z);
    if (z !== 1) {
      const hw = W / (2 * z), hh = H / (2 * z), cx = Math.max(hw, Math.min(W - hw, Z.x)), cy = Math.max(hh, Math.min(H - hh, Z.y));
      cam.setScroll(cx - W / 2, cy - H / 2);
    }
    const ox = W / 2 - W / (2 * z), oy = H / 2 - H / (2 * z);
    [this.hud, this.screen].forEach((l) => { if (!l) return; l.g.setScale(1 / z).setPosition(ox, oy); l.tp.compensate(z); });
    if (this.renderer && this.renderer.flash) this.renderer.flash.setScale(1 / z).setPosition(ox, oy);
  }
}
