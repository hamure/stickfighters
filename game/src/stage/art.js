// 스테이지 그림 (2D 캔버스용). 게임(Phaser 텍스처)과 편집기(Fabric 배경·블럭 그리기)가 함께 쓴다.
import { GROUND, H, W } from '../core/const.js';
import { lerp, seeded, shade } from '../core/util.js';

// ---------------------------------------------------------------- 바탕 테마
export const BASES = [
  { key: 'paper', name: '종이', halo: false },
  { key: 'brick', name: '브릭 들판', halo: true },
  { key: 'sky', name: '초원 하늘', halo: true },
  { key: 'sunset', name: '노을', halo: true },
  { key: 'night', name: '밤', halo: true },
  { key: 'plain', name: '단색', halo: false }
];
export function baseInfo(key) { return BASES.find((b) => b.key === key) || BASES[0]; }

export function drawBase(g, key, color) {
  if (key === 'brick') drawBrickBase(g);
  else if (key === 'sky') drawSkyBase(g);
  else if (key === 'sunset') drawSunsetBase(g);
  else if (key === 'night') drawNightBase(g);
  else if (key === 'plain') { g.fillStyle = color || '#f4f1ea'; g.fillRect(0, 0, W, H); g.strokeStyle = 'rgba(0,0,0,0.75)'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, GROUND); g.lineTo(W, GROUND); g.stroke(); }
  else drawPaperBase(g);
}

export function drawPaperBase(g) {
  g.fillStyle = '#fdfdfb'; g.fillRect(0, 0, W, H);
  g.strokeStyle = '#222'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, GROUND); g.lineTo(W, GROUND); g.stroke();
}

export function drawBrickBase(g) {
  const sky = g.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, '#6E95C2'); sky.addColorStop(0.55, '#B9C9D6'); sky.addColorStop(1, '#F1C98F');
  g.fillStyle = sky; g.fillRect(0, 0, W, H);
  g.globalAlpha = 0.8; g.fillStyle = '#FFE7B0'; g.beginPath(); g.arc(300, 470, 84, 0, Math.PI * 2); g.fill(); g.globalAlpha = 1;
  g.save(); g.setTransform(1.2, 0, 0, 1, 0, 40);
  g.fillStyle = '#7E8F6A'; g.fill(new Path2D('M0 560 Q200 470 420 520 T860 500 T1250 490 T1600 520 L1600 660 L0 660Z'));
  g.fillStyle = '#5F7052'; g.fill(new Path2D('M0 600 Q260 540 520 585 T1050 570 T1600 580 L1600 680 L0 680Z'));
  g.restore();
  const y0 = 690, y1 = 1110, rows = 8, cols = 14, cx = 960, wTop = 1840, wBot = 2560, R = seeded(42);
  const COLS = [['#8E9B52', '#9ba766', '#636c39', '#6a743d'], ['#D8C38E', '#e8d8aa', '#9e8a5c', '#a2926a'],
    ['#6C6F75', '#82858c', '#45474c', '#505257'], ['#8B7650', '#9c8a6b', '#64563c', '#6a5a3a']];
  const yAt = (k) => { const t = k / rows; return y0 + (y1 - y0) * (0.65 * t + 0.35 * t * t); };
  const xAt = (u, y) => cx + (u - 0.5) * lerp(wTop, wBot, (y - y0) / (y1 - y0));
  g.fillStyle = 'rgba(60,50,30,0.25)'; g.beginPath(); g.moveTo(xAt(0, y0) - 6, y0 + 6); g.lineTo(xAt(1, y0) + 6, y0 + 6); g.lineTo(xAt(1, y1) + 6, y1); g.lineTo(xAt(0, y1) - 6, y1); g.closePath(); g.fill();
  for (let r = 0; r < rows; r++) {
    const ya = yAt(r), yb = yAt(r + 1);
    for (let q = 0; q < cols; q++) {
      const pk = R(), C = COLS[pk < 0.45 ? 1 : pk < 0.75 ? 0 : pk < 0.88 ? 2 : 3], u0 = q / cols, u1 = (q + 1) / cols;
      g.fillStyle = C[0]; g.strokeStyle = C[3]; g.lineWidth = 1.2;
      g.beginPath(); g.moveTo(xAt(u0, ya), ya); g.lineTo(xAt(u1, ya), ya); g.lineTo(xAt(u1, yb), yb); g.lineTo(xAt(u0, yb), yb); g.closePath(); g.fill(); g.stroke();
      const hh = yb - ya;
      for (let sr = 0; sr < 2; sr++) for (let sc = 0; sc < 4; sc++) {
        const fy = ya + hh * (0.3 + sr * 0.42), xl = xAt(u0, fy), xr = xAt(u1, fy), fx = lerp(xl, xr, (sc + 0.5) / 4);
        const rx = (xr - xl) / 4 * 0.33, ry = Math.max(3, hh * 0.11);
        g.fillStyle = C[2]; g.beginPath(); g.ellipse(fx, fy + ry * 0.9, rx, ry, 0, 0, Math.PI * 2); g.fill();
        g.fillStyle = C[1]; g.strokeStyle = C[3]; g.lineWidth = 0.8; g.beginPath(); g.ellipse(fx, fy, rx, ry, 0, 0, Math.PI * 2); g.fill(); g.stroke();
      }
    }
  }
}

function hills(g, color, base, amp1, f1, amp2, f2, ph) {
  g.fillStyle = color; g.beginPath(); g.moveTo(0, GROUND);
  for (let x = 0; x <= W; x += 40) g.lineTo(x, GROUND - base - Math.sin(x / f1 + ph) * amp1 - Math.sin(x / f2) * amp2);
  g.lineTo(W, GROUND); g.closePath(); g.fill();
}
function grassGround(g, top, bottom, line) {
  const gr = g.createLinearGradient(0, GROUND, 0, H);
  gr.addColorStop(0, top); gr.addColorStop(1, bottom);
  g.fillStyle = gr; g.fillRect(0, GROUND, W, H - GROUND);
  g.strokeStyle = line; g.lineWidth = 4; g.beginPath(); g.moveTo(0, GROUND); g.lineTo(W, GROUND); g.stroke();
  const r = seeded(9);
  g.strokeStyle = 'rgba(20,50,15,0.45)'; g.lineWidth = 3;
  for (let i = 0; i < 140; i++) { const gx = r() * W, gy = GROUND + 14 + r() * (H - GROUND - 20); g.beginPath(); g.moveTo(gx, gy); g.lineTo(gx - 4, gy - 12); g.moveTo(gx + 5, gy); g.lineTo(gx + 8, gy - 10); g.stroke(); }
}
export function drawSkyBase(g) {
  const sky = g.createLinearGradient(0, 0, 0, GROUND);
  sky.addColorStop(0, '#79b8f0'); sky.addColorStop(1, '#e4f3ff');
  g.fillStyle = sky; g.fillRect(0, 0, W, GROUND);
  g.fillStyle = 'rgba(255,240,180,0.9)'; g.beginPath(); g.arc(1620, 230, 70, 0, Math.PI * 2); g.fill();
  g.fillStyle = 'rgba(255,240,180,0.3)'; g.beginPath(); g.arc(1620, 230, 110, 0, Math.PI * 2); g.fill();
  hills(g, '#a8d48a', 150, 60, 260, 18, 97, 0);
  hills(g, '#86c06a', 70, 34, 180, 0, 1, 2);
  grassGround(g, '#5ea844', '#3f7a2c', '#2f5a1e');
}
export function drawSunsetBase(g) {
  const sky = g.createLinearGradient(0, 0, 0, GROUND);
  sky.addColorStop(0, '#3a2a6a'); sky.addColorStop(0.45, '#d8587a'); sky.addColorStop(0.8, '#ffb35a'); sky.addColorStop(1, '#ffe0a0');
  g.fillStyle = sky; g.fillRect(0, 0, W, GROUND);
  g.fillStyle = 'rgba(255,230,150,0.95)'; g.beginPath(); g.arc(1300, 700, 120, 0, Math.PI * 2); g.fill();
  g.fillStyle = 'rgba(255,200,120,0.25)'; g.beginPath(); g.arc(1300, 700, 190, 0, Math.PI * 2); g.fill();
  hills(g, '#6a3a5a', 170, 70, 300, 20, 110, 1);
  hills(g, '#4a2a48', 80, 40, 200, 0, 1, 3);
  const gr = g.createLinearGradient(0, GROUND, 0, H);
  gr.addColorStop(0, '#3a2238'); gr.addColorStop(1, '#22142a');
  g.fillStyle = gr; g.fillRect(0, GROUND, W, H - GROUND);
  g.strokeStyle = '#1a0e1e'; g.lineWidth = 4; g.beginPath(); g.moveTo(0, GROUND); g.lineTo(W, GROUND); g.stroke();
}
export function drawNightBase(g) {
  const sky = g.createLinearGradient(0, 0, 0, GROUND);
  sky.addColorStop(0, '#0a0f2a'); sky.addColorStop(1, '#2a3a6a');
  g.fillStyle = sky; g.fillRect(0, 0, W, GROUND);
  const r = seeded(77);
  for (let i = 0; i < 160; i++) { g.fillStyle = 'rgba(255,255,255,' + (0.3 + r() * 0.7) + ')'; const s = r() < 0.9 ? 1.5 : 3; g.fillRect(r() * W, r() * (GROUND - 250), s, s); }
  g.fillStyle = '#fff6d8'; g.beginPath(); g.arc(380, 220, 70, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#0f1734'; g.beginPath(); g.arc(410, 200, 62, 0, Math.PI * 2); g.fill();
  hills(g, '#1a2448', 160, 60, 280, 18, 100, 0.5);
  hills(g, '#121a36', 70, 30, 190, 0, 1, 2.5);
  const gr = g.createLinearGradient(0, GROUND, 0, H);
  gr.addColorStop(0, '#1e2a4a'); gr.addColorStop(1, '#0e1428');
  g.fillStyle = gr; g.fillRect(0, GROUND, W, H - GROUND);
  g.strokeStyle = '#6a7ab8'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, GROUND); g.lineTo(W, GROUND); g.stroke();
}

// ---------------------------------------------------------------- 블럭 / 발판 그림
export const BLOCK_STYLES = [
  { key: 'lego', name: '브릭' }, { key: 'doodle', name: '낙서' }, { key: 'stone', name: '돌' },
  { key: 'wood', name: '나무' }, { key: 'metal', name: '쇠' }, { key: 'ice', name: '얼음' }
];
// (x, y) 왼쪽 위, 크기 w×h. 위로 살짝 튀어나오는 장식(브릭 돌기)은 y 위쪽 14px 까지 그린다.
export function drawBlockArt(g, x, y, w, h, color, style) {
  const C = color || '#c8463a';
  g.save();
  if (style === 'doodle') {
    g.fillStyle = shade(C, 0.55); g.fillRect(x, y, w, h);
    g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
    g.strokeStyle = shade(C, -0.1); g.globalAlpha = 0.45; g.lineWidth = 3;
    for (let d = -h; d < w; d += 22) { g.beginPath(); g.moveTo(x + d, y + h); g.lineTo(x + d + h, y); g.stroke(); }
    g.restore();
    g.strokeStyle = '#222'; g.lineWidth = 4; g.lineJoin = 'round'; g.strokeRect(x, y, w, h);
  } else if (style === 'stone') {
    g.fillStyle = shade(C, -0.05); g.fillRect(x, y, w, h);
    const r = seeded(Math.round(x * 7 + y * 13 + w));
    const rowH = Math.max(28, Math.min(54, h / Math.max(1, Math.round(h / 44))));
    g.strokeStyle = shade(C, -0.45); g.lineWidth = 3;
    for (let yy = y, row = 0; yy < y + h - 2; yy += rowH, row++) {
      let xx = x + (row % 2 ? -20 : 0);
      while (xx < x + w) {
        const bw = 50 + r() * 50, x0 = Math.max(x, xx), x1 = Math.min(x + w, xx + bw), y1 = Math.min(y + h, yy + rowH);
        g.fillStyle = shade(C, (r() - 0.5) * 0.25); g.fillRect(x0, yy, x1 - x0, y1 - yy); g.strokeRect(x0, yy, x1 - x0, y1 - yy);
        xx += bw;
      }
    }
    g.fillStyle = 'rgba(255,255,255,0.18)'; g.fillRect(x, y, w, 6);
    g.strokeStyle = shade(C, -0.6); g.lineWidth = 4; g.strokeRect(x, y, w, h);
  } else if (style === 'wood') {
    g.fillStyle = C; g.fillRect(x, y, w, h);
    const pw = 34; g.strokeStyle = shade(C, -0.4); g.lineWidth = 2;
    for (let xx = x + pw; xx < x + w - 2; xx += pw) { g.beginPath(); g.moveTo(xx, y); g.lineTo(xx, y + h); g.stroke(); }
    g.strokeStyle = shade(C, -0.2); g.lineWidth = 1.5;
    const r = seeded(Math.round(x + y));
    for (let i = 0; i < w * h / 2500; i++) { const gx = x + r() * w, gy = y + r() * h; g.beginPath(); g.ellipse(gx, gy, 6 + r() * 6, 2.5, 0, 0, Math.PI * 2); g.stroke(); }
    g.strokeStyle = shade(C, -0.55); g.lineWidth = 6; g.strokeRect(x + 3, y + 3, w - 6, h - 6);
    if (h > 60 && w > 60) { g.lineWidth = 5; g.beginPath(); g.moveTo(x + 6, y + 6); g.lineTo(x + w - 6, y + h - 6); g.moveTo(x + w - 6, y + 6); g.lineTo(x + 6, y + h - 6); g.stroke(); }
  } else if (style === 'metal') {
    const gr = g.createLinearGradient(x, y, x, y + h); gr.addColorStop(0, shade(C, 0.35)); gr.addColorStop(1, shade(C, -0.35));
    g.fillStyle = gr; g.fillRect(x, y, w, h);
    g.strokeStyle = shade(C, -0.6); g.lineWidth = 4; g.strokeRect(x, y, w, h);
    g.fillStyle = shade(C, -0.5);
    for (const [px, py] of [[x + 12, y + 12], [x + w - 12, y + 12], [x + 12, y + h - 12], [x + w - 12, y + h - 12]]) { g.beginPath(); g.arc(px, py, 5, 0, Math.PI * 2); g.fill(); }
    g.fillStyle = 'rgba(255,255,255,0.25)'; g.fillRect(x + 8, y + 6, w - 16, 5);
  } else if (style === 'ice') {
    const gr = g.createLinearGradient(x, y, x + w, y + h); gr.addColorStop(0, 'rgba(220,245,255,0.95)'); gr.addColorStop(1, 'rgba(120,190,240,0.9)');
    g.fillStyle = gr; g.fillRect(x, y, w, h);
    g.strokeStyle = 'rgba(255,255,255,0.8)'; g.lineWidth = 3;
    g.beginPath(); g.moveTo(x + w * 0.15, y + 10); g.lineTo(x + w * 0.35, y + h * 0.45); g.moveTo(x + w * 0.6, y + 12); g.lineTo(x + w * 0.5, y + h * 0.3); g.stroke();
    g.strokeStyle = '#3a7ab8'; g.lineWidth = 4; g.strokeRect(x, y, w, h);
  } else { // lego
    const depth = 14;
    g.fillStyle = C; g.fillRect(x, y, w, h);
    g.strokeStyle = shade(C, -0.35); g.lineWidth = 3; g.strokeRect(x, y, w, h);
    const rowsN = Math.max(1, Math.round(h / 64)), rh = h / rowsN; g.lineWidth = 2;
    for (let r = 0; r < rowsN; r++) {
      const yy = y + r * rh; if (r > 0) { g.beginPath(); g.moveTo(x, yy); g.lineTo(x + w, yy); g.stroke(); }
      const bw = r % 2 ? w / 2 : w / 3; for (let bx = x + (r % 2 ? bw / 2 : bw); bx < x + w - 2; bx += bw) { g.beginPath(); g.moveTo(bx, yy); g.lineTo(bx, yy + rh); g.stroke(); }
    }
    g.fillStyle = 'rgba(255,255,255,0.15)'; g.fillRect(x + 6, y + 6, 10, Math.max(0, h - 12));
    const ns = Math.max(1, Math.round(w / 46));
    for (let i = 0; i < ns; i++) {
      const sx = x + (i + 0.5) * (w / ns);
      g.fillStyle = shade(C, -0.35); g.beginPath(); g.ellipse(sx, y - depth * 0.35 + 4, 12, 5, 0, 0, Math.PI * 2); g.fill();
      g.fillRect(sx - 12, y - depth * 0.6, 24, depth * 0.6 + 2);
      g.fillStyle = shade(C, 0.25); g.beginPath(); g.ellipse(sx, y - depth * 0.6, 12, 5, 0, 0, Math.PI * 2); g.fill();
    }
  }
  g.restore();
}
export function drawFloorArt(g, x, y, w, h, color, style) {
  const C = color || '#3a6ec8';
  if (style === 'doodle') {
    drawBlockArt(g, x, y, w, h, C, 'doodle');
    g.strokeStyle = '#222'; g.lineWidth = 3;
    [x + 30, x + w - 30].forEach((sx) => { g.beginPath(); g.moveTo(sx, y + h); g.lineTo(sx + (sx < x + w / 2 ? -12 : 12), y + h + 22); g.stroke(); });
    return;
  }
  if (style === 'cloud') {
    const n = Math.max(2, Math.round(w / 70)), step = w / n;
    g.save();
    g.fillStyle = 'rgba(255,255,255,0.97)'; g.strokeStyle = 'rgba(110,130,165,0.75)'; g.lineWidth = 3;
    const path = () => {
      g.beginPath();
      g.moveTo(x + h / 2, y + h);
      g.arc(x + h / 2, y + h / 2, h / 2, Math.PI / 2, Math.PI * 1.5);
      for (let i = 0; i < n; i++) { const cx = x + step * (i + 0.5), r = step * 0.55; g.arc(cx, y + h * 0.35, r, Math.PI * 1.05, Math.PI * 1.95); }
      g.arc(x + w - h / 2, y + h / 2, h / 2, -Math.PI / 2, Math.PI / 2);
      g.closePath();
    };
    path(); g.fill(); g.stroke();
    g.fillStyle = 'rgba(170,190,220,0.35)'; g.fillRect(x + h / 2, y + h * 0.65, w - h, h * 0.25);
    g.restore(); return;
  }
  drawBlockArt(g, x, y, w, h, C, style || 'lego');
}
