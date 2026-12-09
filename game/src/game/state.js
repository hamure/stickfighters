// v1 game.js 에서 옮겨 온 모듈 (Phaser 버전에 맞게 정리)

export var game = {
  mode: 'menu', stage: 'paper', stageSel: 0, ai: false, aiLv: 1, diffSel: 1, sel: ['orange', 'grey'], menuSel: 0, cs: null, t: 0, frame: 0, round: 1, timer: 150 * 60, hitstop: 0, timeScale: 1, slowAcc: 0, shake: 0, flash: 0,
  cine: null, ov: null, f: [], ents: [], parts: [], words: [], lines: [], wins: [0, 0], buf: [], scene: null,
  koIndex: 0, winner: -1, replay: null, paused: false, pauseFrom: null
};
