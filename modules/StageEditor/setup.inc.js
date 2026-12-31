// 스틱파이터즈 배경 편집기 — Fabric.js 6
//  · 게임 규칙 오브젝트: 블럭(단단함) · 발판(아래에서 통과, ↓로 내려감) · 시작 위치(P1/P2)
//  · 장식: 사각형/원/삼각형/별/다각형/선/화살표/글자/자유 그리기/이미지/SVG/스티커
//  · Fabric 기능: 다중 선택, 그룹, 정렬·분배, 순서, 복사·붙여넣기, 되돌리기, 확대·이동, 격자·스마트 가이드,
//    그라데이션·무늬·그림자·투명도, 이미지 필터, JSON/PNG/SVG 내보내기, 드래그&드롭 가져오기
import {
  Canvas, Rect, Circle, Ellipse, Triangle, Polygon, Polyline, Line, Path, IText, FabricImage, Group, ActiveSelection,
  Gradient, Pattern, Shadow, PencilBrush, CircleBrush, SprayBrush, Point, Control, filters, loadSVGFromString, util
} from 'fabric';
import { EDITOR_CSS } from './editor.css.js';
import { SF_PROPS, FLOOR_H, makeBlock, makeFloor, makeSpawn, normalizeGameplayObject, canvasToJSON, isGameplay, renderStage } from '../stage/fabricKit.js';
import { BASES, BLOCK_STYLES, baseInfo } from '../stage/art.js';
import { BUILTIN, loadCustom, upsertCustom, deleteCustom, newId, parseStageFile, stageFileText, baseCanvas } from '../stage/library.js';
import { W, H, GROUND, WALL_L, WALL_R } from '../core/const.js';

const SWATCH = ['#c8463a', '#e07a1a', '#e0b02a', '#3aa04a', '#1aa08a', '#3a6ec8', '#8a4ae0', '#7a7a86', '#8a6a3a', '#222222', '#ffffff', '#ff8ab4'];
const FONTS = [
  ["'Black Han Sans','Malgun Gothic',sans-serif", '굵은 제목체'], ["'Malgun Gothic','맑은 고딕',sans-serif", '맑은 고딕'],
  ["'Batang','바탕',serif", '바탕(명조)'], ["'Gungsuh','궁서',serif", '궁서'], ["'Comic Sans MS',cursive", '손글씨(영문)'], ['monospace', '고정폭']
];
const FLOOR_STYLES = BLOCK_STYLES.concat([{ key: 'cloud', name: '구름' }]);
const KIND_ICON = { block: '🧱', floor: '▬', spawn: '🚩' };
const TYPE_NAME = { Rect: '사각형', Circle: '원', Ellipse: '타원', Triangle: '삼각형', Polygon: '다각형', Polyline: '꺾은선', Line: '선', Path: '그림', IText: '글자', Textbox: '글자', Image: '이미지', FabricImage: '이미지', Group: '묶음', SFBlock: '블럭', SFFloor: '발판', SFSpawn: '시작 위치' };
const GRID = 10;
const ctorType = (o) => (o && o.constructor && o.constructor.type) || (o && o.type) || '';

function blurInputs() { const a = document.activeElement; if (a && (a.tagName === 'INPUT' || a.tagName === 'SELECT' || a.tagName === 'TEXTAREA' || a.tagName === 'BUTTON')) a.blur(); }
let cssDone = false;
function injectCSS() { if (cssDone) return; const s = document.createElement('style'); s.textContent = EDITOR_CSS; document.head.appendChild(s); cssDone = true; }
const $ = (root, sel) => root.querySelector(sel);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// 파일 저장: 게시된 페이지(아티팩트)에서는 downloads 기능, 그 밖에는 a[download]
let DLNS = null;
try { if (window.claude && typeof window.claude.use === 'function') window.claude.use('downloads').then((d) => { DLNS = d; }, () => {}); } catch (e) { /* 무시 */ }
function saveFile(name, data, mime) {
  if (DLNS) return DLNS.save({ filename: name, data }).then(() => true, () => false);
  const blob = data instanceof Blob ? data : new Blob([data], { type: mime || 'application/octet-stream' });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name;
  document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 800);
  return Promise.resolve(true);
}
function dataURLtoBlob(u) { const [h, b] = u.split(','); const m = /:(.*?);/.exec(h)[1], bin = atob(b), arr = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i); return new Blob([arr], { type: m }); }
function safeName(s) { return String(s || 'stage').replace(/[\\/:*?"<>|]/g, '_'); }

// 무늬 채우기용 작은 타일
function patternTile(kind, color) {
  const c = document.createElement('canvas'), g = c.getContext('2d');
  const sz = kind === 'brick' ? 40 : 24; c.width = sz; c.height = sz;
  g.fillStyle = color; g.strokeStyle = color; g.lineWidth = 3;
  if (kind === 'dots') { g.beginPath(); g.arc(sz / 2, sz / 2, 4, 0, Math.PI * 2); g.fill(); }
  else if (kind === 'stripes') { g.beginPath(); g.moveTo(0, sz); g.lineTo(sz, 0); g.moveTo(-sz / 2, sz / 2); g.lineTo(sz / 2, -sz / 2); g.moveTo(sz / 2, sz * 1.5); g.lineTo(sz * 1.5, sz / 2); g.stroke(); }
  else if (kind === 'check') { g.fillRect(0, 0, sz / 2, sz / 2); g.fillRect(sz / 2, sz / 2, sz / 2, sz / 2); }
  else if (kind === 'brick') { g.lineWidth = 2; g.strokeRect(0, 0, sz, sz / 2); g.beginPath(); g.moveTo(sz / 2, sz / 2); g.lineTo(sz / 2, sz); g.moveTo(0, sz); g.lineTo(sz, sz); g.stroke(); }
  else if (kind === 'grass') { g.lineWidth = 2; for (let i = 0; i < 3; i++) { const x = 4 + i * 8; g.beginPath(); g.moveTo(x, sz); g.lineTo(x - 2, sz - 10); g.moveTo(x, sz); g.lineTo(x + 3, sz - 8); g.stroke(); } }
  return c;
}
function starPoints(r1, r2, n) { const p = []; for (let i = 0; i < n * 2; i++) { const r = i % 2 ? r2 : r1, a = -Math.PI / 2 + i * Math.PI / n; p.push({ x: Math.cos(a) * r, y: Math.sin(a) * r }); } return p; }

// 스티커(묶음 장식): 자식 도형을 절대 좌표로 만든 뒤 Group 으로 묶는다
function makeSticker(kind, x, y, sketch) {
  const st = sketch ? '#222' : null, sw = sketch ? 4 : 0;
  const C = (cx, cy, r, fill, o) => new Circle({ originX: 'center', originY: 'center', left: x + cx, top: y + cy, radius: r, fill, stroke: st, strokeWidth: sw, ...(o || {}) });
  const R = (cx, cy, w, h, fill, o) => new Rect({ originX: 'center', originY: 'center', left: x + cx, top: y + cy, width: w, height: h, fill, stroke: st, strokeWidth: sw, ...(o || {}) });
  const T = (cx, cy, w, h, fill, o) => new Triangle({ originX: 'center', originY: 'center', left: x + cx, top: y + cy, width: w, height: h, fill, stroke: st, strokeWidth: sw, ...(o || {}) });
  let parts, name;
  if (kind === 'cloud') { name = '구름'; parts = [C(-72, 12, 48, '#fff', { stroke: st || 'rgba(120,140,170,0.5)', strokeWidth: sw || 3 }), C(72, 18, 46, '#fff', { stroke: st || 'rgba(120,140,170,0.5)', strokeWidth: sw || 3 }), C(0, 0, 66, '#fff', { stroke: st || 'rgba(120,140,170,0.5)', strokeWidth: sw || 3 })]; }
  else if (kind === 'tree') { name = '나무'; parts = [R(0, -65, 36, 130, '#7a5230'), C(-50, -190, 60, '#3f9a3a'), C(50, -190, 60, '#3f9a3a'), C(0, -240, 70, '#4ab044')]; }
  else if (kind === 'bush') { name = '덤불'; parts = [C(-40, -40, 40, '#3f9a3a'), C(40, -40, 40, '#3f9a3a'), C(0, -60, 50, '#4ab044')]; }
  else if (kind === 'sun') { name = '해'; parts = Array.from({ length: 12 }, (_, i) => R(Math.cos(i * Math.PI / 6) * 95, Math.sin(i * Math.PI / 6) * 95, 34, 10, '#ffb000', { angle: i * 30, strokeWidth: 0 })).concat([C(0, 0, 64, '#ffd23c')]); }
  else if (kind === 'flag') { name = '깃발'; parts = [R(0, -130, 10, 260, '#555', { strokeWidth: 0 }), T(48, -225, 70, 90, '#e8321e', { angle: 90 })]; }
  else if (kind === 'house') { name = '집'; parts = [R(0, -80, 220, 160, '#f0d8a8'), T(0, -205, 270, 100, '#c8463a'), R(-50, -50, 50, 100, '#8a5a30'), R(55, -90, 56, 50, '#9fd8ff')]; }
  else if (kind === 'rock') return new Polygon([{ x: -90, y: 0 }, { x: -70, y: -60 }, { x: -20, y: -90 }, { x: 40, y: -80 }, { x: 85, y: -30 }, { x: 95, y: 0 }].map((q) => ({ x: x + q.x, y: y + q.y })), { fill: '#8a8a94', stroke: '#4a4a52', strokeWidth: 4, sfName: '바위' });
  else return null;
  return new Group(parts, { sfName: name });
}

