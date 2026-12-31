// ---------------------------------------------------------------- 화면 받기 (참가자): NetView 장면
class NetViewScene extends Phaser.Scene {
  constructor() { super('NetView'); }
  create() {
    this.uiCam = this.cameras.add(0, 0, W, H);
    this.gPool = []; this.tPool = []; this.stylesK = [];
    this.last = null; this.wait = 0; this.menu = false;
    var self = this;
    this.info = this.add.text(W / 2, H / 2, '호스트 화면을 받는 중…', { fontFamily: FONT, fontSize: '48px', fontStyle: '900', color: '#ffffff', stroke: '#000000', strokeThickness: 8, align: 'center' }).setOrigin(0.5).setDepth(1000);
    this.menuT = this.add.text(W / 2, H / 2, '', { fontFamily: FONT, fontSize: '40px', fontStyle: '900', color: '#ffffff', stroke: '#000000', strokeThickness: 8, align: 'center', backgroundColor: '#000000cc', padding: { x: 40, y: 30 } }).setOrigin(0.5).setDepth(1001).setVisible(false);
    this.badge = this.add.text(W - 12, H - 2, '', { fontFamily: FONT, fontSize: '16px', fontStyle: '700', color: '#ffffff', stroke: '#000000', strokeThickness: 4 }).setOrigin(1, 1).setDepth(1002);
    this.cameras.main.ignore([this.info, this.menuT, this.badge]);
    NET.onFrame = function (fr) { self.last = fr; };
  }
  update(time, delta) {
    pollHuman();
    if (sysPressed('KeyM')) muted = !muted;
    if (sysPressed('Escape')) this.menu = !this.menu;
    if (this.menu && sysPressed('KeyQ')) { sysClear(); closeNet('연결을 끊었어요'); return; }
    sysClear();
    // 입력 보내기 (매 화면)
    if (netGuest() && !this.menu) { try { NET.conn.send(JSON.stringify(netGuestInput())); } catch (e) {} }
    this.menuT.setVisible(this.menu).setText('일시 메뉴 (내 화면만)\n\nEsc: 돌아가기   ·   Q: 연결 끊기   ·   M: 소리');
    var fr = this.last; this.last = null;
    if (fr) { this.apply(fr); this.info.setVisible(false); this.wait = 0; }
    else { this.wait += delta; if (this.wait > 4000) this.info.setVisible(true).setText('호스트 화면을 기다리는 중…\n(호스트 창이 최소화되어 있으면 멈출 수 있어요)'); }
    this.badge.setText('네트워크 · 2P (참가자)   ·   방 ' + NET.code + (NET.ping ? '   ·   ' + NET.ping + 'ms' : '') + '   ·   Esc 메뉴');
  }
  apply(fr) {
    var m = fr.meta, nums = fr.nums, gi = 0, ti = 0, off = 0, self = this;
    this.cameras.main.setBackgroundColor(m.bg || '#fdfdfb');
    var c0 = m.cams[0]; if (c0) { this.cameras.main.setZoom(c0[2]); this.cameras.main.setScroll(c0[0] - (c0[3] || 0), c0[1] - (c0[4] || 0)); }
    m.o.forEach(function (o, idx) {
      var dep = o[1] + idx * 1e-5;
      if (o[0] === 'g') {
        var g = self.gPool[gi]; if (!g) { g = self.gPool[gi] = self.add.graphics(); }
        g.commandBuffer = Array.prototype.slice.call(nums, off, off + o[5]); off += o[5];
        g.setDepth(dep); g.cameraFilter = o[2]; g.setAlpha(o[3]); g.setVisible(!!o[4]);
        gi++;
      } else {
        var t = self.tPool[ti];
        if (!t) { t = self.tPool[ti] = self.add.text(0, 0, '', { fontFamily: FONT }); self.stylesK[ti] = null; }
        var sk = JSON.stringify(m.st[o[12]]);
        if (self.stylesK[ti] !== sk) {
          var s = m.st[o[12]];
          t.setStyle({ fontFamily: s[0], fontSize: s[1], fontStyle: s[2], color: s[3], stroke: s[4], strokeThickness: s[5], align: s[6], wordWrap: s[8] ? { width: s[8] } : null });
          t.setLineSpacing(s[7] || 0); self.stylesK[ti] = sk;
        }
        if (t.text !== o[3]) t.setText(o[3]);
        t.setPosition(o[4], o[5]).setOrigin(o[6], o[7]).setScale(o[8], o[9]).setAlpha(o[10]).setRotation(o[11]).setDepth(dep).setVisible(true);
        t.cameraFilter = o[2];
        ti++;
      }
    });
    for (var i = gi; i < this.gPool.length; i++) this.gPool[i].setVisible(false);
    for (var j = ti; j < this.tPool.length; j++) this.tPool[j].setVisible(false);
    netPlayAudio(m.a);
  }
}

