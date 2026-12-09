// 배경(스테이지) 선택 장면 — 기본 스테이지 + 편집기로 만든 스테이지
import { FixedScene } from './base.js';
import { game } from '../game/state.js';
import { INP, sysPressed } from '../core/controls.js';
import { sfx } from '../core/audio.js';
import { W, H, FONT } from '../core/const.js';
import { inRect } from '../core/util.js';
import { ctx, outlinedText, rrect } from '../gfx/ctx.js';
import { allStages, prepareStage } from '../stage/library.js';
import { figureFor } from '../draw/hud.js';
import { openSelect, startVS } from '../screens/legacy.js';
import { startWaveGame, startBossGame } from '../game/wave.js';
import { MOBC } from '../data/characters.js';
import { netSendStage, setUseStage } from '../net/net.js';
import { drawFigureAt } from '../draw/hud.js';

export function useStage(prep) {
  netSendStage(prep.stage);   // 네트워크 대전: 손님도 같은 배경을 준비
  game.stagePrep = prep; game.stage = prep.stage.id;
  game.plats = prep.plats; game.spawns = prep.spawns; game.stageHalo = prep.halo;
}

setUseStage((prep) => { game.stagePrep = prep; game.stage = prep.stage.id; game.plats = prep.plats; game.spawns = prep.spawns; game.stageHalo = prep.halo; });
export class StageSelectScene extends FixedScene {
  constructor() { super('StageSelect', { noClickLatch: true }); }
  create() {
    this.initFixed();
    this.cameras.main.setBackgroundColor('#16171f');
    this.list = allStages();
    if (game.stageSel == null || game.stageSel >= this.list.length) game.stageSel = 0;
    if (game.stagePick) { const i = this.list.findIndex((s) => s.id === game.stagePick); if (i >= 0) game.stageSel = i; game.stagePick = null; }
    game.stgRow = 0;
    this.bgLayer = this.makeCanvasLayer(1);
    this.thumbs = []; this.fgLayer = this.makeCanvasLayer(20);
    this.busy = false; this.ready = 0;
    this.list.forEach((st, i) => {
      prepareStage(st).then((prep) => {
        if (!this.sys || !this.sys.isActive()) return;
        const key = 'thumb_' + st.id + '_' + (++StageSelectScene.seq);
        this.textures.addCanvas(key, prep.thumb);
        const img = this.add.image(0, 0, key).setOrigin(0).setDepth(10).setVisible(false);
        this.thumbs[i] = { img, key }; this.ready++;
      }).catch((e) => { console.warn('stage prepare failed', st.name, e); this.thumbs[i] = { err: true }; this.ready++; });
    });
    this.events.once('shutdown', () => { this.thumbs.forEach((t) => { if (t && t.img) { t.img.destroy(); this.textures.remove(t.key); } }); });
  }
  card(i) {
    const n = this.list.length;
    if (n <= 3) return [90 + i * 600, 300, 540, 304];
    const col = i % 4, row = Math.floor(i / 4) - (game.stgRow || 0);
    return [100 + col * 440, 220 + row * 370, 400, 225];
  }
  visible(i) { const r = Math.floor(i / 4) - (game.stgRow || 0); return this.list.length <= 3 || (r >= 0 && r <= 1); }
  tick() {
    game.t++;
    if (this.busy) return;
    const n = this.list.length, inps = (game.ai || (game.waveMode && !game.wave2)) ? [INP[0]] : [INP[0], INP[1]];
    if (sysPressed('Escape')) { openSelect(); return; }
    let act = -1;
    for (const ip of inps) {
      if (ip.pleft) { game.stageSel = (game.stageSel + n - 1) % n; sfx('tick'); }
      if (ip.pright) { game.stageSel = (game.stageSel + 1) % n; sfx('tick'); }
      if (ip.pup || ip.pl) act = game.stageSel;
      if (ip.ph || ip.pdown) { openSelect(); return; }
    }
    const row = Math.floor(game.stageSel / 4);
    if (row < game.stgRow) game.stgRow = row; if (row > game.stgRow + 1) game.stgRow = row - 1;
    if (game.click) for (let i = 0; i < n; i++) if (this.visible(i) && inRect(game.click, this.card(i))) act = i;
    if (sysPressed('Enter') || sysPressed('Space') || sysPressed('NumpadEnter')) act = game.stageSel;
    if (act >= 0) this.choose(act);
  }
  choose(i) {
    this.busy = true; game.stageSel = i; sfx('select');
    prepareStage(this.list[i]).then((prep) => {
      useStage(prep);
      if (game.bossMode) startBossGame(); else if (game.waveMode) startWaveGame(); else startVS();
      this.busy = false;
    }).catch(() => { this.busy = false; });
  }
  draw() {
    const t = game.t, n = this.list.length, small = n > 3;
    this.drawLayer(this.bgLayer, () => {
      ctx.fillStyle = '#16171f'; ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = 'rgba(255,255,255,0.04)'; ctx.lineWidth = 30;
      for (let s2 = -H; s2 < W; s2 += 100) { ctx.beginPath(); ctx.moveTo(s2 + (t * 2) % 100, H); ctx.lineTo(s2 + H + (t * 2) % 100, 0); ctx.stroke(); }
    });
    this.list.forEach((st, i) => {
      const th = this.thumbs[i]; if (!th || !th.img) return;
      const vis = this.visible(i); th.img.setVisible(vis); if (!vis) return;
      const r = this.card(i); th.img.setPosition(r[0], r[1]).setDisplaySize(r[2], r[3]);
    });
    this.drawLayer(this.fgLayer, () => {
      outlinedText('배경 선택', W / 2, 120, 96, '#ffffff', '#e15f14', 'center');
      for (let i = 0; i < n; i++) {
        if (!this.visible(i)) continue;
        const r = this.card(i), on = game.stageSel === i, st = this.list[i], th = this.thumbs[i];
        if (!th) { ctx.fillStyle = '#2a2c3a'; rrect(r[0], r[1], r[2], r[3], 18); ctx.fill(); outlinedText('불러오는 중…', r[0] + r[2] / 2, r[1] + r[3] / 2, 32, '#fff', '#000', 'center'); }
        else if (th.err) { ctx.fillStyle = '#3a1a1a'; rrect(r[0], r[1], r[2], r[3], 18); ctx.fill(); outlinedText('그림 오류', r[0] + r[2] / 2, r[1] + r[3] / 2, 32, '#fff', '#000', 'center'); }
        else {
          const gy = r[1] + (900 / H) * r[3], ks = r[3] / H, base = st.base;
          const paper = base === 'paper' || base === 'plain';
          figureFor(game.sel[0], r[0] + r[2] * 0.2, gy, ks, 1, !paper);
          if (!game.waveMode || game.wave2) figureFor(game.sel[1], r[0] + r[2] * 0.8, gy, ks, -1, !paper);
          if (game.waveMode) for (let me = 0; me < 2; me++) drawFigureAt('IDLE', r[0] + r[2] * (0.62 + me * 0.08), gy, ks, MOBC, -1, null, !paper);
        }
        rrect(r[0], r[1], r[2], r[3], 18);
        ctx.lineWidth = on ? 10 + Math.sin(t / 5) * 2 : 4; ctx.strokeStyle = on ? '#ffe23c' : 'rgba(255,255,255,0.3)'; ctx.stroke();
        outlinedText(st.name, r[0] + r[2] / 2, r[1] + r[3] + (small ? 44 : 64), small ? 40 : 56, on ? '#ffe23c' : '#ffffff', '#000', 'center');
        ctx.font = '700 ' + (small ? 22 : 28) + 'px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#d6d8e4';
        ctx.fillText(st.desc || (st.builtin ? '' : '내가 만든 배경'), r[0] + r[2] / 2, r[1] + r[3] + (small ? 88 : 120));
      }
      if (small && Math.ceil(n / 4) > 2) {
        ctx.font = '900 30px ' + FONT; ctx.fillStyle = '#ffe23c'; ctx.textAlign = 'center';
        ctx.fillText((game.stgRow > 0 ? '▲ ' : '') + '← → 로 넘기면 배경이 더 있어요' + (game.stgRow + 2 < Math.ceil(n / 4) ? ' ▼' : ''), W / 2, 960);
      }
      if (this.busy) outlinedText('준비 중…', W / 2, 560, 80, '#ffe23c', '#000', 'center');
      ctx.font = '700 28px ' + FONT; ctx.textAlign = 'center'; ctx.fillStyle = 'rgba(255,255,255,0.7)';
      ctx.fillText('← → 로 고르고 Enter / 위 / 약공격으로 결정 · 마우스로 눌러도 돼요 · Esc 또는 아래: 캐릭터 다시 고르기', W / 2, 1010);
      ctx.font = '700 24px ' + FONT; ctx.fillStyle = 'rgba(255,255,255,0.5)'; ctx.fillText('처음 화면의 [배경 편집]에서 나만의 배경을 만들 수 있어요', W / 2, 1050);
    });
  }
}
StageSelectScene.seq = 0;
