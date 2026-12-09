// 고정 60fps 로 로직을 돌리는 장면 바탕 클래스 + game.mode 에 따른 장면 이동(router)
import { netGuest, netGuestTick, netHost, netHostAfterTick } from '../net/net.js';
import Phaser from 'phaser';
import { poll, clearSys, sysPressed, latchSys } from '../core/controls.js';
import { audio, setMuted } from '../core/audio.js';
import { game } from '../game/state.js';
import { ctx, setTextLayer } from '../gfx/ctx.js';
import { TextPool } from '../draw/world.js';

const STEP = 1000 / 60;
export const MODE_SCENE = {
  menu: 'Menu', diff: 'Diff', select: 'Select', keys: 'Keys', vbmenu: 'VbMenu', vsel: 'Vsel', online: 'Online', settings: 'Settings', mission: 'Mission', achieve: 'Achieve', stage: 'StageSelect', edlist: 'Editor', chared: 'CharEditor',
  vscard: 'Fight', intro: 'Fight', fight: 'Fight', ko: 'Fight', revive: 'Fight', replay: 'Fight', result: 'Fight', pause: 'Fight', wover: 'Fight'
};

export class FixedScene extends Phaser.Scene {
  constructor(key, opts) { super(key); this.opts = opts || {}; }
  initFixed() {
    this.acc = 0; this.lastT = 0;
    this.events.on('wake', () => { this.lastT = 0; this.acc = 0; });
    this.input.on('pointerdown', (p) => {
      game.click = { x: p.x, y: p.y };
      if (!this.opts.noClickLatch) latchSys('Click');
    });
  }
  // 전체 화면용 그리기 레이어 (Graphics + 글자 풀)
  makeCanvasLayer(depth) {
    const g = this.add.graphics().setDepth(depth).setScrollFactor(0);
    const tp = new TextPool(this, depth + 1, 0);
    return { g, tp };
  }
  drawLayer(layer, fn) {
    layer.g.clear(); layer.tp.begin();
    ctx.bind(layer.g); setTextLayer(layer.tp);
    fn();
    layer.tp.end(); setTextLayer(null);
  }
  update() {
    const now = performance.now(), delta = this.lastT ? now - this.lastT : STEP; this.lastT = now;
    this.acc += Math.min(delta, 250);
    let n = 0;
    while (this.acc >= STEP && n < 5) {
      this.acc -= STEP; n++;
      game.frame++;
      poll();
      if (sysPressed('KeyM')) setMuted(!audio.muted);
      if (netGuest()) netGuestTick(); else { this.tick(); if (netHost()) netHostAfterTick(); }
      clearSys(); game.click = null;
      if (this.route()) return;
    }
    if (n >= 5) this.acc = 0;
    this.draw();
  }
  // game.mode 가 다른 장면 소속이 되면 그 장면으로 옮긴다
  route() {
    const target = MODE_SCENE[game.mode];
    if (!target || target === this.scene.key) return false;
    const mgr = this.scene;
    if (this.scene.key === 'Fight' && target === 'Keys') { mgr.sleep(); mgr.run('Keys'); return true; }
    if (target === 'Fight' && mgr.isSleeping('Fight')) { mgr.stop(); mgr.wake('Fight'); return true; }
    if (mgr.isSleeping('Fight') && target !== 'Fight') mgr.stop('Fight');
    mgr.start(target);
    return true;
  }
  tick() {}
  draw() {}
}
