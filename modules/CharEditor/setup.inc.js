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
