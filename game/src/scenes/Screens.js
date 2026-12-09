// 메뉴 / 난이도 / 캐릭터 선택 / 키 설정 장면
import { FixedScene } from './base.js';
import { game } from '../game/state.js';
import { drawMenu, menuFrame, drawDiff, diffFrame, drawSelect, selectFrame, keysFrame, drawKeys } from '../screens/legacy.js';
import { drawVbMenu, drawVsel, vbMenuFrame, vselFrame } from '../screens/vbattle.js';
import { drawSettings, settingsFrame, drawMissions, missionsFrame, drawAchieve, achieveFrame } from '../screens/fun.js';

class ScreenScene extends FixedScene {
  constructor(key, frameFn, drawFn) { super(key, { noClickLatch: true }); this.frameFn = frameFn; this.drawFn = drawFn; }
  create() {
    this.initFixed();
    this.layer = this.makeCanvasLayer(10);
    this.cameras.main.setBackgroundColor('#16171f');
  }
  tick() { this.frameFn(); }
  draw() { this.drawLayer(this.layer, this.drawFn); }
}
export class MenuScene extends ScreenScene { constructor() { super('Menu', () => { game.t++; menuFrame(); }, drawMenu); } }
export class DiffScene extends ScreenScene { constructor() { super('Diff', diffFrame, drawDiff); } }
export class SelectScene extends ScreenScene { constructor() { super('Select', selectFrame, drawSelect); } }
export class KeysScene extends ScreenScene { constructor() { super('Keys', keysFrame, drawKeys); } }
export class VbMenuScene extends ScreenScene { constructor() { super('VbMenu', vbMenuFrame, drawVbMenu); } }
export class VselScene extends ScreenScene { constructor() { super('Vsel', vselFrame, drawVsel); } }
export class SettingsScene extends ScreenScene { constructor() { super('Settings', settingsFrame, drawSettings); } }
export class MissionScene extends ScreenScene { constructor() { super('Mission', missionsFrame, drawMissions); } }
export class AchieveScene extends ScreenScene { constructor() { super('Achieve', achieveFrame, drawAchieve); } }
