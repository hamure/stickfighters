// 스테이지 목록: 기본 스테이지 + 내가 만든 스테이지(localStorage) + 불러오기/저장/옛 형식 변환
import { GROUND, W, H } from '../core/const.js';
import { BASES, baseInfo, drawBase } from './art.js';
import { renderStage, FLOOR_H } from './fabricKit.js';

export const STAGE_FORMAT = 'stickfighters-stage';
const STORE_KEY = 'sf2_stages';

const blk = (x, top, w, h, col, style) => ({ type: 'SFBlock', version: '6.9.1', originX: 'left', originY: 'top', left: x, top, width: w, height: h, sfKind: 'block', sfColor: col, sfStyle: style || 'lego' });
const flr = (x, y, w, col, style) => ({ type: 'SFFloor', version: '6.9.1', originX: 'left', originY: 'top', left: x, top: y, width: w, height: FLOOR_H, sfKind: 'floor', sfColor: col, sfStyle: style || 'lego' });
const spn = (label, x) => ({ type: 'SFSpawn', version: '6.9.1', originX: 'left', originY: 'top', left: x - 45, top: GROUND - 300, width: 90, height: 300, sfKind: 'spawn', sfLabel: label });

export const BUILTIN = [
  { id: 'paper', builtin: true, name: '기본 (종이)', desc: '하얀 종이 위 · 원래 배경', base: 'paper', fabric: { objects: [] } },
  { id: 'brick', builtin: true, name: '브릭 전장', desc: '블록 들판과 언덕 · 멀리 포탄이 터지는 전쟁터', base: 'brick', fabric: { objects: [] } },
  { id: 'fort', builtin: true, name: '브릭 요새', desc: '블록 위로 점프해 오르내리며 싸우는 전장', base: 'brick',
    fabric: { objects: [blk(330, GROUND - 160, 280, 160, '#c8463a'), blk(860, GROUND - 250, 200, 250, '#3a6ec8'), blk(1310, GROUND - 160, 280, 160, '#e0b02a'), spn('P1', 200), spn('P2', 1720)] } },
  { id: 'cloudpark', builtin: true, name: '구름 정원', desc: '구름 발판을 밟고 하늘 높이 · ↓로 내려가기', base: 'sky',
    fabric: { objects: [flr(260, GROUND - 230, 300, '#ffffff', 'cloud'), flr(1360, GROUND - 230, 300, '#ffffff', 'cloud'), flr(780, GROUND - 400, 360, '#ffffff', 'cloud'), blk(890, GROUND - 90, 140, 90, '#8a6a3a', 'wood')] } },
  { id: 'nighttower', builtin: true, name: '밤의 성벽', desc: '돌 성벽과 쇠 발판 · 달빛 아래 결투', base: 'night',
    fabric: { objects: [blk(0, GROUND - 200, 230, 200, '#7a7a86', 'stone'), blk(1690, GROUND - 200, 230, 200, '#7a7a86', 'stone'), flr(560, GROUND - 260, 260, '#8a8fa0', 'metal'), flr(1100, GROUND - 260, 260, '#8a8fa0', 'metal'), spn('P1', 360), spn('P2', 1560)] } }
];

// ---------------------------------------------------------------- 저장소
export function loadCustom() {
  let arr = [];
  try { arr = JSON.parse(localStorage.getItem(STORE_KEY) || '[]') || []; } catch (e) { arr = []; }
  arr = arr.filter(validStage);
  // v1(옛 배경 편집기) 배경 옮겨오기 — 한 번만
  try {
    if (!localStorage.getItem('sf2_migrated_v1')) {
      const old = JSON.parse(localStorage.getItem('sfg_stages') || '[]') || [];
      old.forEach((st) => { const c = convertV1(st); if (c && !arr.some((a) => a.id === c.id)) arr.push(c); });
      localStorage.setItem('sf2_migrated_v1', '1');
      if (old.length) localStorage.setItem(STORE_KEY, JSON.stringify(arr));
    }
  } catch (e) { /* 무시 */ }
  return arr;
}
export function saveCustomList(arr) {
  try { localStorage.setItem(STORE_KEY, JSON.stringify(arr)); return true; } catch (e) { return false; }
}
export function upsertCustom(st) {
  const arr = loadCustom(), i = arr.findIndex((s) => s.id === st.id);
  if (i >= 0) arr[i] = st; else arr.push(st);
  return saveCustomList(arr);
}
export function deleteCustom(id) { return saveCustomList(loadCustom().filter((s) => s.id !== id)); }
export function newId() { return 's' + Date.now().toString(36) + Math.floor(Math.random() * 1e5).toString(36); }
export function validStage(st) { return !!(st && typeof st === 'object' && st.fabric && Array.isArray(st.fabric.objects) && typeof st.name === 'string'); }

// 파일(JSON) 한 개 → 스테이지 배열 (v2, v1, 배열 모두 허용)
export function parseStageFile(text) {
  const data = JSON.parse(text);
  const list = Array.isArray(data) ? data : data.stages ? data.stages : [data.stage || data];
  const out = [];
  list.forEach((s) => {
    if (validStage(s)) out.push({ id: String(s.id || newId()).replace(/[^a-z0-9_-]/gi, '').slice(0, 32) || newId(), name: String(s.name).slice(0, 24), base: baseInfo(s.base).key, baseColor: s.baseColor, fabric: s.fabric, thumb: typeof s.thumb === 'string' ? s.thumb : undefined });
    else { const c = convertV1(s); if (c) out.push(c); }
  });
  return out;
}
export function stageFileText(st) { return JSON.stringify({ format: STAGE_FORMAT, version: 2, stage: { id: st.id, name: st.name, base: st.base, baseColor: st.baseColor, fabric: st.fabric } }, null, 1); }

// v1 배경(items 배열) → v2(Fabric)
function convertV1(st) {
  if (!st || !Array.isArray(st.items) || typeof st.name !== 'string') return null;
  const objs = [];
  st.items.forEach((it) => {
    if (it.t === 'block') objs.push(blk(it.x0, it.top, it.x1 - it.x0, GROUND - it.top, it.col, st.base === 'paper' ? 'doodle' : 'lego'));
    else if (it.t === 'floor') objs.push(flr(it.x0, it.y, it.x1 - it.x0, it.col, st.base === 'paper' ? 'doodle' : 'lego'));
    else if (it.t === 'line') objs.push({ type: 'Line', version: '6.9.1', x1: it.x1, y1: it.y1, x2: it.x2, y2: it.y2, left: Math.min(it.x1, it.x2), top: Math.min(it.y1, it.y2), stroke: it.col, strokeWidth: it.w, strokeLineCap: 'round', originX: 'left', originY: 'top' });
    else if (it.t === 'cloud') cloudCircles(it.x, it.y, it.s || 1, st.base === 'paper').forEach((c) => objs.push(c));
  });
  return { id: 'v1' + String(st.id).replace(/[^a-z0-9]/gi, ''), name: st.name, base: st.base === 'sky' || st.base === 'brick' ? st.base : 'paper', fabric: { objects: objs } };
}
export function cloudCircles(x, y, s, sketch) {
  const circ = (cx, cy, r) => ({ type: 'Circle', version: '6.9.1', originX: 'center', originY: 'center', left: x + cx * s, top: y + cy * s, radius: r * s, fill: '#ffffff', stroke: sketch ? '#222' : 'rgba(120,140,170,0.5)', strokeWidth: sketch ? 4 : 3, sfName: '구름' });
  return [circ(-72, 12, 48), circ(72, 18, 46), circ(0, 0, 66)];
}

export function allStages() { return BUILTIN.concat(loadCustom().map((s) => ({ ...s, desc: s.desc || '내가 만든 배경' }))); }

// ---------------------------------------------------------------- 그림 준비 (Phaser 텍스처용 캔버스)
const baseCache = {};
export function baseCanvas(key, color) {
  const k = key + (key === 'plain' ? (color || '') : '');
  if (baseCache[k]) return baseCache[k];
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  drawBase(c.getContext('2d'), key, color);
  baseCache[k] = c; return c;
}
const prepCache = new Map();
// → { stage, base, back, front, plats, spawns, halo, thumb }
export async function prepareStage(stage) {
  const sig = stage.id + ':' + (stage.rev || '') + ':' + JSON.stringify(stage.fabric).length;
  if (prepCache.has(sig)) return prepCache.get(sig);
  const r = await renderStage(stage);
  const base = baseCanvas(stage.base, stage.baseColor);
  const thumb = document.createElement('canvas'); thumb.width = 480; thumb.height = 270;
  const tg = thumb.getContext('2d'); tg.drawImage(base, 0, 0, 480, 270); tg.drawImage(r.back, 0, 0, 480, 270); if (r.front) tg.drawImage(r.front, 0, 0, 480, 270);
  const out = { stage, base, back: r.back, front: r.front, plats: r.plats, spawns: r.spawns, halo: baseInfo(stage.base).halo, thumb };
  prepCache.set(sig, out);
  return out;
}
export function invalidatePrepared() { prepCache.clear(); }
export { BASES };
