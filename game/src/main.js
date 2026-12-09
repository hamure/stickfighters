// 스틱파이터즈 v2 — Phaser 3 게임 진입점
import Phaser from 'phaser';
import { W, H } from './core/const.js';
import { BootScene } from './scenes/Boot.js';
import { MenuScene, DiffScene, SelectScene, KeysScene, VbMenuScene, VselScene , SettingsScene, MissionScene, AchieveScene } from './scenes/Screens.js';
import { StageSelectScene } from './scenes/StageSelect.js';
import { FightScene } from './scenes/Fight.js';
import { EditorScene } from './scenes/Editor.js';
import { CharEditorScene } from './scenes/CharEditor.js';
import { applyRoster } from './chars/roster.js';
import { game } from './game/state.js';
import { installReplica } from './game/replica.js';
import { installWall } from './game/wall.js';
import { installHayate } from './game/hayate.js';
import { installFlare } from './game/flare.js';
import { installVehicles } from './game/vehicle.js';
import { installGambler } from './game/gambler.js';
import { installCharX } from './game/charx.js';
import { installBomber } from './game/bomber.js';
import { installWater } from './game/water.js';
import { OnlineScene } from './screens/online.js';
import { installAssassin } from './game/assassin.js';
import { installGravity } from './game/gravity.js';
import { installRules } from './game/rules.js';
import { installBoss } from './game/boss.js';
import { installRace } from './game/race.js';
import { spawnMob } from './game/wave.js';
import { setAchSound } from './game/achieve.js';
import { setPadNav } from './core/controls.js';
import { sfx as sfx0, tone as tone0 } from './core/audio.js';
import { applyVehicles } from './chars/vehicles.js';

const config = {
  type: Phaser.AUTO,
  parent: 'game',
  width: W, height: H,
  backgroundColor: '#16171f',
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
  physics: { default: 'arcade', arcade: { gravity: { x: 0, y: 0 }, fps: 60, debug: false } },
  input: { gamepad: false, keyboard: false },
  render: { antialias: true, roundPixels: false },
  banner: false,
  scene: [BootScene, MenuScene, DiffScene, SelectScene, KeysScene, VbMenuScene, VselScene, SettingsScene, MissionScene, AchieveScene, StageSelectScene, FightScene, EditorScene, CharEditorScene, OnlineScene]
};

installReplica();
installWall();
installHayate();
installFlare();
installVehicles();
installGambler();
installCharX();
installBomber();
installWater();
installAssassin();
installGravity();
installRules();
installBoss(spawnMob);
installRace();
// 대전·캐릭터 고르기 중엔 패드가 메뉴 이동 키(방향키·Enter·Esc)를 만들지 않음
const NO_PAD_NAV = new Set(['fight', 'intro', 'ko', 'replay', 'vscard', 'select', 'vsel']);
setPadNav(() => !NO_PAD_NAV.has(game.mode));
setAchSound(() => { sfx0('select'); tone0('triangle', 880, 1760, 0.25, 0.06); });
applyRoster();
applyVehicles();
window.__game = game;
window.__phaser = new Phaser.Game(config);
