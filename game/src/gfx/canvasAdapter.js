// Canvas2D와 비슷한 그리기 API를 Phaser Graphics 위에 구현한다.
// 전투 장면의 막대 인간·이펙트 그리기 코드를 Phaser 렌더러(WebGL/Canvas)로 그리기 위한 다리 역할.
import { parseColor } from '../core/util.js';

const TAU = Math.PI * 2;

class Grad {
  constructor(kind) { this.kind = kind; this.stops = []; }
  addColorStop(o, c) { this.stops.push([o, c]); this.stops.sort((a, b) => a[0] - b[0]); }
  sample(t) {
    const s = this.stops; if (!s.length) return { c: 0xffffff, a: 0 };
    if (t <= s[0][0]) return parseColor(s[0][1]);
    for (let i = 0; i < s.length - 1; i++) {
      if (t <= s[i + 1][0]) {
        const A = parseColor(s[i][1]), B = parseColor(s[i + 1][1]), k = (t - s[i][0]) / ((s[i + 1][0] - s[i][0]) || 1);
        const r = Math.round(((A.c >> 16) * (1 - k)) + ((B.c >> 16) * k)), g = Math.round((((A.c >> 8) & 255) * (1 - k)) + (((B.c >> 8) & 255) * k)), b = Math.round(((A.c & 255) * (1 - k)) + ((B.c & 255) * k));
        return { c: (r << 16) | (g << 8) | b, a: A.a * (1 - k) + B.a * k };
      }
    }
    return parseColor(s[s.length - 1][1]);
  }
}

export class GfxCtx {
  constructor() {
    this.g = null;
    this.textHook = null;   // (text, x, y, ctxState, mode) => void
    this.imageHook = null;  // (img, ...args) => void
    this._reset();
  }
  _reset() {
    this.fillStyle = '#000'; this.strokeStyle = '#000'; this.lineWidth = 1; this.globalAlpha = 1;
    this.lineCap = 'butt'; this.lineJoin = 'miter'; this._dash = []; this.lineDashOffset = 0;
    this.font = '10px sans-serif'; this.textAlign = 'left'; this.textBaseline = 'alphabetic';
    this.m = [1, 0, 0, 1, 0, 0]; this.stack = [];
    this.paths = []; this.cur = null; this.lx = 0; this.ly = 0;
  }
  bind(g) { this.g = g; this._reset(); return this; }
  // ---------- state
  save() { this.stack.push({ fillStyle: this.fillStyle, strokeStyle: this.strokeStyle, lineWidth: this.lineWidth, globalAlpha: this.globalAlpha, lineCap: this.lineCap, lineJoin: this.lineJoin, dash: this._dash, dashOff: this.lineDashOffset, font: this.font, textAlign: this.textAlign, textBaseline: this.textBaseline, m: this.m.slice() }); }
  restore() {
    const s = this.stack.pop(); if (!s) return;
    this.fillStyle = s.fillStyle; this.strokeStyle = s.strokeStyle; this.lineWidth = s.lineWidth; this.globalAlpha = s.globalAlpha; this.lineCap = s.lineCap; this.lineJoin = s.lineJoin;
    this._dash = s.dash; this.lineDashOffset = s.dashOff; this.font = s.font; this.textAlign = s.textAlign; this.textBaseline = s.textBaseline; this.m = s.m;
  }
  setLineDash(a) { this._dash = (a || []).slice(); }
  getLineDash() { return this._dash.slice(); }
  // ---------- transform
  setTransform(a, b, c, d, e, f) { this.m = [a, b, c, d, e, f]; }
  resetTransform() { this.m = [1, 0, 0, 1, 0, 0]; }
  transform(a, b, c, d, e, f) { const m = this.m; this.m = [m[0] * a + m[2] * b, m[1] * a + m[3] * b, m[0] * c + m[2] * d, m[1] * c + m[3] * d, m[0] * e + m[2] * f + m[4], m[1] * e + m[3] * f + m[5]]; }
  translate(x, y) { const m = this.m; m[4] += m[0] * x + m[2] * y; m[5] += m[1] * x + m[3] * y; }
  scale(sx, sy) { const m = this.m; m[0] *= sx; m[1] *= sx; m[2] *= sy; m[3] *= sy; }
  rotate(r) { const c = Math.cos(r), s = Math.sin(r), m = this.m; const a = m[0], b = m[1], cc = m[2], d = m[3]; m[0] = a * c + cc * s; m[1] = b * c + d * s; m[2] = a * -s + cc * c; m[3] = b * -s + d * c; }
  _sc() { const m = this.m; return Math.sqrt(Math.abs(m[0] * m[3] - m[1] * m[2])) || 1; }
  _tx(x, y) { const m = this.m; return m[0] * x + m[2] * y + m[4]; }
  _ty(x, y) { const m = this.m; return m[1] * x + m[3] * y + m[5]; }
  // ---------- path
  beginPath() { this.paths = []; this.cur = null; this.pend = false; }
  moveTo(x, y) { this.pend = false; this.cur = { p: [this._tx(x, y), this._ty(x, y)], closed: false }; this.paths.push(this.cur); this.lx = x; this.ly = y; this.sx = x; this.sy = y; }
  lineTo(x, y) {
    if (!this.cur) { if (this.pend) { this.pend = false; const sx = this.sx, sy = this.sy; this.moveTo(sx, sy); } else { this.moveTo(x, y); return; } }
    this.cur.p.push(this._tx(x, y), this._ty(x, y)); this.lx = x; this.ly = y;
  }
  closePath() { if (this.cur) { this.cur.closed = true; this.cur = null; this.lx = this.sx; this.ly = this.sy; this.pend = true; } }
  rect(x, y, w, h) { this.moveTo(x, y); this.lineTo(x + w, y); this.lineTo(x + w, y + h); this.lineTo(x, y + h); this.cur.closed = true; this.cur = null; }
  _segs(len) { const s = len * this._sc(); return Math.max(6, Math.min(64, Math.ceil(s / 7))); }
  arc(x, y, r, a0, a1, ccw) { this.ellipse(x, y, r, r, 0, a0, a1, ccw); }
  ellipse(x, y, rx, ry, rot, a0, a1, ccw) {
    let d = a1 - a0;
    if (!ccw) { if (d >= TAU) d = TAU; else { while (d < 0) d += TAU; } }
    else { if (-d >= TAU) d = -TAU; else { while (d > 0) d -= TAU; } }
    const n = Math.max(4, Math.ceil(this._segs(Math.max(rx, ry) * Math.abs(d)) )), cr = Math.cos(rot || 0), sr = Math.sin(rot || 0);
    for (let i = 0; i <= n; i++) {
      const a = a0 + d * i / n, ex = Math.cos(a) * rx, ey = Math.sin(a) * ry;
      const px = x + ex * cr - ey * sr, py = y + ex * sr + ey * cr;
      if (i === 0) { if (this.cur) this.lineTo(px, py); else this.moveTo(px, py); } else this.lineTo(px, py);
    }
  }
  quadraticCurveTo(cx, cy, x, y) {
    const x0 = this.lx, y0 = this.ly, n = this._segs(Math.hypot(cx - x0, cy - y0) + Math.hypot(x - cx, y - cy)) >> 1 || 6;
    if (!this.cur) this.moveTo(x0, y0);
    for (let i = 1; i <= n; i++) { const t = i / n, u = 1 - t; this.lineTo(u * u * x0 + 2 * u * t * cx + t * t * x, u * u * y0 + 2 * u * t * cy + t * t * y); }
  }
  bezierCurveTo(c1x, c1y, c2x, c2y, x, y) {
    const x0 = this.lx, y0 = this.ly, n = this._segs(Math.hypot(c1x - x0, c1y - y0) + Math.hypot(c2x - c1x, c2y - c1y) + Math.hypot(x - c2x, y - c2y)) >> 1 || 8;
    if (!this.cur) this.moveTo(x0, y0);
    for (let i = 1; i <= n; i++) { const t = i / n, u = 1 - t; this.lineTo(u * u * u * x0 + 3 * u * u * t * c1x + 3 * u * t * t * c2x + t * t * t * x, u * u * u * y0 + 3 * u * u * t * c1y + 3 * u * t * t * c2y + t * t * t * y); }
  }
  // ---------- paint
  _col(style, t) {
    if (style instanceof Grad) return style.sample(style.kind === 'radial' ? 0.35 : 0.5);
    if (this.remap && typeof style === 'string' && this.remap[style]) style = this.remap[style];   // 탈것 색 바꾸기
    return parseColor(style);
  }
  fill() {
    const col = this._col(this.fillStyle), a = col.a * this.globalAlpha; if (a <= 0.003) return;
    const g = this.g; g.fillStyle(col.c, Math.min(1, a));
    for (const sp of this.paths) {
      const p = sp.p; if (p.length < 6) continue;
      const pts = []; for (let i = 0; i < p.length; i += 2) pts.push({ x: p[i], y: p[i + 1] });
      g.fillPoints(pts, true);
    }
  }
  stroke() {
    const col = this._col(this.strokeStyle), a = col.a * this.globalAlpha; if (a <= 0.003) return;
    const g = this.g, lw = Math.max(0.5, this.lineWidth * this._sc());
    g.lineStyle(lw, col.c, Math.min(1, a));
    const round = (this.lineCap === 'round' || this.lineJoin === 'round') && lw >= 3;
    for (const sp of this.paths) {
      let p = sp.p; if (p.length < 4) continue;
      if (sp.closed) p = p.concat([p[0], p[1]]);
      if (this._dash.length) { this._dashed(p, lw, col, a, round); continue; }
      const pts = []; for (let i = 0; i < p.length; i += 2) pts.push({ x: p[i], y: p[i + 1] });
      g.strokePoints(pts, false, false);
      if (round) { g.fillStyle(col.c, Math.min(1, a)); for (let i = 0; i < p.length; i += 2) g.fillCircle(p[i], p[i + 1], lw / 2); }
      else if (lw >= 4) { g.fillStyle(col.c, Math.min(1, a)); for (let i = 2; i < p.length - 2; i += 2) g.fillCircle(p[i], p[i + 1], lw / 2); }
    }
  }
  _dashed(p, lw, col, a, round) {
    const g = this.g, sc = this._sc(), pat = this._dash.map((d) => Math.max(0.5, d * sc)); let pi = 0, rem = pat[0], on = true;
    let off = (this.lineDashOffset * sc) % pat.reduce((s, v) => s + v, 0); if (off < 0) off += pat.reduce((s, v) => s + v, 0);
    while (off > 0) { const k = Math.min(off, rem); rem -= k; off -= k; if (rem <= 0) { pi = (pi + 1) % pat.length; rem = pat[pi]; on = !on; } }
    for (let i = 0; i < p.length - 2; i += 2) {
      let x0 = p[i], y0 = p[i + 1]; const x1 = p[i + 2], y1 = p[i + 3]; let L = Math.hypot(x1 - x0, y1 - y0); const ux = (x1 - x0) / (L || 1), uy = (y1 - y0) / (L || 1);
      while (L > 0) {
        const k = Math.min(L, rem), nx = x0 + ux * k, ny = y0 + uy * k;
        if (on) { g.lineBetween(x0, y0, nx, ny); if (round) { g.fillStyle(col.c, Math.min(1, a)); g.fillCircle(x0, y0, lw / 2); g.fillCircle(nx, ny, lw / 2); } }
        x0 = nx; y0 = ny; L -= k; rem -= k;
        if (rem <= 0.0001) { pi = (pi + 1) % pat.length; rem = pat[pi]; on = !on; }
      }
    }
  }
  fillRect(x, y, w, h) { const sv = this.paths, sc = this.cur; this.paths = []; this.rect(x, y, w, h); this.fill(); this.paths = sv; this.cur = sc; }
  strokeRect(x, y, w, h) { const sv = this.paths, sc = this.cur; this.paths = []; this.rect(x, y, w, h); this.stroke(); this.paths = sv; this.cur = sc; }
  clearRect() { /* Phaser Graphics 는 매 프레임 clear 되므로 사용하지 않음 */ }
  clip() { /* 지원 안 함 (근사) */ }
  createLinearGradient() { return new Grad('linear'); }
  createRadialGradient() { return new Grad('radial'); }
  // ---------- text / image
  fillText(t, x, y) { if (this.textHook) this.textHook(String(t), this._tx(x, y), this._ty(x, y), this, 'fill'); }
  strokeText(t, x, y) { if (this.textHook) this.textHook(String(t), this._tx(x, y), this._ty(x, y), this, 'stroke'); }
  measureText(t) { const m = /(\d+)px/.exec(this.font); return { width: String(t).length * (m ? +m[1] : 10) * 0.62 }; }
  drawImage(img, ...args) { if (this.imageHook) this.imageHook(img, args, this); }
}

// 둥근 사각형 경로 (원본 rrect)
export function rrectPath(ctx, x, y, w, h, r) {
  ctx.beginPath(); ctx.moveTo(x + r, y); ctx.lineTo(x + w - r, y); ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r); ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h); ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r); ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y); ctx.closePath();
}
