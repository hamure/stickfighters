// 배경 편집기 장면: Fabric.js 편집기(DOM)를 게임 위에 띄운다
import Phaser from 'phaser';
import { game } from '../game/state.js';
import { clearKeys } from '../core/controls.js';
import { openStageEditor } from '../editor/StageEditor.js';
import { invalidatePrepared } from '../stage/library.js';
import { openSelect } from '../screens/legacy.js';

export class EditorScene extends Phaser.Scene {
  constructor() { super('Editor'); }
  create() {
    this.cameras.main.setBackgroundColor('#0e0f14');
    const root = document.getElementById('editor-root');
    const canvas = this.game.canvas;
    window.__editorOpen = true;
    canvas.style.visibility = 'hidden';
    this.editor = openStageEditor(root, {
      embedded: true,
      onExit: () => this.leave('menu'),
      onTest: (stageId) => { game.stagePick = stageId; game.waveMode = false; game.ai = false; this.leave('select'); }
    });
  }
  leave(mode) {
    if (this.editor) { this.editor.destroy(); this.editor = null; }
    window.__editorOpen = false;
    this.game.canvas.style.visibility = 'visible';
    invalidatePrepared(); clearKeys();
    game.t = 0;
    if (mode === 'select') {
      game.mode = 'select';
      openSelect(); this.scene.start('Select');
      return;
    }
    game.mode = mode; this.scene.start('Menu');
  }
}
