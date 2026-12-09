// 전투 화면 렌더러: 스테이지 레이어(Phaser Image) + 그리기 레이어(Phaser Graphics) + 글자(Phaser Text 풀)
import { FONT, GROUND, H, W } from '../core/const.js';
import { parseColor, seeded } from '../core/util.js';
import { game } from '../game/state.js';
import { floorAtX, hurtbox, moveBox } from '../game/fighter.js';
import { drawTrainingWorld } from './charx.js';
import { drawLava, drawRaceLine } from './fun.js';
import { ctx, setTextLayer, outlinedText, hooks, rrect } from '../gfx/ctx.js';
import { drawFighterView, drawBuriedDirt } from './fighters.js';
import { drawVbDevices } from './vbattle.js';
import { drawEnt, drawParts, drawLines, drawCrack, drawItem, drawCutIn } from './entities.js';

const hex = (c) => '#' + (c & 0xffffff).toString(16).padStart(6, '0');

// ---------------------------------------------------------------- 글자 풀
export class TextPool {
  constructor(scene, depth, scroll) {
    this.scene = scene; this.depth = depth; this.scroll = scroll == null ? 1 : scroll;
    this.pairs = []; this.plain = []; this.ip = 0; this.ii = 0;
    this.hook = (t, x, y, c, mode) => this._plain(t, x, y, c, mode);
  }
  begin() { this.ip = 0; this.ii = 0; }
  _mk(style) { const t = this.scene.add.text(0, 0, '', style).setDepth(this.depth).setScrollFactor(this.scroll); t.__k = {}; return t; }
  outlined(text, x, y, size, fill, stroke, align, rot, scale, alpha) {
    let p = this.pairs[this.ip];
    if (!p) { p = [this._mk({ fontFamily: FONT, fontStyle: '900', color: '#000' }), this._mk({ fontFamily: FONT, fontStyle: '900', color: '#fff' })]; this.pairs.push(p); }
    this.ip++;
    const sz = Math.max(6, Math.round(size)), ox = align === 'left' ? 0 : align === 'right' ? 1 : 0.5;
    const key = text + '|' + sz + '|' + fill + '|' + stroke;
    for (let i = 0; i < 2; i++) {
      const t = p[i];
      if (t.__k.key !== key) {
        t.setText(text); t.setFontSize(sz + 'px');
        if (i === 0) t.setStroke('#000000', sz / 4.5); else { t.setStroke(stroke || '#000', sz / 9); t.setColor(fill || '#fff'); }
        t.setColor(i === 0 ? '#000000' : (fill || '#ffffff'));
        t.__k.key = key;
      }
      t.setOrigin(ox, 0.5).setPosition(x, y).setRotation(rot || 0).setScale(scale || 1).setAlpha(alpha == null ? 1 : alpha).setVisible(true);
    }
  }
  _plain(text, x, y, c, mode) {
    let t = this.plain[this.ii];
    if (!t) { t = this._mk({ fontFamily: FONT }); this.plain.push(t); }
    this.ii++;
    const m = /(\d+)\s*px/.exec(c.font), sz = m ? +m[1] : 20, wt = /^(\d{3}|bold)/.exec(c.font);
    const col = parseColor(mode === 'stroke' ? c.strokeStyle : c.fillStyle);
    const key = text + '|' + sz + '|' + col.c + '|' + (wt ? wt[1] : '') + '|' + mode + '|' + c.lineWidth;
    if (t.__k.key !== key) {
      t.setText(text); t.setFontSize(sz + 'px'); t.setFontStyle(wt ? wt[1] : 'normal');
      if (mode === 'stroke') { t.setColor('rgba(0,0,0,0)'); t.setStroke(hex(col.c), c.lineWidth); } else { t.setColor(hex(col.c)); t.setStroke('#000', 0); }
      t.__k.key = key;
    }
    const ox = c.textAlign === 'center' ? 0.5 : (c.textAlign === 'right' || c.textAlign === 'end') ? 1 : 0;
    const oy = c.textBaseline === 'middle' ? 0.5 : c.textBaseline === 'top' ? 0 : c.textBaseline === 'bottom' ? 1 : 0.8;
    t.setOrigin(ox, oy).setPosition(x, y).setRotation(0).setScale(ctxScale(c)).setAlpha(col.a * c.globalAlpha).setVisible(true);
  }
  end() {
    for (let i = this.ip; i < this.pairs.length; i++) { this.pairs[i][0].setVisible(false); this.pairs[i][1].setVisible(false); }
    for (let i = this.ii; i < this.plain.length; i++) this.plain[i].setVisible(false);
  }
  // 카메라가 확대돼도 화면 고정 글자는 그대로 보이게 (scrollFactor 0 글자만)
  compensate(z) {
    if (z === 1) return;
    const f = (t) => { t.setPosition(W / 2 + (t.x - W / 2) / z, H / 2 + (t.y - H / 2) / z); t.setScale(t.scaleX / z, t.scaleY / z); };
    for (let i = 0; i < this.ip; i++) { f(this.pairs[i][0]); f(this.pairs[i][1]); }
    for (let i = 0; i < this.ii; i++) f(this.plain[i]);
  }
  setDepth(d) { this.depth = d; this.pairs.forEach((p) => { p[0].setDepth(d); p[1].setDepth(d); }); this.plain.forEach((t) => t.setDepth(d)); }
  destroy() { this.pairs.forEach((p) => { p[0].destroy(); p[1].destroy(); }); this.plain.forEach((t) => t.destroy()); this.pairs = []; this.plain = []; }
}
function ctxScale(c) { return c._sc ? c._sc() : 1; }

// 현재 그리기 대상(Graphics + 글자풀)을 바꾼다
export function bindLayer(g, tp) { ctx.bind(g); setTextLayer(tp); }

export function drawWords(words) {
  words.forEach((w) => {
    const sc = w.t < 4 ? 1.7 - 0.7 * (w.t / 4) : 1 + 0.004 * (w.t - 4);
    const al = w.t < w.max - 7 ? 1 : (w.max - w.t) / 7;
    outlinedText(w.text, w.x, w.y, w.size, w.fill, w.stroke, 'center', w.rot, sc, al);
  });
}

// ---------------------------------------------------------------- 배경 움직임 (구름·멀리 포탄)
export function stageAmbient(base) {
  if (base !== 'brick' && base !== 'sky' && base !== 'sunset') return;
  const f = game.frame;
  ctx.fillStyle = base === 'sunset' ? 'rgba(255,210,200,0.45)' : 'rgba(255,255,255,0.55)';
  [[600, 230, 1], [1560, 200, 0.9], [1050, 300, 0.6]].forEach((cl, i) => {
    const x = ((cl[0] + f * (0.12 + i * 0.05)) % (W + 400)) - 200, y = cl[1], k = cl[2];
    [[-72, 12, 48], [0, 0, 66], [72, 18, 46]].forEach((b) => { ctx.beginPath(); ctx.arc(x + b[0] * k, y + b[1] * k, b[2] * k, 0, Math.PI * 2); ctx.fill(); });
  });
  if (base !== 'brick') return;
  const ev = Math.floor(f / 200), et = f % 200;
  if (et < 46) {
    const rr = seeded(ev * 7 + 3), bx = 120 + rr() * 1680, by = 590 + rr() * 60, gr = Math.min(1, et / 8), a = et < 10 ? 1 : Math.max(0, 1 - (et - 10) / 36);
    [[1, 'rgba(184,50,20,' + (a * 0.5) + ')'], [0.65, 'rgba(240,122,30,' + (a * 0.9) + ')'], [0.3, 'rgba(255,213,74,' + a + ')'], [0.12, 'rgba(255,251,224,' + a + ')']].forEach((l) => {
      ctx.fillStyle = l[1]; ctx.beginPath(); ctx.arc(bx, by, (46 * gr + 1) * l[0], 0, Math.PI * 2); ctx.fill();
    });
    ctx.fillStyle = 'rgba(110,105,95,' + (0.35 * Math.min(1, et / 14) * (1 - et / 46)) + ')';
    for (let sm = 0; sm < 4; sm++) { ctx.beginPath(); ctx.arc(bx + (sm - 1.5) * 16, by - 20 - et * 0.9 - sm * 6, 14 + et * 0.4, 0, Math.PI * 2); ctx.fill(); }
  }
  const tv = Math.floor((f + 90) / 150), tt = (f + 90) % 150;
  if (tt < 22) {
    const tr = seeded(tv * 13 + 1), dir = tr() < 0.5 ? 1 : -1, ty = 260 + tr() * 220, sx = dir > 0 ? -100 : W + 100;
    const hx = sx + dir * tt * 110, hy = ty - tt * 6;
    ctx.strokeStyle = 'rgba(255,244,192,0.85)'; ctx.lineWidth = 4; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(hx - dir * 220, hy + 12); ctx.lineTo(hx, hy); ctx.stroke();
  }
}

const BACK_ENTS = { gcrack: 1, gfield: 1, wpuddle: 1, shield: 1, cloud: 1, glacier: 1, net: 1, tree: 1, forest: 1, storm: 1, wrath: 1, orbital: 1 };

// ---------------------------------------------------------------- 렌더러
export class WorldRenderer {
  // prep: library.prepareStage() 결과, textures: { base, back, front } 텍스처 키
  constructor(scene, prep, keys) {
    this.scene = scene; this.prep = prep;
    // 바탕 + 뒤 레이어(블럭·발판·장식)를 합친 한 장 (전체 화면 그림 수를 줄여 가볍게)
    this.bg = scene.add.image(0, 0, keys.composite).setOrigin(0).setDepth(0);
    this.ambient = scene.add.graphics().setDepth(1);
    this.backImg = null;
    this.gA = scene.add.graphics().setDepth(10);   // 그림자·아이템·뒤쪽 이펙트·파이터
    this.cover = scene.add.image(0, 0, keys.composite).setOrigin(0).setDepth(11).setVisible(false); // 땅에 박힌 부분 가리기
    this.gDirt = scene.add.graphics().setDepth(12);
    this.frontImg = keys.front ? scene.add.image(0, 0, keys.front).setOrigin(0).setDepth(13) : null;
    this.gB = scene.add.graphics().setDepth(14);   // 앞쪽 이펙트·파티클·선
    this.textA = new TextPool(scene, 15);
    this.gC = scene.add.graphics().setDepth(16);   // 필살기 컷인
    this.textC = new TextPool(scene, 17);
    this.flash = scene.add.rectangle(0, 0, W, H, 0xffffff, 0).setOrigin(0).setDepth(90).setScrollFactor(0);
    this.buriedList = [];
    hooks.buried = (v) => this.buriedList.push(v);
  }
  destroy() {
    hooks.buried = null;
    [this.bg, this.ambient, this.backImg, this.gA, this.cover, this.gDirt, this.frontImg, this.gB, this.gC, this.flash].forEach((o) => o && o.destroy());
    this.textA.destroy(); this.textC.destroy();
  }
  // sc: buildScene() 결과 (또는 리플레이 프레임). extra: 부활 장면 등 추가 그리기 함수
  render(sc, extra) {
    const halo = game.stageHalo;
    this.buriedList = [];
    this.textA.begin(); this.textC.begin();
    // 배경 움직임
    this.ambient.clear(); bindLayer(this.ambient, this.textA); stageAmbient(this.prep.stage.base);
    // A 레이어
    this.gA.clear(); bindLayer(this.gA, this.textA);
    if (sc) {
      if (halo) sc.fs.forEach((v) => {
        if (!v.pts || v.buried) return;
        const fl = (v.fy || GROUND) <= floorAtX(v.fx) + 2 ? floorAtX(v.fx) : GROUND, hgt = Math.max(0, fl - (v.fy || GROUND)), k = Math.max(0.3, 1 - hgt / 500) * (v.sc || 1);
        ctx.fillStyle = 'rgba(30,25,10,' + (0.28 * k) + ')'; ctx.beginPath(); ctx.ellipse(v.fx, fl + 4, 70 * k, 13 * k, 0, 0, Math.PI * 2); ctx.fill();
      });
      if (sc.cine) { ctx.fillStyle = 'rgba(20,10,5,' + Math.min(0.55, sc.cine.t / 12) + ')'; ctx.fillRect(0, 0, W, H); }
      if (sc.cracks) sc.cracks.forEach(drawCrack);
      drawVbDevices();
      if (sc.item) drawItem(sc.item);
      sc.ents.forEach((e) => { if (BACK_ENTS[e.type]) drawEnt(e); });
      const order = sc.fs.slice();
      if (sc.cine) order.sort((a) => (a.idx === sc.cine.owner ? 1 : -1));
      if (game.race) drawRaceLine();
      order.forEach((v) => { if (v.alpha < 1) ctx.globalAlpha = v.alpha; drawFighterView(v); ctx.globalAlpha = 1; });
      drawLava();
      if (game.training) drawTrainingWorld(hurtbox, moveBox);
      order.forEach((v) => {
        if (!v.mob || v.mob.dead || !v.pts) return;
        const k = v.sc || 1, n = v.mob.max, pw = n > 5 ? 16 : 22, gap = 5, tw = n * pw + (n - 1) * gap, x0 = v.pts[4] - tw / 2, y0 = v.pts[5] - 62 * k - (v.mob.shMax ? 22 : 0);
        for (let i = 0; i < n; i++) { ctx.fillStyle = i < n - v.mob.hits ? '#f03c28' : 'rgba(0,0,0,0.35)'; ctx.strokeStyle = '#111'; ctx.lineWidth = 2; rrect(x0 + i * (pw + gap), y0, pw, 12, 4); ctx.fill(); ctx.stroke(); }
        if (v.mob.shMax) for (let j = 0; j < v.mob.shMax; j++) { ctx.fillStyle = j < v.mob.sh ? '#8ab4ff' : 'rgba(0,0,0,0.35)'; rrect(v.pts[4] - (v.mob.shMax * 27 - 5) / 2 + j * 27, y0 + 20, 22, 12, 4); ctx.fill(); ctx.stroke(); }
      });
    }
    // 땅에 박힌 파이터: 무대 그림으로 덮고 흙더미
    this.gDirt.clear();
    if (this.buriedList.length) {
      const v = this.buriedList[0];
      this.cover.setVisible(true).setCrop(v.fx - 90, v.fy + 2, 180, 200);
      bindLayer(this.gDirt, this.textA); this.buriedList.forEach(drawBuriedDirt);
    } else this.cover.setVisible(false);
    // B 레이어
    this.gB.clear(); bindLayer(this.gB, this.textA);
    if (sc) {
      sc.ents.forEach((e) => { if (!BACK_ENTS[e.type]) drawEnt(e); });
      drawParts(sc.parts); drawLines(sc.lines); drawWords(sc.words);
    }
    if (extra) extra();
    // C 레이어 (컷인)
    this.gC.clear(); bindLayer(this.gC, this.textC);
    if (sc && sc.cine) drawCutIn(sc.cine);
    this.textA.end(); this.textC.end();
    setTextLayer(null);
    // 흔들림·번쩍임
    const cam = this.scene.cameras.main, s = game.shake;
    cam.setScroll(s > 0 ? (Math.random() * 2 - 1) * s : 0, s > 0 ? (Math.random() * 2 - 1) * s : 0);
    this.flash.setAlpha(Math.max(0, Math.min(1, game.flash / 6)));
  }
}
