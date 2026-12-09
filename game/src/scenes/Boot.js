// 시작 장면: 소리 준비 → 메뉴
import Phaser from 'phaser';
import { initAudio } from '../core/audio.js';
import { game } from '../game/state.js';
import { FONT, W, H } from '../core/const.js';

export class BootScene extends Phaser.Scene {
  constructor() { super('Boot'); }
  create() {
    initAudio(this.sound);
    this.add.text(W / 2, H / 2, '스틱파이터즈', { fontFamily: FONT, fontSize: '96px', fontStyle: '900', color: '#ffffff', stroke: '#e15f14', strokeThickness: 12 }).setOrigin(0.5);
    // 글꼴이 준비될 시간을 잠깐 준다
    this.time.delayedCall(120, () => { game.mode = 'menu'; game.t = 0; this.scene.start('Menu'); });
  }
}
