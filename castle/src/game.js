(function () {
'use strict';
/*@@GAME@@*/
// ---------------------------------------------------------------- boot
/*@@NET@@*/
var game = new Phaser.Game({
  type: Phaser.AUTO, parent: 'wrap', width: W, height: H, backgroundColor: '#fdfdfb',
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
  physics: { default: 'matter', matter: { gravity: { y: GY }, autoUpdate: false, enableSleeping: true, positionIterations: 10, velocityIterations: 8, constraintIterations: 4, debug: false } },
  input: { keyboard: false, gamepad: false },
  render: { antialias: true },
  scene: [TitleScene, BattleScene, NetViewScene]
});
game.events.on('postrender', function () { netHostSend(); });
window.__sfGame = game;
window.__menu = menuState;
window.__sfDbg = { fireCannon: fireCannon, mountSiege: mountSiege, startMove: startMove, requested: requested };
window.__sfStart = function (mode, p1, p2, party) { game.scene.getScenes(true).forEach(function (s) { s.scene.stop(); }); game.scene.start('Battle', { mode: mode, p1: p1, p2: p2, wins: [0, 0], round: 1, party: party || 'solo' }); };
})();

