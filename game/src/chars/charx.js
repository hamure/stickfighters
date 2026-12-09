// 캐릭터 편집기 확장: 외형(부위 색·체형·키·옷·얼굴·머리카락·효과 색) · 능력치(포인트 제한) · 기본기 바꾸기
//  · 커맨드 기술(↓→/↓←+공격) · 필살기 만들기 · 부활 연출 · 패시브 1개
//  · 밸런스: 능력치는 합이 0 (하나 올리면 다른 걸 내림) · 기술 하나의 위력은 한도(180) 안
export const STAT_DEFS = [['hp', '체력'], ['spd', '이동 속도'], ['jump', '점프력'], ['atk', '공격력'], ['def', '방어력'], ['ki', '기 충전'], ['weight', '무게 (덜 밀림)']];
export const STAT_STEP = 0.05, STAT_RANGE = 6;
export const FACES = [['none', '없음'], ['dots', '점 눈'], ['angry', '화난 눈'], ['happy', '웃는 눈'], ['cool', '선글라스'], ['mask', '복면'], ['cyclops', '외눈'], ['visor', '바이저']];
export const HAIRS = [['none', '없음'], ['spiky', '삐죽 머리'], ['long', '긴 머리'], ['mohawk', '모히칸'], ['bun', '상투'], ['cap', '모자'], ['afro', '뽀글 머리'], ['pony', '포니테일']];
export const WIN_POSES = [['base', '원래대로'], ['WIN_O', '칼 들고'], ['WIN_G', '팔짱'], ['WIN_I', '창 세우기'], ['ARMS_OUT', '팔 벌리기'], ['SKY', '하늘 가리키기'], ['UPPER', '어퍼컷'], ['FLIP', '동전 튕기기'], ['STANCE', '자세 잡기'], ['IDLE', '가만히']];
export const SUPER_KINDS = [['base', '원래 필살기'], ['barrage', '난무 (돌진해서 연타)'], ['beam', '거대 빔'], ['meteor', '메테오 (하늘에서 떨어짐)'], ['grabx', '잡기 연출 (잡아서 내리꽂기)']];
export const PASSIVES = [
  ['base', '원래대로'], ['none', '없음'], ['awaken', '각성 (겜블러식: 데미지 절반·체력 2/3, 때릴 때 3.5% 각성)'], ['armor', '받는 피해 절반 · 체력 60%'],
  ['djump', '이단 점프'], ['airdash', '공중 대시 (공중에서 앞앞)'], ['superarmor', '슈퍼아머 (강공격·특수 도중엔 안 밀림, 받는 피해 +20%)'],
  ['drain', '흡혈 (준 데미지의 10% 회복)'], ['regen', '체력 자동 회복 (3초 안 맞으면)'], ['kiauto', '기 자동 충전']
];
export const PARTS = [['body', '몸통'], ['arms', '팔'], ['legs', '다리'], ['head', '머리 테두리'], ['skin', '얼굴']];
export const SKILL_CAP = 180;
export const SUPER_TOTAL = 320;
// 옷 그림을 붙이는 뼈 (pts 인덱스 시작 → 끝): 몸통 · 팔A 위/아래 · 팔B 위/아래 · 다리A 위/아래 · 다리B 위/아래 · 머리
export const BONES = [[0, 2], [2, 6], [6, 8], [2, 10], [10, 12], [0, 14], [14, 16], [0, 18], [18, 20], [2, 4]];

const num = (v, lo, hi, d) => { v = +v; return isFinite(v) ? Math.max(lo, Math.min(hi, v)) : d; };
const col = (v, d) => (typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v) ? v : d);
const pick = (v, list, d) => (list.some((x) => x[0] === v) ? v : d);

export function blankLook() {
  return { parts: { body: null, arms: null, legs: null, head: null, skin: null }, thick: 7, height: 1, face: 'none', hair: 'none', hairColor: '#222222',
    clothes: { fabric: null, shapes: [] }, ghost: null, hitWord: '', hitColor: '#ffffff', winPose: 'base', winLine: '' };
}
export function blankStats() { const s = {}; STAT_DEFS.forEach((d) => { s[d[0]] = 0; }); return s; }
export function statsLeft(st) { return -STAT_DEFS.reduce((a, d) => a + ((st && st[d[0]]) || 0), 0); }
export function statMulOf(st, k) { return 1 + ((st && st[k]) || 0) * STAT_STEP; }
export function cleanStats(st) {
  const o = blankStats(); st = st || {};
  STAT_DEFS.forEach((d) => { o[d[0]] = Math.round(num(st[d[0]], -STAT_RANGE, STAT_RANGE, 0)); });
  let left = statsLeft(o);
  while (left < 0) { const k = STAT_DEFS.map((d) => d[0]).sort((a, b) => o[b] - o[a])[0]; o[k]--; left++; }
  return o;
}
function cleanBoneShapes(arr) {
  if (!Array.isArray(arr)) return [];
  return arr.slice(0, 200).filter((s) => s && Array.isArray(s.p) && s.p.length >= 4).map((s) => ({
    b: Math.max(0, Math.min(BONES.length - 1, s.b | 0)), p: s.p.slice(0, 3000).map((n) => Math.round((+n || 0) * 1000) / 1000), c: !!s.c,
    f: s.f ? col(s.f, null) : null, s: s.s ? col(s.s, null) : null, w: num(s.w, 0, 60, 0), a: num(s.a == null ? 1 : s.a, 0, 1, 1)
  }));
}
export function cleanLook(l, keys) {
  const b = blankLook(); l = l || {};
  const p = l.parts || {}; PARTS.forEach(([k]) => { b.parts[k] = col(p[k], null); });
  b.thick = Math.round(num(l.thick, 4, 14, 7)); b.height = Math.round(num(l.height, 0.8, 1.2, 1) * 20) / 20;
  b.face = pick(l.face, FACES, 'none'); b.hair = pick(l.hair, HAIRS, 'none'); b.hairColor = col(l.hairColor, '#222222');
  b.clothes = { fabric: l.clothes && l.clothes.fabric || null, shapes: cleanBoneShapes(l.clothes && l.clothes.shapes) };
  b.ghost = col(l.ghost, null); b.hitWord = String(l.hitWord || '').slice(0, 6); b.hitColor = col(l.hitColor, '#ffffff');
  b.winPose = pick(l.winPose, WIN_POSES, 'base'); b.winLine = String(l.winLine || '').slice(0, 24);
  return b;
}
export function cleanSuper(s) {
  if (!s || typeof s !== 'object' || !SUPER_KINDS.some((k) => k[0] === s.kind) || s.kind === 'base') return null;
  return { kind: s.kind, name: String(s.name || '필살기').slice(0, 12), color: col(s.color, '#ffd23c'), hits: Math.round(num(s.hits, 3, 12, 6)), slow: s.slow !== false, zoom: s.zoom !== false };
}
export function defaultSuper() { return { kind: 'barrage', name: '필살 난무', color: '#ffd23c', hits: 8, slow: true, zoom: true }; }
// 기술 위력 (한도 SKILL_CAP)
const KIND_F = { shot: 1, drop: 1, rise: 1, burst: 1.2, dash: 1, trap: 0.9, grab: 1.15, warp: 1.1, reflect: 0, clone: 0, buff: 0 };
export const NODMG_KINDS = ['reflect', 'clone', 'buff'];
export const MULTI_KINDS = ['shot', 'drop', 'rise', 'trap'];
export function skillPower(sk) {
  if (!sk) return 0;
  const n = MULTI_KINDS.indexOf(sk.kind) >= 0 ? sk.count : 1, ef = sk.effect && sk.effect !== 'none' ? 1.25 : 1;
  return Math.round(sk.dmg * n * ef * (1 + (sk.crit || 0) / 200) * (KIND_F[sk.kind] == null ? 1 : KIND_F[sk.kind]));
}
export function capSkill(sk) {
  if (!sk || NODMG_KINDS.indexOf(sk.kind) >= 0) return sk;
  while (skillPower(sk) > SKILL_CAP && sk.dmg > 5) sk.dmg--;
  return sk;
}
// 전투력 (보기용 점수): 능력치 + 기술 위력 + 필살기 + 패시브
export function powerScore(ch) {
  const st = ch.stats || {}, m = (k) => statMulOf(st, k);
  let s = 1000 * Math.sqrt(m('hp') * m('atk') / (2 - m('def'))) * Math.pow(m('spd'), 0.2) * Math.pow(m('jump'), 0.05) * Math.pow(m('ki'), 0.15) * Math.pow(m('weight'), 0.05);
  const sk = [ch.skills && ch.skills.s, ch.skills && ch.skills.us, ch.skills && ch.skills.ds, ch.cmd && ch.cmd.f, ch.cmd && ch.cmd.b].filter(Boolean);
  s += sk.reduce((a, k) => a + (NODMG_KINDS.indexOf(k.kind) >= 0 ? 60 : skillPower(k) * 0.4), 0);
  const P = { awaken: 40, armor: 60, djump: 30, airdash: 30, superarmor: 50, drain: 50, regen: 45, kiauto: 40 };
  s += P[ch.passive] || 0;
  return Math.round(s);
}

// ---------------------------------------------------------------- 랜덤 캐릭터
const SYL = ['카', '루', '진', '라', '타', '미', '도', '렌', '쿠', '하', '야', '소', '린', '바', '제', '로', '나', '키', '토', '유'];
const r = (a) => a[Math.floor(Math.random() * a.length)];
const rc = () => '#' + [0, 0, 0].map(() => Math.floor(40 + Math.random() * 200).toString(16).padStart(2, '0')).join('');
export function randomizeChar(ch, opts) {
  opts = opts || {};
  ch.name = r(SYL) + r(SYL) + (Math.random() < 0.4 ? r(SYL) : '');
  ch.color = rc(); ch.aura = rc(); ch.nameColor = rc(); ch.bg = '#' + [0, 0, 0].map(() => Math.floor(20 + Math.random() * 90).toString(16).padStart(2, '0')).join('');
  const L = ch.look = blankLook();
  if (Math.random() < 0.6) { L.parts.arms = rc(); L.parts.legs = rc(); }
  L.thick = 5 + Math.floor(Math.random() * 7); L.height = [0.85, 0.9, 1, 1, 1.05, 1.1, 1.15][Math.floor(Math.random() * 7)];
  L.face = r(FACES)[0]; L.hair = r(HAIRS)[0]; L.hairColor = rc(); L.ghost = Math.random() < 0.5 ? rc() : null;
  ch.stats = blankStats();
  const keys = STAT_DEFS.map((d) => d[0]);
  for (let i = 0; i < 6; i++) { const a = r(keys), b = r(keys); if (a !== b && ch.stats[a] < STAT_RANGE && ch.stats[b] > -STAT_RANGE) { ch.stats[a]++; ch.stats[b]--; } }
  if (opts.skills) {
    const kinds = opts.kinds, effs = opts.effects, shapes = ['orb', 'star', 'blade', 'arrow', 'bolt', 'ring'];
    const mk = () => capSkill({ name: r(SYL) + r(SYL) + '!', kind: r(kinds)[0], shape: r(shapes), color: rc(), size: 18 + Math.floor(Math.random() * 30), speed: 10 + Math.floor(Math.random() * 16),
      count: 1 + Math.floor(Math.random() * 3), path: r(['straight', 'arc', 'wave']), dmg: 30 + Math.floor(Math.random() * 90), effect: r(effs)[0], word: r(['쾅', '퍽', '슉', '콰직', '번쩍']), sound: r(['fire', 'zap', 'ice', 'wind', 'boom', 'metal']), art: null, crit: Math.random() < 0.3 ? 10 : 0 });
    ch.skills = { s: mk(), us: Math.random() < 0.6 ? mk() : null, ds: Math.random() < 0.6 ? mk() : null };
    ch.cmd = { f: Math.random() < 0.4 ? mk() : null, b: Math.random() < 0.3 ? mk() : null };
    ch.superX = Math.random() < 0.7 ? { kind: r(SUPER_KINDS.slice(1))[0], name: r(SYL) + r(SYL) + ' 필살', color: rc(), hits: 4 + Math.floor(Math.random() * 8), slow: true, zoom: Math.random() < 0.7 } : null;
    ch.passive = r(PASSIVES.slice(1))[0];
  }
  return ch;
}
