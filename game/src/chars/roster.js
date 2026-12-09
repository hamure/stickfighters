// 캐릭터 목록: 기본 6명 + 캐릭터 편집기로 만든 캐릭터, 기본 캐릭터 고친 내용 적용
// 저장 형식 { format:'stickfighters-char', version:1, char:{...} }
import { CHARS, CINFO, DEFS, M } from '../data/characters.js';
import { blankLook, blankStats, cleanLook, cleanStats, cleanSuper, capSkill, statMulOf, PASSIVES, SUPER_TOTAL } from './charx.js';

export const STORE_KEY = 'sf2_chars';
export const BUILTIN = ['orange', 'ice', 'grey', 'nature', 'volt', 'mecha', 'replica', 'hayate', 'flare', 'gambler', 'bomber', 'water', 'assassin', 'gravity'];
export const MAX_CUSTOM = 12;
export const SLOTS = [['s', '특수'], ['us', '↑+특수'], ['ds', '↓+특수']];

export const SKILL_KINDS = [
  ['shot', '발사', '손에서 앞으로 날아가요'],
  ['drop', '낙하', '상대 머리 위에서 떨어져요'],
  ['rise', '솟음', '상대 발밑에서 솟아올라요'],
  ['burst', '폭발', '내 주변이 터져요 (잠깐 무적)'],
  ['dash', '돌진', '앞으로 빠르게 돌진하며 쳐요'],
  ['trap', '설치', '발밑 앞에 덫을 깔아요 (상대가 밟으면 터짐, 최대 3개)'],
  ['grab', '잡기', '가까운 상대를 잡아 던져요 (막을 수 없음)'],
  ['warp', '순간이동', '상대 뒤로 순간이동하며 쳐요'],
  ['reflect', '반사막', '1초 동안 날아오는 발사체를 되돌려요 (데미지 없음)'],
  ['clone', '분신', '6초 동안 나를 닮은 분신이 함께 싸워요 (데미지 없음)'],
  ['buff', '자기 강화', '5초 동안 공격력 1.3배 · 이동 1.2배 (데미지 없음)']
];
export const SKILL_SHAPES = [['orb', '구슬'], ['star', '별'], ['blade', '칼날'], ['arrow', '화살'], ['bolt', '번개'], ['ring', '고리'], ['art', '직접 그린 그림']];
export const SKILL_PATHS = [['straight', '직선'], ['arc', '포물선'], ['wave', '물결']];
export const SKILL_EFFECTS = [
  ['none', '없음'], ['launch', '띄우기'], ['knock', '넘어뜨리기'], ['freeze', '얼리기 (1초)'],
  ['poison', '독 (3초)'], ['stun', '기절 (1초)'], ['pull', '끌어당기기'], ['blast', '벽까지 날리기'],
  ['bleed', '출혈 (5번)'], ['burn', '화상 (2초)'], ['slow', '느려짐 (2초)'], ['drain', '흡혈 (데미지의 30%)']
];
export const SKILL_SOUNDS = [['fire', '불'], ['zap', '번개'], ['ice', '얼음'], ['wind', '바람'], ['boom', '폭발'], ['metal', '쇠']];
export const WEAPON_PRESETS = [['sword', '대검'], ['spear', '창'], ['gsword', '거대한 검'], ['msword', '검'], ['dagger', '단검'], ['mace', '철퇴'], ['crystal', '수정'], ['bolt', '번개']];

export function defaultSkill(kind) {
  return { name: '새 기술', kind: kind || 'shot', shape: 'orb', color: '#ff5ad2', size: 28, speed: 16, count: 1, path: 'straight',
    dmg: 60, effect: 'none', word: '쾅', sound: 'boom', art: null, crit: 0 };
}
export function blankChar(base) {
  base = BUILTIN.indexOf(base) >= 0 ? base : 'orange';
  const d = PRISTINE.def[base] || DEFS[base], c = PRISTINE.info[base] || CINFO[base];
  return { id: newCharId(), builtin: false, base, name: '새 캐릭터', color: d.color, bg: c.bg, nameColor: c.name, aura: c.aura,
    desc: c.desc, weaponText: c.weapon, head: { hideBase: false, fabric: null, shapes: [] },
    weapon: { mode: 'base', preset: 'sword', always: false, fabric: null, shapes: [] }, skills: { s: null, us: null, ds: null },
    look: blankLook(), stats: blankStats(), normals: { l: 'base', h: 'base' }, cmd: { f: null, b: null }, superX: null, revive: 'base', passive: 'base' };
}
export function newCharId() { return 'c' + Date.now().toString(36) + Math.floor(Math.random() * 1e5).toString(36); }

// ---------------------------------------------------------------- 원래 값 보관
const PRISTINE = { def: {}, info: {}, taken: false };
function snapshot() {
  if (PRISTINE.taken) return;
  BUILTIN.forEach((k) => { PRISTINE.def[k] = DEFS[k]; PRISTINE.info[k] = CINFO[k]; });
  PRISTINE.taken = true;
}
snapshot();
export function pristine(key) { return { def: PRISTINE.def[key], info: PRISTINE.info[key] }; }

// ---------------------------------------------------------------- 저장소
export function loadChars() {
  let arr = [];
  try { arr = JSON.parse(localStorage.getItem(STORE_KEY) || '[]') || []; } catch (e) { arr = []; }
  return arr.filter(validChar);
}
export function saveChars(arr) { try { localStorage.setItem(STORE_KEY, JSON.stringify(arr)); return true; } catch (e) { return false; } }
export function upsertChar(ch) {
  const arr = loadChars(), i = arr.findIndex((c) => c.id === ch.id);
  if (i >= 0) arr[i] = ch; else arr.push(ch);
  return saveChars(arr);
}
export function deleteChar(id) { return saveChars(loadChars().filter((c) => c.id !== id)); }
export function validChar(c) {
  return !!(c && typeof c === 'object' && typeof c.id === 'string' && typeof c.name === 'string' && BUILTIN.indexOf(c.base) >= 0);
}
export function charFileText(list) {
  return JSON.stringify(list.length === 1 ? { format: 'stickfighters-char', version: 1, char: list[0] } : { format: 'stickfighters-char', version: 1, chars: list }, null, 1);
}
export function parseCharFile(text) {
  const data = JSON.parse(text);
  const list = Array.isArray(data) ? data : data.chars ? data.chars : [data.char || data];
  return list.filter(validChar).map((c) => sanitize(c));
}
const num = (v, lo, hi, d) => { v = +v; return isFinite(v) ? Math.max(lo, Math.min(hi, v)) : d; };
const col = (v, d) => (typeof v === 'string' && /^#[0-9a-f]{3,8}$|^rgba?\(/i.test(v) ? v : d);
const pick = (v, list, d) => (list.some((x) => x[0] === v) ? v : d);
function cleanShapes(arr) {
  if (!Array.isArray(arr)) return [];
  return arr.slice(0, 400).filter((s) => s && Array.isArray(s.p) && s.p.length >= 4).map((s) => ({
    p: s.p.slice(0, 4000).map((n) => Math.round((+n || 0) * 100) / 100), c: !!s.c, f: s.f ? col(s.f, null) : null, s: s.s ? col(s.s, null) : null,
    w: num(s.w, 0, 80, 0), a: num(s.a == null ? 1 : s.a, 0, 1, 1)
  }));
}
export function sanitizeSkill(s) {
  if (!s || typeof s !== 'object') return null;
  const d = defaultSkill();
  return capSkill({ name: String(s.name || d.name).slice(0, 16), kind: pick(s.kind, SKILL_KINDS, 'shot'), shape: pick(s.shape, SKILL_SHAPES, 'orb'), color: col(s.color, d.color),
    size: num(s.size, 10, 70, 28), speed: num(s.speed, 4, 32, 16), count: Math.round(num(s.count, 1, 3, 1)), path: pick(s.path, SKILL_PATHS, 'straight'),
    dmg: Math.round(num(s.dmg, 5, 150, 60)), effect: pick(s.effect, SKILL_EFFECTS, 'none'), word: String(s.word == null ? '쾅' : s.word).slice(0, 6),
    sound: pick(s.sound, SKILL_SOUNDS, 'boom'), art: s.art && typeof s.art === 'object' ? { fabric: s.art.fabric || null, shapes: cleanShapes(s.art.shapes) } : null, crit: Math.round(num(s.crit, 0, 20, 0)) });
}
export function sanitize(c) {
  const b = blankChar(c.base);
  const out = Object.assign(b, {
    id: c.builtin ? c.base : String(c.id).replace(/[^a-z0-9_-]/gi, '').slice(0, 32) || newCharId(),
    builtin: !!c.builtin, name: String(c.name).slice(0, 10) || b.name, color: col(c.color, b.color), bg: col(c.bg, b.bg), nameColor: col(c.nameColor, b.nameColor),
    aura: col(c.aura, b.aura), desc: String(c.desc == null ? b.desc : c.desc).slice(0, 40), weaponText: String(c.weaponText == null ? b.weaponText : c.weaponText).slice(0, 40)
  });
  const h = c.head || {}, w = c.weapon || {};
  out.head = { hideBase: !!h.hideBase, fabric: h.fabric || null, shapes: cleanShapes(h.shapes) };
  out.weapon = { mode: ['base', 'preset', 'art', 'none'].indexOf(w.mode) >= 0 ? w.mode : 'base', preset: pick(w.preset, WEAPON_PRESETS, 'sword'), always: !!w.always, fabric: w.fabric || null, shapes: cleanShapes(w.shapes) };
  const sk = c.skills || {};
  out.skills = { s: sanitizeSkill(sk.s), us: sanitizeSkill(sk.us), ds: sanitizeSkill(sk.ds) };
  out.look = cleanLook(c.look); out.stats = cleanStats(c.stats);
  const nm = c.normals || {}, okN = (v) => (v === 'base' || BUILTIN.indexOf(v) >= 0 ? v : 'base');
  out.normals = { l: okN(nm.l), h: okN(nm.h) };
  const cm = c.cmd || {}; out.cmd = { f: sanitizeSkill(cm.f), b: sanitizeSkill(cm.b) };
  out.superX = cleanSuper(c.superX); out.revive = c.revive === 'base' || BUILTIN.indexOf(c.revive) >= 0 ? c.revive : 'base';
  out.passive = pick(c.passive, PASSIVES, 'base');
  return out;
}

// ---------------------------------------------------------------- 게임에 적용
export function baseOf(key) { const d = DEFS[key]; return (d && d.base) || key; }
export function lookOf(key) { const c = CINFO[key]; return (c && c.look) || null; }
export function headbandFor(key) { if (key === 'rclone') return true; if (baseOf(key) !== 'replica') return false; const l = lookOf(key); return !(l && l.head && l.head.hideBase); }
export function gamblerFor(key) { return baseOf(key) === 'gambler'; }
export function bomberFor(key) { if (baseOf(key) !== 'bomber') return false; const l = lookOf(key); return !(l && l.head && l.head.hideBase); }
export function gravityFor(key) { if (baseOf(key) !== 'gravity') return false; const l = lookOf(key); return !(l && l.head && l.head.hideBase); }
export function assassinFor(key) { if (baseOf(key) !== 'assassin') return false; const l = lookOf(key); return !(l && l.head && l.head.hideBase); }
export function waterFor(key) { if (baseOf(key) !== 'water') return false; const l = lookOf(key); return !(l && l.head && l.head.hideBase); }
export function flareFor(key) { return baseOf(key) === 'flare'; }
export function giFor(key) { return baseOf(key) === 'hayate'; }
export function hayateHeadFor(key) { if (baseOf(key) !== 'hayate') return false; const l = lookOf(key); return !(l && l.head && l.head.hideBase); }
export function helmetFor(key) { if (baseOf(key) !== 'mecha') return false; const l = lookOf(key); return !(l && l.head && l.head.hideBase); }
// 그릴 무기 이름: 원래 무기(w)를 캐릭터 설정에 맞게 바꾼다. '@art' = 직접 그린 무기
export function weaponFor(key, w) {
  const l = lookOf(key), wp = l && l.weapon;
  if (!wp || wp.mode === 'base') return w;
  if (wp.mode === 'none') return null;
  if (!w && !wp.always) return null;
  if (wp.mode === 'preset') return wp.preset;
  return wp.shapes && wp.shapes.length ? '@art' : w;
}

const ANIMS = {
  shot: { total: 36, f: 12, anim: [[0, 'THROW_W'], [10, 'THROW_H'], [24, 'THROW_H'], [36, 'IDLE']] },
  drop: { total: 34, f: 10, anim: [[0, 'THROW_W'], [8, 'SKY'], [28, 'SKY'], [34, 'IDLE']] },
  rise: { total: 32, f: 10, anim: [[0, 'CROUCH'], [8, 'PALM'], [24, 'PALM'], [32, 'IDLE']] },
  burst: { total: 34, f: 6, invul: [0, 16], anim: [[0, 'CROUCH'], [5, 'ARMS_OUT'], [26, 'ARMS_OUT'], [34, 'IDLE']] },
  trap: { total: 28, f: 10, anim: [[0, 'CROUCH'], [8, 'PALM'], [20, 'PALM'], [28, 'IDLE']] },
  warp: { total: 34, f: 8, invul: [0, 14], anim: [[0, 'CROUCH'], [8, 'LUNGE'], [26, 'LUNGE'], [34, 'IDLE']] },
  reflect: { total: 26, f: 3, anim: [[0, 'BLOCK'], [3, 'ARMS_OUT'], [22, 'ARMS_OUT'], [26, 'IDLE']] },
  clone: { total: 34, f: 12, anim: [[0, 'CAST'], [30, 'CAST'], [34, 'IDLE']] },
  buff: { total: 30, f: 8, anim: [[0, 'CROUCH'], [8, 'SKY'], [24, 'SKY'], [30, 'IDLE']] }
};
export function skillMove(sk, slot) {
  if (sk.kind === 'dash') return M(Object.assign(skillHit(sk), { total: 36, hit: [6, 20], box: [10, -290, 190, 270], vx: [[5, 20, 24]], ghost: true, startSfx: 'dash', knock: sk.effect === 'none' ? true : undefined,
    anim: [[0, 'CROUCH'], [5, 'LUNGE'], [22, 'LUNGE'], [36, 'IDLE']], cs: sk, slot, custom: true }));
  if (sk.kind === 'grab') return M(Object.assign(skillHit(sk), { total: 34, hit: [6, 11], box: [20, -310, 130, 310], grab: true, launch: -16, kb: 9, startSfx: 'whoosh',
    anim: [[0, 'PUSH'], [6, 'PALM'], [14, 'PALM'], [34, 'IDLE']], cs: sk, slot, custom: true }));
  const a = ANIMS[sk.kind] || ANIMS.shot;
  const mv = { total: a.total, spawn: { f: a.f, fn: 'cskill' }, anim: a.anim, cs: sk, slot, custom: true };
  if (a.invul) mv.invul = a.invul;
  if (sk.kind === 'burst') mv.aura = null;
  return M(mv);
}
const SOUND_SFX = { fire: ['fire', 'boom_s'], zap: ['zap', 'zap'], ice: ['shard', 'crunch'], wind: ['whoosh', 'whoosh'], boom: ['whoosh', 'boom'], metal: ['clang', 'clang'] };
export function skillSfx(sk) { return SOUND_SFX[sk.sound] || SOUND_SFX.boom; }
// 맞았을 때 판정 값
export function skillHit(sk) {
  const p = { dmg: sk.dmg, hs: 16 + Math.round(sk.dmg / 12), bs: 12, kb: 7, stop: Math.min(12, 4 + Math.round(sk.dmg / 15)), word: sk.word, sfx: skillSfx(sk)[1], chip: Math.round(sk.dmg / 8), big: sk.dmg >= 80, cs: sk };
  if (sk.effect === 'launch') p.launch = -19;
  else if (sk.effect === 'knock') p.knock = true;
  else if (sk.effect === 'freeze') p.freeze = 60;
  else if (sk.effect === 'blast') { p.wallBlast = true; p.big = true; }
  else if (sk.effect === 'pull') p.kb = -9;
  return p;
}
function slotText(ch, slot, label, orig) {
  const s = ch.skills && ch.skills[slot];
  if (!s) return orig;
  const k = SKILL_KINDS.find((x) => x[0] === s.kind), e = SKILL_EFFECTS.find((x) => x[0] === s.effect);
  return label + ': ' + s.name + ' (' + (k ? k[1] : '') + (e && s.effect !== 'none' ? '·' + e[1] : '') + ')';
}

// 필살기 만들기: 원래 필살기 대신 (총 데미지는 SUPER_TOTAL 을 맞은 횟수로 나눔)
export function superMove(sx) {
  const len = sx.kind === 'meteor' ? 170 : sx.kind === 'beam' ? 150 : 200;
  const pose = sx.kind === 'beam' ? 'HADO' : sx.kind === 'meteor' ? 'SKY' : sx.kind === 'grabx' ? 'PALM' : 'LUNGE';
  return M({ total: 48 + len, super: true, cine: 48, invul: [0, 48 + len], spawn: { f: 1, fn: 'csuper' }, title: sx.name, csx: sx, perHit: Math.round(SUPER_TOTAL / sx.hits), anim: [[0, 'CAST'], [48, pose], [48 + len, pose]] });
}
let customKeys = [];
// 캐릭터 하나를 key 이름으로 DEFS/CINFO 에 넣는다 (편집기 미리보기는 '__edit')
export function installChar(ch, key) {
  const pd = PRISTINE.def[ch.base], pi = PRISTINE.info[ch.base];
  const moves = Object.assign({}, pd.moves), L = ch.look || blankLook();
  if (ch.normals && ch.normals.l !== 'base' && PRISTINE.def[ch.normals.l]) { const m2 = PRISTINE.def[ch.normals.l].moves; ['l', 'cl', 'jl'].forEach((k) => { if (m2[k]) moves[k] = m2[k]; }); }
  if (ch.normals && ch.normals.h !== 'base' && PRISTINE.def[ch.normals.h]) { const m2 = PRISTINE.def[ch.normals.h].moves; ['h', 'ch', 'jh'].forEach((k) => { if (m2[k]) moves[k] = m2[k]; }); }
  SLOTS.forEach(([slot]) => { if (ch.skills[slot]) moves[slot] = skillMove(ch.skills[slot], slot); });
  if (ch.cmd && ch.cmd.f) moves.cmf = skillMove(ch.cmd.f, 'cmf');
  if (ch.cmd && ch.cmd.b) moves.cmb = skillMove(ch.cmd.b, 'cmb');
  if (ch.superX) moves.sp = superMove(ch.superX);
  const passive = ch.passive === 'base' || !ch.passive ? (pd.gambler ? 'awaken' : 'none') : ch.passive;
  const st = ch.stats || {}, mul = {}; ['hp', 'spd', 'jump', 'atk', 'def', 'ki', 'weight'].forEach((k) => { mul[k] = statMulOf(st, k); });
  DEFS[key] = Object.assign({}, pd, { name: ch.name, color: ch.color, base: ch.base, moves, gambler: passive === 'awaken', passive, mul, hgt: L.height || 1, look: L,
    hitWord: L.hitWord || null, hitColor: L.hitColor, win: L.winPose && L.winPose !== 'base' ? L.winPose : pd.win });
  const mt = pi.moves.slice();
  mt[3] = slotText(ch, 's', '특수', mt[3]); mt[4] = slotText(ch, 'us', '↑+특수', mt[4]); mt[5] = slotText(ch, 'ds', '↓+특수', mt[5]);
  CINFO[key] = Object.assign({}, pi, { bg: ch.bg, name: ch.nameColor, aura: ch.aura, flame: ch.aura, desc: ch.desc, weapon: ch.weaponText, moves: mt,
    look: { head: ch.head, weapon: ch.weapon, x: L }, voice: ch.builtin ? pi.voice : null, win: ch.builtin ? pi.win : null,
    revive: ch.revive && ch.revive !== 'base' ? ch.revive : null, winLine: L.winLine || null, pose: L.winPose && L.winPose !== 'base' ? L.winPose : pi.pose });
  const extra = [];
  if (ch.cmd && ch.cmd.f) extra.push(slotText({ skills: { x: ch.cmd.f } }, 'x', '↓→+공격', ''));
  if (ch.cmd && ch.cmd.b) extra.push(slotText({ skills: { x: ch.cmd.b } }, 'x', '↓←+공격', ''));
  if (ch.superX) mt[6] = '필살 (게이지 MAX): ' + ch.superX.name;
  if (ch.normals && ch.normals.l !== 'base' && PRISTINE.info[ch.normals.l]) mt[0] = PRISTINE.info[ch.normals.l].moves[0];
  if (ch.normals && ch.normals.h !== 'base' && PRISTINE.info[ch.normals.h]) { mt[1] = PRISTINE.info[ch.normals.h].moves[1]; mt[2] = PRISTINE.info[ch.normals.h].moves[2]; }
  if (extra.length) CINFO[key].moves = mt.concat(extra);
  if (ch.weapon.mode !== 'base') CINFO[key].wpn = weaponFor(key, pi.wpn) || (ch.weapon.always ? weaponFor(key, 'sword') : null);
}
// 저장된 캐릭터를 DEFS/CINFO/CHARS 에 반영 (게임 시작·편집기 닫을 때 호출)
export function applyRoster(list) {
  snapshot();
  list = (list || loadChars()).map(sanitize);
  customKeys.forEach((k) => { delete DEFS[k]; delete CINFO[k]; });
  customKeys = [];
  BUILTIN.forEach((k) => { DEFS[k] = PRISTINE.def[k]; CINFO[k] = PRISTINE.info[k]; });
  CHARS.length = 0; BUILTIN.forEach((k) => CHARS.push(k));
  let n = 0;
  list.forEach((ch) => {
    if (!ch.builtin && n >= MAX_CUSTOM) return;
    const key = ch.builtin ? ch.base : ch.id;
    if (ch.builtin && key !== ch.id) return;
    installChar(ch, key);
    if (!ch.builtin) { customKeys.push(key); CHARS.push(key); n++; }
  });
  return CHARS.slice();
}
