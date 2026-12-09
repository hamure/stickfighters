// 탈것 그리기: 낙서 느낌 (빨간 몸체 · 청록 바퀴 · 굵은 검은 선 · 속도선)
import { game } from '../game/state.js';
import { ctx, outlinedText } from '../gfx/ctx.js';
import { VEH, BK } from '../data/vehicles.js';
import { drawShapes } from '../chars/shapes.js';

const RED = '#e8321e', RED_D = '#a8180c', TEAL = '#6ad0c8', TEAL_D = '#3a9a94', INK = '#161616';

function wheel(x, y, r, rot, rim) {
  ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = rim || TEAL; ctx.beginPath(); ctx.arc(x, y, r * 0.62, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = INK; ctx.lineWidth = Math.max(2, r * 0.1);
  for (let i = 0; i < 3; i++) { const a = rot + i * 2.09; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * r * 0.6, y + Math.sin(a) * r * 0.6); ctx.stroke(); }
  ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(x, y, r * 0.16, 0, Math.PI * 2); ctx.fill();
}
// 빠른 자동차의 불길: 몸 위로 일렁이며 뒤로 쏠리는 혀 모양 불꽃
function carFlames(al, layer) {
  const f = game.frame || 0;
  const spots = layer === 'back' ? [[-150, -250], [-90, -268], [-30, -270], [30, -262], [90, -170], [150, -126]] : [[-125, -20], [135, -20], [120, -150], [-180, -130]];
  spots.forEach(([x, y], i) => {
    const h = (layer === 'back' ? 80 : 46) * (0.75 + 0.35 * Math.sin(f * 0.6 + i * 1.7)), w = layer === 'back' ? 26 : 18, lean = -h * 0.55;
    [[1, '#ff6a1e', 0.9], [0.62, '#ffd23c', 1]].forEach(([q, c, a]) => {
      ctx.globalAlpha = al * a; ctx.fillStyle = c; ctx.strokeStyle = INK; ctx.lineWidth = q === 1 ? 3 : 0;
      ctx.beginPath(); ctx.moveTo(x - w * q, y); ctx.quadraticCurveTo(x - w * q * 0.6 + lean * 0.3, y - h * q * 0.6, x + lean * q, y - h * q);
      ctx.quadraticCurveTo(x + w * q * 0.5 + lean * 0.2, y - h * q * 0.45, x + w * q, y); ctx.closePath(); ctx.fill(); if (q === 1) ctx.stroke();
    });
  });
  ctx.globalAlpha = al;
}
function path2(pts, w, c) { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]); ctx.stroke(); }
function speedLines(len, h, v, alpha) {
  const n = Math.min(4, Math.floor(Math.abs(v) / 4));
  ctx.strokeStyle = TEAL; ctx.lineCap = 'round'; ctx.globalAlpha = alpha * 0.85;
  for (let i = 0; i < n; i++) {
    const y = -h * (0.25 + i * 0.22), x0 = -len - 20 - i * 6, l = 40 + Math.abs(v) * 3 + ((game.frame + i * 7) % 10);
    ctx.lineWidth = 6 - i; ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x0 - l, y); ctx.stroke();
  }
  ctx.globalAlpha = alpha;
}
// 편집한 탈것: 원래 색 → 고른 색 (기본 종류마다 어떤 색이 어느 부분인지)
const ROLE = {
  car: { '#e8321e': 'body', '#f2f2f2': 'wheel', '#6ad0c8': 'window', '#ffffff': 'pattern', '#ff6a1e': 'flame', '#ffd23c': 'flame2' },
  bike: { '#e8321e': 'body', '#a8180c': 'pattern', '#6ad0c8': 'wheel' },
  skate: { '#e8321e': 'body', '#6ad0c8': 'wheel', 'rgba(255,255,255,0.4)': 'pattern@0.4' },
  moto: { '#2a5ad8': 'body', '#1a3a9a': 'body2', '#d8b040': 'wheel', '#ffd23c': 'pattern' },
  gunship: { '#6f7d5c': 'body', '#4a553c': 'body2', '#6ad0c8': 'window', '#e8321e': 'pattern' },
  scout: { '#c9b27c': 'body', '#8a7448': 'body2', '#6ad0c8': 'window', '#e8321e': 'pattern' },
  plane: { '#4a6a9a': 'body', '#2e4670': 'body2', '#9ab4d8': 'pattern', '#6ad0c8': 'window', '#888': 'wheel' }
};
export function shade(hex, m) {
  const n = parseInt(hex.slice(1), 16), f = (c) => Math.max(0, Math.min(255, Math.round(m > 1 ? c + (255 - c) * (m - 1) : c * m)));
  return '#' + [f(n >> 16 & 255), f(n >> 8 & 255), f(n & 255)].map((c) => c.toString(16).padStart(2, '0')).join('');
}
const RCACHE = new Map();
function remapFor(base, S) {
  const c = S.colors || {}, fx = S.fx || {}, key = base + JSON.stringify(c) + (fx.flame || '');
  if (RCACHE.has(key)) return RCACHE.get(key);
  const val = { body: c.body, body2: c.body && shade(c.body, 0.65), wheel: c.wheel, window: c.window, pattern: c.pattern, flame: fx.flame, flame2: fx.flame && shade(fx.flame, 1.5) };
  const m = {}, R = ROLE[base] || {};
  for (const lit in R) {
    const [role, al] = R[lit].split('@'), v = val[role]; if (!v) continue;
    if (al) { const n = parseInt(v.slice(1), 16); m[lit] = 'rgba(' + (n >> 16 & 255) + ',' + (n >> 8 & 255) + ',' + (n & 255) + ',' + al + ')'; } else m[lit] = v;
  }
  if (RCACHE.size > 60) RCACHE.clear();
  RCACHE.set(key, m); return m;
}
// x, y = 바닥 위치 · dir = 앞 방향 · k = 크기 · kind 는 편집한 탈것 이름이어도 됨
export function drawVehicleAt(kind, x, y, dir, k, o) {
  const S = VEH[kind], base = S ? BK(kind) : 'car';
  if (!S || !S.cv) { drawBase(base, x, y, dir, k, o); return; }
  const kk = k * (S.size || 1), prev = ctx.remap;
  ctx.remap = remapFor(base, S);
  try { drawBase(base, x, y, dir, kk, o); } finally { ctx.remap = prev || null; }
  if (S.art) { ctx.save(); ctx.globalAlpha = o && o.alpha != null ? o.alpha : 1; ctx.translate(x, y); ctx.scale(dir * kk, kk); drawShapes(S.art); ctx.restore(); ctx.globalAlpha = 1; }
}
function drawBase(kind, x, y, dir, k, o) {
  o = o || {};
  const rot = (o.crank || 0) * 1.6, al = o.alpha == null ? 1 : o.alpha;
  ctx.save(); ctx.globalAlpha = al; ctx.translate(x, y); ctx.scale(dir * k, k);
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  if (o.v) speedLines(kind === 'car' ? 200 : kind === 'skate' ? 70 : 140, kind === 'car' ? 180 : 140, o.v * dir, al);
  if (kind === 'car') {
    if (o.drift > 0) { const c = Math.cos(o.drift / 26 * Math.PI * 2); ctx.scale(Math.abs(c) < 0.15 ? (c < 0 ? -0.15 : 0.15) : c, 1); }
    const hot = Math.abs(o.v || 0) >= 11 || o.boost > 0;   // 빠르면 불이 붙는다
    if (hot) carFlames(al, 'back');
    // 휠 하우스
    ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(-125, -42, 50, Math.PI, 0); ctx.arc(135, -42, 50, Math.PI, 0); ctx.fill();
    // 몸체 (랠리 해치백): 아랫부분만 채우고, 창은 비워서 안의 운전자가 보이게
    ctx.fillStyle = RED; ctx.strokeStyle = INK; ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(-188, -34); ctx.lineTo(-198, -96); ctx.lineTo(-184, -142); ctx.lineTo(112, -142);
    ctx.quadraticCurveTo(170, -128, 192, -104); ctx.lineTo(204, -66); ctx.lineTo(196, -34); ctx.closePath(); ctx.fill(); ctx.stroke();
    // 지붕·기둥 (굵은 빨간 테)
    const roof = [[-184, -142], [-150, -258], [-50, -270], [24, -268], [112, -142]];
    path2(roof, 22, INK); path2(roof, 14, RED);
    path2([[-34, -142], [-44, -264]], 16, INK); path2([[-34, -142], [-44, -264]], 9, RED);
    // 유리 (아주 옅게)
    ctx.globalAlpha = al * 0.18; ctx.fillStyle = TEAL;
    ctx.beginPath(); ctx.moveTo(-172, -146); ctx.lineTo(-144, -250); ctx.lineTo(18, -260); ctx.lineTo(100, -146); ctx.closePath(); ctx.fill();
    ctx.globalAlpha = al;
    // 옆줄 무늬 3개
    ctx.strokeStyle = '#ffffff'; ctx.lineCap = 'round';
    [[-66, 6], [-54, 4], [-44, 3]].forEach(([y, w], i) => { ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(-70 + i * 14, y); ctx.lineTo(150 - i * 22, y); ctx.stroke(); });
    // 뒤 날개 (스포일러)
    ctx.fillStyle = INK; ctx.strokeStyle = INK; ctx.lineWidth = 8;
    ctx.beginPath(); ctx.moveTo(-176, -150); ctx.lineTo(-188, -222); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-256, -216); ctx.lineTo(-156, -232); ctx.lineTo(-162, -212); ctx.lineTo(-250, -198); ctx.closePath(); ctx.fill();
    // 라이트 · 범퍼
    ctx.fillStyle = '#ffe9a0'; ctx.lineWidth = 4; ctx.beginPath(); ctx.ellipse(186, -100, 9, 7, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#ff5a3a'; ctx.beginPath(); ctx.rect(-200, -112, 10, 18); ctx.fill(); ctx.stroke();
    wheel(-125, -42, 40, rot, '#f2f2f2'); wheel(135, -42, 40, rot, '#f2f2f2');
    if (hot) carFlames(al, 'front');
  } else if (kind === 'bike') {
    if (o.tilt > 0) { ctx.translate(-70, -46); ctx.rotate(-0.45 * Math.min(1, o.tilt / 8)); ctx.translate(70, 46); }
    wheel(-72, -46, 46, rot); wheel(72, -46, 46, rot);
    ctx.strokeStyle = RED; ctx.lineWidth = 9;
    ctx.beginPath(); ctx.moveTo(-72, -46); ctx.lineTo(-14, -64); ctx.lineTo(54, -118); ctx.lineTo(-24, -118); ctx.lineTo(-14, -64); ctx.moveTo(-72, -46); ctx.lineTo(-24, -118); ctx.moveTo(72, -46); ctx.lineTo(48, -132); ctx.stroke();
    ctx.strokeStyle = INK; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(-72, -46); ctx.lineTo(-14, -64); ctx.lineTo(54, -118); ctx.lineTo(-24, -118); ctx.lineTo(-14, -64); ctx.moveTo(72, -46); ctx.lineTo(48, -132); ctx.stroke();
    ctx.strokeStyle = INK; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(36, -140); ctx.lineTo(62, -136); ctx.stroke();       // 핸들
    ctx.fillStyle = RED_D; ctx.beginPath(); ctx.ellipse(-28, -126, 22, 7, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();           // 안장
    const a = o.crank || 0; ctx.strokeStyle = INK; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(-14 + Math.cos(a) * 18, -64 + Math.sin(a) * 18); ctx.lineTo(-14 - Math.cos(a) * 18, -64 - Math.sin(a) * 18); ctx.stroke();
    ctx.fillStyle = RED; ctx.beginPath(); ctx.arc(-14, -64, 9, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  } else if (kind === 'skate') {
    if (o.flip > 0) { ctx.translate(0, -60); ctx.rotate((1 - o.flip / 22) * Math.PI * 2); ctx.translate(0, 60); }
    wheel(-48, -9, 10, rot, TEAL); wheel(48, -9, 10, rot, TEAL);
    ctx.fillStyle = RED; ctx.strokeStyle = INK; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(-82, -30); ctx.quadraticCurveTo(-78, -20, -62, -18); ctx.lineTo(62, -18); ctx.quadraticCurveTo(80, -20, 86, -32); ctx.lineTo(70, -28); ctx.lineTo(-66, -28); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.4)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-40, -24); ctx.lineTo(40, -24); ctx.stroke();
  } else if (kind === 'moto') {
    // 엔듀로 오토바이 (단순화): 높은 앞 포크 · 긴 안장 · 파란 몸체 · 노란 옆판 · 금색 휠
    if (o.tilt > 0) { ctx.translate(-92, -50); ctx.rotate(-0.4 * Math.min(1, o.tilt / 8)); ctx.translate(92, 50); }
    wheel(-92, -50, 50, rot, '#d8b040'); wheel(102, -50, 50, rot, '#d8b040');
    ctx.strokeStyle = INK; ctx.lineWidth = 9;
    ctx.beginPath(); ctx.moveTo(-92, -50); ctx.lineTo(-10, -84); ctx.stroke();                 // 뒤 스윙암
    ctx.strokeStyle = '#b8bcc4'; ctx.lineWidth = 10; ctx.beginPath(); ctx.moveTo(102, -50); ctx.lineTo(62, -188); ctx.stroke();   // 앞 포크
    ctx.strokeStyle = '#e8a050'; ctx.lineWidth = 15; ctx.beginPath(); ctx.moveTo(90, -94); ctx.lineTo(74, -148); ctx.stroke();    // 포크 주름 커버
    ctx.strokeStyle = '#a8aeb8'; ctx.lineWidth = 9; ctx.beginPath(); ctx.moveTo(-30, -96); ctx.lineTo(-120, -112); ctx.stroke(); // 배기관
    ctx.fillStyle = '#2a5ad8'; ctx.strokeStyle = INK; ctx.lineWidth = 6;
    ctx.beginPath();                                                                             // 몸체 + 연료탱크
    ctx.moveTo(-140, -148); ctx.lineTo(-20, -142); ctx.quadraticCurveTo(10, -186, 58, -170); ctx.lineTo(64, -130); ctx.quadraticCurveTo(30, -96, -24, -96); ctx.lineTo(-120, -116); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#1a3a9a'; ctx.beginPath(); ctx.moveTo(-142, -150); ctx.lineTo(-18, -144); ctx.lineTo(-22, -134); ctx.lineTo(-138, -140); ctx.closePath(); ctx.fill();   // 안장
    ctx.fillStyle = '#ffd23c'; ctx.beginPath(); ctx.moveTo(-96, -122); ctx.lineTo(-40, -110); ctx.lineTo(-56, -84); ctx.lineTo(-92, -96); ctx.closePath(); ctx.fill(); ctx.stroke();      // 노란 옆판
    ctx.fillStyle = '#2a5ad8'; ctx.beginPath(); ctx.moveTo(60, -206); ctx.lineTo(84, -214); ctx.lineTo(92, -160); ctx.lineTo(70, -156); ctx.closePath(); ctx.fill(); ctx.stroke();       // 앞 번호판·바람막이
    ctx.beginPath(); ctx.moveTo(70, -150); ctx.quadraticCurveTo(120, -150, 150, -124); ctx.lineTo(140, -118); ctx.quadraticCurveTo(116, -138, 78, -140); ctx.closePath(); ctx.fill(); ctx.stroke(); // 높은 앞 흙받이
    ctx.strokeStyle = INK; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(40, -206); ctx.lineTo(70, -200); ctx.stroke();   // 핸들
    if (o.v && Math.abs(o.v) > 3) { ctx.fillStyle = '#9aa0a8'; ctx.globalAlpha = al * 0.5; ctx.beginPath(); ctx.arc(-138 - (game.frame % 10), -114, 12, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = al; }
  } else if (kind === 'gunship' || kind === 'scout') {
    drawHeli(kind, o, al);
  } else if (kind === 'plane') {
    drawPlane(o, al);
  }
  ctx.restore(); ctx.globalAlpha = 1;
}
// 폭격기 (프로펠러 비행기): 조종석이 x=0, 바퀴 바닥이 y=0
function drawPlane(o, al) {
  if (o.pitch) { ctx.translate(0, -120); ctx.rotate(o.pitch); ctx.translate(0, 120); }
  const B = '#4a6a9a', BD = '#2e4670', BL = '#9ab4d8';
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  // 바퀴
  path2([[70, -70], [80, -24]], 7, INK); wheel(80, -20, 20, 0, '#888'); wheel(-300, -14, 12, 0, '#888'); path2([[-300, -14], [-290, -60]], 5, INK);
  // 꼬리 날개
  ctx.fillStyle = B; ctx.strokeStyle = INK; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(-250, -150); ctx.lineTo(-340, -250); ctx.quadraticCurveTo(-370, -250, -366, -200); ctx.lineTo(-346, -110); ctx.closePath(); ctx.fill(); ctx.stroke();
  // 동체 (조종석 유리는 비움)
  ctx.beginPath();
  ctx.moveTo(220, -84); ctx.quadraticCurveTo(250, -120, 222, -168); ctx.lineTo(120, -178); ctx.lineTo(80, -178);
  ctx.lineTo(-70, -178); ctx.lineTo(-250, -150); ctx.lineTo(-350, -120); ctx.lineTo(-344, -96); ctx.lineTo(-200, -70); ctx.lineTo(60, -56); ctx.closePath(); ctx.fill(); ctx.stroke();
  // 조종석 덮개
  const cano = [[-70, -178], [-50, -268], [50, -272], [100, -178]];
  ctx.globalAlpha = al * 0.22; ctx.fillStyle = TEAL; ctx.beginPath(); ctx.moveTo(cano[0][0], cano[0][1]); cano.forEach((q) => ctx.lineTo(q[0], q[1])); ctx.closePath(); ctx.fill(); ctx.globalAlpha = al;
  path2(cano, 15, INK); path2(cano, 8, BD); path2([[18, -178], [14, -270]], 10, INK); path2([[18, -178], [14, -270]], 5, BD);
  // 날개 (옆에서 본 얇은 판) + 폭탄
  ctx.fillStyle = BL; ctx.strokeStyle = INK; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(-90, -96); ctx.quadraticCurveTo(40, -112, 150, -96); ctx.lineTo(150, -80); ctx.quadraticCurveTo(40, -70, -90, -84); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = INK; ctx.beginPath(); ctx.ellipse(10, -64, 30, 11, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e8321e'; ctx.fillRect(-26, -72, 8, 16);
  // 엔진 덮개 줄무늬 · 배기
  path2([[150, -170], [160, -76]], 4, BD); path2([[180, -100], [196, -98]], 6, INK);
  // 프로펠러
  const f = game.frame || 0, c = Math.abs(Math.cos(f * 0.9));
  ctx.globalAlpha = al * 0.18; ctx.fillStyle = '#333'; ctx.beginPath(); ctx.ellipse(250, -124, 12, 110, 0, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = al;
  path2([[250, -124 - 110 * (0.2 + 0.8 * c)], [250, -124 + 110 * (0.2 + 0.8 * c)]], 9, INK);
  ctx.fillStyle = '#d8dce4'; ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(236, -140); ctx.quadraticCurveTo(272, -124, 236, -108); ctx.closePath(); ctx.fill(); ctx.stroke();
}
// 헬기: 운전자 자리가 x=0, 스키드 바닥이 y=0
function rotor(cx, cy, half, al) {
  const f = game.frame || 0, c = Math.abs(Math.cos(f * 0.9));
  ctx.globalAlpha = al * 0.16; ctx.fillStyle = '#333'; ctx.beginPath(); ctx.ellipse(cx, cy, half, 10, 0, 0, Math.PI * 2); ctx.fill();
  ctx.globalAlpha = al; ctx.strokeStyle = INK; ctx.lineWidth = 7; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(cx - half * (0.25 + 0.75 * c), cy); ctx.lineTo(cx + half * (0.25 + 0.75 * c), cy); ctx.stroke();
  ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(cx, cy, 9, 0, Math.PI * 2); ctx.fill();
}
function tailRotor(cx, cy, r, al) {
  const a = (game.frame || 0) * 0.8;
  ctx.globalAlpha = al * 0.2; ctx.fillStyle = '#333'; ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
  ctx.globalAlpha = al; ctx.strokeStyle = INK; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); ctx.lineTo(cx - Math.cos(a) * r, cy - Math.sin(a) * r); ctx.stroke();
}
function drawHeli(kind, o, al) {
  if (o.pitch) ctx.rotate(o.pitch);
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  if (kind === 'gunship') {
    const B = '#6f7d5c', BD = '#4a553c';
    // 스키드
    path2([[-110, -4], [130, -4], [150, -16]], 7, INK); path2([[-70, -4], [-60, -62]], 6, INK); path2([[80, -4], [70, -62]], 6, INK);
    // 꼬리
    ctx.fillStyle = B; ctx.strokeStyle = INK; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(-170, -160); ctx.lineTo(-430, -140); ctx.lineTo(-430, -118); ctx.lineTo(-170, -88); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-405, -130); ctx.lineTo(-440, -232); ctx.lineTo(-408, -232); ctx.lineTo(-385, -134); ctx.closePath(); ctx.fill(); ctx.stroke();
    tailRotor(-432, -214, 38, al);
    // 몸통 (조종석 유리 부분은 비움)
    ctx.fillStyle = B; ctx.strokeStyle = INK; ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(150, -66); ctx.quadraticCurveTo(190, -84, 184, -112); ctx.lineTo(150, -142); ctx.lineTo(110, -150); ctx.lineTo(-50, -150);
    ctx.lineTo(-80, -196); ctx.lineTo(-190, -196); ctx.lineTo(-200, -160); ctx.lineTo(-180, -86); ctx.lineTo(-90, -60); ctx.lineTo(60, -60); ctx.closePath(); ctx.fill(); ctx.stroke();
    // 조종석 유리 (두 칸)
    const cano = [[-50, -150], [-32, -270], [60, -280], [110, -150]];
    ctx.globalAlpha = al * 0.2; ctx.fillStyle = TEAL; ctx.beginPath(); ctx.moveTo(cano[0][0], cano[0][1]); cano.forEach((q) => ctx.lineTo(q[0], q[1])); ctx.closePath(); ctx.fill(); ctx.globalAlpha = al;
    path2(cano, 16, INK); path2(cano, 9, BD); path2([[30, -150], [22, -276]], 12, INK); path2([[30, -150], [22, -276]], 6, BD);
    // 짧은 날개 + 미사일 통
    ctx.fillStyle = BD; ctx.fillRect(-90, -116, 120, 12); ctx.strokeRect(-90, -116, 120, 12);
    ctx.fillStyle = '#d8dcd0'; ctx.beginPath(); ctx.rect(-84, -104, 92, 20); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#e8321e'; ctx.beginPath(); ctx.moveTo(8, -104); ctx.lineTo(24, -94); ctx.lineTo(8, -84); ctx.closePath(); ctx.fill(); ctx.stroke();
    // 턱 기관포
    ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(150, -62, 11, 0, Math.PI * 2); ctx.fill(); path2([[150, -62], [196, -56]], 7, INK);
    path2([[-120, -196], [-120, -214]], 9, INK);
    rotor(-120, -218, 330, al);
  } else {
    const B = '#c9b27c', BD = '#8a7448';
    path2([[-80, -4], [110, -4], [128, -16]], 7, INK); path2([[-40, -4], [-30, -58]], 6, INK); path2([[70, -4], [60, -58]], 6, INK);
    // 꼬리
    ctx.fillStyle = B; ctx.strokeStyle = INK; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(-80, -180); ctx.lineTo(-262, -192); ctx.lineTo(-262, -176); ctx.lineTo(-80, -150); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-250, -186); ctx.lineTo(-284, -250); ctx.lineTo(-262, -252); ctx.lineTo(-240, -190); ctx.closePath(); ctx.fill(); ctx.stroke();
    tailRotor(-268, -232, 28, al);
    // 달걀 몸통: 아래 절반은 채우고 위 절반은 유리
    const cx = 18, cy = -160, rx = 118, ry = 116;
    ctx.fillStyle = B; ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI); ctx.closePath(); ctx.fill();
    ctx.globalAlpha = al * 0.2; ctx.fillStyle = TEAL; ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, Math.PI, Math.PI * 2); ctx.closePath(); ctx.fill(); ctx.globalAlpha = al;
    ctx.strokeStyle = INK; ctx.lineWidth = 8; ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = BD; ctx.lineWidth = 9; ctx.beginPath(); ctx.moveTo(cx - rx, cy); ctx.lineTo(cx + rx, cy); ctx.stroke();
    ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(cx - rx, cy); ctx.lineTo(cx + rx, cy); ctx.stroke();
    path2([[cx + 58, cy], [cx + 50, cy - ry + 12]], 10, BD);
    // 작은 미사일 통 · 엔진 혹
    ctx.fillStyle = '#d8dcd0'; ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.beginPath(); ctx.rect(-50, -80, 90, 16); ctx.fill(); ctx.stroke();
    ctx.fillStyle = BD; ctx.beginPath(); ctx.rect(-40, -290, 70, 18); ctx.fill(); ctx.stroke();
    path2([[-5, -290], [-5, -304]], 9, INK);
    rotor(-5, -306, 260, al);
  }
}
// 타고 있는 파이터의 탈것 + 내구도 · 남은 시간
export function drawRide(v, front) {
  const r = v.ride; if (!r) return;
  const bk = BK(r.kind), isHeli = bk === 'gunship' || bk === 'scout' || bk === 'plane', isCar = bk === 'car' || isHeli;
  if (isCar !== !!front) return;
  const k = v.sc || 1, off = isCar ? 0 : bk === 'bike' ? 4 : 0;
  if (isHeli) { const gy = 900; ctx.globalAlpha = 0.18; ctx.fillStyle = '#000'; const sw = Math.max(40, 220 - (gy - v.fy) * 0.25); ctx.beginPath(); ctx.ellipse(v.fx, gy - 4, sw, 12, 0, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1; }
  const tdir = r.turnQ > 0 ? r.dir * Math.cos(r.turnQ * Math.PI) : r.dir;   // 방향 전환: 천천히 뒤집힘
  drawVehicleAt(r.kind, v.fx + r.dir * off * k, v.fy, Math.abs(tdir) < 0.08 ? (tdir < 0 ? -0.08 : 0.08) : tdir, k, { crank: r.crank, tilt: r.tilt, flip: r.flip, drift: r.drift, v: isHeli ? 0 : r.v, boost: r.boost, pitch: r.pitch });
  // 방패 상자
  if (r.shield) { ctx.globalAlpha = 0.22 + 0.08 * Math.sin(game.frame * 0.3); ctx.fillStyle = '#8ab4ff'; ctx.beginPath(); ctx.ellipse(v.fx, v.fy - 150 * k, (isHeli ? 300 : 220) * k, 190 * k, 0, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1; }
  // 내구도 1칸(탈것 대전은 20% 이하): ↓ 표시 + 폭발 표시 (헬기는 ↓↓)
  if (r.low) {
    if (isHeli) { outlinedText('↓↓', v.fx + r.dir * 90 * k, v.fy - 380 * k, 54, '#ffd23c', '#161616', 'center'); }
    const bob = Math.sin(game.frame * 0.3) * 8, ax = v.fx + r.dir * 90 * k, ay = v.fy - (isCar ? 320 : 240) * k + bob;
    ctx.save(); ctx.lineJoin = 'round';
    ctx.fillStyle = '#ffd23c'; ctx.strokeStyle = '#161616'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(ax - 14, ay - 36); ctx.lineTo(ax + 14, ay - 36); ctx.lineTo(ax + 14, ay - 6); ctx.lineTo(ax + 28, ay - 6); ctx.lineTo(ax, ay + 22); ctx.lineTo(ax - 28, ay - 6); ctx.lineTo(ax - 14, ay - 6); ctx.closePath(); ctx.fill(); ctx.stroke();
    const bx2 = ax + 56, by2 = ay - 6, sc = 1 + 0.12 * Math.sin(game.frame * 0.5);
    ctx.fillStyle = '#ff5a1e'; ctx.beginPath();
    for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2, rr = (i % 2 ? 14 : 28) * sc; if (i) ctx.lineTo(bx2 + Math.cos(a) * rr, by2 + Math.sin(a) * rr); else ctx.moveTo(bx2 + rr, by2); }
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#ffe23c'; ctx.beginPath(); ctx.arc(bx2, by2, 9 * sc, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  // 기술 쿨타임 (약·강·특)
  if (r.cd) ['vl', 'vh', 'vs'].forEach((key, i) => { const c = r.cd[key]; if (!c) return; const cx = v.fx + (i - 1) * 34 * Math.max(k, 0.6), cy = v.fy - 330 * k; ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.beginPath(); ctx.arc(cx, cy, 13, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = '#ffd23c'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(cx, cy, 11, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (1 - c / 180)); ctx.stroke(); });
  if (r.turnQ > 0) outlinedText('↻', v.fx, v.fy - 300 * k, 40, '#ff8a6a', '#161616', 'center');
  if (r.vb) {
    // 탈것 대전: 내구도 막대 + 니트로 막대 (+ 연료)
    const tw = 200 * k, bx = v.fx - tw / 2, by = v.fy + 10, hv = Math.max(0, r.hp / r.max);
    ctx.fillStyle = 'rgba(0,0,0,0.45)'; ctx.fillRect(bx - 2, by - 2, tw + 4, 14 * k);
    ctx.fillStyle = hv > 0.5 ? '#6ad0c8' : hv > 0.2 ? '#fac828' : (Math.floor(game.frame / 6) % 2 ? '#ff4a3a' : '#ff8a6a'); ctx.fillRect(bx, by, tw * hv, 10 * k);
    ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(bx, by + 14 * k, tw, 6 * k);
    ctx.fillStyle = (r.nitro || 0) >= 35 ? '#ff8a2a' : '#a85a2a'; ctx.fillRect(bx, by + 14 * k, tw * Math.min(1, (r.nitro || 0) / 100), 6 * k);
    ctx.fillStyle = '#ffffff'; ctx.fillRect(bx + tw * 0.35 - 1, by + 13 * k, 2, 8 * k);
    if (isHeli && r.fuel != null) { ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(bx, by + 23 * k, tw, 6 * k); ctx.fillStyle = r.fuel < 25 && Math.floor(game.frame / 8) % 2 ? '#ff4a3a' : '#4a9aff'; ctx.fillRect(bx, by + 23 * k, tw * r.fuel / 100, 6 * k); }
    if (r.ammo != null && (isHeli || r.ammo > 0)) outlinedText((bk === 'plane' ? '폭탄 ' : '미사일 ') + (r.ammo || 0), v.fx, by + 48 * k, 24, '#ffffff', '#161616', 'center');
    return;
  }
  // 내구도 칸
  const bw = 16 * k, gap = 4 * k, tot = r.max * bw + (r.max - 1) * gap, bx = v.fx - tot / 2, by = v.fy + 10;
  for (let i = 0; i < r.max; i++) {
    ctx.fillStyle = i < r.hp ? (r.hp <= 1 ? '#ff4a3a' : '#6ad0c8') : 'rgba(0,0,0,0.25)';
    ctx.fillRect(bx + i * (bw + gap), by, bw, 8 * k);
  }
  if (isHeli) outlinedText((bk === 'plane' ? '폭탄 ' : '미사일 ') + (r.ammo || 0), v.fx, by + 40 * k, 26, '#ffffff', '#161616', 'center');
  // 남은 시간 막대 (레이스는 시간 제한 없음)
  if (!isFinite(r.t)) return;
  ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(bx, by + 12 * k, tot, 4 * k);
  ctx.fillStyle = r.t < 180 && Math.floor(game.frame / 6) % 2 ? '#ff4a3a' : '#ffd23c'; ctx.fillRect(bx, by + 12 * k, tot * Math.max(0, r.t / 1200), 4 * k);
}
export function drawHBullet(e) { if (e.delay > 0) return; ctx.strokeStyle = '#ffd23c'; ctx.lineWidth = 4; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(e.x, e.y); ctx.lineTo(e.x - e.vx * 0.8, e.y - e.vy * 0.8); ctx.stroke(); }
export function drawHMissile(e) {
  if (e.delay > 0) return;
  const a = Math.atan2(e.vy, e.vx), L = e.big ? 46 : 28, w = e.big ? 9 : 6;
  ctx.save(); ctx.translate(e.x, e.y); ctx.rotate(a);
  ctx.fillStyle = Math.floor((game.frame || 0) / 2) % 2 ? (e.tc ? shade(e.tc, 1.4) : '#ffd23c') : (e.tc || '#ff6a1e'); ctx.beginPath(); ctx.moveTo(-L / 2, -w * 0.6); ctx.lineTo(-L / 2 - 20 - Math.random() * 10, 0); ctx.lineTo(-L / 2, w * 0.6); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#e8e8e0'; ctx.strokeStyle = INK; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(-L / 2, -w); ctx.lineTo(L / 2 - 8, -w); ctx.lineTo(L / 2, 0); ctx.lineTo(L / 2 - 8, w); ctx.lineTo(-L / 2, w); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#e8321e'; ctx.beginPath(); ctx.moveTo(-L / 2, -w); ctx.lineTo(-L / 2 - 6, -w - 7); ctx.lineTo(-L / 2 + 8, -w); ctx.closePath(); ctx.fill(); ctx.beginPath(); ctx.moveTo(-L / 2, w); ctx.lineTo(-L / 2 - 6, w + 7); ctx.lineTo(-L / 2 + 8, w); ctx.closePath(); ctx.fill();
  ctx.restore();
}
export function drawHBomb(e) { const k = e.big ? 1.5 : 1; ctx.fillStyle = INK; ctx.beginPath(); ctx.ellipse(e.x, e.y, 10 * k, 16 * k, 0, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#e8321e'; ctx.fillRect(e.x - 10 * k, e.y - 22 * k, 20 * k, 6 * k); }
// 낙하산
export function drawChute(v) {
  const hx = v.pts[4], hy = v.pts[5], k = v.sc || 1, top = hy - 160 * k;
  ctx.save(); ctx.strokeStyle = INK; ctx.lineWidth = 2;
  [[-90, v.pts[12], v.pts[13]], [90, v.pts[8], v.pts[9]]].forEach(([dx, x2, y2]) => { ctx.beginPath(); ctx.moveTo(hx + dx * k, top); ctx.lineTo(x2, y2); ctx.stroke(); });
  ctx.fillStyle = '#ff7a3a'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(hx - 100 * k, top); ctx.quadraticCurveTo(hx, top - 130 * k, hx + 100 * k, top); ctx.quadraticCurveTo(hx, top - 30 * k, hx - 100 * k, top); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.moveTo(hx - 30 * k, top - 22 * k); ctx.quadraticCurveTo(hx, top - 92 * k, hx + 30 * k, top - 22 * k); ctx.closePath(); ctx.fill();
  ctx.restore();
}
export function drawVBomb(e) {
  const blink = Math.floor(e.t / 4) % 2 === 0;
  if (e.thrown) { ctx.save(); ctx.translate(e.x, e.y); ctx.rotate(e.rot); drawVehicleAt(e.kind, 0, e.heli ? 140 : 60, e.dir, e.k || 1, { crank: e.crank }); ctx.restore(); }
  else drawVehicleAt(e.kind, e.x, e.y, e.dir, e.k || 1, { crank: e.crank, v: e.vx });
  if (blink) { ctx.globalAlpha = 0.45; ctx.fillStyle = '#ff3a1e'; ctx.beginPath(); ctx.arc(e.x, e.thrown ? e.y : e.y - 70, 70, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1; }
}
export function drawVPark(e) {
  const blink = e.t < 120 && Math.floor(e.t / 6) % 2 === 0;
  drawVehicleAt(e.kind, e.x, e.y, e.dir, 1, { alpha: blink ? 0.35 : e.delay > 0 ? 0.6 : 1 });
}
export function drawVBoard(e) {
  ctx.save(); ctx.translate(e.x, e.y); ctx.rotate(e.rot);
  drawVehicleAt('skate', 0, 24, 1, 1, {});
  ctx.restore();
}
export function drawVSmoke(e) {
  const a = Math.min(1, e.t / 10) * Math.max(0, 1 - Math.max(0, e.t - e.max + 30) / 30);
  ctx.save();
  for (let i = 0; i < 7; i++) {
    const ang = i * 0.9 + e.t * 0.02, rr = e.r * (0.35 + 0.12 * (i % 3));
    ctx.globalAlpha = 0.28 * a; ctx.fillStyle = e.c ? (i % 2 ? shade(e.c, 0.85) : e.c) : (i % 2 ? '#7a7f86' : '#9aa0a8');
    ctx.beginPath(); ctx.arc(e.x + Math.cos(ang) * e.r * 0.45, e.y + Math.sin(ang) * e.r * 0.3, rr, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore(); ctx.globalAlpha = 1;
}
// 아이템 상자 그림
export const ICON_K = { car: 0.18, skate: 0.42, gunship: 0.11, scout: 0.17, plane: 0.12, bike: 0.26, moto: 0.26 };
export function iconK(kind, mul) { const b = BK(kind), S = VEH[kind]; return (ICON_K[b] || 0.2) * (mul || 1) / ((S && S.size) || 1); }
export function drawVehicleIcon(kind, x, y) {
  const b = BK(kind);
  drawVehicleAt(kind, x + (b === 'gunship' ? 12 : b === 'scout' ? 4 : 0), y + 26, 1, iconK(kind), {});
}

// 탈것 편집기 무기: 지뢰 · 전기 충격 · 그물
export function drawCvMine(e) {
  const on = e.t >= 30 && Math.floor((game.frame || 0) / 10) % 2 === 0;
  ctx.fillStyle = INK; ctx.beginPath(); ctx.ellipse(e.x, e.y - 8, 26, 10, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#6a6a72'; ctx.beginPath(); ctx.ellipse(e.x, e.y - 12, 20, 7, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = on ? '#ff3a2a' : '#5a1a14'; ctx.beginPath(); ctx.arc(e.x, e.y - 16, 5, 0, Math.PI * 2); ctx.fill();
}
export function drawCvShock(e) {
  const a = Math.max(0, 1 - e.t / 26), f = game.frame || 0;
  ctx.save(); ctx.globalAlpha = 0.5 * a; ctx.strokeStyle = '#8ae8ff'; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.arc(e.x, e.y, e.r * Math.min(1, e.t / 6), 0, Math.PI * 2); ctx.stroke();
  ctx.globalAlpha = a; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 4;
  for (let i = 0; i < 7; i++) {
    const an = i / 7 * Math.PI * 2 + f * 0.3; let x = e.x, y = e.y; ctx.beginPath(); ctx.moveTo(x, y);
    for (let j = 1; j <= 4; j++) { const r = e.r * j / 4; x = e.x + Math.cos(an + (j % 2 ? 0.2 : -0.2)) * r; y = e.y + Math.sin(an + (j % 2 ? 0.2 : -0.2)) * r * 0.7; ctx.lineTo(x, y); }
    ctx.stroke();
  }
  ctx.restore(); ctx.globalAlpha = 1;
}
export function drawCvNet(e) {
  if (e.delay > 0) return;
  const r = 30; ctx.save(); ctx.translate(e.x, e.y); ctx.rotate(e.t * 0.2);
  ctx.strokeStyle = '#e8e2c8'; ctx.lineWidth = 3;
  for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(-r, i * 12); ctx.lineTo(r, i * 12); ctx.moveTo(i * 12, -r); ctx.lineTo(i * 12, r); ctx.stroke(); }
  ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.stroke();
  ctx.restore();
}
