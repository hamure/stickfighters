// 캐릭터 편집기 장면: Fabric.js 캐릭터 편집기(DOM)를 게임 위에 띄운다
import Phaser from 'phaser';
import { game } from '../game/state.js';
import { clearKeys } from '../core/controls.js';
import { openCharEditor } from '../editor/CharEditor.js';
import { applyRoster } from '../chars/roster.js';
import { CHARS } from '../data/characters.js';
import { openSelect } from '../screens/legacy.js';
import { applyVehicles } from '../chars/vehicles.js';
import { runAiMatches, startTraining } from '../game/simlab.js';
import { physicsInit, physicsDestroy } from '../game/physics.js';

export class CharEditorScene extends Phaser.Scene {
  constructor() { super('CharEditor'); }
  create() {
    this.cameras.main.setBackgroundColor('#0e0f14');
    const root = document.getElementById('editor-root');
    window.__editorOpen = true;
    this.game.canvas.style.visibility = 'hidden';
    this.editor = openCharEditor(root, {
      embedded: true,
      onExit: () => this.leave(null),
      onTest: (charId, mode, veh) => this.leave(charId, mode, veh),
      sim: (a, b, n, cb) => { physicsInit(this, []); return runAiMatches(a, b, n, cb).finally(() => physicsDestroy()); }
    });
  }
  leave(testId, mode, veh) {
    if (this.editor) { this.editor.destroy(); this.editor = null; }
    window.__editorOpen = false;
    this.game.canvas.style.visibility = 'visible';
    applyRoster(); applyVehicles(); clearKeys();
    game.t = 0;
    if ((mode === 'train' || mode === 'drive') && testId) {
      const key = CHARS.indexOf(testId) >= 0 ? testId : 'orange';
      startTraining(key, mode === 'drive' ? veh : null).then(() => this.scene.start('Fight')).catch(() => { game.mode = 'menu'; this.scene.start('Menu'); });
      return;
    }
    if (testId && CHARS.indexOf(testId) >= 0) {
      // 시험 플레이: AI(중간)와 대전, 내 캐릭터를 미리 골라 둔다
      game.ai = true; game.aiLv = 1; game.waveMode = false; game.wave2 = false;
      game.sel = [testId, game.sel[1] === testId ? 'orange' : game.sel[1]];
      openSelect(); this.scene.start('Select');
      return;
    }
    game.mode = 'menu'; this.scene.start('Menu');
  }
}
