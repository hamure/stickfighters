// 탈것 편집기 데이터: 기본 7종 고치기 + 새 탈것(기본 종류를 바탕으로) — 저장 'sf2_vehicles'
//  · 능력치는 포인트 제한: 하나를 올리려면 다른 걸 내려야 함 (한 칸 = 5%, -6~+6칸)
//  · 무기는 칸마다 목록에서 고름 · 위력+발수 한도는 쿨타임이 길수록 커짐 (연발 5발 이하, 쿨타임 3초 이상)
import { M } from '../data/characters.js';
import { VKINDS, VEH, VMOVES, VB_HP, VB_INFO, PERKS } from '../data/vehicles.js';

export const VSTORE_KEY = 'sf2_vehicles';
export const BASE_VK = ['skate', 'bike', 'car', 'moto', 'gunship', 'scout', 'plane'];
export const MAX_CUSTOM_V = 8;
export const VSTEP = 0.05, VRANGE = 6;
// [키, 이름, 쓰는 곳 g=땅 a=하늘 b=둘 다]
export const VSTAT_DEFS = [['spd', '최고 속도', 'b'], ['acc', '가속', 'b'], ['dur', '내구도', 'b'], ['jump', '점프', 'g'], ['ram', '박치기', 'g'], ['fuel', '연료', 'a'], ['ammo', '탄약', 'b']];
// [id, 이름, 쓰는 곳, 기본 발수(0 = 1발 고정), 위력 조절, 탄약 사용, 설명]
export const WEAPONS = [
  ['gun', '기관총', 'b', 5, 1, 0, '앞으로 총알을 연속 발사'],
  ['missile', '직선 미사일', 'b', 2, 1, 1, '크고 센 미사일이 똑바로'],
  ['homing', '유도 미사일', 'b', 4, 1, 1, '상대를 따라가는 작은 미사일'],
  ['bomb', '폭탄 1발', 'a', 0, 1, 1, '아래로 큰 폭탄 하나'],
  ['carpet', '융단 폭격', 'a', 5, 1, 1, '폭탄을 줄줄이 떨어뜨림'],
  ['flak', '대공포', 'b', 2, 1, 0, '비스듬히 위로 쏘아 하늘에서 터짐'],
  ['flare', '플레어', 'b', 0, 0, 0, '날아오는 미사일·발사체를 없앰'],
  ['drift', '드리프트 꼬리치기', 'g', 0, 1, 0, '빙글 돌며 주변을 침'],
  ['wheelie', '앞바퀴 들기', 'g', 0, 1, 0, '앞을 들어 올려 띄움'],
  ['kickflip', '킥플립', 'g', 0, 1, 0, '공중제비로 위를 침'],
  ['slam', '점프 내려찍기', 'g', 0, 1, 0, '높이 뛰었다가 충격파'],
  ['dash', '앞바퀴 들고 돌진', 'g', 0, 1, 0, '들어 올린 채 빠르게 돌진'],
  ['boost', '부스터', 'b', 0, 0, 0, '잠깐 2배 속도'],
  ['smoke', '매연', 'b', 0, 1, 0, '뒤로 독 연기'],
  ['board', '보드 던지기', 'b', 1, 1, 0, '앞으로 보드를 던짐'],
  ['mine', '지뢰 깔기', 'b', 3, 1, 0, '뒤에 지뢰를 깔아 둠'],
  ['shock', '전기 충격', 'b', 0, 1, 0, '주변에 전기 · 잠깐 기절'],
  ['net', '그물', 'b', 1, 1, 0, '맞으면 잠깐 못 움직임']
];
export const WMAP = {}; WEAPONS.forEach((w) => { WMAP[w[0]] = w; });
export const VSLOTS = [['vl', '약'], ['vh', '강'], ['vs', '특수']];
export const VSIZE = [0.7, 1.5];
const DEF_COL = {
  skate: { body: '#e8321e', wheel: '#6ad0c8', window: '#6ad0c8', pattern: '#ffffff' },
  bike: { body: '#e8321e', wheel: '#6ad0c8', window: '#6ad0c8', pattern: '#a8180c' },
  car: { body: '#e8321e', wheel: '#f2f2f2', window: '#6ad0c8', pattern: '#ffffff' },
  moto: { body: '#2a5ad8', wheel: '#d8b040', window: '#6ad0c8', pattern: '#ffd23c' },
  gunship: { body: '#6f7d5c', wheel: '#888888', window: '#6ad0c8', pattern: '#e8321e' },
  scout: { body: '#c9b27c', wheel: '#888888', window: '#6ad0c8', pattern: '#e8321e' },
  plane: { body: '#4a6a9a', wheel: '#888888', window: '#6ad0c8', pattern: '#9ab4d8' }
};
export const DEF_FX = { flame: '#ff8a2a', smoke: '#8a9098', trail: '#d8d8d8' };
export function defColors(base) { return Object.assign({}, DEF_COL[base] || DEF_COL.car); }

// ---------------------------------------------------------------- 원래 값
const PR = { veh: {}, mv: {}, hp: {}, info: {} };
BASE_VK.forEach((k) => { PR.veh[k] = VEH[k]; PR.mv[k] = VMOVES[k]; PR.hp[k] = VB_HP[k]; PR.info[k] = VB_INFO[k]; });
export function vpristine(k) { return { S: PR.veh[k], mv: PR.mv[k], hp: PR.hp[k], info: PR.info[k] }; }
export const isFlyBase = (b) => !!(PR.veh[b] && PR.veh[b].fly);
export function statKeys(base) { const fly = isFlyBase(base); return VSTAT_DEFS.filter((d) => d[2] === 'b' || d[2] === (fly ? 'a' : 'g')).map((d) => d[0]); }
export function vslots(base) { return isFlyBase(base) ? ['vl', 'vh', 'vs'] : ['vh', 'vs']; }
export function weaponsFor(base) { const fly = isFlyBase(base); return WEAPONS.filter((w) => w[2] === 'b' || w[2] === (fly ? 'a' : 'g')); }
export function statMul(v, key) { return 1 + ((v.stats && v.stats[key]) || 0) * VSTEP; }
export function pointsLeft(v) { return -statKeys(v.base).reduce((s, k) => s + ((v.stats && v.stats[k]) || 0), 0); }

// ---------------------------------------------------------------- 무기 한도
export const powMul = (p) => 0.6 + 0.2 * (p - 1);
export function wLimit(w) { const d = WMAP[w.w]; if (!d) return { used: 0, max: 0 }; const dn = d[3] || 1; return { used: (d[4] ? w.pow : 3) + (d[3] ? w.n : 1), max: 3 + dn + (w.cd - 3) }; }
export function cleanWeapon(w, base) {
  if (!w || typeof w !== 'object' || w.w === 'base' || !WMAP[w.w]) return { w: 'base', pow: 3, n: 1, cd: 3 };
  const d = WMAP[w.w], fly = isFlyBase(base);
  if (!(d[2] === 'b' || d[2] === (fly ? 'a' : 'g'))) return { w: 'base', pow: 3, n: 1, cd: 3 };
  const o = { w: d[0], pow: d[4] ? clampI(w.pow, 1, 5, 3) : 3, n: d[3] ? clampI(w.n, 1, 5, d[3]) : 1, cd: clampI(w.cd, 3, 8, 3) };
  let L = wLimit(o);
  while (L.used > L.max && (o.pow > 1 || o.n > 1)) { if (o.pow > 1 && d[4]) o.pow--; else if (o.n > 1) o.n--; else break; L = wLimit(o); }
  return o;
}
const clampI = (v, lo, hi, d) => { v = Math.round(+v); return isFinite(v) ? Math.max(lo, Math.min(hi, v)) : d; };
const col = (v) => (typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v) ? v : null);

// ---------------------------------------------------------------- 저장소
export function newVehId() { return 'v' + Date.now().toString(36) + Math.floor(Math.random() * 1e5).toString(36); }
export function blankVeh(base) {
  base = BASE_VK.indexOf(base) >= 0 ? base : 'car';
  return { id: newVehId(), builtin: false, base, name: '새 ' + PR.veh[base].name, colors: defColors(base), fx: Object.assign({}, DEF_FX), size: 1,
    art: { fabric: null, shapes: [] }, stats: {}, weapons: {}, perk: 'base' };
}
export function builtinVeh(base) { const v = blankVeh(base); v.id = base; v.builtin = true; v.name = PR.veh[base].name; return v; }
function cleanShapes(arr) {
  if (!Array.isArray(arr)) return [];
  return arr.slice(0, 300).filter((s) => s && Array.isArray(s.p) && s.p.length >= 4).map((s) => ({
    p: s.p.slice(0, 4000).map((n) => Math.round((+n || 0) * 100) / 100), c: !!s.c, f: col(s.f), s: col(s.s), w: Math.max(0, Math.min(80, +s.w || 0)), a: Math.max(0, Math.min(1, s.a == null ? 1 : +s.a))
  }));
}
export function sanitizeVeh(v) {
  const base = BASE_VK.indexOf(v && v.base) >= 0 ? v.base : 'car', b = blankVeh(base);
  const out = Object.assign(b, {
    id: v.builtin ? base : String(v.id || '').replace(/[^a-z0-9_-]/gi, '').slice(0, 32) || newVehId(), builtin: !!v.builtin,
    name: String(v.name || b.name).slice(0, 10), size: Math.max(VSIZE[0], Math.min(VSIZE[1], Math.round((+v.size || 1) * 20) / 20))
  });
  const dc = defColors(base), c = v.colors || {};
  out.colors = { body: col(c.body) || dc.body, wheel: col(c.wheel) || dc.wheel, window: col(c.window) || dc.window, pattern: col(c.pattern) || dc.pattern };
  const fx = v.fx || {}; out.fx = { flame: col(fx.flame) || DEF_FX.flame, smoke: col(fx.smoke) || DEF_FX.smoke, trail: col(fx.trail) || DEF_FX.trail };
  out.art = { fabric: v.art && v.art.fabric || null, shapes: cleanShapes(v.art && v.art.shapes) };
  const keys = statKeys(base), st = v.stats || {}; out.stats = {};
  keys.forEach((k) => { out.stats[k] = clampI(st[k], -VRANGE, VRANGE, 0); });
  // 포인트 넘으면 높은 것부터 깎음
  let left = pointsLeft(out);
  while (left < 0) { const k = keys.slice().sort((a, b2) => out.stats[b2] - out.stats[a])[0]; out.stats[k]--; left++; }
  out.weapons = {}; vslots(base).forEach((s) => { out.weapons[s] = cleanWeapon(v.weapons && v.weapons[s], base); });
  out.perk = PERKS.some((p) => p[0] === v.perk) ? v.perk : 'base';
  return out;
}
export function validVeh(v) { return !!(v && typeof v === 'object' && typeof v.name === 'string' && BASE_VK.indexOf(v.base) >= 0); }
export function loadVehicles() { let a = []; try { a = JSON.parse(localStorage.getItem(VSTORE_KEY) || '[]') || []; } catch (e) { a = []; } return a.filter(validVeh); }
export function saveVehicles(arr) { try { localStorage.setItem(VSTORE_KEY, JSON.stringify(arr)); return true; } catch (e) { return false; } }
export function upsertVehicle(v) { const a = loadVehicles(), i = a.findIndex((x) => x.id === v.id); if (i >= 0) a[i] = v; else a.push(v); return saveVehicles(a); }
export function deleteVehicle(id) { return saveVehicles(loadVehicles().filter((x) => x.id !== id)); }
export function vehFileText(list) { return JSON.stringify(list.length === 1 ? { format: 'stickfighters-vehicle', version: 1, vehicle: list[0] } : { format: 'stickfighters-vehicle', version: 1, vehicles: list }, null, 1); }
export function parseVehData(data) { const list = Array.isArray(data) ? data : data.vehicles ? data.vehicles : [data.vehicle || data]; return list.filter(validVeh).map(sanitizeVeh); }

// ---------------------------------------------------------------- 게임에 적용
const WSRC = { drift: ['car', 'vh'], wheelie: ['bike', 'vh'], kickflip: ['skate', 'vh'], slam: ['bike', 'vs'], dash: ['moto', 'vh'], boost: ['car', 'vs'], smoke: ['moto', 'vs'] };
export function weaponMove(w) {
  const d = WMAP[w.w], pm = powMul(w.pow), cw = { id: w.w, pow: w.pow, n: w.n }, cdF = w.cd * 60;
  if (WSRC[w.w]) { const t = PR.mv[WSRC[w.w][0]][WSRC[w.w][1]]; return Object.assign({}, t, { dmg: t.dmg ? Math.round(t.dmg * pm) : t.dmg, cw, cdF, wname: d[1] }); }
  return M({ air: true, total: 22, spawn: { f: 2, fn: 'cvWeapon' }, cw, cdF, wname: d[1], anim: [[0, 'IDLE'], [2, w.w === 'flare' || w.w === 'shock' || w.w === 'smoke' ? 'ARMS_OUT' : 'PUNCH_H'], [22, 'IDLE']] });
}
export function weaponText(v, slot) {
  const w = v.weapons[slot]; if (!w || w.w === 'base') return null;
  const d = WMAP[w.w]; return d[1] + (d[3] ? ' ' + w.n + '발' : '') + (d[4] ? ' · 위력 ' + w.pow : '') + ' · ' + w.cd + '초';
}
function buildS(v, key) {
  const P = PR.veh[v.base], m = (k) => statMul(v, k), sz = v.size, usesAmmo = Object.values(v.weapons).some((w) => WMAP[w.w] && WMAP[w.w][5]);
  const ammo = P.ammo ? Math.max(1, Math.round(P.ammo * m('ammo'))) : usesAmmo ? Math.max(1, Math.round(6 * m('ammo'))) : 0;
  return Object.assign({}, P, {
    name: v.name, base: v.base, cv: key, max: P.max * m('spd'), acc: P.acc * m('acc'), hp: Math.max(1, Math.round(P.hp * m('dur'))),
    jump: P.jump * Math.sqrt(m('jump')), ram: P.ram * m('ram'), ammo, fuelMul: m('fuel'), hip: P.hip * sz, half: P.half * sz, box: P.box ? [P.box[0] * sz, P.box[1] * sz] : P.box,
    size: sz, colors: v.colors, fx: v.fx, art: v.art && v.art.shapes && v.art.shapes.length ? v.art.shapes : null, perk: v.perk
  });
}
function buildMoves(v) {
  const base = PR.mv[v.base], mv = Object.assign({}, base);
  vslots(v.base).forEach((s) => { const w = v.weapons[s]; if (w && w.w !== 'base') mv[s] = weaponMove(w); });
  return mv;
}
function buildInfo(v) {
  const pi = PR.info[v.base], fly = isFlyBase(v.base), wt = (s, i) => { const t = weaponText(v, s); return t ? (s === 'vh' ? '강: ' : '특수: ') + t : pi.weap[i]; };
  const perk = v.perk && v.perk !== 'base' ? (PERKS.find((p) => p[0] === v.perk) || [0, pi.perk])[1] : pi.perk;
  return { weap: [wt('vh', 0), wt('vs', 1)], weapL: fly ? (weaponText(v, 'vl') || '기관총') : null, perk };
}
let customV = [];
export function installVehicle(v, key) {
  VEH[key] = buildS(v, key); VMOVES[key] = buildMoves(v); VB_HP[key] = Math.round(PR.hp[v.base] * statMul(v, 'dur')); VB_INFO[key] = buildInfo(v);
}
export function uninstallVehicle(key) { if (BASE_VK.indexOf(key) >= 0) { VEH[key] = PR.veh[key]; VMOVES[key] = PR.mv[key]; VB_HP[key] = PR.hp[key]; VB_INFO[key] = PR.info[key]; return; } delete VEH[key]; delete VMOVES[key]; delete VB_HP[key]; delete VB_INFO[key]; }
// 저장된 탈것을 게임 표에 넣는다 (게임 시작·편집기 닫을 때)
export function applyVehicles(list) {
  list = (list || loadVehicles()).map(sanitizeVeh);
  BASE_VK.forEach(uninstallVehicle);
  customV.forEach(uninstallVehicle); customV = [];
  VKINDS.length = 0; BASE_VK.forEach((k) => VKINDS.push(k));
  let n = 0;
  list.forEach((v) => {
    if (v.builtin) { installVehicle(v, v.base); return; }
    if (n >= MAX_CUSTOM_V) return;
    installVehicle(v, v.id); customV.push(v.id); VKINDS.push(v.id); n++;
  });
  return VKINDS.slice();
}
