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

class StageEditor {
  constructor(root, opts) {
    this.root = root; this.opts = opts || {};
    injectCSS();
    root.style.display = 'block'; root.style.position = 'fixed'; root.style.inset = '0';
    root.innerHTML = this.template();
    this.el = root.firstElementChild;
    this.tool = 'select'; this.grid = true; this.snap = true; this.guides = true; this.showHelpers = true;
    this.history = []; this.redo = []; this.loading = false; this.dirty = false; this.guideLines = [];
    this.stage = null; this.clip = null; this.userZoom = 1; this.pan = { x: 0, y: 0 };
    this.brush = { kind: 'pencil', color: '#222222', width: 8 };
    this.newDefaults = { fill: '#3a6ec8', stroke: '#222222', strokeWidth: 4, blockColor: '#c8463a', blockStyle: 'lego', floorColor: '#3a6ec8', floorStyle: 'lego', lineColor: '#222222', lineWidth: 8 };
    this.setupCanvas();
    this.bindUI();
    this.onKey = (e) => this.handleKey(e);
    window.addEventListener('keydown', this.onKey, true);
    this.onResize = () => this.fit();
    window.addEventListener('resize', this.onResize);
    this.fit();
    const lastId = localStorage.getItem('sf2_editor_last');
    const last = lastId && loadCustom().find((s) => s.id === lastId);
    if (last) this.loadStage(last); else this.loadStage(this.blankStage());
    if (!last) this.showLibrary(true);
  }
  template() {
    const tools = [
      ['select', '↖', '선택', 'V'], ['hand', '✋', '화면 이동', 'H'], 'sep',
      ['block', '🧱', '블럭', 'B'], ['floor', '▬', '발판', 'F'], ['spawn1', '①', '시작 P1', '1'], ['spawn2', '②', '시작 P2', '2'], 'sep',
      ['rect', '▭', '사각형', 'R'], ['circle', '◯', '원', 'O'], ['triangle', '△', '삼각형', ''], ['star', '☆', '별', ''], ['polygon', '⬠', '다각형', 'P'],
      ['line', '╱', '선', 'L'], ['arrow', '➜', '화살표', ''], ['text', 'T', '글자', 'T'], ['draw', '✎', '그리기', 'D'], ['sticker', '🌳', '스티커', ''], ['image', '🖼', '이미지', '']
    ];
    return `<div class="sfe">
      <div class="sfe-top">
        <span class="title">배경 편집기</span>
        <input class="name" data-k="name" maxlength="24" title="배경 이름">
        <button data-act="library">📂 목록</button>
        <button data-act="new">＋ 새로</button>
        <button data-act="save" class="main">💾 저장</button>
        <button data-act="saveas">📑 복제 저장</button>
        <button data-act="undo" title="Ctrl+Z">↶</button><button data-act="redo" title="Ctrl+Y">↷</button>
        <button data-act="export">⇩ 내보내기 ▾</button>
        <button data-act="import">⇧ 가져오기</button>
        <span class="dirty" data-k="dirty"></span>
        <span class="sp"></span>
        <button data-act="help">❔ 도움말</button>
        ${this.opts.embedded ? '<button data-act="test" class="main">▶ 시험 플레이</button><button data-act="exit">✕ 나가기</button>' : ''}
      </div>
      <div class="sfe-tools">${tools.map((t) => t === 'sep' ? '<div class="sep"></div>' : `<button data-tool="${t[0]}" title="${t[2]}${t[3] ? ' (' + t[3] + ')' : ''}"><span class="ic">${t[1]}</span>${t[2]}</button>`).join('')}</div>
      <div class="sfe-stage"><canvas></canvas><div class="sfe-toast" style="opacity:0"></div></div>
      <div class="sfe-side"></div>
      <div class="sfe-bottom">
        <span data-k="zoom">100%</span><span data-k="pos">x 0, y 0</span>
        <label><input type="checkbox" data-opt="grid" checked>격자 맞춤</label>
        <label><input type="checkbox" data-opt="guides" checked>스마트 가이드</label>
        <label><input type="checkbox" data-opt="helpers" checked>도움선</label>
        <button data-act="fit">화면 맞춤</button>
        <span class="hint" data-k="hint"></span>
        <span data-k="count"></span>
      </div>
      <input type="file" data-k="file" accept=".json,application/json,image/*,.svg" multiple style="display:none">
    </div>`;
  }
  // ------------------------------------------------------------ 캔버스
  setupCanvas() {
    const el = $(this.el, '.sfe-stage canvas');
    const c = this.canvas = new Canvas(el, { preserveObjectStacking: true, selection: true, stopContextMenu: true, fireRightClick: true, enableRetinaScaling: true, targetFindTolerance: 6, uniformScaling: false });
    c.selectionColor = 'rgba(58,208,180,0.12)'; c.selectionBorderColor = '#3ad0b4'; c.selectionLineWidth = 2;
    c.on('after:render', (opt) => this.drawHelpers(opt.ctx || c.getContext()));
    c.on('object:added', (e) => { this.decorate(e.target); this.changed(); });
    c.on('object:removed', () => this.changed());
    c.on('object:modified', (e) => { this.afterModify(e.target); this.changed(); });
    c.on('object:moving', (e) => this.onMoving(e));
    c.on('object:scaling', (e) => this.onScaling(e));
    c.on('selection:created', () => this.renderSide());
    c.on('selection:updated', () => this.renderSide());
    c.on('selection:cleared', () => this.renderSide());
    c.on('text:changed', () => this.changed());
    c.on('path:created', (e) => { const p = e.path; p.set({ sfName: '그림', strokeLineCap: 'round', strokeLineJoin: 'round' }); this.decorate(p); this.changed(); });
    c.on('mouse:down', (o) => { blurInputs(); this.onDown(o); });
    c.on('mouse:move', (o) => this.onMove(o));
    c.on('mouse:up', (o) => this.onUp(o));
    c.on('mouse:dblclick', () => { if (this.tool === 'polygon') this.finishPolygon(); });
    c.on('mouse:wheel', (o) => {
      const e = o.e; e.preventDefault(); e.stopPropagation();
      const z = Math.max(0.25, Math.min(6, this.userZoom * Math.pow(0.999, e.deltaY)));
      const vp = c.getViewportPoint(e);
      c.zoomToPoint(new Point(vp.x, vp.y), this.baseZoom * z);
      this.userZoom = z; this.updateZoomLabel();
    });
    // 드래그&드롭 가져오기
    const st = $(this.el, '.sfe-stage');
    st.addEventListener('dragover', (e) => { e.preventDefault(); });
    st.addEventListener('drop', (e) => { e.preventDefault(); if (e.dataTransfer && e.dataTransfer.files.length) this.importFiles(e.dataTransfer.files); });
    // 개체 위 삭제/복제 단추 (Fabric 사용자 컨트롤)
    const icon = (ch, bg) => (ctx, left, top) => { ctx.save(); ctx.translate(left, top); ctx.fillStyle = bg; ctx.beginPath(); ctx.arc(0, 0, 11, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#fff'; ctx.font = 'bold 14px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(ch, 0, 1); ctx.restore(); };
    this.delControl = new Control({ x: 0.5, y: -0.5, offsetX: 14, offsetY: -14, cursorStyle: 'pointer', sizeX: 22, sizeY: 22, render: icon('✕', '#d23a2a'), mouseUpHandler: () => { this.deleteSelection(); return true; } });
    this.dupControl = new Control({ x: -0.5, y: -0.5, offsetX: -14, offsetY: -14, cursorStyle: 'copy', sizeX: 22, sizeY: 22, render: icon('⧉', '#2a6ad8'), mouseUpHandler: () => { this.duplicate(); return true; } });
  }
  decorate(o) {
    if (!o || o.__sfDecorated) return;
    o.__sfDecorated = true;
    o.set({ borderColor: '#3ad0b4', cornerColor: '#ffffff', cornerStrokeColor: '#1aa08a', cornerStyle: 'circle', transparentCorners: false, cornerSize: 11, borderScaleFactor: 1.5 });
    if (o.sfKind !== 'spawn') o.controls = { ...o.controls, sfDel: this.delControl, sfDup: this.dupControl };
    if (o.sfKind === 'block' || o.sfKind === 'floor' || o.sfKind === 'spawn') o.setControlVisible && o.setControlVisible('mtr', false);
    if (o.sfKind === 'floor') { ['mt', 'mb', 'tl', 'tr', 'bl', 'br'].forEach((k) => o.setControlVisible(k, false)); }
    if (o.sfLocked) this.applyLock(o, true);
  }
  fit() {
    const box = $(this.el, '.sfe-stage').getBoundingClientRect();
    const cw = Math.max(200, box.width), ch = Math.max(150, box.height);
    this.canvas.setDimensions({ width: cw, height: ch });
    this.baseZoom = Math.min(cw / W, ch / H) * 0.96;
    const z = this.baseZoom * this.userZoom;
    this.canvas.setViewportTransform([z, 0, 0, z, (cw - W * z) / 2 + this.pan.x, (ch - H * z) / 2 + this.pan.y]);
    this.updateZoomLabel();
    this.canvas.requestRenderAll();
  }
  resetView() { this.userZoom = 1; this.pan = { x: 0, y: 0 }; this.fit(); }
  updateZoomLabel() { $(this.el, '[data-k=zoom]').textContent = Math.round(this.userZoom * 100) + '%'; }
  drawHelpers(ctx) {
    const c = this.canvas, v = c.viewportTransform;
    ctx.save(); ctx.transform(v[0], v[1], v[2], v[3], v[4], v[5]);
    // 화면 밖 어둡게
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(-4000, -4000, 4000, H + 8000); ctx.fillRect(W, -4000, 4000, H + 8000); ctx.fillRect(0, -4000, W, 4000); ctx.fillRect(0, H, W, 4000);
    if (this.showHelpers) {
      if (this.grid && this.userZoom >= 0.6) {
        ctx.strokeStyle = 'rgba(60,140,255,0.13)'; ctx.lineWidth = 1 / v[0];
        for (let x = 0; x <= W; x += 60) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
        for (let y = GROUND % 60; y <= H; y += 60) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
      }
      ctx.setLineDash([12, 10]); ctx.lineWidth = 2 / v[0];
      ctx.strokeStyle = 'rgba(255,90,60,0.75)'; ctx.beginPath(); ctx.moveTo(0, GROUND - 380); ctx.lineTo(W, GROUND - 380); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,226,60,0.8)'; ctx.beginPath(); ctx.moveTo(0, GROUND); ctx.lineTo(W, GROUND); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.beginPath(); ctx.moveTo(WALL_L, 0); ctx.lineTo(WALL_L, H); ctx.moveTo(WALL_R, 0); ctx.lineTo(WALL_R, H); ctx.stroke();
      ctx.setLineDash([]);
      ctx.font = `bold ${Math.round(18 / v[0])}px sans-serif`; ctx.fillStyle = 'rgba(255,120,90,0.95)'; ctx.textBaseline = 'bottom';
      ctx.fillText('↑ 바닥에서 점프로 오를 수 있는 높이 (380)', 10, GROUND - 384);
      ctx.fillStyle = 'rgba(255,226,60,0.95)'; ctx.fillText('바닥 (y 900)', 10, GROUND - 4);
    }
    if (this.guideLines.length) {
      ctx.strokeStyle = '#ff2a8a'; ctx.lineWidth = 1.5 / v[0];
      this.guideLines.forEach((g) => { ctx.beginPath(); if (g.v) { ctx.moveTo(g.v, -2000); ctx.lineTo(g.v, H + 2000); } else { ctx.moveTo(-2000, g.h); ctx.lineTo(W + 2000, g.h); } ctx.stroke(); });
    }
    if (this.polyPts && this.polyPts.length) {
      ctx.strokeStyle = '#ff2a8a'; ctx.lineWidth = 3 / v[0]; ctx.beginPath();
      this.polyPts.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
      if (this.polyHover) ctx.lineTo(this.polyHover.x, this.polyHover.y);
      ctx.stroke(); ctx.fillStyle = '#fff'; this.polyPts.forEach((p) => { ctx.beginPath(); ctx.arc(p.x, p.y, 5 / v[0], 0, Math.PI * 2); ctx.fill(); });
    }
    ctx.restore();
  }
  // ------------------------------------------------------------ 스테이지 불러오기·저장
  blankStage() {
    const names = loadCustom().map((s) => s.name); let n = 1; while (names.indexOf('내 배경 ' + n) >= 0) n++;
    return { id: newId(), name: '내 배경 ' + n, base: 'brick', fabric: { objects: [] }, isNew: true };
  }
  async loadStage(st, keepId) {
    this.loading = true;
    this.stage = { id: keepId === false ? newId() : st.id, name: st.name, base: baseInfo(st.base).key, baseColor: st.baseColor || '#f4f1ea' };
    if (st.builtin) { this.stage.id = newId(); this.stage.name = st.name + ' (복사)'; }
    this.canvas.discardActiveObject();
    await this.canvas.loadFromJSON({ ...(st.fabric || { objects: [] }), background: '', backgroundImage: undefined });
    if (!this.canvas.getObjects().some((o) => o.sfKind === 'spawn') && (st.isNew || st.builtin)) {
      this.canvas.add(makeSpawn('P1', 560)); this.canvas.add(makeSpawn('P2', 1360));
    }
    this.canvas.getObjects().forEach((o) => this.decorate(o));
    this.applyBase();
    this.loading = false;
    this.history = [this.snapshot()]; this.redo = [];
    this.setDirty(!!(st.builtin || keepId === false));
    $(this.el, '[data-k=name]').value = this.stage.name;
    if (!st.builtin && !st.isNew) localStorage.setItem('sf2_editor_last', this.stage.id);
    this.setTool('select'); this.renderSide(); this.resetView();
    this.toast('"' + this.stage.name + '" 편집 중');
  }
  applyBase() {
    const img = new FabricImage(baseCanvas(this.stage.base, this.stage.baseColor), { left: 0, top: 0, selectable: false, evented: false, excludeFromExport: true, objectCaching: false });
    this.canvas.backgroundImage = img;
    this.canvas.requestRenderAll();
  }
  snapshot() { return JSON.stringify({ f: canvasToJSON(this.canvas), b: this.stage.base, c: this.stage.baseColor }); }
  changed() {
    if (this.loading) return;
    this.setDirty(true);
    clearTimeout(this.histT);
    this.histT = setTimeout(() => {
      const s = this.snapshot();
      if (this.history[this.history.length - 1] !== s) { this.history.push(s); if (this.history.length > 80) this.history.shift(); this.redo = []; }
      this.renderLayers(); this.updateCount();
    }, 160);
  }
  async restore(s) {
    this.loading = true;
    const d = JSON.parse(s);
    this.stage.base = d.b; this.stage.baseColor = d.c;
    this.canvas.discardActiveObject();
    await this.canvas.loadFromJSON({ ...d.f, background: '', backgroundImage: undefined });
    this.canvas.getObjects().forEach((o) => { o.__sfDecorated = false; this.decorate(o); });
    this.applyBase(); this.loading = false; this.setDirty(true); this.renderSide();
  }
  undo() { if (this.history.length < 2) { this.toast('더 되돌릴 게 없어요'); return; } this.redo.push(this.history.pop()); this.restore(this.history[this.history.length - 1]); }
  redoAct() { if (!this.redo.length) { this.toast('다시 할 게 없어요'); return; } const s = this.redo.pop(); this.history.push(s); this.restore(s); }
  setDirty(d) { this.dirty = d; $(this.el, '[data-k=dirty]').textContent = d ? '● 저장 안 됨' : '✓ 저장됨'; }
  async buildStageData() {
    const fabric = canvasToJSON(this.canvas);
    delete fabric.backgroundImage; delete fabric.background;
    const st = { id: this.stage.id, name: this.stage.name, base: this.stage.base, baseColor: this.stage.baseColor, fabric, rev: Date.now() };
    try {
      const r = await renderStage(st), t = document.createElement('canvas'); t.width = 384; t.height = 216;
      const g = t.getContext('2d'); g.drawImage(baseCanvas(st.base, st.baseColor), 0, 0, 384, 216); g.drawImage(r.back, 0, 0, 384, 216); if (r.front) g.drawImage(r.front, 0, 0, 384, 216);
      st.thumb = t.toDataURL('image/jpeg', 0.8);
    } catch (e) { /* 미리보기 실패는 무시 */ }
    return st;
  }
  async save() {
    this.stage.name = ($(this.el, '[data-k=name]').value || '').trim().slice(0, 24) || this.stage.name;
    const st = await this.buildStageData();
    if (!upsertCustom(st)) { this.toast('저장 공간이 부족해요. 큰 이미지를 줄이거나 내보내기(JSON)로 보관하세요', 5000); return false; }
    localStorage.setItem('sf2_editor_last', st.id);
    this.setDirty(false); this.toast('저장했어요 · 게임의 배경 선택 화면에 "' + st.name + '"이(가) 나와요');
    return true;
  }
  async saveAs() {
    this.stage.id = newId(); this.stage.name = (this.stage.name + ' 복사').slice(0, 24);
    $(this.el, '[data-k=name]').value = this.stage.name;
    await this.save();
  }
  // ------------------------------------------------------------ 도구
  setTool(t) {
    if (this.tool === 'polygon' && t !== 'polygon') this.cancelPolygon();
    this.tool = t;
    const c = this.canvas, drawing = t === 'draw';
    c.isDrawingMode = drawing;
    if (drawing) this.applyBrush();
    const creating = !['select', 'draw'].includes(t);
    c.selection = t === 'select'; c.skipTargetFind = creating; c.defaultCursor = t === 'hand' ? 'grab' : creating ? 'crosshair' : 'default';
    if (creating) c.discardActiveObject();
    this.el.querySelectorAll('[data-tool]').forEach((b) => b.classList.toggle('on', b.dataset.tool === t));
    const hints = {
      select: '눌러서 고르기 · 끌어서 여러 개 고르기 · Shift+클릭 추가 선택 · 휠로 확대 · 가운데 단추/스페이스+끌기로 화면 이동',
      hand: '끌어서 화면 이동 · 휠로 확대/축소', block: '끌어서 블럭 그리기 (단단한 장애물 · 옆으로 못 지나가고 위에 올라설 수 있어요)',
      floor: '끌어서 발판 그리기 (아래에서 점프해 통과 · 위에서 ↓로 내려감)', spawn1: '눌러서 플레이어1 시작 위치 놓기', spawn2: '눌러서 플레이어2 시작 위치 놓기',
      rect: '끌어서 사각형', circle: '끌어서 원 (Shift: 정원)', triangle: '끌어서 삼각형', star: '끌어서 별', polygon: '눌러서 꼭짓점 찍기 · 더블클릭/Enter 로 완성 · Esc 취소',
      line: '끌어서 선 (Shift: 45° 단위)', arrow: '끌어서 화살표', text: '눌러서 글자 넣기 → 바로 입력', draw: '자유롭게 그리기 · 오른쪽에서 붓 종류·색·굵기',
      sticker: '오른쪽에서 스티커를 골라 넣어요', image: '이미지 파일을 고르거나 화면에 끌어다 놓으세요'
    };
    this.hint(hints[t] || '');
    this.renderSide();
  }
  applyBrush() {
    const c = this.canvas, b = this.brush;
    const br = b.kind === 'circle' ? new CircleBrush(c) : b.kind === 'spray' ? new SprayBrush(c) : new PencilBrush(c);
    br.color = b.color; br.width = b.width;
    if (b.kind === 'spray') { br.density = 24; br.dotWidth = Math.max(1, b.width / 6); }
    c.freeDrawingBrush = br;
  }
  scenePt(e) { const p = this.canvas.getScenePoint(e); return { x: p.x, y: p.y }; }
  snapV(v) { return this.grid ? Math.round(v / GRID) * GRID : Math.round(v); }
  onDown(o) {
    const e = o.e, p = this.scenePt(e);
    if (this.tool === 'hand' || e.button === 1 || this.spaceDown) { this.panning = { x: e.clientX, y: e.clientY }; this.canvas.setCursor('grabbing'); return; }
    if (this.tool === 'polygon') { this.polyPts = this.polyPts || []; this.polyPts.push({ x: this.snapV(p.x), y: this.snapV(p.y) }); this.canvas.requestRenderAll(); return; }
    if (this.tool === 'spawn1' || this.tool === 'spawn2') { this.placeSpawn(this.tool === 'spawn1' ? 'P1' : 'P2', p); return; }
    if (this.tool === 'text') { this.addText(p); return; }
    if (this.tool === 'image') { this.pickFile('image/*,.svg'); this.setTool('select'); return; }
    if (this.tool === 'sticker') { return; }
    if (['block', 'floor', 'rect', 'circle', 'triangle', 'star', 'line', 'arrow'].includes(this.tool)) {
      this.drag = { x0: this.snapV(p.x), y0: this.snapV(p.y), obj: null };
    }
  }
  onMove(o) {
    const e = o.e, p = this.scenePt(e);
    $(this.el, '[data-k=pos]').textContent = 'x ' + Math.round(p.x) + ', y ' + Math.round(p.y);
    if (this.panning) {
      const v = this.canvas.viewportTransform; v[4] += e.clientX - this.panning.x; v[5] += e.clientY - this.panning.y;
      this.pan.x += e.clientX - this.panning.x; this.pan.y += e.clientY - this.panning.y;
      this.panning = { x: e.clientX, y: e.clientY }; this.canvas.setViewportTransform(v); return;
    }
    if (this.tool === 'polygon' && this.polyPts) { this.polyHover = p; this.canvas.requestRenderAll(); return; }
    if (!this.drag) return;
    const d = this.drag, x1 = this.snapV(p.x), y1 = this.snapV(p.y);
    let L = Math.min(d.x0, x1), T = Math.min(d.y0, y1), Wd = Math.abs(x1 - d.x0), Hd = Math.abs(y1 - d.y0);
    if (e.shiftKey && ['circle', 'rect', 'star', 'triangle'].includes(this.tool)) { const s = Math.max(Wd, Hd); Wd = Hd = s; L = x1 < d.x0 ? d.x0 - s : d.x0; T = y1 < d.y0 ? d.y0 - s : d.y0; }
    if (d.obj) this.canvas.remove(d.obj);
    d.obj = this.makeShape(this.tool, L, T, Math.max(4, Wd), Math.max(4, Hd), { x1: d.x0, y1: d.y0, x2: x1, y2: y1, shift: e.shiftKey });
    if (d.obj) { d.obj.set({ opacity: 0.7 }); this.loading = true; this.canvas.add(d.obj); this.loading = false; }
  }
  onUp(o) {
    if (this.panning) { this.panning = null; this.canvas.setCursor(this.tool === 'hand' ? 'grab' : 'default'); return; }
    if (!this.drag) return;
    const d = this.drag; this.drag = null;
    let obj = d.obj;
    if (obj) { this.loading = true; this.canvas.remove(obj); this.loading = false; }
    const p = this.scenePt(o.e), tiny = Math.abs(this.snapV(p.x) - d.x0) < 12 && Math.abs(this.snapV(p.y) - d.y0) < 12;
    if (tiny) {
      if (this.tool === 'line' || this.tool === 'arrow') { this.toast('선은 끌어서 그려요'); return; }
      const dw = this.tool === 'block' ? 200 : this.tool === 'floor' ? 280 : 160, dh = this.tool === 'block' ? 160 : 160;
      obj = this.makeShape(this.tool, d.x0 - dw / 2, this.tool === 'block' ? Math.min(d.y0, GROUND - dh) : d.y0 - dh / 2, dw, dh, {});
    } else if (obj) obj.set({ opacity: 1 });
    if (!obj) return;
    if (obj.sfKind === 'block' || obj.sfKind === 'floor') normalizeGameplayObject(obj);
    this.canvas.add(obj); this.canvas.setActiveObject(obj); this.setTool('select');
  }
  makeShape(tool, L, T, Wd, Hd, ex) {
    const D = this.newDefaults, base = { originX: 'left', originY: 'top', left: L, top: T, sfLayer: 'back' };
    const deco = { fill: D.fill, stroke: D.stroke, strokeWidth: D.strokeWidth, strokeUniform: true };
    switch (tool) {
      case 'block': return makeBlock({ left: L, top: T, width: Math.max(40, Wd), height: Math.max(30, Hd), sfColor: D.blockColor, sfStyle: D.blockStyle });
      case 'floor': return makeFloor({ left: L, top: T, width: Math.max(80, Wd), sfColor: D.floorColor, sfStyle: D.floorStyle });
      case 'rect': return new Rect({ ...base, ...deco, width: Wd, height: Hd, rx: 0, ry: 0, sfName: '사각형' });
      case 'circle': return new Ellipse({ ...base, ...deco, rx: Wd / 2, ry: Hd / 2, sfName: Wd === Hd ? '원' : '타원' });
      case 'triangle': return new Triangle({ ...base, ...deco, width: Wd, height: Hd, sfName: '삼각형' });
      case 'star': { const pts = starPoints(1, 0.45, 5).map((q) => ({ x: (q.x + 1) / 2 * Wd, y: (q.y + 1) / 2 * Hd })); return new Polygon(pts, { ...base, ...deco, sfName: '별' }); }
      case 'line': case 'arrow': {
        let { x1, y1, x2, y2 } = ex;
        if (ex.shift) { const a = Math.round(Math.atan2(y2 - y1, x2 - x1) / (Math.PI / 4)) * (Math.PI / 4), len = Math.hypot(x2 - x1, y2 - y1); x2 = x1 + Math.cos(a) * len; y2 = y1 + Math.sin(a) * len; }
        if (tool === 'line') return new Line([x1, y1, x2, y2], { stroke: D.lineColor, strokeWidth: D.lineWidth, strokeLineCap: 'round', sfName: '선', sfLayer: 'back' });
        const a = Math.atan2(y2 - y1, x2 - x1), hl = Math.max(18, D.lineWidth * 3), hw = Math.max(12, D.lineWidth * 2.2);
        const bx = x2 - Math.cos(a) * hl, by = y2 - Math.sin(a) * hl;
        const d = `M ${x1} ${y1} L ${bx} ${by} M ${x2} ${y2} L ${bx + Math.cos(a + Math.PI / 2) * hw} ${by + Math.sin(a + Math.PI / 2) * hw} L ${bx - Math.cos(a + Math.PI / 2) * hw} ${by - Math.sin(a + Math.PI / 2) * hw} Z`;
        return new Path(d, { stroke: D.lineColor, strokeWidth: D.lineWidth, fill: D.lineColor, strokeLineCap: 'round', strokeLineJoin: 'round', sfName: '화살표', sfLayer: 'back' });
      }
    }
    return null;
  }
  placeSpawn(label, p) {
    const old = this.canvas.getObjects().find((o) => o.sfKind === 'spawn' && o.sfLabel === label);
    const x = Math.max(WALL_L, Math.min(WALL_R, this.snapV(p.x)));
    if (old) { old.set({ left: x - 45, top: Math.min(GROUND, this.snapV(p.y)) - 300 }); old.setCoords(); this.canvas.setActiveObject(old); this.changed(); this.canvas.requestRenderAll(); }
    else { const s = makeSpawn(label, x); s.set({ top: Math.min(GROUND, this.snapV(p.y)) - 300 }); this.canvas.add(s); this.canvas.setActiveObject(s); }
    this.setTool('select');
  }
  addText(p) {
    const t = new IText('글자를 입력하세요', { left: this.snapV(p.x), top: this.snapV(p.y), originX: 'left', originY: 'top', fontFamily: FONTS[0][0], fontSize: 64, fill: '#222222', stroke: '#ffffff', strokeWidth: 0, paintFirst: 'stroke', sfName: '글자', sfLayer: 'back' });
    this.canvas.add(t); this.canvas.setActiveObject(t); this.setTool('select');
    t.enterEditing(); t.selectAll();
  }
  finishPolygon() {
    const pts = this.polyPts || [];
    if (pts.length >= 3) {
      const D = this.newDefaults;
      const poly = new Polygon(pts.map((q) => ({ x: q.x, y: q.y })), { fill: D.fill, stroke: D.stroke, strokeWidth: D.strokeWidth, strokeUniform: true, sfName: '다각형', sfLayer: 'back' });
      this.canvas.add(poly); this.canvas.setActiveObject(poly);
    } else this.toast('꼭짓점을 3개 이상 찍어 주세요');
    this.polyPts = null; this.polyHover = null; this.setTool('select');
  }
  cancelPolygon() { this.polyPts = null; this.polyHover = null; this.canvas.requestRenderAll(); }
  addSticker(kind) {
    const vc = this.viewCenter(), sketch = this.stage.base === 'paper' || this.stage.base === 'plain';
    const o = makeSticker(kind, this.snapV(vc.x), kind === 'cloud' || kind === 'sun' ? this.snapV(Math.min(vc.y, 400)) : GROUND, sketch);
    if (!o) return;
    o.set({ sfLayer: 'back' }); this.canvas.add(o); this.canvas.setActiveObject(o); this.canvas.requestRenderAll(); this.setTool('select');
  }
  viewCenter() { const c = this.canvas, v = c.viewportTransform; return { x: (c.getWidth() / 2 - v[4]) / v[0], y: (c.getHeight() / 2 - v[5]) / v[3] }; }
  // ------------------------------------------------------------ 이동·크기 보정 (격자, 스마트 가이드, 게임 규칙)
  onMoving(e) {
    const o = e.target; this.guideLines = [];
    if (this.grid && !e.e.altKey) { o.set({ left: this.snapV(o.left), top: this.snapV(o.top) }); }
    if (this.guides && !e.e.altKey) {
      o.setCoords();
      const b = o.getBoundingRect(), xs = [b.left, b.left + b.width / 2, b.left + b.width], ys = [b.top, b.top + b.height / 2, b.top + b.height];
      const tx = [W / 2, WALL_L, WALL_R, 0, W], ty = [GROUND, H / 2, GROUND - 380];
      const act = new Set(this.canvas.getActiveObjects());
      this.canvas.getObjects().forEach((q) => { if (act.has(q) || !q.visible) return; const r = q.getBoundingRect(); tx.push(r.left, r.left + r.width / 2, r.left + r.width); ty.push(r.top, r.top + r.height / 2, r.top + r.height); });
      const th = 8 / this.canvas.viewportTransform[0];
      let bx = null, by = null;
      xs.forEach((x) => tx.forEach((t) => { const d = t - x; if (Math.abs(d) < th && (bx === null || Math.abs(d) < Math.abs(bx.d))) bx = { d, t }; }));
      ys.forEach((y) => ty.forEach((t) => { const d = t - y; if (Math.abs(d) < th && (by === null || Math.abs(d) < Math.abs(by.d))) by = { d, t }; }));
      if (bx) { o.set({ left: o.left + bx.d }); this.guideLines.push({ v: bx.t }); }
      if (by) { o.set({ top: o.top + by.d }); this.guideLines.push({ h: by.t }); }
    }
    if (o.sfKind === 'spawn') { const b = o.getBoundingRect(); if (b.top + b.height > GROUND) o.set({ top: o.top - (b.top + b.height - GROUND) }); }
    o.setCoords();
  }
  onScaling(e) {
    const o = e.target;
    if ((o.sfKind === 'block' || o.sfKind === 'floor') && this.grid) {
      const w = this.snapV(o.width * o.scaleX), h = this.snapV(o.height * o.scaleY);
      o.set({ scaleX: Math.max(40, w) / o.width, scaleY: o.sfKind === 'floor' ? 1 : Math.max(30, h) / o.height });
    }
  }
  afterModify(o) {
    this.guideLines = [];
    const list = o && ctorType(o) === 'ActiveSelection' ? [] : [o];
    list.forEach((q) => { if (q && (q.sfKind === 'block' || q.sfKind === 'floor')) normalizeGameplayObject(q); });
    this.renderSide(); this.canvas.requestRenderAll();
  }
  // ------------------------------------------------------------ 편집 동작
  selected() { return this.canvas.getActiveObjects(); }
  deleteSelection() {
    const objs = this.selected(); if (!objs.length) return;
    this.canvas.discardActiveObject(); objs.forEach((o) => this.canvas.remove(o)); this.canvas.requestRenderAll(); this.renderSide();
  }
  async copy() {
    const a = this.canvas.getActiveObject(); if (!a) return;
    this.clip = await a.clone(SF_PROPS); this.toast('복사했어요 (Ctrl+V 붙여넣기)');
  }
  async paste(offset) {
    if (!this.clip) return;
    const c = await this.clip.clone(SF_PROPS);
    this.canvas.discardActiveObject();
    c.set({ left: c.left + (offset || 30), top: c.top + (offset || 30), evented: true });
    if (ctorType(c) === 'ActiveSelection') {
      c.canvas = this.canvas;
      c.forEachObject((o) => { if (o.sfKind === 'spawn') return; this.canvas.add(o); });
      c.setCoords();
    } else if (c.sfKind !== 'spawn') this.canvas.add(c);
    this.clip.set({ left: this.clip.left + 30, top: this.clip.top + 30 });
    this.canvas.setActiveObject(c); this.canvas.requestRenderAll();
  }
  async duplicate() { await this.copy(); const keep = this.clip; await this.paste(30); this.clip = keep; }
  group() {
    const a = this.canvas.getActiveObject();
    if (!a || ctorType(a) !== 'ActiveSelection') { this.toast('묶을 개체를 두 개 이상 고르세요'); return; }
    const objs = a.getObjects().filter((o) => !isGameplay(o));
    if (objs.length < 2) { this.toast('블럭·발판·시작 위치는 묶을 수 없어요 (장식만 묶어요)'); return; }
    this.canvas.discardActiveObject();
    this.loading = true; objs.forEach((o) => this.canvas.remove(o)); this.loading = false;
    const g = new Group(objs, { sfName: '묶음', sfLayer: objs[0].sfLayer || 'back' });
    this.canvas.add(g); this.canvas.setActiveObject(g); this.canvas.requestRenderAll();
  }
  ungroup() {
    const g = this.canvas.getActiveObject();
    if (!g || ctorType(g) !== 'Group') { this.toast('묶음을 먼저 고르세요'); return; }
    this.loading = true;
    const items = g.removeAll(); this.canvas.remove(g);
    items.forEach((o) => { o.__sfDecorated = false; this.canvas.add(o); });
    this.loading = false; this.changed();
    this.canvas.setActiveObject(new ActiveSelection(items, { canvas: this.canvas })); this.canvas.requestRenderAll();
  }
  order(how) {
    const objs = this.selected(); if (!objs.length) return;
    const c = this.canvas;
    objs.forEach((o) => { if (how === 'front') c.bringObjectToFront(o); else if (how === 'back') c.sendObjectToBack(o); else if (how === 'up') c.bringObjectForward(o); else c.sendObjectBackwards(o); });
    c.requestRenderAll(); this.changed();
  }
  align(how) {
    const objs = this.selected(); if (!objs.length) return;
    const boxes = objs.map((o) => ({ o, b: o.getBoundingRect() }));
    let ref;
    if (objs.length === 1) ref = { left: 0, top: 0, width: W, height: how === 'bottom' ? GROUND : H };
    else { const L = Math.min(...boxes.map((q) => q.b.left)), T = Math.min(...boxes.map((q) => q.b.top)), R = Math.max(...boxes.map((q) => q.b.left + q.b.width)), B = Math.max(...boxes.map((q) => q.b.top + q.b.height)); ref = { left: L, top: T, width: R - L, height: B - T }; }
    const a = this.canvas.getActiveObject(); if (a && ctorType(a) === 'ActiveSelection') this.canvas.discardActiveObject();
    boxes.forEach(({ o, b }) => {
      let dx = 0, dy = 0;
      if (how === 'left') dx = ref.left - b.left; if (how === 'hcenter') dx = ref.left + ref.width / 2 - (b.left + b.width / 2); if (how === 'right') dx = ref.left + ref.width - (b.left + b.width);
      if (how === 'top') dy = ref.top - b.top; if (how === 'vcenter') dy = ref.top + ref.height / 2 - (b.top + b.height / 2); if (how === 'bottom') dy = ref.top + ref.height - (b.top + b.height);
      o.set({ left: o.left + dx, top: o.top + dy }); o.setCoords();
    });
    if (objs.length > 1) this.canvas.setActiveObject(new ActiveSelection(objs, { canvas: this.canvas }));
    this.canvas.requestRenderAll(); this.changed();
  }
  distribute(axis) {
    const objs = this.selected(); if (objs.length < 3) { this.toast('세 개 이상 고르면 간격을 똑같이 맞춰요'); return; }
    const a = this.canvas.getActiveObject(); if (a && ctorType(a) === 'ActiveSelection') this.canvas.discardActiveObject();
    const bx = objs.map((o) => ({ o, b: o.getBoundingRect() })).sort((p, q) => (axis === 'h' ? p.b.left - q.b.left : p.b.top - q.b.top));
    const first = bx[0].b, last = bx[bx.length - 1].b;
    const total = axis === 'h' ? (last.left + last.width - first.left) : (last.top + last.height - first.top);
    const sizes = bx.reduce((s, q) => s + (axis === 'h' ? q.b.width : q.b.height), 0), gap = (total - sizes) / (bx.length - 1);
    let cur = axis === 'h' ? first.left : first.top;
    bx.forEach(({ o, b }) => { const d = cur - (axis === 'h' ? b.left : b.top); o.set(axis === 'h' ? { left: o.left + d } : { top: o.top + d }); o.setCoords(); cur += (axis === 'h' ? b.width : b.height) + gap; });
    this.canvas.setActiveObject(new ActiveSelection(objs, { canvas: this.canvas })); this.canvas.requestRenderAll(); this.changed();
  }
  toGround() {
    this.selected().forEach((o) => { const b = o.getBoundingRect(); o.set({ top: o.top + (GROUND - (b.top + b.height)) }); o.setCoords(); });
    this.canvas.requestRenderAll(); this.changed();
  }
  applyLock(o, lock) {
    o.sfLocked = lock;
    o.set({ lockMovementX: lock, lockMovementY: lock, lockScalingX: lock || o.sfKind === 'spawn', lockScalingY: lock || o.sfKind === 'floor' || o.sfKind === 'spawn', lockRotation: lock || isGameplay(o), hasControls: !lock && o.sfKind !== 'spawn', hoverCursor: lock ? 'not-allowed' : 'move' });
  }
  flip(axis) { this.selected().forEach((o) => { if (isGameplay(o)) return; o.set(axis === 'x' ? { flipX: !o.flipX } : { flipY: !o.flipY }); }); this.canvas.requestRenderAll(); this.changed(); }
  // ------------------------------------------------------------ 가져오기·내보내기
  pickFile(accept) { const f = $(this.el, '[data-k=file]'); f.accept = accept || '.json,application/json,image/*,.svg'; f.value = ''; f.click(); }
  async importFiles(files) {
    let stages = 0, objs = 0;
    for (const file of Array.from(files)) {
      const name = file.name.toLowerCase();
      try {
        const isImg = file.type.startsWith('image/') || /\.(png|jpe?g|gif|webp|bmp|svg)$/.test(name);
        if (name.endsWith('.json') || file.type === 'application/json' || !isImg) {
          const list = parseStageFile(await file.text());
          list.forEach((s) => { if (loadCustom().some((q) => q.id === s.id)) s.id = newId(); upsertCustom(s); stages++; });
          if (list.length === 1 && !this.dirty) await this.loadStage(list[0]);
        } else if (name.endsWith('.svg') || file.type === 'image/svg+xml') {
          const { objects, options } = await loadSVGFromString(await file.text());
          const g = util.groupSVGElements(objects.filter(Boolean), options);
          this.fitInto(g, 700); g.set({ sfName: file.name.replace(/\.svg$/i, '').slice(0, 20), sfLayer: 'back' }); this.canvas.add(g); this.canvas.setActiveObject(g); objs++;
        } else if (file.type.startsWith('image/')) {
          const url = await this.shrinkImage(file);
          const img = await FabricImage.fromURL(url);
          this.fitInto(img, 800); img.set({ sfName: file.name.replace(/\.[a-z0-9]+$/i, '').slice(0, 20), sfLayer: 'back' }); this.canvas.add(img); this.canvas.setActiveObject(img); objs++;
        }
      } catch (e) { console.warn(e); this.toast('"' + file.name + '"을(를) 불러오지 못했어요'); }
    }
    this.canvas.requestRenderAll();
    if (stages) { this.toast('배경 ' + stages + '개를 목록에 넣었어요'); if (this.libOpen) this.showLibrary(); }
    else if (objs) this.toast('그림 ' + objs + '개를 넣었어요');
  }
  fitInto(o, max) { const s = Math.min(1, max / Math.max(o.width * o.scaleX, o.height * o.scaleY)); const vc = this.viewCenter(); o.set({ scaleX: o.scaleX * s, scaleY: o.scaleY * s, originX: 'center', originY: 'center', left: vc.x, top: vc.y }); o.setCoords(); }
  shrinkImage(file) {
    return new Promise((res, rej) => {
      const fr = new FileReader();
      fr.onload = () => {
        const im = new Image();
        im.onload = () => {
          const s = Math.min(1, 1600 / Math.max(im.width, im.height)), c = document.createElement('canvas');
          c.width = Math.round(im.width * s); c.height = Math.round(im.height * s); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
          res(c.toDataURL(file.type === 'image/jpeg' ? 'image/jpeg' : 'image/png', 0.88));
        };
        im.onerror = rej; im.src = fr.result;
      };
      fr.onerror = rej; fr.readAsDataURL(file);
    });
  }
  async exportAs(kind) {
    const st = await this.buildStageData();
    const nm = safeName(st.name);
    if (kind === 'json') { await saveFile(nm + '.json', stageFileText(st), 'application/json'); this.toast('JSON 파일로 내보냈어요 (게임·편집기의 가져오기로 불러와요)'); }
    else if (kind === 'png') {
      const r = await renderStage(st), c = document.createElement('canvas'); c.width = W; c.height = H;
      const g = c.getContext('2d'); g.drawImage(baseCanvas(st.base, st.baseColor), 0, 0); g.drawImage(r.back, 0, 0); if (r.front) g.drawImage(r.front, 0, 0);
      await saveFile(nm + '.png', dataURLtoBlob(c.toDataURL('image/png')), 'image/png'); this.toast('PNG 그림으로 내보냈어요');
    } else if (kind === 'svg') {
      const c = this.canvas, v = c.viewportTransform.slice(), hidden = c.getObjects().filter((o) => o.sfKind === 'spawn');
      hidden.forEach((o) => { o.visible = false; });
      c.backgroundImage.excludeFromExport = false;
      const svg = c.toSVG({ width: W, height: H, viewBox: { x: 0, y: 0, width: W, height: H } });
      c.backgroundImage.excludeFromExport = true; hidden.forEach((o) => { o.visible = true; }); c.setViewportTransform(v);
      await saveFile(nm + '.svg', svg, 'image/svg+xml'); this.toast('SVG(벡터 그림)로 내보냈어요');
    }
  }
  // ------------------------------------------------------------ 목록(라이브러리)
  showLibrary(first) {
    this.closeModal();
    const mine = loadCustom(), m = document.createElement('div'); m.className = 'sfe-modal';
    const card = (s, mineFlag) => `<div class="sfe-card" data-id="${esc(s.id)}" data-mine="${mineFlag ? 1 : 0}">
        ${s.thumb ? `<img src="${s.thumb}" data-a="open">` : `<div class="ph" data-a="open">${mineFlag ? '🖼' : '★'}</div>`}
        <div class="meta"><b>${esc(s.name)}</b>
        ${mineFlag ? '<button data-a="open">열기</button><button data-a="dup">복제</button><button data-a="ren">이름</button><button data-a="exp">⇩</button><button data-a="del" class="warn">삭제</button>' : '<button data-a="open">이걸로 시작</button>'}</div></div>`;
    m.innerHTML = `<div class="box"><h2>📂 배경 목록</h2>
      <div class="sfe-row"><button class="main" data-a="blank">＋ 빈 배경 만들기</button><button data-a="import">⇧ JSON 가져오기</button>${first ? '' : '<button data-a="close">닫기</button>'}
      <span style="color:#9a9cac">만든 배경은 이 브라우저에 저장되고, 게임의 배경 선택 화면에 나와요.</span></div>
      <h3 style="color:#9fe0ff">내 배경 (${mine.length})</h3>
      <div class="sfe-cards">${mine.length ? mine.map((s) => card(s, true)).join('') : '<div style="color:#9a9cac">아직 없어요. 빈 배경이나 아래 기본 배경으로 시작해 보세요.</div>'}</div>
      <h3 style="color:#9fe0ff">기본 배경으로 시작</h3>
      <div class="sfe-cards">${BUILTIN.map((s) => card(s, false)).join('')}</div></div>`;
    m.addEventListener('click', async (e) => {
      const a = e.target.closest('[data-a]'); if (!a) { if (e.target === m && !first) this.closeModal(); return; }
      const act = a.dataset.a, cardEl = a.closest('.sfe-card'), id = cardEl && cardEl.dataset.id, mineFlag = cardEl && cardEl.dataset.mine === '1';
      const st = id && (mineFlag ? loadCustom().find((s) => s.id === id) : BUILTIN.find((s) => s.id === id));
      if (act === 'close') this.closeModal();
      else if (act === 'blank') { if (await this.confirmDiscard()) { this.closeModal(); this.loadStage(this.blankStage()); } }
      else if (act === 'import') this.pickFile('.json,application/json');
      else if (act === 'open' && st) { if (await this.confirmDiscard()) { this.closeModal(); this.loadStage(st); } }
      else if (act === 'dup' && st) { const c = { ...st, id: newId(), name: (st.name + ' 복사').slice(0, 24) }; upsertCustom(c); this.showLibrary(first); }
      else if (act === 'ren' && st) { const nm = await this.askText('새 이름 (24자까지)', st.name); if (nm && nm.trim()) { st.name = nm.trim().slice(0, 24); upsertCustom(st); if (this.stage.id === st.id) { this.stage.name = st.name; $(this.el, '[data-k=name]').value = st.name; } this.showLibrary(first); } }
      else if (act === 'exp' && st) { saveFile(safeName(st.name) + '.json', stageFileText(st), 'application/json'); }
      else if (act === 'del' && st) { if (await this.ask('"' + st.name + '"을(를) 지울까요? 되돌릴 수 없어요.', '지우기')) { deleteCustom(st.id); if (this.stage.id === st.id) this.setDirty(true); this.showLibrary(first); } }
    });
    this.root.appendChild(m); this.modal = m; this.libOpen = true;
  }
  closeModal() { if (this.modal) { this.modal.remove(); this.modal = null; } this.libOpen = false; }
  async confirmDiscard() { return !this.dirty || this.ask('저장하지 않은 변경이 있어요. 버리고 계속할까요?', '버리고 계속'); }
  // 브라우저 기본 창 대신 편집기 안의 작은 대화창 (아티팩트 화면에서도 동작)
  dialog(msg, withInput, def, okLabel) {
    return new Promise((res) => {
      const d = document.createElement('div'); d.className = 'sfe-modal'; d.style.zIndex = 60;
      d.innerHTML = `<div class="box" style="width:min(460px,90vw)"><div style="font-size:15px;margin-bottom:12px">${esc(msg)}</div>
        ${withInput ? `<input data-k="v" maxlength="24" style="width:100%;margin-bottom:12px" value="${esc(def || '')}">` : ''}
        <div class="sfe-row" style="justify-content:flex-end"><button data-r="0">취소</button><button data-r="1" class="main">${esc(okLabel || '확인')}</button></div></div>`;
      const done = (ok) => { const v = withInput ? d.querySelector('[data-k=v]').value : true; d.remove(); this.dialogOpen = false; res(ok ? v : (withInput ? null : false)); };
      d.addEventListener('click', (e) => { const b = e.target.closest('[data-r]'); if (b) done(b.dataset.r === '1'); });
      d.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); done(true); } if (e.key === 'Escape') { e.preventDefault(); done(false); } e.stopPropagation(); });
      this.root.appendChild(d); this.dialogOpen = true;
      const inp = d.querySelector('input, button.main'); if (inp) { inp.focus(); if (inp.select) inp.select(); }
    });
  }
  ask(msg, okLabel) { return this.dialog(msg, false, null, okLabel); }
  askText(msg, def) { return this.dialog(msg, true, def, '확인'); }
  showHelp() {
    this.closeModal();
    const m = document.createElement('div'); m.className = 'sfe-modal';
    m.innerHTML = `<div class="box sfe-help"><h2>❔ 배경 편집기 도움말</h2>
      <p><b>게임 규칙이 있는 요소</b> — 🧱 <b>블럭</b>: 단단한 장애물, 옆으로 못 지나가고 위에 올라설 수 있어요(공중에 띄워도 돼요). ▬ <b>발판</b>: 아래에서 점프하면 통과해서 올라서고, 위에서 <kbd>↓</kbd> 로 내려가요. ①② <b>시작 위치</b>: 플레이어가 서는 곳.</p>
      <p><b>장식</b>은 충돌이 없어요. 오른쪽 속성에서 <b>레이어</b>를 '캐릭터 앞'으로 바꾸면 캐릭터를 가리는 앞쪽 장식이 돼요.</p>
      <p><b>단축키</b> — <kbd>V</kbd> 선택 · <kbd>H</kbd> 화면 이동 · <kbd>B</kbd> 블럭 · <kbd>F</kbd> 발판 · <kbd>R</kbd> 사각형 · <kbd>O</kbd> 원 · <kbd>L</kbd> 선 · <kbd>T</kbd> 글자 · <kbd>D</kbd> 그리기 · <kbd>P</kbd> 다각형<br>
      <kbd>Ctrl+Z</kbd> 되돌리기 · <kbd>Ctrl+Y</kbd> 다시 · <kbd>Ctrl+C/V</kbd> 복사/붙여넣기 · <kbd>Ctrl+D</kbd> 복제 · <kbd>Ctrl+G</kbd> 묶기 · <kbd>Ctrl+Shift+G</kbd> 풀기 · <kbd>Ctrl+A</kbd> 모두 선택 · <kbd>Del</kbd> 삭제 · 방향키 1px (<kbd>Shift</kbd> 10px) · <kbd>Ctrl+S</kbd> 저장 · <kbd>0</kbd> 화면 맞춤</p>
      <p><b>화면</b> — 마우스 휠로 확대/축소, <kbd>스페이스</kbd>+끌기 또는 가운데 단추로 이동. 끌 때 <kbd>Alt</kbd> 를 누르면 격자·가이드 없이 자유롭게.</p>
      <p><b>파일</b> — 💾 저장: 이 브라우저에 보관 · ⇩ 내보내기: JSON(다시 불러오기용) / PNG(그림) / SVG(벡터) · ⇧ 가져오기: JSON 배경, 이미지(PNG·JPG), SVG 그림. 화면에 파일을 끌어다 놓아도 돼요.</p>
      <div class="sfe-row"><button data-a="close" class="main">닫기</button></div></div>`;
    m.addEventListener('click', (e) => { if (e.target === m || e.target.closest('[data-a=close]')) this.closeModal(); });
    this.root.appendChild(m); this.modal = m;
  }
  popMenu(anchor, items) {
    this.closeMenu();
    const r = anchor.getBoundingClientRect(), m = document.createElement('div'); m.className = 'sfe-menu';
    m.style.left = r.left + 'px'; m.style.top = (r.bottom + 4) + 'px';
    items.forEach(([label, fn]) => { const b = document.createElement('button'); b.textContent = label; b.onclick = () => { this.closeMenu(); fn(); }; m.appendChild(b); });
    this.root.appendChild(m); this.menu = m;
    setTimeout(() => { this.menuOff = (e) => { if (!m.contains(e.target)) this.closeMenu(); }; window.addEventListener('mousedown', this.menuOff); });
  }
  closeMenu() { if (this.menu) { this.menu.remove(); this.menu = null; } if (this.menuOff) { window.removeEventListener('mousedown', this.menuOff); this.menuOff = null; } }
  // ------------------------------------------------------------ UI 연결
  bindUI() {
    const el = this.el;
    el.addEventListener('click', (e) => {
      const t = e.target.closest('[data-tool]'); if (t) { this.setTool(t.dataset.tool); if (t.dataset.tool === 'image') this.pickFile('image/*,.svg'); return; }
      const a = e.target.closest('[data-act]'); if (!a) return;
      const act = a.dataset.act;
      if (act === 'library') this.showLibrary();
      else if (act === 'new') this.confirmDiscard().then((ok) => { if (ok) this.loadStage(this.blankStage()); });
      else if (act === 'save') this.save();
      else if (act === 'saveas') this.saveAs();
      else if (act === 'undo') this.undo();
      else if (act === 'redo') this.redoAct();
      else if (act === 'export') this.popMenu(a, [['JSON (다시 불러오기용)', () => this.exportAs('json')], ['PNG 그림', () => this.exportAs('png')], ['SVG 벡터 그림', () => this.exportAs('svg')]]);
      else if (act === 'import') this.pickFile();
      else if (act === 'help') this.showHelp();
      else if (act === 'fit') this.resetView();
      else if (act === 'test') this.save().then((ok) => { if (ok && this.opts.onTest) this.opts.onTest(this.stage.id); });
      else if (act === 'exit') this.confirmDiscard().then((ok) => { if (ok && this.opts.onExit) this.opts.onExit(); });
    });
    $(el, '[data-k=name]').addEventListener('input', (e) => { this.stage.name = e.target.value.slice(0, 24); this.setDirty(true); });
    $(el, '[data-k=file]').addEventListener('change', (e) => { if (e.target.files.length) this.importFiles(e.target.files); });
    el.querySelectorAll('[data-opt]').forEach((cb) => cb.addEventListener('change', () => {
      const k = cb.dataset.opt; if (k === 'grid') this.grid = cb.checked; if (k === 'guides') this.guides = cb.checked; if (k === 'helpers') this.showHelpers = cb.checked; this.canvas.requestRenderAll();
    }));
    if (window.ResizeObserver) { this.ro = new ResizeObserver(() => this.fit()); this.ro.observe($(el, '.sfe-stage')); }
  }
  handleKey(e) {
    if (this.dialogOpen) return;
    if (this.modal && e.key === 'Escape') { if (!this.libOpen || this.stage) this.closeModal(); return; }
    const tg = e.target, typing = tg && (tg.tagName === 'TEXTAREA' || tg.isContentEditable || (tg.tagName === 'INPUT' && /^(text|search|number|email|url|password|)$/i.test(tg.type || '')));
    if (tg && !typing && (tg.tagName === 'INPUT' || tg.tagName === 'SELECT') && (e.key === 'Delete' || e.key === 'Backspace' || e.key === 'Escape')) tg.blur();
    const a = this.canvas.getActiveObject(), editingText = a && a.isEditing;
    if (typing || editingText || this.modal) return;
    const k = e.key, ctrl = e.ctrlKey || e.metaKey;
    const stop = () => { e.preventDefault(); e.stopPropagation(); };
    if (k === ' ') { this.spaceDown = true; stop(); window.addEventListener('keyup', this.spaceUp = (ev) => { if (ev.key === ' ') { this.spaceDown = false; window.removeEventListener('keyup', this.spaceUp); } }); return; }
    if (ctrl) {
      const kk = k.toLowerCase();
      if (kk === 'z' && !e.shiftKey) { stop(); this.undo(); } else if (kk === 'y' || (kk === 'z' && e.shiftKey)) { stop(); this.redoAct(); }
      else if (kk === 'c') { stop(); this.copy(); } else if (kk === 'v') { stop(); this.paste(); } else if (kk === 'd') { stop(); this.duplicate(); }
      else if (kk === 'g') { stop(); if (e.shiftKey) this.ungroup(); else this.group(); }
      else if (kk === 'a') { stop(); this.selectAll(); } else if (kk === 's') { stop(); this.save(); }
      return;
    }
    if (k === 'Delete' || k === 'Backspace') { stop(); this.deleteSelection(); return; }
    if (k === 'Escape') { stop(); if (this.tool === 'polygon' && this.polyPts) this.cancelPolygon(); this.canvas.discardActiveObject(); this.setTool('select'); this.canvas.requestRenderAll(); return; }
    if (k === 'Enter' && this.tool === 'polygon') { stop(); this.finishPolygon(); return; }
    if (k.startsWith('Arrow') && a) {
      stop(); const s = e.shiftKey ? 10 : 1, dx = k === 'ArrowLeft' ? -s : k === 'ArrowRight' ? s : 0, dy = k === 'ArrowUp' ? -s : k === 'ArrowDown' ? s : 0;
      this.selected().forEach(() => {}); a.set({ left: a.left + dx, top: a.top + dy }); a.setCoords(); this.canvas.requestRenderAll(); this.renderSide(); this.changed(); return;
    }
    const map = { v: 'select', h: 'hand', b: 'block', f: 'floor', r: 'rect', o: 'circle', l: 'line', t: 'text', d: 'draw', p: 'polygon', 1: 'spawn1', 2: 'spawn2' };
    if (map[k.toLowerCase()]) { stop(); this.setTool(map[k.toLowerCase()]); return; }
    if (k === '0') { stop(); this.resetView(); }
  }
  selectAll() {
    const objs = this.canvas.getObjects().filter((o) => o.selectable && o.visible);
    if (!objs.length) return;
    this.canvas.discardActiveObject();
    this.canvas.setActiveObject(objs.length === 1 ? objs[0] : new ActiveSelection(objs, { canvas: this.canvas }));
    this.canvas.requestRenderAll();
  }
  // ------------------------------------------------------------ 오른쪽 패널 (속성 + 레이어)
  renderSide() {
    const side = $(this.el, '.sfe-side'), objs = this.selected(), o = objs.length === 1 ? objs[0] : null;
    let h = '';
    const D = this.newDefaults;
    const sw = (key, cur, list) => `<div class="sfe-row">${(list || SWATCH).map((c) => `<span class="sfe-sw${cur === c ? ' on' : ''}" style="background:${c}" data-sw="${key}" data-v="${c}"></span>`).join('')}<input type="color" data-in="${key}" value="${/^#[0-9a-f]{6}$/i.test(cur) ? cur : '#888888'}"></div>`;
    // 바탕
    h += `<h3>바탕</h3><div class="sfe-row"><select data-in="base">${BASES.map((b) => `<option value="${b.key}"${this.stage.base === b.key ? ' selected' : ''}>${b.name}</option>`).join('')}</select>
      ${this.stage.base === 'plain' ? `<input type="color" data-in="baseColor" value="${this.stage.baseColor || '#f4f1ea'}">` : ''}</div>`;
    if (this.tool === 'draw') {
      h += `<h3>붓</h3><div class="sfe-grid">${[['pencil', '연필'], ['circle', '동그라미'], ['spray', '스프레이']].map(([k2, n]) => `<button data-brush="${k2}" class="${this.brush.kind === k2 ? 'on' : ''}">${n}</button>`).join('')}</div>
        <div class="sfe-row"><label>굵기</label><input type="range" min="1" max="80" value="${this.brush.width}" data-in="brushW"></div>${sw('brushC', this.brush.color)}`;
    }
    if (this.tool === 'sticker') {
      h += `<h3>스티커</h3><div class="sfe-grid">${[['cloud', '☁ 구름'], ['tree', '🌳 나무'], ['bush', '🌿 덤불'], ['sun', '☀ 해'], ['flag', '🚩 깃발'], ['rock', '🪨 바위'], ['house', '🏠 집']].map(([k2, n]) => `<button data-sticker="${k2}">${n}</button>`).join('')}</div>`;
    }
    if (!objs.length && ['block', 'floor'].includes(this.tool)) {
      const isB = this.tool === 'block';
      h += `<h3>새 ${isB ? '블럭' : '발판'} 모양</h3><div class="sfe-grid">${(isB ? BLOCK_STYLES : FLOOR_STYLES).map((s) => `<button data-defstyle="${s.key}" class="${(isB ? D.blockStyle : D.floorStyle) === s.key ? 'on' : ''}">${s.name}</button>`).join('')}</div>${sw(isB ? 'defBlockColor' : 'defFloorColor', isB ? D.blockColor : D.floorColor)}`;
    }
    if (!objs.length && ['rect', 'circle', 'triangle', 'star', 'polygon'].includes(this.tool)) h += `<h3>새 도형 색</h3><div class="sfe-row"><label>채우기</label></div>${sw('defFill', D.fill)}<div class="sfe-row"><label>테두리</label><input type="color" data-in="defStroke" value="${D.stroke}"><input type="number" min="0" max="40" data-in="defStrokeW" value="${D.strokeWidth}"></div>`;
    if (!objs.length && ['line', 'arrow'].includes(this.tool)) h += `<h3>새 선</h3>${sw('defLine', D.lineColor)}<div class="sfe-row"><label>굵기</label><input type="range" min="1" max="40" value="${D.lineWidth}" data-in="defLineW"></div>`;
    if (objs.length > 1) {
      h += `<h3>${objs.length}개 선택됨</h3>`;
      h += `<div class="sfe-grid"><button data-op="group">묶기</button><button data-op="dup">복제</button><button data-op="del" class="warn">삭제</button><button data-op="ground">바닥에</button></div>`;
    }
    if (objs.length) {
      h += `<h3>정렬 ${objs.length === 1 ? '<span style="color:#9a9cac;font-weight:400">(화면 기준)</span>' : ''}</h3><div class="sfe-grid">
        <button data-al="left">⇤ 왼쪽</button><button data-al="hcenter">↔ 가운데</button><button data-al="right">⇥ 오른쪽</button><button data-op="ground">⤓ 바닥</button>
        <button data-al="top">⤒ 위</button><button data-al="vcenter">↕ 중간</button><button data-al="bottom">⤓ 아래</button><button data-op="distH">가로 분배</button></div>
        <div class="sfe-grid" style="margin-top:4px"><button data-or="front">맨 앞</button><button data-or="up">앞으로</button><button data-or="down">뒤로</button><button data-or="back">맨 뒤</button></div>`;
    }
    if (o) {
      const b = o.getBoundingRect(), kind = o.sfKind, tname = kind === 'block' ? '블럭' : kind === 'floor' ? '발판' : kind === 'spawn' ? '시작 위치 ' + o.sfLabel : (o.sfName || TYPE_NAME[ctorType(o)] || ctorType(o));
      h += `<h3>${esc(tname)}</h3>`;
      if (!kind) h += `<div class="sfe-row"><label>이름</label><input data-in="sfName" value="${esc(o.sfName || '')}" maxlength="20" style="flex:1"></div>`;
      h += `<div class="sfe-row"><label>위치</label>X <input type="number" data-in="X" value="${Math.round(b.left)}"> Y <input type="number" data-in="Y" value="${Math.round(b.top)}"></div>`;
      if (kind !== 'spawn') h += `<div class="sfe-row"><label>크기</label>W <input type="number" data-in="Wd" value="${Math.round(b.width)}"> ${kind === 'floor' ? '' : `H <input type="number" data-in="Ht" value="${Math.round(b.height)}">`}</div>`;
      if (kind === 'block' || kind === 'floor') {
        h += `<div class="sfe-row"><label>높이</label><span>${GROUND - Math.round(b.top)} ${GROUND - b.top > 380 ? '<span style="color:#ff9a7a">(바닥에서 한 번에 못 올라가요)</span>' : ''}</span></div>`;
        h += `<div class="sfe-row"><label>모양</label></div><div class="sfe-grid">${(kind === 'block' ? BLOCK_STYLES : FLOOR_STYLES).map((s) => `<button data-style="${s.key}" class="${o.sfStyle === s.key ? 'on' : ''}">${s.name}</button>`).join('')}</div>`;
        h += `<div class="sfe-row"><label>색</label></div>${sw('sfColor', o.sfColor)}`;
      }
      if (!isGameplay(o)) {
        h += `<div class="sfe-row"><label>레이어</label><select data-in="sfLayer"><option value="back"${o.sfLayer !== 'front' ? ' selected' : ''}>캐릭터 뒤</option><option value="front"${o.sfLayer === 'front' ? ' selected' : ''}>캐릭터 앞</option></select></div>`;
        h += `<div class="sfe-row"><label>각도</label><input type="range" min="-180" max="180" value="${Math.round(o.angle > 180 ? o.angle - 360 : o.angle)}" data-in="angle"><input type="number" data-in="angleN" value="${Math.round(o.angle)}"></div>`;
        h += `<div class="sfe-row"><label>투명도</label><input type="range" min="5" max="100" value="${Math.round((o.opacity == null ? 1 : o.opacity) * 100)}" data-in="opacity"></div>`;
        const isText = ['IText', 'Textbox', 'FabricText', 'Text'].includes(ctorType(o));
        const isImg = ctorType(o) === 'Image' || ctorType(o) === 'FabricImage';
        const isLine = ctorType(o) === 'Line';
        if (!isImg && ctorType(o) !== 'Group') {
          if (!isLine) {
            const fillStr = typeof o.fill === 'string' ? o.fill : (o.fill && o.fill.colorStops ? o.fill.colorStops[0].color : '#888888');
            h += `<div class="sfe-row"><label>채우기</label></div>${sw('fill', fillStr)}`;
            const gtype = o.fill && o.fill.type ? (o.fill.type === 'pattern' ? 'pattern' : o.fill.type === 'radial' ? 'radial' : (o.fill.coords && o.fill.coords.x2 ? 'h' : 'v')) : 'none';
            h += `<div class="sfe-row"><label>효과</label><select data-in="fillMode"><option value="none"${gtype === 'none' ? ' selected' : ''}>단색</option><option value="v"${gtype === 'v' ? ' selected' : ''}>세로 그라데이션</option><option value="h"${gtype === 'h' ? ' selected' : ''}>가로 그라데이션</option><option value="radial"${gtype === 'radial' ? ' selected' : ''}>원형 그라데이션</option><option value="pattern"${gtype === 'pattern' ? ' selected' : ''}>무늬</option></select>
              ${gtype !== 'none' && gtype !== 'pattern' ? `<input type="color" data-in="grad2" value="${o.fill.colorStops && o.fill.colorStops[1] ? o.fill.colorStops[1].color : '#ffffff'}" title="두 번째 색">` : ''}</div>`;
            if (gtype === 'pattern') h += `<div class="sfe-grid">${[['dots', '점'], ['stripes', '빗금'], ['check', '체크'], ['brick', '벽돌'], ['grass', '풀']].map(([k2, n]) => `<button data-pat="${k2}" class="${o.__pat === k2 ? 'on' : ''}">${n}</button>`).join('')}</div>`;
          }
          h += `<div class="sfe-row"><label>${isLine ? '선 색' : '테두리'}</label><input type="color" data-in="stroke" value="${/^#[0-9a-f]{6}$/i.test(o.stroke) ? o.stroke : '#222222'}"><input type="number" min="0" max="60" data-in="strokeWidth" value="${o.strokeWidth || 0}">
            <select data-in="dash"><option value="">실선</option><option value="d"${o.strokeDashArray ? ' selected' : ''}>점선</option></select></div>`;
          if (ctorType(o) === 'Rect') h += `<div class="sfe-row"><label>둥글기</label><input type="range" min="0" max="120" value="${o.rx || 0}" data-in="rx"></div>`;
        }
        if (isText) {
          h += `<div class="sfe-row"><label>글꼴</label><select data-in="fontFamily">${FONTS.map(([f, n]) => `<option value="${esc(f)}"${o.fontFamily === f ? ' selected' : ''}>${n}</option>`).join('')}</select></div>
            <div class="sfe-row"><label>크기</label><input type="number" min="8" max="400" data-in="fontSize" value="${Math.round(o.fontSize)}">
            <button data-tx="bold" class="${o.fontWeight === 'bold' || o.fontWeight >= 700 ? 'on' : ''}"><b>B</b></button><button data-tx="italic" class="${o.fontStyle === 'italic' ? 'on' : ''}"><i>I</i></button><button data-tx="underline" class="${o.underline ? 'on' : ''}"><u>U</u></button></div>
            <div class="sfe-grid"><button data-tx="left">왼쪽</button><button data-tx="center">가운데</button><button data-tx="right">오른쪽</button><button data-tx="edit">글 고치기</button></div>`;
        }
        if (isImg) {
          const has = (n) => (o.filters || []).some((f) => f && f.type === n);
          const val = (n, k3, d) => { const f = (o.filters || []).find((q) => q && q.type === n); return f ? f[k3] : d; };
          h += `<h3>이미지 필터</h3><div class="sfe-grid"><button data-flt="Grayscale" class="${has('Grayscale') ? 'on' : ''}">흑백</button><button data-flt="Sepia" class="${has('Sepia') ? 'on' : ''}">세피아</button><button data-flt="Invert" class="${has('Invert') ? 'on' : ''}">반전</button><button data-flt="reset">원래대로</button></div>
            <div class="sfe-row"><label>밝기</label><input type="range" min="-100" max="100" value="${Math.round(val('Brightness', 'brightness', 0) * 100)}" data-flt-r="Brightness"></div>
            <div class="sfe-row"><label>대비</label><input type="range" min="-100" max="100" value="${Math.round(val('Contrast', 'contrast', 0) * 100)}" data-flt-r="Contrast"></div>
            <div class="sfe-row"><label>흐림</label><input type="range" min="0" max="100" value="${Math.round(val('Blur', 'blur', 0) * 100)}" data-flt-r="Blur"></div>
            <div class="sfe-row"><label>모자이크</label><input type="range" min="1" max="30" value="${val('Pixelate', 'blocksize', 1)}" data-flt-r="Pixelate"></div>`;
        }
        const shd = o.shadow;
        h += `<div class="sfe-row"><label>그림자</label><select data-in="shadow"><option value="">없음</option><option value="soft"${shd && shd.blur >= 10 ? ' selected' : ''}>부드럽게</option><option value="hard"${shd && shd.blur < 10 ? ' selected' : ''}>또렷하게</option></select></div>`;
        h += `<div class="sfe-grid"><button data-op="flipX">좌우 뒤집기</button><button data-op="flipY">상하 뒤집기</button>${ctorType(o) === 'Group' ? '<button data-op="ungroup">묶음 풀기</button>' : ''}</div>`;
      }
      h += `<div class="sfe-grid" style="margin-top:6px"><button data-op="lock">${o.sfLocked ? '🔓 잠금 풀기' : '🔒 잠그기'}</button>${kind !== 'spawn' ? '<button data-op="dup">복제</button>' : ''}<button data-op="del" class="warn">삭제</button></div>`;
    }
    h += `<h3>레이어 <span><button data-or="up" title="앞으로">▲</button> <button data-or="down" title="뒤로">▼</button></span></h3><div class="sfe-layers"></div>`;
    side.innerHTML = h;
    this.bindSide(side, o, objs);
    this.renderLayers(); this.updateCount();
  }
  bindSide(side, o, objs) {
    const c = this.canvas, D = this.newDefaults;
    const commit = () => { c.requestRenderAll(); this.changed(); };
    const setColor = (key, v) => {
      if (key === 'brushC') { this.brush.color = v; this.applyBrush(); }
      else if (key === 'defBlockColor') D.blockColor = v; else if (key === 'defFloorColor') D.floorColor = v; else if (key === 'defFill') D.fill = v; else if (key === 'defLine') D.lineColor = v;
      else if (o && key === 'sfColor') { o.set({ sfColor: v }); commit(); }
      else if (o && key === 'fill') {
        if (o.fill && o.fill.type === 'pattern') { o.set('fill', new Pattern({ source: patternTile(o.__pat || 'dots', v), repeat: 'repeat' })); o.__patColor = v; }
        else if (o.fill && o.fill.colorStops) { o.fill.colorStops[0].color = v; o.set('dirty', true); }
        else o.set({ fill: v });
        commit();
      }
      this.renderSide();
    };
    side.querySelectorAll('[data-sw]').forEach((s) => s.addEventListener('click', () => setColor(s.dataset.sw, s.dataset.v)));
    side.querySelectorAll('input[type=color][data-in]').forEach((inp) => {
      const k = inp.dataset.in;
      if (['brushC', 'defBlockColor', 'defFloorColor', 'defFill', 'defLine', 'sfColor', 'fill'].includes(k)) inp.addEventListener('change', () => setColor(k, inp.value));
    });
    const on = (sel, ev, fn) => side.querySelectorAll(sel).forEach((x) => x.addEventListener(ev, (e) => fn(x, e)));
    on('[data-in=base]', 'change', (x) => { this.stage.base = x.value; this.applyBase(); this.changed(); this.renderSide(); });
    on('[data-in=baseColor]', 'change', (x) => { this.stage.baseColor = x.value; this.applyBase(); this.changed(); });
    on('[data-brush]', 'click', (x) => { this.brush.kind = x.dataset.brush; this.applyBrush(); this.renderSide(); });
    on('[data-in=brushW]', 'input', (x) => { this.brush.width = +x.value; this.applyBrush(); });
    on('[data-sticker]', 'click', (x) => this.addSticker(x.dataset.sticker));
    on('[data-defstyle]', 'click', (x) => { if (this.tool === 'block') D.blockStyle = x.dataset.defstyle; else D.floorStyle = x.dataset.defstyle; this.renderSide(); });
    on('[data-in=defStroke]', 'change', (x) => { D.stroke = x.value; });
    on('[data-in=defStrokeW]', 'change', (x) => { D.strokeWidth = +x.value; });
    on('[data-in=defLineW]', 'input', (x) => { D.lineWidth = +x.value; });
    on('[data-al]', 'click', (x) => this.align(x.dataset.al));
    on('[data-or]', 'click', (x) => this.order(x.dataset.or));
    on('[data-op]', 'click', (x) => {
      const op = x.dataset.op;
      if (op === 'group') this.group(); else if (op === 'ungroup') this.ungroup(); else if (op === 'dup') this.duplicate(); else if (op === 'del') this.deleteSelection();
      else if (op === 'ground') this.toGround(); else if (op === 'distH') this.distribute('h'); else if (op === 'flipX') this.flip('x'); else if (op === 'flipY') this.flip('y');
      else if (op === 'lock') { objs.forEach((q) => this.applyLock(q, !q.sfLocked)); c.requestRenderAll(); this.changed(); this.renderSide(); }
    });
    if (!o) return;
    const num = (sel, fn) => on(sel, 'change', (x) => { fn(+x.value); o.setCoords(); commit(); this.renderSide(); });
    num('[data-in=X]', (v) => { const b = o.getBoundingRect(); o.set({ left: o.left + (v - b.left) }); });
    num('[data-in=Y]', (v) => { const b = o.getBoundingRect(); o.set({ top: o.top + (v - b.top) }); });
    num('[data-in=Wd]', (v) => { if (isGameplay(o)) { o.set({ width: Math.max(40, v), scaleX: 1 }); } else { const b = o.getBoundingRect(); o.set({ scaleX: o.scaleX * Math.max(4, v) / b.width }); } });
    num('[data-in=Ht]', (v) => { if (isGameplay(o)) { o.set({ height: Math.max(30, v), scaleY: 1 }); } else { const b = o.getBoundingRect(); o.set({ scaleY: o.scaleY * Math.max(4, v) / b.height }); } });
    on('[data-style]', 'click', (x) => { o.set({ sfStyle: x.dataset.style }); commit(); this.renderSide(); });
    on('[data-in=sfName]', 'input', (x) => { o.sfName = x.value; this.changed(); });
    on('[data-in=sfLayer]', 'change', (x) => { o.set({ sfLayer: x.value }); commit(); this.toast(x.value === 'front' ? '캐릭터 앞에 그려져요 (편집기에서는 그대로 보여요)' : '캐릭터 뒤에 그려져요'); });
    on('[data-in=angle]', 'input', (x) => { o.rotate(+x.value); o.setCoords(); c.requestRenderAll(); });
    on('[data-in=angle]', 'change', () => commit());
    num('[data-in=angleN]', (v) => o.rotate(v));
    on('[data-in=opacity]', 'input', (x) => { o.set({ opacity: +x.value / 100 }); c.requestRenderAll(); });
    on('[data-in=opacity]', 'change', () => commit());
    on('[data-in=stroke]', 'change', (x) => { o.set({ stroke: x.value }); if (ctorType(o) === 'Path' && o.sfName === '화살표') o.set({ fill: x.value }); commit(); });
    num('[data-in=strokeWidth]', (v) => o.set({ strokeWidth: v }));
    on('[data-in=dash]', 'change', (x) => { o.set({ strokeDashArray: x.value ? [Math.max(6, o.strokeWidth * 2), Math.max(6, o.strokeWidth * 1.6)] : null }); commit(); });
    on('[data-in=rx]', 'input', (x) => { o.set({ rx: +x.value, ry: +x.value }); c.requestRenderAll(); });
    on('[data-in=rx]', 'change', () => commit());
    on('[data-in=fillMode]', 'change', (x) => {
      const base = typeof o.fill === 'string' ? o.fill : (o.fill && o.fill.colorStops ? o.fill.colorStops[0].color : (o.__patColor || '#3a6ec8'));
      const m = x.value;
      if (m === 'none') o.set({ fill: base });
      else if (m === 'pattern') { o.__pat = 'dots'; o.__patColor = base; o.set('fill', new Pattern({ source: patternTile('dots', base), repeat: 'repeat' })); }
      else {
        const coords = m === 'radial' ? { x1: 0.5, y1: 0.5, x2: 0.5, y2: 0.5, r1: 0, r2: 0.6 } : m === 'h' ? { x1: 0, y1: 0, x2: 1, y2: 0 } : { x1: 0, y1: 0, x2: 0, y2: 1 };
        o.set('fill', new Gradient({ type: m === 'radial' ? 'radial' : 'linear', gradientUnits: 'percentage', coords, colorStops: [{ offset: 0, color: base }, { offset: 1, color: '#ffffff' }] }));
      }
      commit(); this.renderSide();
    });
    on('[data-in=grad2]', 'change', (x) => { if (o.fill && o.fill.colorStops) { o.fill.colorStops[1].color = x.value; o.set('dirty', true); commit(); } });
    on('[data-pat]', 'click', (x) => { o.__pat = x.dataset.pat; o.set('fill', new Pattern({ source: patternTile(o.__pat, o.__patColor || '#3a6ec8'), repeat: 'repeat' })); commit(); this.renderSide(); });
    on('[data-in=fontFamily]', 'change', (x) => { o.set({ fontFamily: x.value }); commit(); });
    num('[data-in=fontSize]', (v) => o.set({ fontSize: v }));
    on('[data-tx]', 'click', (x) => {
      const t = x.dataset.tx;
      if (t === 'bold') o.set({ fontWeight: o.fontWeight === 'bold' ? 'normal' : 'bold' }); else if (t === 'italic') o.set({ fontStyle: o.fontStyle === 'italic' ? 'normal' : 'italic' });
      else if (t === 'underline') o.set({ underline: !o.underline }); else if (t === 'edit') { o.enterEditing(); o.selectAll(); c.requestRenderAll(); return; }
      else o.set({ textAlign: t });
      commit(); this.renderSide();
    });
    on('[data-in=shadow]', 'change', (x) => { o.set({ shadow: x.value ? new Shadow(x.value === 'soft' ? { color: 'rgba(0,0,0,0.45)', blur: 22, offsetX: 8, offsetY: 10 } : { color: 'rgba(0,0,0,0.6)', blur: 0, offsetX: 8, offsetY: 8 }) : null }); commit(); });
    const applyFilters = () => { o.applyFilters(); commit(); };
    on('[data-flt]', 'click', (x) => {
      const n = x.dataset.flt; o.filters = o.filters || [];
      if (n === 'reset') o.filters = [];
      else { const i = o.filters.findIndex((f) => f && f.type === n); if (i >= 0) o.filters.splice(i, 1); else o.filters.push(new filters[n]()); }
      applyFilters(); this.renderSide();
    });
    on('[data-flt-r]', 'change', (x) => {
      const n = x.dataset.fltR, v = +x.value; o.filters = (o.filters || []).filter((f) => f && f.type !== n);
      if (n === 'Brightness' && v) o.filters.push(new filters.Brightness({ brightness: v / 100 }));
      if (n === 'Contrast' && v) o.filters.push(new filters.Contrast({ contrast: v / 100 }));
      if (n === 'Blur' && v) o.filters.push(new filters.Blur({ blur: v / 100 }));
      if (n === 'Pixelate' && v > 1) o.filters.push(new filters.Pixelate({ blocksize: v }));
      applyFilters();
    });
  }
  renderLayers() {
    const box = $(this.el, '.sfe-layers'); if (!box) return;
    const sel = new Set(this.selected()), objs = this.canvas.getObjects().slice().reverse();
    box.innerHTML = objs.map((o, i) => {
      const name = o.sfKind === 'block' ? '블럭' : o.sfKind === 'floor' ? '발판' : o.sfKind === 'spawn' ? '시작 ' + o.sfLabel : (o.sfName || TYPE_NAME[ctorType(o)] || ctorType(o));
      const ic = KIND_ICON[o.sfKind] || (o.sfLayer === 'front' ? '⬆' : '◇');
      return `<div class="sfe-layer${sel.has(o) ? ' sel' : ''}" data-li="${objs.length - 1 - i}"><span>${ic}</span><span class="nm">${esc(name)}${o.sfLayer === 'front' ? ' <small style="color:#9fe0ff">(앞)</small>' : ''}</span>
        <span class="tg${o.visible ? '' : ' off'}" data-lv="1" title="보이기/숨기기">👁</span><span class="tg${o.sfLocked ? '' : ' off'}" data-ll="1" title="잠금">🔒</span></div>`;
    }).join('') || '<div style="padding:8px;color:#6a6c7c">아직 아무것도 없어요</div>';
    box.querySelectorAll('.sfe-layer').forEach((row) => row.addEventListener('click', (e) => {
      const o = this.canvas.getObjects()[+row.dataset.li]; if (!o) return;
      if (e.target.dataset.lv) { o.visible = !o.visible; if (!o.visible) this.canvas.discardActiveObject(); this.canvas.requestRenderAll(); this.changed(); this.renderLayers(); return; }
      if (e.target.dataset.ll) { this.applyLock(o, !o.sfLocked); this.canvas.requestRenderAll(); this.changed(); this.renderSide(); return; }
      if (!o.visible) return;
      this.canvas.setActiveObject(o); this.canvas.requestRenderAll(); this.renderSide();
    }));
  }
  updateCount() {
    const objs = this.canvas.getObjects(), nb = objs.filter((o) => o.sfKind === 'block').length, nf = objs.filter((o) => o.sfKind === 'floor').length;
    const p1 = objs.some((o) => o.sfLabel === 'P1'), p2 = objs.some((o) => o.sfLabel === 'P2');
    $(this.el, '[data-k=count]').textContent = `블럭 ${nb} · 발판 ${nf} · 장식 ${objs.length - nb - nf - (p1 ? 1 : 0) - (p2 ? 1 : 0)}` + (!p1 || !p2 ? ' · ⚠ 시작 위치 ' + (!p1 ? 'P1 ' : '') + (!p2 ? 'P2 ' : '') + '없음(기본 위치)' : '');
  }
  hint(s) { $(this.el, '[data-k=hint]').textContent = s; }
  toast(msg, ms) {
    const t = $(this.el, '.sfe-toast'); t.textContent = msg; t.style.opacity = 1;
    clearTimeout(this.toastT); this.toastT = setTimeout(() => { t.style.opacity = 0; }, ms || 2600);
  }
  destroy() {
    window.removeEventListener('keydown', this.onKey, true);
    window.removeEventListener('resize', this.onResize);
    if (this.ro) this.ro.disconnect();
    this.closeMenu(); this.closeModal();
    try { this.canvas.dispose(); } catch (e) { /* 무시 */ }
    this.root.innerHTML = ''; this.root.style.display = 'none';
  }
}

export function openStageEditor(root, opts) { return new StageEditor(root, opts); }
