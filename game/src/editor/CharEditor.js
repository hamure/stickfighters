// 스틱파이터즈 캐릭터 편집기 — Fabric.js 6
//  · 기본: 이름 · 색 · 설명 · 기반 캐릭터(기본 동작)
//  · 머리 장식 / 무기 / 기술 그림: Fabric 캔버스에 도형·펜으로 그리면 게임용 다각형으로 바뀐다
//  · 새 기술: 특수 · ↑+특수 · ↓+특수 자리에 발사/낙하/솟음/폭발 기술을 만든다
//  · 기본 6명도 고칠 수 있고(원래대로 되돌리기), 새 캐릭터는 캐릭터 선택에 추가된다
import { Canvas, Rect, Circle, Ellipse, Triangle, Polygon, Line, Path, Group, ActiveSelection, PencilBrush, util } from 'fabric';
import { EDITOR_CSS } from './editor.css.js';
import { CHAR_CSS } from './charEditor.css.js';
import {
  BUILTIN, MAX_CUSTOM, SLOTS, SKILL_KINDS, SKILL_SHAPES, SKILL_PATHS, SKILL_EFFECTS, SKILL_SOUNDS, WEAPON_PRESETS,
  blankChar, defaultSkill, loadChars, upsertChar, deleteChar, sanitize, sanitizeSkill, parseCharFile, charFileText, installChar, pristine, weaponFor, newCharId
} from '../chars/roster.js';
import { DEFS, CINFO } from '../data/characters.js';
import { PO, lerpPose, poseAt } from '../data/poses.js';
import { ctx } from '../gfx/ctx.js';
import { drawStick, drawLookHead, drawAnyWeapon, drawWeapon } from '../draw/fighters.js';
import { drawSkillArt, drawSkillShape } from '../chars/shapes.js';
import { BONES, NODMG_KINDS, MULTI_KINDS } from '../chars/charx.js';
import { drawBodyLook, drawBoneShapes } from '../draw/charx.js';
import { lookPanel, statsPanel, movesPanel, skillExtraRows, bindPanels, randomize, cardCanvas } from './CharPanels.js';
import { VKEY, VTABS, vspace, vehSide, bindVehSide, drawVehShowcase, drawVehMini, drawVehGuide, showVehLibrary, saveVeh, vehFileText, sanitizeVeh, loadVehicles, builtinVeh } from './VehEditor.js';
import { installVehicle, uninstallVehicle, parseVehData, upsertVehicle, MAX_CUSTOM_V } from '../chars/vehicles.js';
import { drawVehicleAt } from '../draw/vehicle.js';
import { TunePane } from './TunePane.js';
import { achUnlock } from '../game/achieve.js';

const SWATCH = ['#e8321e', '#ff8a1e', '#ffd23c', '#4ec41a', '#1aa08a', '#22b8d0', '#3a6ec8', '#8a4ae0', '#ff5ad2', '#8a6a3a', '#222222', '#7a7a86', '#d8dce6', '#ffffff'];
const PREVIEW_KEY = '__edit';
const SPACE = {
  head: { w: 560, h: 560, ox: 280, oy: 330, unit: 100 / 28, label: '머리 장식' },
  weapon: { w: 820, h: 480, ox: 190, oy: 250, unit: 2, label: '무기' },
  skill: { w: 560, h: 560, ox: 280, oy: 280, unit: 100, label: '기술 그림' },
  clothes: { w: 560, h: 680, ox: 280, oy: 640, unit: 1.6, label: '옷' }
};
const NOCANVAS = { info: 1, look: 1, stats: 1, moves: 1, vinfo: 1, vstats: 1, vweap: 1 };
const SKILL_TABS = { s: 1, us: 1, ds: 1, cmf: 1, cmb: 1 };
const SKILL_LABEL = { s: '특수', us: '↑+특수', ds: '↓+특수', cmf: '↓→+공격', cmb: '↓←+공격' };
// 옷 그림판의 기준 자세 (IDLE · 오른쪽 보기 · 발 = 0)
function refPts() { const P0 = PO.IDLE, hy = -P0.hy, pts = [0, hy]; for (let i = 0; i < 20; i += 2) pts.push(P0.p[i], hy + P0.p[i + 1]); return pts; }
// 그림 좌표 → 가장 가까운 뼈 기준 (u = 뼈 길이 비율, v = 뼈에서 떨어진 거리)
function boneify(shapes) {
  const pt = refPts();
  return shapes.map((sh) => {
    let cx = 0, cy = 0; const n = sh.p.length / 2; for (let i = 0; i < sh.p.length; i += 2) { cx += sh.p[i]; cy += sh.p[i + 1]; } cx /= n; cy /= n;
    let best = 0, bd = 1e9;
    BONES.forEach((b, bi) => { const ax = pt[b[0]], ay = pt[b[0] + 1], bx = pt[b[1]], by = pt[b[1] + 1], dx = bx - ax, dy = by - ay, L2 = dx * dx + dy * dy || 1, t = Math.max(0, Math.min(1, ((cx - ax) * dx + (cy - ay) * dy) / L2)), d = Math.hypot(ax + dx * t - cx, ay + dy * t - cy); if (d < bd) { bd = d; best = bi; } });
    const b = BONES[best], ox = pt[b[0]], oy = pt[b[0] + 1], dx = pt[b[1]] - ox, dy = pt[b[1] + 1] - oy, L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L, p = [];
    for (let i = 0; i < sh.p.length; i += 2) { const x = sh.p[i] - ox, y = sh.p[i + 1] - oy; p.push(Math.round((x * ux + y * uy) / L * 1000) / 1000, Math.round((-x * uy + y * ux) * 100) / 100); }
    return Object.assign({}, sh, { b: best, p });
  });
}
const TOOLS = [
  ['select', '↖', '선택', 'V'], 'sep', ['rect', '▭', '사각형', 'R'], ['round', '▢', '둥근 사각', ''], ['circle', '◯', '원', 'O'], ['ellipse', '⬭', '타원', 'E'],
  ['triangle', '△', '삼각형', ''], ['star', '☆', '별', ''], ['polygon', '⬠', '다각형', 'P'], ['line', '╱', '선', 'L'], ['draw', '✎', '펜', 'D'], 'sep', ['erase', '⌫', '지우개', 'X']
];
const TABS = [['info', '기본'], ['look', '외형'], ['head', '머리'], ['clothes', '옷'], ['weapon', '무기'], ['stats', '능력치'], ['moves', '기본기·필살'], ['s', '특수'], ['us', '↑+특수'], ['ds', '↓+특수']];

function blurInputs() { const a = document.activeElement; if (a && (a.tagName === 'INPUT' || a.tagName === 'SELECT' || a.tagName === 'TEXTAREA' || a.tagName === 'BUTTON')) a.blur(); }
let cssDone = false;
function injectCSS() { if (cssDone) return; const s = document.createElement('style'); s.textContent = EDITOR_CSS + CHAR_CSS; document.head.appendChild(s); cssDone = true; }
const $ = (root, sel) => root.querySelector(sel);
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const clone = (o) => JSON.parse(JSON.stringify(o));
const opts = (list, v) => list.map((x) => `<option value="${x[0]}"${x[0] === v ? ' selected' : ''}>${esc(x[1])}</option>`).join('');

let DLNS = null;
try { if (window.claude && typeof window.claude.use === 'function') window.claude.use('downloads').then((d) => { DLNS = d; }, () => {}); } catch (e) { /* 무시 */ }
function saveFile(name, data, mime) {
  if (DLNS) return DLNS.save({ filename: name, data }).then(() => true, () => false);
  const blob = new Blob([data], { type: mime || 'application/json' });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name;
  document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 800);
  return Promise.resolve(true);
}
const safeName = (s) => String(s || 'character').replace(/[\\/:*?"<>|]/g, '_');

// ---------------------------------------------------------------- 미리보기: Phaser Graphics 대신 일반 캔버스에 그리기
function cssCol(c, a) { return 'rgba(' + ((c >> 16) & 255) + ',' + ((c >> 8) & 255) + ',' + (c & 255) + ',' + a + ')'; }
class CanvasG {
  constructor(c2d) { this.c = c2d; this.fs = '#000'; this.ss = '#000'; this.lw = 1; }
  fillStyle(c, a) { this.fs = cssCol(c, a == null ? 1 : a); }
  lineStyle(w, c, a) { this.lw = w; this.ss = cssCol(c, a == null ? 1 : a); }
  fillPoints(pts) { const c = this.c; c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y))); c.closePath(); c.fillStyle = this.fs; c.fill(); }
  strokePoints(pts) { const c = this.c; c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y))); c.lineWidth = this.lw; c.strokeStyle = this.ss; c.lineJoin = 'round'; c.lineCap = 'round'; c.stroke(); }
  fillCircle(x, y, r) { const c = this.c; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fillStyle = this.fs; c.fill(); }
  lineBetween(x0, y0, x1, y1) { const c = this.c; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.lineWidth = this.lw; c.strokeStyle = this.ss; c.stroke(); }
}
function bindCanvas(cv) { const c2 = cv.getContext('2d'); ctx.bind(new CanvasG(c2)); return c2; }
// 막대 인간 한 명 그리기 (pose: PO 자세 또는 lerpPose 결과)
function figure(pose, x, y, s, key, facing, wpn, noH) {
  const hx = 0, hy = -pose.hy, pts = [hx, hy], d = DEFS[key];
  if (!noH) s *= (d && d.hgt) || 1;
  for (let i = 0; i < 20; i += 2) pts.push(hx + pose.p[i] * facing, hy + pose.p[i + 1]);
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  if (!drawBodyLook(key, pts, d.color, 8, 1, false)) drawStick(pts, d.color, 8);
  drawLookHead(key, pts, 1, facing);
  if (wpn) drawAnyWeapon(key, pts, wpn, 1);
  ctx.restore();
  return pts;
}

// ---------------------------------------------------------------- Fabric 도형 → 게임 다각형
function leaves(o) { return o instanceof Group ? o.getObjects().flatMap(leaves) : [o]; }
function ownPoints(o) {
  const out = []; const T = o.constructor.type;
  const ring = (rx, ry, a0, a1, n) => { const pts = []; for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; pts.push(Math.cos(a) * rx, Math.sin(a) * ry); } return pts; };
  if (T === 'Rect') {
    const w = o.width / 2, h = o.height / 2, rx = Math.min(o.rx || 0, w), ry = Math.min(o.ry || 0, h);
    if (rx > 0.5 && ry > 0.5) {
      const p = []; const cs = [[w - rx, -h + ry, -Math.PI / 2], [w - rx, h - ry, 0], [-w + rx, h - ry, Math.PI / 2], [-w + rx, -h + ry, Math.PI]];
      cs.forEach(([cx, cy, a0]) => { for (let i = 0; i <= 6; i++) { const a = a0 + Math.PI / 2 * i / 6; p.push(cx + Math.cos(a) * rx, cy + Math.sin(a) * ry); } });
      out.push({ p, c: true });
    } else out.push({ p: [-w, -h, w, -h, w, h, -w, h], c: true });
  } else if (T === 'Circle') {
    const a0 = (o.startAngle || 0) * Math.PI / 180, a1 = (o.endAngle == null ? 360 : o.endAngle) * Math.PI / 180, full = Math.abs(a1 - a0) >= Math.PI * 2 - 0.01;
    const p = ring(o.radius, o.radius, a0, full ? a0 + Math.PI * 2 : a1, 36); if (full) p.length -= 2;
    out.push({ p, c: true });
  } else if (T === 'Ellipse') { const p = ring(o.rx, o.ry, 0, Math.PI * 2, 40); p.length -= 2; out.push({ p, c: true }); }
  else if (T === 'Triangle') { const w = o.width / 2, h = o.height / 2; out.push({ p: [-w, h, 0, -h, w, h], c: true }); }
  else if (T === 'Polygon' || T === 'Polyline') {
    const po = o.pathOffset || { x: 0, y: 0 }; const p = [];
    o.points.forEach((q) => p.push(q.x - po.x, q.y - po.y));
    out.push({ p, c: T === 'Polygon' });
  } else if (T === 'Line') { const l = o.calcLinePoints(); out.push({ p: [l.x1, l.y1, l.x2, l.y2], c: false }); }
  else if (T === 'Path') {
    const po = o.pathOffset || { x: 0, y: 0 }; let cur = null, x = 0, y = 0, sx = 0, sy = 0;
    const add = (px, py) => { if (!cur) { cur = { p: [x - po.x, y - po.y], c: false }; out.push(cur); } cur.p.push(px - po.x, py - po.y); };
    (o.path || []).forEach((cmd) => {
      const k = cmd[0];
      if (k === 'M') { x = sx = cmd[1]; y = sy = cmd[2]; cur = { p: [x - po.x, y - po.y], c: false }; out.push(cur); }
      else if (k === 'L') { add(cmd[1], cmd[2]); x = cmd[1]; y = cmd[2]; }
      else if (k === 'H') { add(cmd[1], y); x = cmd[1]; } else if (k === 'V') { add(x, cmd[1]); y = cmd[1]; }
      else if (k === 'Q') { const n = 6; for (let i = 1; i <= n; i++) { const t = i / n, u = 1 - t; add(u * u * x + 2 * u * t * cmd[1] + t * t * cmd[3], u * u * y + 2 * u * t * cmd[2] + t * t * cmd[4]); } x = cmd[3]; y = cmd[4]; }
      else if (k === 'C') { const n = 8; for (let i = 1; i <= n; i++) { const t = i / n, u = 1 - t; add(u * u * u * x + 3 * u * u * t * cmd[1] + 3 * u * t * t * cmd[3] + t * t * t * cmd[5], u * u * u * y + 3 * u * u * t * cmd[2] + 3 * u * t * t * cmd[4] + t * t * t * cmd[6]); } x = cmd[5]; y = cmd[6]; }
      else if (k === 'Z' || k === 'z') { if (cur) cur.c = true; cur = null; x = sx; y = sy; }
    });
  }
  return out;
}
function compileCanvas(canvas, space) {
  const shapes = [];
  canvas.getObjects().flatMap(leaves).forEach((o) => {
    if (!o.visible) return;
    const m = o.calcTransformMatrix(), det = Math.sqrt(Math.abs(m[0] * m[3] - m[1] * m[2])) || 1;
    let a = o.opacity == null ? 1 : o.opacity; for (let g = o.group; g; g = g.group) a *= g.opacity == null ? 1 : g.opacity;
    const fill = typeof o.fill === 'string' && o.fill && o.fill !== 'transparent' ? o.fill : null;
    const stroke = typeof o.stroke === 'string' && o.stroke && o.strokeWidth > 0 ? o.stroke : null;
    const sw = stroke ? (o.strokeUniform ? o.strokeWidth : o.strokeWidth * det) / space.unit : 0;
    ownPoints(o).forEach((sp) => {
      const p = [];
      for (let i = 0; i < sp.p.length; i += 2) {
        const x = sp.p[i], y = sp.p[i + 1];
        p.push(Math.round(((m[0] * x + m[2] * y + m[4]) - space.ox) / space.unit * 100) / 100, Math.round(((m[1] * x + m[3] * y + m[5]) - space.oy) / space.unit * 100) / 100);
      }
      if (p.length >= 4) shapes.push({ p, c: sp.c, f: sp.c ? fill : null, s: stroke, w: Math.round(sw * 100) / 100, a: Math.round(a * 100) / 100 });
    });
  });
  return shapes;
}
const starPts = (r1, r2, n, cx, cy) => Array.from({ length: n * 2 }, (_, i) => { const r = i % 2 ? r2 : r1, a = -Math.PI / 2 + i * Math.PI / n; return { x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r }; });

// ---------------------------------------------------------------- 템플릿 (편집기 좌표로 Fabric 도형을 만든다)
function templates(space, S0) {
  const S = S0 || SPACE[space], ox = S.ox, oy = S.oy;
  const st = { stroke: '#222222', strokeWidth: 5, strokeLineJoin: 'round' };
  const R = (x, y, w, h, fill, o) => new Rect({ originX: 'center', originY: 'center', left: ox + x, top: oy + y, width: w, height: h, fill, ...st, ...(o || {}) });
  const C = (x, y, r, fill, o) => new Circle({ originX: 'center', originY: 'center', left: ox + x, top: oy + y, radius: r, fill, ...st, ...(o || {}) });
  const P = (pts, fill, o) => new Polygon(pts.map((q) => ({ x: ox + q[0], y: oy + q[1] })), { fill, ...st, ...(o || {}) });
  const E = (x, y, rx, ry, fill, o) => new Ellipse({ originX: 'center', originY: 'center', left: ox + x, top: oy + y, rx, ry, fill, ...st, ...(o || {}) });
  if (space === 'head') return [
    ['crown', '👑 왕관', () => [P([[-80, -60], [-95, -165], [-45, -115], [0, -185], [45, -115], [95, -165], [80, -60]], '#ffd23c'), C(0, -150, 12, '#e8321e', { strokeWidth: 3 })]],
    ['hat', '🎩 중절모', () => [R(0, -150, 150, 110, '#2a2a32', { rx: 10, ry: 10 }), R(0, -112, 150, 18, '#e8321e', { strokeWidth: 3 }), E(0, -92, 150, 20, '#2a2a32')]],
    ['horns', '😈 뿔', () => [P([[-70, -60], [-115, -175], [-25, -85]], '#e8321e'), P([[70, -60], [115, -175], [25, -85]], '#e8321e')]],
    ['cat', '🐱 고양이 귀', () => [P([[-85, -40], [-95, -150], [-20, -95]], '#2a2a32'), P([[-75, -60], [-82, -122], [-38, -92]], '#ff8ab4', { strokeWidth: 0 }), P([[85, -40], [95, -150], [20, -95]], '#2a2a32'), P([[75, -60], [82, -122], [38, -92]], '#ff8ab4', { strokeWidth: 0 })]],
    ['band', '🥋 머리띠', () => [R(0, -45, 210, 30, '#e8321e', { rx: 8, ry: 8 }), P([[-100, -50], [-175, -10], [-160, 10], [-95, -35]], '#e8321e')]],
    ['glasses', '😎 선글라스', () => [R(55, -12, 70, 42, '#111111', { rx: 14, ry: 14, stroke: '#111111' }), R(-15, -12, 60, 42, '#111111', { rx: 14, ry: 14, stroke: '#111111' }), new Line([ox + 15, oy - 18, ox + 22, oy - 18], { stroke: '#111111', strokeWidth: 8 })]],
    ['ninja', '🥷 복면', () => [new Path(`M ${ox - 100} ${oy + 5} Q ${ox} ${oy + 140} ${ox + 100} ${oy + 5} L ${ox + 100} ${oy - 25} L ${ox - 100} ${oy - 25} Z`, { fill: '#2a2a32', ...st })]],
    ['halo', '😇 천사 고리', () => [E(0, -150, 90, 24, null, { stroke: '#ffd23c', strokeWidth: 14 })]]
  ];
  if (space === 'weapon') return [
    ['axe', '🪓 도끼', () => [R(110, 0, 300, 18, '#8a5a30', { rx: 6, ry: 6 }), new Path(`M ${ox + 210} ${oy - 10} Q ${ox + 260} ${oy - 120} ${ox + 330} ${oy - 90} L ${ox + 320} ${oy + 90} Q ${ox + 260} ${oy + 120} ${ox + 210} ${oy + 10} Z`, { fill: '#c8ccd6', ...st })]],
    ['hammer', '🔨 망치', () => [R(120, 0, 320, 20, '#8a5a30', { rx: 6, ry: 6 }), R(300, 0, 90, 170, '#7a7a86', { rx: 10, ry: 10 })]],
    ['staff', '🪄 마법 지팡이', () => [R(140, 0, 380, 16, '#6a3a1a', { rx: 6, ry: 6 }), new Polygon(starPts(60, 26, 5, ox + 350, oy), { fill: '#ffd23c', ...st })]],
    ['saber', '⚔ 광선검', () => [R(-5, 0, 80, 26, '#5a5f70', { rx: 6, ry: 6 }), R(230, 0, 400, 34, '#5af0ff', { rx: 17, ry: 17, stroke: '#1a8aaa', strokeWidth: 4, opacity: 0.9 }), R(230, 0, 380, 12, '#ffffff', { rx: 6, ry: 6, strokeWidth: 0 })]],
    ['katana', '🗡 일본도', () => [R(-10, 0, 90, 20, '#2a2a32', { rx: 4, ry: 4 }), E(40, 0, 10, 30, '#ffd23c', { strokeWidth: 3 }), new Path(`M ${ox + 50} ${oy - 9} Q ${ox + 280} ${oy - 30} ${ox + 470} ${oy - 60} Q ${ox + 300} ${oy + 5} ${ox + 50} ${oy + 9} Z`, { fill: '#e6eaf2', ...st, strokeWidth: 4 })]]
  ];
  if (space === 'clothes') {
    const q = refPts(), u = S.unit, X = (i) => q[i] * u, Y = (i) => q[i + 1] * u;
    return [
      ['belt', '🥋 띠', () => [R(X(0), Y(0), 60 * u, 14 * u, '#222222', { rx: 4, ry: 4, strokeWidth: 3 }), P([[X(0) - 10 * u, Y(0)], [X(0) - 40 * u, Y(0) + 50 * u], [X(0) - 26 * u, Y(0) + 54 * u], [X(0), Y(0) + 6 * u]], '#222222', { strokeWidth: 3 })]],
      ['scarf', '🧣 목도리', () => [R(X(2), Y(2) + 6 * u, 44 * u, 16 * u, '#e8321e', { rx: 6, ry: 6, strokeWidth: 3 }), P([[X(2) - 10 * u, Y(2) + 6 * u], [X(2) - 70 * u, Y(2) + 26 * u], [X(2) - 66 * u, Y(2) + 40 * u], [X(2) - 4 * u, Y(2) + 16 * u]], '#e8321e', { strokeWidth: 3 })]],
      ['cape', '🦸 망토', () => [P([[X(2) - 6 * u, Y(2)], [X(2) - 70 * u, Y(0) + 60 * u], [X(2) - 20 * u, Y(0) + 70 * u], [X(2) + 4 * u, Y(2) + 10 * u]], '#8a4ae0', { strokeWidth: 3 })]],
      ['pads', '🛡 어깨 보호대', () => [E(X(2), Y(2) + 14 * u, 24 * u, 14 * u, '#7a7a86', { strokeWidth: 3 })]],
      ['shirt', '👕 조끼', () => [R(X(0), (Y(0) + Y(2)) / 2, 44 * u, Math.abs(Y(2) - Y(0)), '#3a6ec8', { rx: 10, ry: 10, strokeWidth: 3, opacity: 0.9 })]],
      ['gloves', '🧤 장갑', () => [C(X(8), Y(8), 14 * u, '#e8321e', { strokeWidth: 3 }), C(X(12), Y(12), 14 * u, '#e8321e', { strokeWidth: 3 })]],
      ['boots', '👢 신발', () => [R(X(16) + 8 * u, Y(16) - 8 * u, 40 * u, 18 * u, '#5a3a1a', { rx: 6, ry: 6, strokeWidth: 3 }), R(X(20) + 8 * u, Y(20) - 8 * u, 40 * u, 18 * u, '#5a3a1a', { rx: 6, ry: 6, strokeWidth: 3 })]]
    ];
  }
  if (space === 'veh') {
    const u = S.unit, cy = oy - 90 * u;
    return [
      ['vstar', '⭐ 별 스티커', () => [new Polygon(starPts(36 * u, 16 * u, 5, ox, cy), { fill: '#ffd23c', ...st })]],
      ['vnum', '🔢 번호판', () => [C(0, cy - oy, 34 * u, '#ffffff'), new Polygon(starPts(10 * u, 10 * u, 2, ox, cy), { fill: '#222222', strokeWidth: 0 })]],
      ['vfire', '🔥 불꽃 무늬', () => [new Path(`M ${ox - 120 * u} ${cy} Q ${ox - 60 * u} ${cy - 50 * u} ${ox} ${cy - 10 * u} Q ${ox + 40 * u} ${cy - 60 * u} ${ox + 100 * u} ${cy - 20 * u} L ${ox + 90 * u} ${cy + 20 * u} L ${ox - 120 * u} ${cy + 20 * u} Z`, { fill: '#ff6a1e', ...st })]],
      ['vbolt', '⚡ 번개', () => [P([[-20 * u, -150 * u], [20 * u, -150 * u], [0, -110 * u], [30 * u, -110 * u], [-30 * u, -40 * u], [-10 * u, -95 * u], [-40 * u, -95 * u]], '#ffe23c')]],
      ['vstripe', '〰 줄무늬', () => [R(0, -70 * u, 260 * u, 12 * u, '#ffffff', { strokeWidth: 0 }), R(0, -50 * u, 260 * u, 8 * u, '#ffffff', { strokeWidth: 0 })]],
      ['vwing', '🪽 날개', () => [P([[-60 * u, -120 * u], [-150 * u, -190 * u], [-130 * u, -130 * u], [-170 * u, -120 * u], [-70 * u, -100 * u]], '#d8dce6')]]
    ];
  }
  return [
    ['flame', '🔥 불꽃', () => [new Path(`M ${ox + 100} ${oy} Q ${ox + 60} ${oy - 90} ${ox - 40} ${oy - 70} Q ${ox - 20} ${oy - 30} ${ox - 130} ${oy} Q ${ox - 20} ${oy + 30} ${ox - 40} ${oy + 70} Q ${ox + 60} ${oy + 90} ${ox + 100} ${oy} Z`, { fill: '#ff8a1e', ...st }), C(40, 0, 40, '#ffd23c', { strokeWidth: 0 })]],
    ['heart', '💗 하트', () => [new Path(`M ${ox} ${oy + 90} C ${ox - 160} ${oy - 10} ${ox - 80} ${oy - 130} ${ox} ${oy - 50} C ${ox + 80} ${oy - 130} ${ox + 160} ${oy - 10} ${ox} ${oy + 90} Z`, { fill: '#ff5ad2', ...st })]],
    ['shuriken', '✴ 수리검', () => [new Polygon(starPts(100, 28, 4, ox, oy), { fill: '#9aa0b0', ...st }), C(0, 0, 16, '#222222', { strokeWidth: 0 })]],
    ['energy', '🔵 에너지탄', () => [C(0, 0, 100, '#3a6ec8', { opacity: 0.35, strokeWidth: 0 }), C(0, 0, 70, '#5af0ff'), C(-20, -20, 22, '#ffffff', { strokeWidth: 0 })]],
    ['banana', '🍌 바나나', () => [new Path(`M ${ox - 100} ${oy - 40} Q ${ox} ${oy + 110} ${ox + 100} ${oy - 40} Q ${ox} ${oy + 40} ${ox - 100} ${oy - 40} Z`, { fill: '#ffd23c', ...st })]]
  ];
}

// ---------------------------------------------------------------- 편집기
class CharEditor {
  constructor(root, o) {
    this.root = root; this.opts = o || {};
    injectCSS();
    root.style.display = 'block'; root.style.position = 'fixed'; root.style.inset = '0';
    root.innerHTML = this.template();
    this.el = root.firstElementChild;
    this.mode = 'char'; this.tab = 'info'; this.tool = 'select'; this.history = []; this.redoStack = []; this.loading = false; this.dirty = false;
    this.brush = { color: '#222222', width: 8 };
    this.fill = '#e8321e'; this.stroke = '#222222'; this.strokeWidth = 5;
    this.t = 0; this.raf = 0;
    this.setupCanvas();
    this.bindUI();
    this.onKey = (e) => this.handleKey(e); window.addEventListener('keydown', this.onKey, true);
    this.onResize = () => this.fit(); window.addEventListener('resize', this.onResize);
    const lastId = localStorage.getItem('sf2_chared_last');
    const saved = loadChars().map(sanitize), last = lastId && saved.find((c) => c.id === lastId);
    this.loadChar(last || blankChar('orange'), !!last);
    if (!last) this.showLibrary(true);
    if (localStorage.getItem('sf2_tune') === '1') this.toggleTune();
    const loop = () => { this.t++; this.drawPreviews(); this.raf = requestAnimationFrame(loop); };
    this.raf = requestAnimationFrame(loop);
  }
  destroy() {
    cancelAnimationFrame(this.raf);
    if (this.tune) { this.tune.dispose(); this.tune = null; }
    window.removeEventListener('keydown', this.onKey, true); window.removeEventListener('resize', this.onResize);
    try { this.canvas.dispose(); } catch (e) { /* 무시 */ }
    delete DEFS[PREVIEW_KEY]; delete CINFO[PREVIEW_KEY]; uninstallVehicle(VKEY);
    this.root.innerHTML = ''; this.root.style.display = 'none';
  }
  template() {
    const tools = TOOLS.map((t) => (t === 'sep' ? '<div class="sep"></div>' : `<button data-tool="${t[0]}" title="${t[2]}${t[3] ? ' (' + t[3] + ')' : ''}"><span class="ic">${t[1]}</span>${t[2]}</button>`)).join('');
    return `<div class="sfe sce">
      <div class="sfe-top">
        <span class="title">캐릭터 편집기</span>
        <span class="sce-mode"><button data-mode="char" class="on">👤 캐릭터</button><button data-mode="veh">🚗 탈것</button></span>
        <input class="name" data-k="name" maxlength="10" placeholder="이름">
        <span class="dirty" data-k="dirty"></span>
        <button data-act="library">📂 목록</button>
        <button data-act="new">＋ 새로</button>
        <button data-act="save" class="main">💾 저장</button>
        <button data-act="saveas" title="복사본으로 저장">📑 복제</button>
        <button data-act="undo" title="Ctrl+Z">↶</button><button data-act="redo" title="Ctrl+Y">↷</button>
        <button data-act="export" title="파일(JSON)로 내보내기">⇩ 내보내기</button>
        <button data-act="import">⇧ 가져오기</button>
        <button data-act="tune" title="능력치·기술 값을 슬라이더로 세밀하게 고치는 조절판">🎛 조절판</button>
        <button data-act="random" data-cm title="이름·색·외형·능력치·기술을 무작위로">🎲 랜덤</button>
        <button data-act="card" data-cm title="캐릭터 카드를 그림(PNG)으로 저장">🖼 카드</button>
        <span class="sp"></span>
        <button data-act="help" title="도움말">❔</button>
        ${this.opts.embedded ? '<button data-act="train" data-cm>🥊 훈련장</button><button data-act="test" data-cm class="main">▶ 시험 플레이</button><button data-act="drive" data-vm class="main">🏁 시험 주행</button><button data-act="exit">✕ 나가기</button>' : ''}
      </div>
      <div class="sce-tabs"><span data-k="tabs"></span><span class="sp"></span><span class="sce-base" data-k="baseinfo"></span></div>
      <div class="sfe-tools">${tools}</div>
      <div class="sfe-stage"><canvas data-k="fab"></canvas><canvas class="sce-big" data-k="big"></canvas><div class="sfe-toast" data-k="toast" style="opacity:0"></div></div>
      <div class="sfe-side" data-k="side"></div>
      <div class="sfe-bottom"><span class="hint" data-k="hint"></span><span data-k="count"></span></div>
      <input type="file" data-k="file" accept=".json,application/json" style="display:none">
    </div>`;
  }
  // ------------------------------------------------------------ 캔버스
  setupCanvas() {
    const el = $(this.el, '[data-k=fab]');
    const c = this.canvas = new Canvas(el, { preserveObjectStacking: true, selection: true, enableRetinaScaling: false, targetFindTolerance: 6, stopContextMenu: true });
    c.freeDrawingBrush = new PencilBrush(c);
    c.on('after:render', (e) => this.drawGuide(e.ctx || c.getContext()));
    c.on('object:modified', () => this.changed());
    c.on('path:created', (e) => { e.path.set({ strokeLineCap: 'round', strokeLineJoin: 'round' }); this.changed(); });
    c.on('selection:created', () => this.renderSide()); c.on('selection:updated', () => this.renderSide()); c.on('selection:cleared', () => this.renderSide());
    c.on('mouse:down', (o) => { blurInputs(); this.onDown(o); }); c.on('mouse:move', (o) => this.onMove(o)); c.on('mouse:up', () => this.onUp());
    c.on('mouse:dblclick', () => { if (this.tool === 'polygon') this.finishPolygon(); });
  }
  space() { return this.tab === 'head' ? 'head' : this.tab === 'weapon' ? 'weapon' : this.tab === 'clothes' ? 'clothes' : this.tab === 'vart' ? 'veh' : 'skill'; }
  spaceDef() { return this.tab === 'vart' ? vspace(this.v.base) : SPACE[this.space()]; }
  noCanvas() { return !!NOCANVAS[this.tab]; }
  isSkillTab(t) { return !!SKILL_TABS[t == null ? this.tab : t]; }
  skillOf(t) { const c = this.ch; return t === 'cmf' ? c.cmd.f : t === 'cmb' ? c.cmd.b : c.skills[t]; }
  setSkill(t, v) { const c = this.ch; if (t === 'cmf') c.cmd.f = v; else if (t === 'cmb') c.cmd.b = v; else c.skills[t] = v; }
  previewKey() { return PREVIEW_KEY; }
  newSkill() { return defaultSkill(); }
  nameField() { return $(this.el, '[data-k=name]').value || ''; }
  setNameField(v) { $(this.el, '[data-k=name]').value = v; }
  saveFileAs(name, data, mime) { return saveFile(safeName(name), data, mime); }
  bindCv(cv) { return bindCanvas(cv); }
  tabsList() {
    if (this.mode === 'veh') return VTABS;
    const t = TABS.slice(); if (this.ch && this.ch.cmd.f) t.push(['cmf', '↓→+공격']); if (this.ch && this.ch.cmd.b) t.push(['cmb', '↓←+공격']);
    return t;
  }
  renderTabs() {
    $(this.el, '[data-k=tabs]').innerHTML = this.tabsList().map((t) => `<button data-tab="${t[0]}"${t[0] === this.tab ? ' class="on"' : ''}>${t[1]}</button>`).join('');
    this.el.classList.toggle('sce-veh', this.mode === 'veh');
    this.el.querySelectorAll('[data-mode]').forEach((b) => b.classList.toggle('on', b.dataset.mode === this.mode));
    $(this.el, '.title').textContent = this.mode === 'veh' ? '탈것 편집기' : '캐릭터 편집기';
  }
  async setMode(m) {
    if (m === this.mode) return;
    if (!(await this.confirmDiscard())) return;
    this.commitCanvas(); this.dirty = false;
    if (m === 'veh') {
      const last = localStorage.getItem('sf2_vehed_last'), saved = loadVehicles().map(sanitizeVeh), v = last && saved.find((x) => x.id === last);
      await this.loadVeh(v || builtinVeh('car'), !!v);
      if (!v) showVehLibrary(this, false);
    } else {
      const lastId = localStorage.getItem('sf2_chared_last'), saved = loadChars().map(sanitize), c = lastId && saved.find((x) => x.id === lastId);
      await this.loadChar(c || blankChar('orange'), !!c);
    }
  }
  async loadVeh(v, saved) {
    this.mode = 'veh'; this.v = sanitizeVeh(JSON.parse(JSON.stringify(v))); if (v.builtin) this.v.builtin = true;
    this.savedOnce = !!saved; this.dirty = false; this.tab = 'vinfo';
    this.setNameField(this.v.name); this.renderTabs();
    this.updatePreviewChar(); await this.setTab('vinfo', true); this.updateTop();
  }
  runSim() {
    if (!this.opts.sim || this.simBusy) return;
    const go = async () => {
      if ((this.dirty || !this.savedOnce) && !(await this.save(false))) return;
      const key = this.ch.builtin ? this.ch.base : this.ch.id, opp = this.simOpp || 'orange', box = () => $(this.el, '[data-k=simres]');
      this.simBusy = true;
      try {
        const r = await this.opts.sim(key, opp, 10, (i, w) => { const b = box(); if (b) b.textContent = '대결 중… ' + i + '/10판 (이긴 판 ' + w + ')'; });
        this.simRes = '결과: ' + r.win + '승 ' + r.lose + '패' + (r.draw ? ' ' + r.draw + '무' : '') + ' — 승률 ' + Math.round(r.win / 10 * 100) + '% (상대: ' + pristine(opp).def.name + ', AI 어려움)';
      } catch (e) { this.simRes = '대결하다가 문제가 생겼어요'; }
      this.simBusy = false; const b = box(); if (b) b.textContent = this.simRes;
    };
    go();
  }
  fit() {
    const st = $(this.el, '.sfe-stage'), cw = st.clientWidth, chh = st.clientHeight;
    const big = $(this.el, '[data-k=big]'); big.width = cw; big.height = chh;
    if (this.noCanvas()) return;
    const S = this.spaceDef(), z = Math.min(cw / S.w, chh / S.h) * 0.94;
    this.canvas.setDimensions({ width: cw, height: chh });
    this.canvas.setViewportTransform([z, 0, 0, z, (cw - S.w * z) / 2, (chh - S.h * z) / 2]);
    this.canvas.requestRenderAll();
  }
  // 안내선은 그림 뒤에 그린다 (destination-over)
  drawGuide(g) {
    if (this.noCanvas() || !g) return;
    const S = this.spaceDef(), v = this.canvas.viewportTransform;
    g.save(); g.setTransform(v[0], v[1], v[2], v[3], v[4], v[5]);
    g.globalCompositeOperation = 'destination-over';
    const ox = S.ox, oy = S.oy, line = (x0, y0, x1, y1, w, c, dash) => { g.beginPath(); g.setLineDash(dash || []); g.moveTo(x0, y0); g.lineTo(x1, y1); g.lineWidth = w; g.strokeStyle = c; g.lineCap = 'round'; g.stroke(); g.setLineDash([]); };
    g.font = '700 16px sans-serif'; g.fillStyle = 'rgba(255,255,255,0.45)'; g.textAlign = 'center';
    const col = (this.ch && this.ch.color) || '#888';
    if (this.space() === 'head') {
      g.fillText('얼굴 앞쪽 →', ox + 190, oy - 230);
      g.beginPath(); g.arc(ox, oy, 100, 0, Math.PI * 2); g.globalAlpha = 0.6; g.lineWidth = 25; g.strokeStyle = col; g.stroke(); g.globalAlpha = 0.9; g.fillStyle = '#fff'; g.fill(); g.globalAlpha = 1;
      line(ox - 10, oy + 100, ox - 30, oy + 400, 25, col);
      line(ox - 25, oy + 220, ox + 120, oy + 320, 25, col);
      line(ox - 25, oy + 220, ox - 140, oy + 330, 25, col);
      line(ox - 260, oy, ox + 260, oy, 1, 'rgba(255,255,255,0.12)', [6, 6]); line(ox, oy - 300, ox, oy + 240, 1, 'rgba(255,255,255,0.12)', [6, 6]);
    } else if (this.space() === 'clothes') {
      g.fillText('얼굴 앞쪽 →   그림은 가장 가까운 뼈(몸통·팔·다리)에 붙어 움직여요', S.w / 2, 30);
      g.globalAlpha = 0.6; ctx.bind(new CanvasG(g));
      const d = DEFS[PREVIEW_KEY], keepL = d && d.look; if (d && keepL) d.look = Object.assign({}, keepL, { clothes: { shapes: [] } });
      figure(PO.IDLE, ox, oy, S.unit, PREVIEW_KEY, 1, null, true);
      if (d) d.look = keepL; g.globalAlpha = 1;
      line(0, oy, S.w, oy, 1, 'rgba(255,255,255,0.15)', [6, 6]);
    } else if (this.space() === 'veh') {
      drawVehGuide(this, g, S, CanvasG, ctx);
    } else if (this.space() === 'weapon') {
      g.fillText('손 ●   무기는 오른쪽(팔이 뻗는 방향)으로 그리세요', ox + 230, 40);
      line(ox - 170, oy + 40, ox, oy, 16, col); g.globalAlpha = 0.55; line(ox - 300, oy - 70, ox - 170, oy + 40, 16, col); g.globalAlpha = 1;
      g.beginPath(); g.arc(ox, oy, 12, 0, Math.PI * 2); g.fillStyle = '#ffe23c'; g.fill();
      g.globalAlpha = 0.18; ctx.bind(new CanvasG(g)); ctx.save(); ctx.translate(ox, oy); ctx.scale(2, 2); drawWeapon([0, 0, 0, 0, 0, 0, -80, 0, 0, 0], 'sword', 1); ctx.restore(); g.globalAlpha = 1;
      line(0, oy, S.w, oy, 1, 'rgba(255,255,255,0.12)', [6, 6]);
    } else {
      g.fillText('날아가는 방향 →', ox + 170, oy - 140);
      g.beginPath(); g.arc(ox, oy, 100, 0, Math.PI * 2); g.lineWidth = 2; g.setLineDash([8, 8]); g.strokeStyle = 'rgba(255,255,255,0.4)'; g.stroke(); g.setLineDash([]);
      g.fillText('크기 기준 원', ox, oy + 130);
      line(ox - 260, oy, ox + 260, oy, 1, 'rgba(255,255,255,0.12)', [6, 6]); line(ox, oy - 260, ox, oy + 260, 1, 'rgba(255,255,255,0.12)', [6, 6]);
    }
    g.fillStyle = '#20222c'; g.fillRect(0, 0, S.w, S.h);
    g.restore();
  }
  // ------------------------------------------------------------ 캐릭터 불러오기·탭
  async loadChar(ch, saved) {
    this.mode = 'char'; this.ch = sanitize(clone(ch)); if (ch.builtin) this.ch.builtin = true;
    this.savedOnce = !!saved; this.dirty = false; this.tab = 'info';
    $(this.el, '[data-k=name]').value = this.ch.name; this.renderTabs();
    await this.setTab('info', true);
    this.updatePreviewChar(); this.updateTop();
  }
  artRef(tab) {
    const ch = this.ch;
    if (tab === 'head') return ch.head;
    if (tab === 'weapon') return ch.weapon;
    if (tab === 'vart') return this.v.art;
    if (tab === 'clothes') return ch.look.clothes;
    const sk = this.isSkillTab(tab) ? this.skillOf(tab) : null; if (!sk) return null;
    if (!sk.art) sk.art = { fabric: null, shapes: [] };
    return sk.art;
  }
  async setTab(tab, force) {
    if (!force && tab === this.tab) return;
    this.commitCanvas();
    this.tab = tab;
    this.el.classList.toggle('sce-info', !!NOCANVAS[tab]);
    this.el.querySelectorAll('[data-tab]').forEach((b) => b.classList.toggle('on', b.dataset.tab === tab));
    this.history = []; this.redoStack = [];
    this.loading = true;
    this.canvas.discardActiveObject(); this.canvas.clear();
    const ref = !NOCANVAS[tab] && this.artRef(tab);
    if (ref && ref.fabric) { try { await this.canvas.loadFromJSON(ref.fabric); } catch (e) { /* 무시 */ } }
    this.loading = false;
    this.setTool('select');
    this.fit(); this.snapshot(); this.renderSide(); this.hint();
    $(this.el, '[data-k=count]').textContent = NOCANVAS[tab] ? '' : '도형 ' + this.canvas.getObjects().length + '개';
    if (this.tune) this.tune.build();
  }
  // 캔버스 내용을 캐릭터 데이터로 (Fabric JSON + 게임 다각형)
  commitCanvas() {
    if (!this.ch || this.noCanvas() || this.loading) return;
    const ref = this.artRef(this.tab); if (!ref) return;
    const objs = this.canvas.getObjects();
    ref.fabric = objs.length ? this.canvas.toObject() : null;
    ref.shapes = objs.length ? compileCanvas(this.canvas, this.spaceDef()) : [];
    if (this.tab === 'clothes') ref.shapes = boneify(ref.shapes);
  }
  changed() {
    if (this.loading) return;
    this.snapshot();
    if (this.tab === 'weapon' && this.canvas.getObjects().length && this.ch.weapon.mode !== 'art') { this.ch.weapon.mode = 'art'; if (!pristine(this.ch.base).info.wpn) this.ch.weapon.always = true; this.renderSide(); }
    const skc = this.isSkillTab() && this.skillOf(this.tab);
    if (skc && this.canvas.getObjects().length && skc.shape !== 'art') { skc.shape = 'art'; this.renderSide(); }
    this.commitCanvas(); this.markDirty(); this.updatePreviewChar();
    $(this.el, '[data-k=count]').textContent = this.noCanvas() ? '' : '도형 ' + this.canvas.getObjects().length + '개';
  }
  markDirty() { this.dirty = true; this.updateTop(); if (this.tune) this.tune.refresh(); }
  toggleTune() {
    if (this.tune) { this.tune.dispose(); this.tune = null; localStorage.setItem('sf2_tune', '0'); }
    else { this.tune = new TunePane(this, $(this.el, '.sfe-stage')); localStorage.setItem('sf2_tune', '1'); }
    const b = $(this.el, '[data-act=tune]'); if (b) b.classList.toggle('on', !!this.tune);
  }
  updateTop() {
    $(this.el, '[data-k=dirty]').textContent = this.dirty ? '● 저장 안 됨' : '';
    if (this.mode === 'veh') { const v = this.v; $(this.el, '[data-k=baseinfo]').textContent = v.builtin ? '기본 탈것 고치는 중' : '탈것 · 새로 만든 탈것'; return; }
    const b = this.ch.base, nm = pristine(b).def.name;
    $(this.el, '[data-k=baseinfo]').textContent = this.ch.builtin ? '기본 캐릭터 「' + nm + '」 고치는 중' : '기반 동작: ' + nm;
  }
  updatePreviewChar() { if (this.mode === 'veh') { this.v.name = this.nameField().slice(0, 10) || this.v.name; installVehicle(this.v, VKEY); return; } installChar(this.ch, PREVIEW_KEY); }
  // ------------------------------------------------------------ 되돌리기 (현재 그림판)
  snapshot() {
    if (this.loading || this.noCanvas()) return;
    const s = JSON.stringify(this.canvas.toObject());
    if (this.history[this.history.length - 1] === s) return;
    this.history.push(s); if (this.history.length > 60) this.history.shift(); this.redoStack = [];
  }
  async restore(s) {
    this.loading = true; await this.canvas.loadFromJSON(JSON.parse(s)); this.loading = false;
    this.canvas.requestRenderAll(); this.commitCanvas(); this.markDirty(); this.updatePreviewChar(); this.renderSide();
  }
  undo() { if (this.history.length < 2) return; this.redoStack.push(this.history.pop()); this.restore(this.history[this.history.length - 1]); }
  redo() { const s = this.redoStack.pop(); if (!s) return; this.history.push(s); this.restore(s); }
  // ------------------------------------------------------------ 도구
  setTool(t) {
    if (this.tool === 'polygon' && t !== 'polygon') this.cancelPolygon();
    this.tool = t; const c = this.canvas;
    c.isDrawingMode = t === 'draw';
    if (t === 'draw') { c.freeDrawingBrush.color = this.brush.color; c.freeDrawingBrush.width = this.brush.width; }
    c.selection = t === 'select'; c.skipTargetFind = t !== 'select' && t !== 'erase'; c.defaultCursor = t === 'select' ? 'default' : 'crosshair';
    c.getObjects().forEach((o) => { o.hoverCursor = t === 'erase' ? 'not-allowed' : null; });
    if (t === 'erase') c.discardActiveObject();
    this.el.querySelectorAll('[data-tool]').forEach((b) => b.classList.toggle('on', b.dataset.tool === t));
    this.hint();
  }
  hint() {
    const H = {
      info: '이름·색·설명을 고르고 가운데 미리보기로 확인하세요. 위의 탭에서 머리 장식·무기·기술을 꾸밀 수 있어요.',
      select: '도형을 눌러 고르고 끌어서 옮겨요. 모서리 점으로 크기·회전. Delete 지우기, Ctrl+D 복제',
      rect: '끌어서 사각형', round: '끌어서 둥근 사각형', circle: '끌어서 원', ellipse: '끌어서 타원', triangle: '끌어서 삼각형', star: '끌어서 별',
      erase: '지울 도형을 누르면 바로 지워져요 (Ctrl+Z 로 되돌리기)', polygon: '점을 하나씩 찍고 Enter 나 두 번 눌러 완성 (Esc 취소)', line: '끌어서 선', draw: '펜으로 자유롭게 그려요 (오른쪽에서 색·굵기)'
    };
    $(this.el, '[data-k=hint]').textContent = this.noCanvas() ? (this.mode === 'veh' ? '탈것의 색·크기·능력치·무기를 고르고 가운데 미리보기로 확인하세요. 「그림」 탭에서 탈것 위에 직접 그릴 수 있어요.' : H.info) : H[this.tool] || '';
  }
  scenePt(e) { const p = this.canvas.getScenePoint(e); return { x: p.x, y: p.y }; }
  style(extra) { return { fill: this.fill, stroke: this.strokeWidth > 0 ? this.stroke : null, strokeWidth: this.strokeWidth, strokeLineJoin: 'round', ...(extra || {}) }; }
  onDown(o) {
    if (this.tool === 'erase') { const t = o.target; if (t && this.canvas.getObjects().indexOf(t) >= 0) { this.canvas.remove(t); this.canvas.discardActiveObject(); this.canvas.requestRenderAll(); this.changed(); this.renderSide(); } return; }
    if (this.noCanvas() || this.tool === 'select' || this.tool === 'draw') return;
    const p = this.scenePt(o.e);
    if (this.tool === 'polygon') { this.addPolyPoint(p); return; }
    this.drag = { x: p.x, y: p.y, obj: null };
  }
  onMove(o) {
    if (this.tool === 'polygon' && this.polyPts) { const p = this.scenePt(o.e); this.polyHover = p; this.updatePolyPreview(); return; }
    if (!this.drag) return;
    const p = this.scenePt(o.e), d = this.drag, x = Math.min(d.x, p.x), y = Math.min(d.y, p.y), w = Math.abs(p.x - d.x), h = Math.abs(p.y - d.y);
    if (!d.obj && w + h < 4) return;
    const c = this.canvas;
    if (d.obj) c.remove(d.obj);
    const t = this.tool; let ob;
    if (t === 'rect' || t === 'round') ob = new Rect({ left: x, top: y, width: Math.max(2, w), height: Math.max(2, h), ...this.style(t === 'round' ? { rx: Math.min(w, h) * 0.25, ry: Math.min(w, h) * 0.25 } : {}) });
    else if (t === 'circle') { const r = Math.max(w, h) / 2; ob = new Circle({ left: d.x + (p.x < d.x ? -r * 2 : 0), top: d.y + (p.y < d.y ? -r * 2 : 0), radius: Math.max(1, r), ...this.style() }); }
    else if (t === 'ellipse') ob = new Ellipse({ left: x, top: y, rx: Math.max(1, w / 2), ry: Math.max(1, h / 2), ...this.style() });
    else if (t === 'triangle') ob = new Triangle({ left: x, top: y, width: Math.max(2, w), height: Math.max(2, h), ...this.style() });
    else if (t === 'star') { const r = Math.max(4, Math.max(w, h) / 2); ob = new Polygon(starPts(r, r * 0.45, 5, x + w / 2, y + h / 2), this.style()); }
    else if (t === 'line') ob = new Line([d.x, d.y, p.x, p.y], { stroke: this.stroke, strokeWidth: Math.max(2, this.strokeWidth), strokeLineCap: 'round' });
    if (ob) { ob.set({ selectable: false, evented: false }); c.add(ob); d.obj = ob; c.requestRenderAll(); }
  }
  onUp() {
    const d = this.drag; this.drag = null;
    if (!d || !d.obj) return;
    d.obj.set({ selectable: true, evented: true }); d.obj.setCoords();
    this.setTool('select'); this.canvas.setActiveObject(d.obj); this.canvas.requestRenderAll(); this.changed(); this.renderSide();
  }
  addPolyPoint(p) {
    if (!this.polyPts) this.polyPts = [];
    const f = this.polyPts[0];
    if (f && this.polyPts.length > 2 && Math.hypot(p.x - f.x, p.y - f.y) < 12 / this.canvas.getZoom()) { this.finishPolygon(); return; }
    this.polyPts.push(p); this.updatePolyPreview();
  }
  updatePolyPreview() {
    const c = this.canvas; if (this.polyLine) c.remove(this.polyLine);
    const pts = (this.polyPts || []).concat(this.polyHover ? [this.polyHover] : []);
    if (pts.length < 2) { this.polyLine = null; c.requestRenderAll(); return; }
    this.polyLine = new Polygon(pts.map((q) => ({ x: q.x, y: q.y })), { fill: 'rgba(255,226,60,0.15)', stroke: '#ffe23c', strokeWidth: 2 / c.getZoom(), selectable: false, evented: false, objectCaching: false });
    c.add(this.polyLine); c.requestRenderAll();
  }
  cancelPolygon() { if (this.polyLine) this.canvas.remove(this.polyLine); this.polyLine = null; this.polyPts = null; this.polyHover = null; this.canvas.requestRenderAll(); }
  finishPolygon() {
    const pts = this.polyPts; this.cancelPolygon();
    if (!pts || pts.length < 3) return;
    const ob = new Polygon(pts.map((q) => ({ x: q.x, y: q.y })), this.style());
    this.canvas.add(ob); this.setTool('select'); this.canvas.setActiveObject(ob); this.changed(); this.renderSide();
  }
  selected() { const a = this.canvas.getActiveObject(); if (!a) return []; return a instanceof ActiveSelection ? a.getObjects() : [a]; }
  async insertTemplate(id) {
    const t = templates(this.space(), this.spaceDef()).find((x) => x[0] === id); if (!t) return;
    const objs = t[1] === undefined ? [] : t[2]();
    objs.forEach((o) => this.canvas.add(o));
    this.canvas.discardActiveObject();
    if (objs.length > 1) this.canvas.setActiveObject(new ActiveSelection(objs, { canvas: this.canvas })); else if (objs[0]) this.canvas.setActiveObject(objs[0]);
    this.canvas.requestRenderAll(); this.changed(); this.renderSide();
  }
  async copySel(dx) {
    const sel = this.selected(); if (!sel.length) return;
    const out = [];
    for (const o of sel) { const c = await o.clone(); out.push(c); }
    this.canvas.discardActiveObject();
    out.forEach((c) => { c.set({ left: c.left + (dx || 20), top: c.top + (dx || 20) }); this.canvas.add(c); });
    if (out.length > 1) this.canvas.setActiveObject(new ActiveSelection(out, { canvas: this.canvas })); else this.canvas.setActiveObject(out[0]);
    this.canvas.requestRenderAll(); this.changed();
  }
  deleteSel() { const sel = this.selected(); if (!sel.length) return; this.canvas.discardActiveObject(); sel.forEach((o) => this.canvas.remove(o)); this.canvas.requestRenderAll(); this.changed(); this.renderSide(); }
  arrange(op) {
    const a = this.canvas.getActiveObject(); if (!a) return; const c = this.canvas;
    const sel = this.selected();
    if (op === 'front') sel.forEach((o) => c.bringObjectToFront(o)); else if (op === 'back') sel.slice().reverse().forEach((o) => c.sendObjectToBack(o));
    else if (op === 'up') sel.forEach((o) => c.bringObjectForward(o)); else if (op === 'down') sel.forEach((o) => c.sendObjectBackwards(o));
    else if (op === 'flipX') a.set({ flipX: !a.flipX }); else if (op === 'flipY') a.set({ flipY: !a.flipY });
    else if (op === 'group' && a instanceof ActiveSelection) { const objs = a.getObjects(); c.discardActiveObject(); objs.forEach((o) => c.remove(o)); const g = new Group(objs); c.add(g); c.setActiveObject(g); }
    else if (op === 'ungroup' && a instanceof Group && !(a instanceof ActiveSelection)) { const objs = a.removeAll(); c.remove(a); objs.forEach((o) => c.add(o)); c.setActiveObject(new ActiveSelection(objs, { canvas: c })); }
    c.requestRenderAll(); this.changed(); this.renderSide();
  }
  applyProp(k, v) {
    const sel = this.selected();
    const each = (o, f) => { if (o instanceof Group) o.getObjects().forEach((q) => each(q, f)); else f(o); };
    if (k === 'fill') { this.fill = v; sel.forEach((o) => each(o, (q) => { if (q.constructor.type !== 'Line' && q.constructor.type !== 'Path') q.set({ fill: v }); else if (q.constructor.type === 'Path' && q.fill) q.set({ fill: v }); })); }
    else if (k === 'nofill') sel.forEach((o) => each(o, (q) => q.set({ fill: null })));
    else if (k === 'stroke') { this.stroke = v; sel.forEach((o) => each(o, (q) => q.set({ stroke: v }))); }
    else if (k === 'strokeWidth') { this.strokeWidth = +v; sel.forEach((o) => each(o, (q) => q.set({ strokeWidth: +v }))); }
    else if (k === 'opacity') sel.forEach((o) => o.set({ opacity: +v }));
    this.canvas.requestRenderAll();
    if (sel.length) this.changed();
  }
  // ------------------------------------------------------------ 오른쪽 패널
  renderSide() {
    const side = $(this.el, '[data-k=side]'), ch = this.ch; if (!ch) return;
    let h = '';
    const pv = '<canvas class="sce-pv" data-k="pv" width="320" height="200"></canvas>';
    if (this.mode === 'veh' && this.tab !== 'vart') { side.innerHTML = vehSide(this); bindVehSide(this, side); return; }
    if (this.tab === 'look' || this.tab === 'stats' || this.tab === 'moves') {
      side.innerHTML = this.tab === 'look' ? lookPanel(this) : this.tab === 'stats' ? statsPanel(this) : movesPanel(this);
      this.bindSide(side); bindPanels(this, side); return;
    }
    if (this.tab === 'vart') h += vehSide(this);
    if (this.tab === 'info') {
      const bases = BUILTIN.map((k) => [k, pristine(k).def.name]);
      h += `<h3>기본 정보</h3>
        <div class="sfe-row"><label>기반 동작</label><select data-f="base"${ch.builtin ? ' disabled' : ''}>${opts(bases, ch.base)}</select></div>
        <div class="sce-note">${ch.builtin ? '기본 캐릭터를 고치는 중이에요. 이름·색·그림·기술을 바꿀 수 있고 「원래대로」로 되돌릴 수 있어요.' : '걷기·점프·약공격·강공격·필살기는 기반 캐릭터의 동작을 써요.'}</div>
        <div class="sfe-row"><label>몸 색</label><input type="color" data-f="color" value="${ch.color}"> <label style="min-width:auto">배경</label><input type="color" data-f="bg" value="${ch.bg}"></div>
        <div class="sfe-row"><label>이름 색</label><input type="color" data-f="nameColor" value="${ch.nameColor}"> <label style="min-width:auto">기운</label><input type="color" data-f="aura" value="${ch.aura}"></div>
        <div class="sfe-row sce-sw">${SWATCH.map((c) => `<span class="sfe-sw" data-body="${c}" style="background:${c}" title="몸 색"></span>`).join('')}</div>
        <div class="sfe-row"><label>한 줄 설명</label><input data-f="desc" maxlength="40" style="flex:1" value="${esc(ch.desc)}"></div>
        <div class="sfe-row"><label>무기 설명</label><input data-f="weaponText" maxlength="40" style="flex:1" value="${esc(ch.weaponText)}"></div>
        ${ch.builtin ? '<div class="sfe-row"><button data-do="reset" class="warn">↺ 원래대로 되돌리기</button></div>' : ''}
        <h3>기술 목록</h3><div class="sce-moves">${this.movesText().map((t) => '<div>' + esc(t) + '</div>').join('')}</div>`;
    } else {
      const sp = this.space(), sel = this.selected(), o = sel[0];
      if (this.tab === 'head') {
        h += `<h3>머리 장식</h3>${pv}
          <div class="sce-note">머리(흰 원)에 씌울 모자·가면·뿔 등을 그려요. 오른쪽이 얼굴 앞쪽이에요.</div>
          ${ch.base === 'mecha' || ch.base === 'replica' || ch.base === 'bomber' || ch.base === 'water' || ch.base === 'assassin' || ch.base === 'gravity' ? `<div class="sfe-row"><label><input type="checkbox" data-f="hideBase"${ch.head.hideBase ? ' checked' : ''}> ${ch.base === 'mecha' ? '메카 헬멧' : ch.base === 'bomber' ? '폭탄 머리·심지' : '래플리커 머리띠'} 숨기기</label></div>` : ''}`;
      } else if (this.tab === 'clothes') {
        h += `<h3>옷</h3>${pv}<div class="sce-note">몸 위에 띠·목도리·조끼·장갑·신발 등을 그려요. 도형 하나는 가장 가까운 뼈(몸통·팔·다리)에 붙어 같이 움직여요 — 팔과 다리는 따로따로 그리세요.</div>`;
      } else if (this.tab === 'vart') {
        h += '';
      } else if (this.tab === 'weapon') {
        const w = ch.weapon;
        h += `<h3>무기</h3>${pv}
          <div class="sfe-row"><label>무기</label><select data-f="wmode">${opts([['base', '원래 무기'], ['preset', '다른 무기 고르기'], ['art', '직접 그린 무기'], ['none', '무기 없음']], w.mode)}</select></div>
          ${w.mode === 'preset' ? `<div class="sfe-row"><label>고르기</label><select data-f="wpreset">${opts(WEAPON_PRESETS, w.preset)}</select></div>` : ''}
          ${w.mode === 'preset' || w.mode === 'art' ? `<div class="sfe-row"><label><input type="checkbox" data-f="walways"${w.always ? ' checked' : ''}> 항상 들고 있기</label></div>` : ''}
          <div class="sce-note">그리기 시작하면 「직접 그린 무기」로 바뀌어요. 무기를 쓰는 공격 때 보이고, 「항상 들고 있기」를 켜면 늘 보여요. 판정 거리는 그대로예요.</div>`;
      } else {
        h += this.skillPanel(pv);
      }
      if (this.isSkillTab() && !this.skillOf(this.tab)) { side.innerHTML = h; this.bindSide(side); return; }
      h += `<h3>그림 템플릿</h3><div class="sfe-grid sce-tpl">${templates(sp, this.spaceDef()).map((t) => `<button data-tpl="${t[0]}">${t[1]}</button>`).join('')}</div>`;
      h += `<h3>${sel.length ? sel.length + '개 고름' : '새 도형'}</h3>
        <div class="sfe-row"><label>채우기</label><input type="color" data-p="fill" value="${o && typeof o.fill === 'string' && o.fill[0] === '#' ? o.fill.slice(0, 7) : this.fill}"><button data-p="nofill">채우기 없음</button></div>
        <div class="sfe-row sce-sw">${SWATCH.map((c) => `<span class="sfe-sw" data-swf="${c}" style="background:${c}"></span>`).join('')}</div>
        <div class="sfe-row"><label>선 색</label><input type="color" data-p="stroke" value="${o && typeof o.stroke === 'string' && o.stroke[0] === '#' ? o.stroke.slice(0, 7) : this.stroke}">
          <label style="min-width:auto">굵기</label><input type="range" min="0" max="30" step="1" data-p="strokeWidth" value="${o ? o.strokeWidth || 0 : this.strokeWidth}" style="width:90px"></div>
        ${sel.length ? `<div class="sfe-row"><label>투명도</label><input type="range" min="0.1" max="1" step="0.05" data-p="opacity" value="${o.opacity == null ? 1 : o.opacity}" style="width:150px"></div>
        <div class="sfe-grid"><button data-ar="front">맨 앞</button><button data-ar="up">앞으로</button><button data-ar="down">뒤로</button><button data-ar="back">맨 뒤</button>
          <button data-ar="flipX">↔ 뒤집기</button><button data-ar="flipY">↕ 뒤집기</button><button data-ar="group">묶기</button><button data-ar="ungroup">풀기</button>
          <button data-do="dup">복제</button><button data-do="del" class="warn">지우기</button></div>` : ''}
        <h3>펜</h3><div class="sfe-row"><label>색</label><input type="color" data-b="color" value="${this.brush.color}"><label style="min-width:auto">굵기</label><input type="range" min="2" max="40" data-b="width" value="${this.brush.width}" style="width:110px"></div>
        <div class="sfe-row"><button data-do="clear" class="warn">이 그림 모두 지우기</button></div>`;
    }
    side.innerHTML = h;
    this.bindSide(side);
  }
  skillPanel(pv) {
    const slot = this.tab, lab = SKILL_LABEL[slot], sk = this.skillOf(slot), cmd = slot === 'cmf' || slot === 'cmb';
    const orig = cmd ? '' : pristine(this.ch.base).info.moves[slot === 's' ? 3 : slot === 'us' ? 4 : 5];
    let h = `<h3>${lab} 기술</h3>${pv}
      <div class="sfe-row"><label>쓸 기술</label><select data-f="skuse">${opts(cmd ? [['orig', '없음'], ['new', '기술 만들기']] : [['orig', '원래 기술'], ['new', '새 기술 만들기']], sk ? 'new' : 'orig')}</select></div>`;
    if (!sk) return h + (cmd ? '<div class="sce-note">이 커맨드 기술은 쓰지 않아요.</div>' : `<div class="sce-note">지금은 원래 기술을 써요 — ${esc(orig.replace(/^[^:]*:\s*/, ''))}</div>`);
    const nod = NODMG_KINDS.indexOf(sk.kind) >= 0, multi = MULTI_KINDS.indexOf(sk.kind) >= 0, shaped = ['shot', 'drop', 'rise', 'burst', 'trap'].indexOf(sk.kind) >= 0;
    const rng = (k, lo, hi, st, unit) => `<div class="sfe-row"><label>${unit}</label><input type="range" min="${lo}" max="${hi}" step="${st}" data-s="${k}" value="${sk[k]}" style="flex:1"><b data-v="${k}" style="width:34px;text-align:right">${sk[k]}</b></div>`;
    h += `<div class="sfe-row"><label>이름</label><input data-s="name" maxlength="16" style="flex:1" value="${esc(sk.name)}"></div>
      <div class="sfe-row"><label>종류</label><select data-s="kind">${opts(SKILL_KINDS, sk.kind)}</select></div>
      <div class="sce-note">${esc((SKILL_KINDS.find((k) => k[0] === sk.kind) || [])[2] || '')}</div>
      <div class="sfe-row">${shaped ? `<label>모양</label><select data-s="shape">${opts(SKILL_SHAPES, sk.shape)}</select>` : '<label>색</label>'}<input type="color" data-s="color" value="${sk.color}"></div>
      ${shaped ? rng('size', 10, 70, 1, '크기') : ''}${nod ? '' : rng('dmg', 5, 150, 1, '데미지')}
      ${sk.kind === 'shot' ? rng('speed', 4, 32, 1, '속도') + `<div class="sfe-row"><label>궤도</label><select data-s="path">${opts(SKILL_PATHS, sk.path)}</select></div>` : ''}
      ${multi ? rng('count', 1, 3, 1, '개수') : ''}
      ${nod ? '' : `<div class="sfe-row"><label>효과</label><select data-s="effect">${opts(SKILL_EFFECTS, sk.effect)}</select></div>`}
      <div class="sfe-row"><label>소리</label><select data-s="sound">${opts(SKILL_SOUNDS, sk.sound)}</select>${nod ? '' : `<label style="min-width:auto">글자</label><input data-s="word" maxlength="6" style="width:70px" value="${esc(sk.word)}">`}</div>
      ${skillExtraRows(sk)}
      ${shaped ? '<div class="sce-note">모양을 「직접 그린 그림」으로 하면 가운데 그림판의 그림이 날아가요. 그리기 시작하면 자동으로 바뀌어요.</div>' : ''}`;
    return h;
  }
  movesText() { const c = CINFO[PREVIEW_KEY]; return c ? c.moves : []; }
  bindSide(side) {
    const ch = this.ch;
    const on = (sel, ev, fn) => side.querySelectorAll(sel).forEach((x) => x.addEventListener(ev, () => fn(x)));
    on('[data-f]', 'input', (x) => {
      const k = x.dataset.f, v = x.type === 'checkbox' ? x.checked : x.value;
      if (k === 'base') { const nb = blankChar(v); ch.base = v; if (!this.touchedColor) { ch.color = nb.color; ch.bg = nb.bg; ch.nameColor = nb.nameColor; ch.aura = nb.aura; ch.desc = nb.desc; ch.weaponText = nb.weaponText; } this.renderSide(); }
      else if (k === 'hideBase') ch.head.hideBase = v;
      else if (k === 'wmode') { ch.weapon.mode = v; if (v !== 'base' && v !== 'none' && !pristine(ch.base).info.wpn && !ch.weapon.always) ch.weapon.always = true; this.renderSide(); }
      else if (k === 'wpreset') ch.weapon.preset = v;
      else if (k === 'walways') ch.weapon.always = v;
      else if (k === 'skuse') { this.setSkill(this.tab, v === 'new' ? defaultSkill() : null); this.setTab(this.tab, true); }
      else { ch[k] = v; if (k === 'color' || k === 'bg') this.touchedColor = true; }
      this.markDirty(); this.updatePreviewChar();
      if (k === 'desc' || k === 'weaponText' || k === 'color' || k === 'bg' || k === 'nameColor' || k === 'aura') return;
      if (this.tab === 'info' && k !== 'base') this.refreshMoves();
    });
    on('[data-body]', 'click', (x) => { ch.color = x.dataset.body; this.touchedColor = true; this.markDirty(); this.updatePreviewChar(); this.renderSide(); });
    on('[data-s]', 'input', (x) => {
      const sk = this.skillOf(this.tab); if (!sk) return; const k = x.dataset.s;
      sk[k] = x.type === 'range' ? +x.value : x.value;
      const vb = side.querySelector(`[data-v="${k}"]`); if (vb) vb.textContent = x.value + (k === 'crit' ? '%' : '');
      Object.assign(sk, sanitizeSkill(sk), { art: sk.art });
      this.markDirty(); this.updatePreviewChar();
      if (k === 'kind' || k === 'shape' || k === 'effect') this.renderSide();
    });
    on('input[type=range][data-s]', 'change', () => this.renderSide());
    on('[data-p]', 'input', (x) => this.applyProp(x.dataset.p, x.value));
    on('button[data-p]', 'click', (x) => this.applyProp(x.dataset.p, true));
    on('[data-swf]', 'click', (x) => { this.applyProp('fill', x.dataset.swf); this.renderSide(); });
    on('[data-b]', 'input', (x) => { this.brush[x.dataset.b] = x.dataset.b === 'width' ? +x.value : x.value; this.canvas.freeDrawingBrush.color = this.brush.color; this.canvas.freeDrawingBrush.width = this.brush.width; });
    on('[data-tpl]', 'click', (x) => this.insertTemplate(x.dataset.tpl));
    on('[data-ar]', 'click', (x) => this.arrange(x.dataset.ar));
    on('[data-do]', 'click', async (x) => {
      const d = x.dataset.do;
      if (d === 'dup') this.copySel(20); else if (d === 'del') this.deleteSel();
      else if (d === 'clear') { if (await this.ask('이 그림판의 도형을 모두 지울까요?', '모두 지우기')) { this.canvas.clear(); this.changed(); this.renderSide(); } }
      else if (d === 'reset') {
        if (await this.ask('「' + pristine(ch.base).def.name + '」을(를) 원래대로 되돌릴까요? 고친 내용이 사라져요.', '되돌리기')) {
          deleteChar(ch.base); const b = blankChar(ch.base); b.id = ch.base; b.builtin = true; b.name = pristine(ch.base).def.name; this.loadChar(b, false); this.toast('원래대로 되돌렸어요');
        }
      }
    });
  }
  refreshMoves() { const m = $(this.el, '.sce-moves'); if (m) m.innerHTML = this.movesText().map((t) => '<div>' + esc(t) + '</div>').join(''); }
  // ------------------------------------------------------------ 미리보기 그리기
  drawPreviews() {
    if (!DEFS[PREVIEW_KEY]) return;
    const big = $(this.el, '[data-k=big]');
    if (this.mode === 'veh') { if (this.noCanvas() && big.width) drawVehShowcase(this, big, bindCanvas); const pv0 = $(this.el, '[data-k=pv]'); if (pv0) drawVehMini(this, pv0, bindCanvas); return; }
    if (this.noCanvas() && big.width) this.drawShowcase(big);
    const pv = $(this.el, '[data-k=pv]');
    if (pv) { if (this.isSkillTab()) this.drawSkillDemo(pv, this.tab); else this.drawMini(pv); }
  }
  bgFill(c2, w, h) {
    const g = c2.createLinearGradient(0, 0, 0, h); g.addColorStop(0, this.ch.bg); g.addColorStop(1, '#14151c');
    c2.fillStyle = g; c2.fillRect(0, 0, w, h);
    c2.strokeStyle = 'rgba(255,255,255,0.35)'; c2.lineWidth = 2; c2.beginPath(); c2.moveTo(0, h * 0.82); c2.lineTo(w, h * 0.82); c2.stroke();
  }
  // 기본 정보 탭: 크게 서서 움직이는 모습
  drawShowcase(cv) {
    const c2 = bindCanvas(cv), w = cv.width, h = cv.height; this.bgFill(c2, w, h);
    const s = Math.min(w / 900, h / 560) * 0.92, gy = h * 0.84, t = this.t % 360, mv = DEFS[PREVIEW_KEY].moves;
    let pose, wpn = null, act = '';
    if (t < 90) pose = lerpPose(PO.IDLE, PO.IDLE2, (Math.sin(t / 12) + 1) / 2);
    else if (t < 150) pose = PO['WALK' + (1 + Math.floor(t / 7) % 4)];
    else if (t < 150 + mv.h.total) { const f = t - 150; pose = poseAt(mv.h.anim, f); wpn = mv.h.wpn || null; act = '강공격'; }
    else if (t < 220) pose = lerpPose(PO.IDLE, PO.IDLE2, 0.5);
    else if (t < 220 + mv.s.total) { pose = poseAt(mv.s.anim, t - 220); act = '특수'; }
    else { pose = PO[CINFO[PREVIEW_KEY].pose] || PO.IDLE; act = '선택 화면 자세'; }
    wpn = act === '선택 화면 자세' ? CINFO[PREVIEW_KEY].wpn : weaponFor(PREVIEW_KEY, wpn);
    figure(pose, w * 0.5, gy, s, PREVIEW_KEY, 1, wpn);
    c2.font = '900 ' + Math.round(48 * s) + "px 'Malgun Gothic',sans-serif"; c2.textAlign = 'center';
    c2.lineWidth = 8 * s; c2.strokeStyle = '#000'; c2.strokeText(this.ch.name, w * 0.5, 30 + 44 * s); c2.fillStyle = this.ch.nameColor; c2.fillText(this.ch.name, w * 0.5, 30 + 44 * s);
    c2.font = '700 ' + Math.round(20 * s) + "px 'Malgun Gothic',sans-serif"; c2.fillStyle = '#e6e6ee'; c2.fillText(this.ch.desc, w * 0.5, 30 + 78 * s);
    if (act) { c2.fillStyle = 'rgba(255,255,255,0.6)'; c2.fillText(act, w * 0.5, gy + 40 * s); }
    // 선택 화면 칸처럼 작게
    const r = 112 * s * 0.6, bx = 24, by = h - r - 24;
    c2.fillStyle = '#fdfdfb'; c2.fillRect(bx, by, r, r); c2.strokeStyle = '#ffe23c'; c2.lineWidth = 4; c2.strokeRect(bx, by, r, r);
    figure(PO[CINFO[PREVIEW_KEY].pose] || PO.IDLE, bx + r / 2, by + r - 10, r / 560, PREVIEW_KEY, 1, CINFO[PREVIEW_KEY].wpn);
    c2.font = '700 14px sans-serif'; c2.fillStyle = 'rgba(255,255,255,0.7)'; c2.textAlign = 'left'; c2.fillText('선택 화면 모습', bx, by - 8);
  }
  // 머리·무기 탭: 작은 미리보기 (공격 자세를 번갈아)
  drawMini(cv) {
    const c2 = bindCanvas(cv), w = cv.width, h = cv.height; this.bgFill(c2, w, h);
    const t = this.t % 160, mv = DEFS[PREVIEW_KEY].moves, gy = h * 0.82;
    let pose, wpn = null;
    if (t < 70) pose = lerpPose(PO.IDLE, PO.IDLE2, (Math.sin(t / 10) + 1) / 2);
    else { const f = Math.min(mv.h.total, t - 70); pose = poseAt(mv.h.anim, f); wpn = mv.h.wpn || null; }
    figure(pose, w * 0.32, gy, 0.48, PREVIEW_KEY, 1, weaponFor(PREVIEW_KEY, wpn));
    if (this.tab === 'head') {
      const hp = PO.IDLE, k = 1.5, headY = -hp.hy + hp.p[3];
      c2.save(); c2.beginPath(); c2.rect(w * 0.58, 6, w * 0.4, h - 12); c2.clip();
      c2.fillStyle = 'rgba(0,0,0,0.25)'; c2.fillRect(w * 0.58, 6, w * 0.4, h - 12);
      figure(hp, w * 0.78 + hp.p[2] * k, h * 0.5 - headY * k, k, PREVIEW_KEY, -1, null); c2.restore();
    } else figure(PO.IDLE, w * 0.75, gy, 0.48, PREVIEW_KEY, -1, weaponFor(PREVIEW_KEY, 'sword') === '@art' || this.ch.weapon.mode === 'preset' ? weaponFor(PREVIEW_KEY, 'sword') : null);
  }
  // 기술 탭: 기술 쓰는 모습 반복
  drawSkillDemo(cv, slot) {
    const c2 = bindCanvas(cv), w = cv.width, h = cv.height; this.bgFill(c2, w, h);
    const sk = this.skillOf(slot), mv = DEFS[PREVIEW_KEY].moves[slot], gy = h * 0.82, sc = 0.42, cx0 = 50;
    let cx = cx0;
    const tx = w - 60;
    figure(PO.IDLE, tx, gy, sc, 'orange', -1, null);
    if (!sk || !mv) { const f = this.t % 70; figure(mv ? poseAt(mv.anim, Math.min(f, mv.total)) : PO.IDLE, cx, gy, sc, PREVIEW_KEY, 1, null); c2.font = '700 14px sans-serif'; c2.fillStyle = 'rgba(255,255,255,0.7)'; c2.textAlign = 'center'; c2.fillText('원래 기술', w / 2, 24); return; }
    const L = 120, t = this.t % L, f = Math.min(mv.total, t);
    if (sk.kind === 'dash' || sk.kind === 'grab') cx = cx0 + Math.min(1, f / 20) * (sk.kind === 'dash' ? tx - cx0 - 70 : tx - cx0 - 90);
    if (sk.kind === 'warp' && f >= 8) { cx = tx + 50; }
    figure(poseAt(mv.anim, f), cx, gy, sc, PREVIEW_KEY, sk.kind === 'warp' && f >= 8 ? -1 : 1, null);
    if (NODMG_KINDS.indexOf(sk.kind) >= 0 || sk.kind === 'dash' || sk.kind === 'grab' || sk.kind === 'warp' || sk.kind === 'trap') {
      const el2 = t - ((mv.spawn && mv.spawn.f) || 6);
      if (el2 >= 0 && sk.kind === 'trap') for (let i = 0; i < sk.count; i++) { const x = cx0 + (150 + i * 120) * sc; c2.fillStyle = sk.color; c2.beginPath(); c2.moveTo(x - 16, gy); c2.lineTo(x, gy - 14); c2.lineTo(x + 16, gy); c2.closePath(); c2.fill(); }
      if (el2 >= 0 && sk.kind === 'reflect' && el2 < 60) { c2.strokeStyle = sk.color; c2.lineWidth = 4; c2.beginPath(); c2.arc(cx, gy - 70, 70, 0, Math.PI * 2); c2.stroke(); }
      if (el2 >= 0 && sk.kind === 'clone') { c2.globalAlpha = 0.6; figure(PO.IDLE, cx + 60, gy, sc, PREVIEW_KEY, 1, null); c2.globalAlpha = 1; }
      if (el2 >= 0 && sk.kind === 'buff') { c2.globalAlpha = 0.35 + 0.2 * Math.sin(this.t * 0.4); c2.fillStyle = sk.color; c2.beginPath(); c2.ellipse(cx, gy - 70, 50, 90, 0, 0, Math.PI * 2); c2.fill(); c2.globalAlpha = 1; }
      c2.font = '700 14px sans-serif'; c2.fillStyle = 'rgba(255,255,255,0.75)'; c2.textAlign = 'center'; c2.fillText(sk.name + (NODMG_KINDS.indexOf(sk.kind) >= 0 ? '' : ' · 데미지 ' + sk.dmg), w / 2, 22);
      return;
    }
    const r = sk.size * sc, st = mv.spawn.f, el = t - st;
    const vis = (x, y, rad, dir, rot) => { if (sk.shape === 'art' && sk.art && sk.art.shapes && sk.art.shapes.length) drawSkillArt(sk.art.shapes, x, y, rad, dir, rot); else drawSkillShape(sk.shape === 'art' ? 'orb' : sk.shape, sk.color, x, y, rad, dir, this.t); };
    if (el < 0) return;
    if (sk.kind === 'shot') {
      for (let i = 0; i < sk.count; i++) {
        const e2 = el - (sk.path === 'straight' ? i * 5 : i * 8); if (e2 < 0) continue;
        const x = cx + 50 + e2 * sk.speed * sc; if (x > tx + 10) continue;
        let y = gy - 255 * sc + (sk.path === 'straight' && sk.count > 1 ? (i - (sk.count - 1) / 2) * r * 1.6 : 0), rot = 0;
        if (sk.path === 'arc') { const vy0 = -11 - i * 2.5; y += (vy0 * e2 + 0.55 * e2 * e2 / 2) * sc; if (y > gy) continue; rot = Math.atan2(vy0 + 0.55 * e2, sk.speed); }
        else if (sk.path === 'wave') y += Math.sin(e2 * 0.17) * 48 * sc;
        vis(x, y, r, 1, rot);
      }
    } else if (sk.kind === 'drop' || sk.kind === 'rise') {
      for (let i = 0; i < sk.count; i++) {
        const e2 = el - i * 9, x = tx + (i - (sk.count - 1) / 2) * Math.max(120, sk.size * 3.2) * sc; if (e2 < 0) continue;
        if (sk.kind === 'drop') {
          c2.globalAlpha = 0.5; c2.strokeStyle = sk.color; c2.lineWidth = 3; c2.setLineDash([6, 5]); c2.beginPath(); c2.ellipse(x, gy - 2, r * 1.6, r * 0.45, 0, 0, Math.PI * 2); c2.stroke(); c2.setLineDash([]); c2.globalAlpha = 1;
          if (e2 >= 26) { const y = -40 + Math.min(e2 - 26, 30) ** 2 * 2 * sc; if (y < gy) vis(x, y, r * 1.1, 1, Math.PI / 2); }
        } else if (e2 >= 24 && e2 < 58) {
          const g = e2 < 31 ? (e2 - 24) / 7 : e2 < 50 ? 1 : Math.max(0, 1 - (e2 - 50) / 8), H0 = Math.max(150, sk.size * 6.5) * sc * g, hw = Math.max(34, sk.size * 1.1) * sc;
          c2.fillStyle = sk.color; c2.beginPath(); c2.moveTo(x - hw, gy); c2.lineTo(x, gy - H0); c2.lineTo(x + hw, gy); c2.closePath(); c2.fill();
          vis(x, gy - H0, r * 0.9, 1, -Math.PI / 2);
        }
      }
    } else if (el < 26) {
      const rr = sk.size * sc * 4.2 * Math.min(1, el / 9), y = gy - 170 * sc;
      c2.globalAlpha = el < 14 ? 1 : Math.max(0, 1 - (el - 14) / 10); c2.strokeStyle = sk.color; c2.lineWidth = 6; c2.beginPath(); c2.arc(cx, y, rr, 0, Math.PI * 2); c2.stroke();
      for (let k = 0; k < 6; k++) { const an = k / 6 * Math.PI * 2 + el * 0.12; vis(cx + Math.cos(an) * rr, y + Math.sin(an) * rr, r * 0.55, 1, an); }
      c2.globalAlpha = 1;
    }
    c2.font = '700 14px sans-serif'; c2.fillStyle = 'rgba(255,255,255,0.75)'; c2.textAlign = 'center'; c2.fillText(sk.name + ' · 데미지 ' + sk.dmg, w / 2, 22);
  }
  // ------------------------------------------------------------ 저장·목록
  async save(asCopy) {
    this.commitCanvas();
    if (this.mode === 'veh') return saveVeh(this, asCopy);
    const ch = this.ch; ch.name = ($(this.el, '[data-k=name]').value || '').trim().slice(0, 10) || (ch.builtin ? pristine(ch.base).def.name : '새 캐릭터');
    if (asCopy) { ch.builtin = false; ch.id = newCharId(); ch.name = (ch.name + ' 2').slice(0, 10); $(this.el, '[data-k=name]').value = ch.name; }
    if (!ch.builtin) {
      const all = loadChars(), customs = all.filter((c) => !c.builtin && c.id !== ch.id);
      if (customs.length >= MAX_CUSTOM) { this.toast('새 캐릭터는 ' + MAX_CUSTOM + '명까지 만들 수 있어요'); return false; }
    }
    const out = sanitize(clone(ch)); if (ch.builtin) { out.builtin = true; out.id = ch.base; }
    if (!upsertChar(out)) { this.toast('저장하지 못했어요 (저장 공간이 부족할 수 있어요)'); return false; }
    this.ch.id = out.id; this.dirty = false; this.savedOnce = true; this.updateTop();
    localStorage.setItem('sf2_chared_last', out.id);
    this.lastCharKey = ch.builtin ? ch.base : out.id;
    achUnlock('maker');
    this.toast(asCopy ? '복제해서 저장했어요' : '저장했어요 — 캐릭터 선택에 나와요');
    return true;
  }
  toast(msg) { const t = $(this.el, '[data-k=toast]'); t.textContent = msg; t.style.opacity = 1; clearTimeout(this.toastT); this.toastT = setTimeout(() => { t.style.opacity = 0; }, 2200); }
  async confirmDiscard() { return !this.dirty || this.ask('저장하지 않은 변경이 있어요. 버리고 계속할까요?', '버리고 계속'); }
  dialog(msg, okLabel) {
    return new Promise((res) => {
      const d = document.createElement('div'); d.className = 'sfe-modal'; d.style.zIndex = 60;
      d.innerHTML = `<div class="box" style="width:min(460px,90vw)"><div style="font-size:15px;margin-bottom:14px">${esc(msg)}</div>
        <div class="sfe-row" style="justify-content:flex-end"><button data-r="0">취소</button><button data-r="1" class="main">${esc(okLabel || '확인')}</button></div></div>`;
      const done = (ok) => { d.remove(); this.dialogOpen = false; res(ok); };
      d.addEventListener('click', (e) => { const b = e.target.closest('[data-r]'); if (b) done(b.dataset.r === '1'); });
      d.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); done(true); } if (e.key === 'Escape') { e.preventDefault(); done(false); } e.stopPropagation(); });
      this.root.appendChild(d); this.dialogOpen = true; d.querySelector('button.main').focus();
    });
  }
  ask(msg, ok) { return this.dialog(msg, ok); }
  closeModal() { if (this.modal) { this.modal.remove(); this.modal = null; } }
  thumb(cv, key) {
    const c2 = bindCanvas(cv); const ci = CINFO[key];
    c2.fillStyle = ci.bg; c2.fillRect(0, 0, cv.width, cv.height);
    c2.fillStyle = '#fdfdfb'; c2.fillRect(cv.width / 2 - 70, 10, 140, cv.height - 20);
    figure(PO[ci.pose] || PO.IDLE, cv.width / 2, cv.height - 22, 0.36, key, 1, ci.wpn);
  }
  showLibrary(first) {
    if (this.mode === 'veh') { showVehLibrary(this, first); return; }
    this.closeModal();
    const saved = loadChars().map(sanitize), customs = saved.filter((c) => !c.builtin), edited = {};
    saved.filter((c) => c.builtin).forEach((c) => { edited[c.base] = c; });
    const d = document.createElement('div'); d.className = 'sfe-modal'; this.modal = d;
    const card = (key, title, sub, btns) => `<div class="sfe-card"><canvas width="230" height="150" data-th="${key}" data-open="${key}"></canvas><div class="meta"><b>${esc(title)}</b><span style="flex:1 1 100%;color:#9a9cac;font-size:12px">${esc(sub)}</span>${btns}</div></div>`;
    d.innerHTML = `<div class="box"><h2>캐릭터 목록 ${first ? '<span style="font-size:14px;color:#b8bac8">— 고칠 캐릭터를 고르거나 새로 만드세요</span>' : ''}</h2>
      <h3 style="color:#9fe0ff">새 캐릭터 만들기 <span style="font-size:12px;color:#9a9cac">(기반 동작을 고르세요 · ${customs.length}/${MAX_CUSTOM}명)</span></h3>
      <div class="sfe-row">${BUILTIN.map((k) => `<button data-new="${k}">＋ ${esc(pristine(k).def.name)} 기반</button>`).join('')}</div>
      <h3 style="color:#9fe0ff">내가 만든 캐릭터</h3>
      <div class="sfe-cards">${customs.length ? customs.map((c) => card(c.id, c.name, pristine(c.base).def.name + ' 기반', `<button data-open="${c.id}">✎ 편집</button><button data-copy="${c.id}">복제</button><button data-exp="${c.id}">⇩</button><button data-del="${c.id}" class="warn">지우기</button>`)).join('') : '<div style="color:#9a9cac">아직 없어요. 위에서 새로 만들어 보세요.</div>'}</div>
      <h3 style="color:#9fe0ff">기본 캐릭터 고치기</h3>
      <div class="sfe-cards">${BUILTIN.map((k) => card(k, (edited[k] ? edited[k].name : pristine(k).def.name), edited[k] ? '고친 상태' : '원래 상태', `<button data-open="${k}">✎ 고치기</button>${edited[k] ? `<button data-reset="${k}" class="warn">원래대로</button>` : ''}`)).join('')}</div>
      <div class="sfe-row" style="justify-content:flex-end;margin-top:14px"><button data-a="import">⇧ 파일 가져오기</button>${customs.length + Object.keys(edited).length ? '<button data-a="expall">⇩ 모두 내보내기</button>' : ''}${first ? '' : '<button data-a="close">닫기</button>'}</div></div>`;
    this.root.appendChild(d);
    d.querySelectorAll('[data-th]').forEach((cv) => { const k = cv.dataset.th; if (CINFO[k]) this.thumb(cv, k); });
    d.addEventListener('click', async (e) => {
      const b = e.target.closest('[data-new],[data-open],[data-copy],[data-exp],[data-del],[data-reset],[data-a]'); if (!b) { if (e.target === d && !first) this.closeModal(); return; }
      const ds = b.dataset;
      if (ds.a === 'close') return this.closeModal();
      if (ds.a === 'import') return this.pickFile();
      if (ds.a === 'expall') return saveFile('스틱파이터즈_캐릭터.json', charFileText(loadChars().map(sanitize)));
      if (!(await this.confirmDiscard())) return;
      if (ds.new) { if (customs.length >= MAX_CUSTOM) return this.toast('새 캐릭터는 ' + MAX_CUSTOM + '명까지예요'); this.closeModal(); this.touchedColor = false; await this.loadChar(blankChar(ds.new), false); this.dirty = true; this.updateTop(); return; }
      if (ds.open) {
        this.closeModal();
        const c = saved.find((x) => x.id === ds.open);
        if (c) { await this.loadChar(c, true); localStorage.setItem('sf2_chared_last', c.id); }
        else if (BUILTIN.indexOf(ds.open) >= 0) { const b0 = blankChar(ds.open); b0.id = ds.open; b0.builtin = true; b0.name = pristine(ds.open).def.name; await this.loadChar(b0, false); }
        this.touchedColor = true; return;
      }
      if (ds.copy) { const c = saved.find((x) => x.id === ds.copy); if (!c) return; if (customs.length >= MAX_CUSTOM) return this.toast('새 캐릭터는 ' + MAX_CUSTOM + '명까지예요'); const n = clone(c); n.id = newCharId(); n.name = (c.name + ' 2').slice(0, 10); upsertChar(n); this.showLibrary(first); return; }
      if (ds.exp) { const c = saved.find((x) => x.id === ds.exp); if (c) saveFile(safeName(c.name) + '.json', charFileText([c])); return; }
      if (ds.del) { const c = saved.find((x) => x.id === ds.del); if (c && await this.ask('「' + c.name + '」을(를) 지울까요? 되돌릴 수 없어요.', '지우기')) { deleteChar(c.id); if (this.ch.id === c.id) { this.dirty = false; await this.loadChar(blankChar('orange'), false); } this.showLibrary(first); } return; }
      if (ds.reset) { if (await this.ask('「' + pristine(ds.reset).def.name + '」을(를) 원래대로 되돌릴까요?', '되돌리기')) { deleteChar(ds.reset); this.showLibrary(first); } }
    });
  }
  pickFile() { const f = $(this.el, '[data-k=file]'); f.value = ''; f.click(); }
  async importFile(file) {
    try {
      const text = await file.text(), data = JSON.parse(text);
      if (data && (data.format === 'stickfighters-vehicle' || data.vehicle || data.vehicles)) {
        const vl = parseVehData(data); if (!vl.length) throw new Error('empty');
        let n = 0; const cus = loadVehicles().filter((c) => !c.builtin);
        vl.forEach((v) => { if (!v.builtin && !cus.some((x) => x.id === v.id) && cus.length + n >= MAX_CUSTOM_V) return; upsertVehicle(v); if (!v.builtin) n++; });
        this.toast('탈것 ' + vl.length + '대를 가져왔어요');
        if (this.modal) showVehLibrary(this, false); else if (vl.length === 1 && (await this.confirmDiscard())) this.loadVeh(vl[0], true);
        return;
      }
      const list = parseCharFile(text);
      if (!list.length) throw new Error('empty');
      let n = 0; const customs = loadChars().filter((c) => !c.builtin);
      list.forEach((c) => {
        if (!c.builtin && !customs.some((x) => x.id === c.id) && customs.length + n >= MAX_CUSTOM) return;
        upsertChar(c); if (!c.builtin) n++;
      });
      this.toast('캐릭터 ' + list.length + '명을 가져왔어요');
      if (this.modal) this.showLibrary(false);
      else if (list.length === 1 && (await this.confirmDiscard())) this.loadChar(list[0], true);
    } catch (e) { this.toast('캐릭터 파일(JSON)을 읽지 못했어요'); }
  }
  showHelp() {
    this.closeModal();
    const d = document.createElement('div'); d.className = 'sfe-modal'; this.modal = d;
    d.innerHTML = `<div class="box sfe-help" style="width:min(760px,94vw)"><h2>캐릭터 편집기 도움말</h2>
      <p><b>기본 정보</b> — 이름, 몸 색, 배경 색, 설명을 정해요. 새 캐릭터는 <b>기반 동작</b>(걷기·약공격·강공격·필살기)을 기본 캐릭터 중에서 골라요.</p>
      <p><b>머리 장식 · 무기</b> — 가운데 그림판에 도형과 펜으로 그려요. 템플릿을 넣고 색·크기를 바꿔도 돼요. 그림은 게임에서 머리와 손을 따라 움직여요.</p>
      <p><b>특수 기술 3칸</b> — 「새 기술 만들기」를 고르면 종류(발사·낙하·솟음·폭발), 모양, 크기, 데미지, 속도, 개수, 효과(띄우기·넘어뜨리기·얼리기·독·기절·끌어당기기·벽까지 날리기)를 정할 수 있어요. 모양을 「직접 그린 그림」으로 하면 그림판의 그림이 기술이 돼요.</p>
      <p><b>저장</b> — 저장하면 캐릭터 선택 화면에 나와요(새 캐릭터 최대 ${MAX_CUSTOM}명). 기본 캐릭터를 고친 경우 목록에서 「원래대로」로 되돌릴 수 있어요.</p>
      <p><b>🎛 조절판</b> — 위쪽 버튼으로 열고 닫아요. 능력치·외형·기술 값을 슬라이더로 세밀하게 고치고, 남은 포인트·전투력·위력 한도를 바로 볼 수 있어요. 탈것 편집기에서도 돼요.</p>
      <p><b>다른 PC로 옮기기</b> — 내보내기(JSON) → 다른 PC의 편집기에서 가져오기.</p>
      <p><b>단축키</b> — <kbd>V</kbd> 선택 <kbd>R</kbd> 사각형 <kbd>O</kbd> 원 <kbd>E</kbd> 타원 <kbd>P</kbd> 다각형 <kbd>L</kbd> 선 <kbd>D</kbd> 펜 <kbd>X</kbd> 지우개 · <kbd>Ctrl+Z</kbd>/<kbd>Ctrl+Y</kbd> 되돌리기 · <kbd>Ctrl+D</kbd> 복제 · <kbd>Ctrl+G</kbd> 묶기 · <kbd>Delete</kbd> 지우기 · <kbd>Ctrl+S</kbd> 저장 · 방향키로 옮기기</p>
      <div class="sfe-row" style="justify-content:flex-end"><button data-a="close" class="main">닫기</button></div></div>`;
    d.addEventListener('click', (e) => { if (e.target === d || e.target.closest('[data-a=close]')) this.closeModal(); });
    this.root.appendChild(d);
  }
  // ------------------------------------------------------------ UI 연결
  bindUI() {
    const el = this.el;
    el.addEventListener('click', async (e) => {
      const md = e.target.closest('[data-mode]'); if (md) { this.setMode(md.dataset.mode); return; }
      const tb = e.target.closest('[data-tab]'); if (tb) { this.setTab(tb.dataset.tab); return; }
      const tl = e.target.closest('[data-tool]'); if (tl) { if (!this.noCanvas()) this.setTool(tl.dataset.tool); return; }
      const b = e.target.closest('[data-act]'); if (!b) return;
      const a = b.dataset.act;
      if (a === 'library') this.showLibrary(false);
      else if (a === 'new') { if (await this.confirmDiscard()) this.showLibrary(false); }
      else if (a === 'save') this.save(false);
      else if (a === 'saveas') this.save(true);
      else if (a === 'undo') this.undo(); else if (a === 'redo') this.redo();
      else if (a === 'export' && this.mode === 'veh') { this.commitCanvas(); const v = sanitizeVeh(JSON.parse(JSON.stringify(this.v))); saveFile(safeName(v.name) + '.json', vehFileText([v])).then(() => this.toast('탈것 파일(JSON)로 내보냈어요')); }
      else if (a === 'export') { this.commitCanvas(); const c = sanitize(clone(this.ch)); if (this.ch.builtin) { c.builtin = true; c.id = c.base; } saveFile(safeName(c.name) + '.json', charFileText([c])).then(() => this.toast('캐릭터 파일(JSON)로 내보냈어요')); }
      else if (a === 'import') this.pickFile();
      else if (a === 'help') this.showHelp();
      else if (a === 'tune') this.toggleTune();
      else if (a === 'random') { if (this.mode !== 'char') return; this.commitCanvas(); randomize(this); const keep = { id: this.ch.id, builtin: this.ch.builtin, base: this.ch.base }; this.ch = Object.assign(sanitize(Object.assign(clone(this.ch), keep)), { builtin: keep.builtin }); this.touchedColor = true; this.setNameField(this.ch.name); this.renderTabs(); this.markDirty(); this.updatePreviewChar(); this.setTab(this.tabsList().some((t) => t[0] === this.tab) ? this.tab : 'info', true); this.toast('🎲 무작위 캐릭터!'); }
      else if (a === 'card') { this.updatePreviewChar(); const cv = cardCanvas(this, (c) => { bindCanvas(c); figure(PO[CINFO[PREVIEW_KEY].pose] || PO.IDLE, 360, 540, 0.95, PREVIEW_KEY, 1, CINFO[PREVIEW_KEY].wpn); }, bindCanvas); cv.toBlob((b) => { if (b) b.arrayBuffer().then((buf) => saveFile(safeName(this.ch.name) + '_카드.png', new Uint8Array(buf), 'image/png')).then(() => this.toast('캐릭터 카드를 저장했어요')); }, 'image/png'); }
      else if (a === 'train') { if ((this.dirty || !this.savedOnce) && !(await this.save(false))) return; this.opts.onTest && this.opts.onTest(this.ch.builtin ? this.ch.base : this.ch.id, 'train'); }
      else if (a === 'drive') { if ((this.dirty || !this.savedOnce) && !(await this.save(false))) return; this.opts.onTest && this.opts.onTest(this.lastCharKey || localStorage.getItem('sf2_chared_last') || 'orange', 'drive', this.v.builtin ? this.v.base : this.v.id); }
      else if (a === 'test') { if ((this.dirty || !this.savedOnce) && !(await this.save(false))) return; this.opts.onTest && this.opts.onTest(this.ch.builtin ? this.ch.base : this.ch.id); }
      else if (a === 'exit') { if (await this.confirmDiscard()) this.opts.onExit && this.opts.onExit(); }
    });
    $(el, '[data-k=name]').addEventListener('input', (e) => { if (this.mode === 'veh') this.v.name = e.target.value.slice(0, 10); else this.ch.name = e.target.value.slice(0, 10); this.markDirty(); this.updatePreviewChar(); });
    $(el, '[data-k=file]').addEventListener('change', (e) => { const f = e.target.files && e.target.files[0]; if (f) this.importFile(f); });
  }
  handleKey(e) {
    if (this.dialogOpen) return;
    const tag = (e.target && e.target.tagName) || '';
    const tg = e.target, typing = tag && (tg.tagName === 'TEXTAREA' || tg.isContentEditable || (tg.tagName === 'INPUT' && /^(text|search|number|email|url|password|)$/i.test(tg.type || '')));
    if (typing) { if (e.key === 'Escape') tg.blur(); return; }
    if (tag === 'INPUT' || tag === 'SELECT' || tag === 'BUTTON') { if (e.key === 'Delete' || e.key === 'Backspace' || e.key === 'Escape' || e.ctrlKey || e.metaKey) tg.blur(); else if (e.key.startsWith('Arrow') || e.key === ' ' || e.key === 'Enter') return; }
    if (this.modal) { if (e.key === 'Escape' && this.modal) { const first = !this.savedOnce && !this.dirty; if (!first) this.closeModal(); } return; }
    const k = e.key, ctrlK = e.ctrlKey || e.metaKey, stop = () => { e.preventDefault(); e.stopPropagation(); };
    if (ctrlK) {
      const kk = k.toLowerCase();
      if (kk === 's') { stop(); this.save(false); return; }
      if (this.noCanvas()) return;
      if (kk === 'z' && !e.shiftKey) { stop(); this.undo(); } else if (kk === 'y' || (kk === 'z' && e.shiftKey)) { stop(); this.redo(); }
      else if (kk === 'd' || kk === 'c') { stop(); this.copySel(kk === 'd' ? 20 : 0); }
      else if (kk === 'g') { stop(); this.arrange(e.shiftKey ? 'ungroup' : 'group'); }
      else if (kk === 'a') { stop(); const objs = this.canvas.getObjects(); if (objs.length) { this.canvas.setActiveObject(objs.length > 1 ? new ActiveSelection(objs, { canvas: this.canvas }) : objs[0]); this.canvas.requestRenderAll(); this.renderSide(); } }
      return;
    }
    if (this.noCanvas()) return;
    if (k === 'Delete' || k === 'Backspace') { stop(); this.deleteSel(); return; }
    if (k === 'Escape') { stop(); this.cancelPolygon(); this.canvas.discardActiveObject(); this.setTool('select'); this.canvas.requestRenderAll(); return; }
    if (k === 'Enter' && this.tool === 'polygon') { stop(); this.finishPolygon(); return; }
    const a = this.canvas.getActiveObject();
    if (k.startsWith('Arrow') && a) { stop(); const s = e.shiftKey ? 10 : 2; a.set({ left: a.left + (k === 'ArrowLeft' ? -s : k === 'ArrowRight' ? s : 0), top: a.top + (k === 'ArrowUp' ? -s : k === 'ArrowDown' ? s : 0) }); a.setCoords(); this.canvas.requestRenderAll(); this.changed(); return; }
    const map = { v: 'select', r: 'rect', o: 'circle', e: 'ellipse', p: 'polygon', l: 'line', d: 'draw', x: 'erase' };
    if (map[k.toLowerCase()]) { stop(); this.setTool(map[k.toLowerCase()]); }
  }
}

export function openCharEditor(root, o) { const ed = new CharEditor(root, o); window.__charEditor = ed; return ed; }
export { compileCanvas, util as fabricUtil, Path };
