// =====================================================================
//  추가 캐릭터 — '스틱파이터즈 v2'에서 옮겨 옴 (1차: 볼트 · 메카 · 하야테 · 봄버)
//  · H(특수)  : 그냥 / ↑+H / ↓+H  — 기술마다 따로 재사용 대기시간
//  · R(필살)  : 긴 대기시간
//  · 투사체는 상대 전사·왕·성 블록을 모두 때림 (내 쪽 성벽은 통과, 폭발은 예외)
// =====================================================================
/* @@POSES@@ */

// sf2 기술 값 → 캐슬 브레이크 크기 (캐릭터 크기 0.42배, 체력 1000 → 100)
function cvm(m, o) {
  var r = Object.assign({}, m);
  if (m.dmg) {
    r.dmg = Math.round(m.dmg / 8 * 10) / 10; r.kb = (m.kb || 5) * 0.45; r.hs = m.hs || 16; r.stop = m.stop || 5;
    r.blockDmg = Math.round(m.dmg * 0.27); r.push = r.kb * 0.8;
    if (m.launch) r.rag = [r.kb * 1.2 + 3, Math.max(-15, m.launch * 0.48)];
    else if (m.knock) r.rag = [r.kb * 1.3 + 3, -5];
  }
  if (m.rise) { r.rises = [[m.rise[0], m.rise[1] * 0.42]]; delete r.rise; }
  if (m.vx) r.vx = m.vx.map(function (v) { return [v[0], v[1], v[2] * 0.42]; });
  if (m.parts) r.parts = m.parts.map(function (p) { return p ? cvm(Object.assign({}, m, p, { parts: null, multi: null })) : null; });
  return Object.assign(r, o || {});
}
var PUNCH_L = function (dmg, word, sfx2) {
  return cvm({ total: 15, hit: [4, 7], box: [35, -295, 125, 75], dmg: dmg, hs: 15, kb: 7, stop: 5, word: word, sfx: sfx2,
    anim: [[0, 'PUNCH_W'], [3, 'PUNCH_H'], [7, 'PUNCH_H'], [15, 'IDLE']], anim2: [[0, 'PUNCH_W'], [3, 'PUNCH_H2'], [7, 'PUNCH_H2'], [15, 'IDLE']], cancel: 5, chain: ['l', 'h', 's', 'us', 'ds', 'sp'] });
};
var DP_AN = function (n) { return [[0, 'UPPER_W'], [3, 'UPPER'], [n - 12, 'UPPER'], [n - 4, 'JUMP'], [n, 'JUMP']]; };

Object.assign(CH, {
  volt: {
    key: 'volt', name: '볼트', color: '#e0b000', hud: '#ffe23c', bg: '#7a5e00', dark: '#3a2a00', wpn: 'bolt', walk: 5.2, jump: -13.6,
    win: 'SKY', winVoice: 'wv', nameVoice: 'n_volt', wName: '번개 · 전기 주먹', spName: '천둥 폭풍', look: 'volt',
    sName: ['번개 구슬', '낙뢰', '번쩍 대시'],
    l: PUNCH_L(38, '찌릿!', 'zap'),
    h: cvm({ total: 30, hit: [9, 16], box: [40, -320, 290, 120], dmg: 84, hs: 22, kb: 12, stop: 9, word: '지지직!', sfx: 'zap', big: true, finisher: true, zapArm: [9, 18],
      anim: [[0, 'THROW_W'], [8, 'THROW_W'], [10, 'PUSH'], [18, 'PUSH'], [30, 'IDLE']], cancel: 16, chain: ['s', 'us', 'ds', 'sp'], startSfx: 'zap' }, { rag: [8, -8] }),
    jl: JL,
    jh: cvm({ air: true, total: 26, hit: [6, 14], box: [10, -200, 240, 140], dmg: 76, hs: 18, kb: 9, stop: 7, word: '지지직!', sfx: 'zap', finisher: true, zapArm: [5, 16],
      anim: [[0, 'THROW_W'], [5, 'PUSH'], [26, 'PUSH']] }, { rag: [7, -6] }),
    s: { total: 30, spawn: { f: 10, fn: 'ballbolt' }, cd: 70, anim: [[0, 'THROW_W'], [9, 'THROW_H'], [22, 'THROW_H'], [30, 'IDLE']] },
    us: { total: 32, spawn: { f: 8, fn: 'thunder' }, cd: 150, anim: [[0, 'IDLE'], [7, 'SKY'], [24, 'SKY'], [32, 'IDLE']] },
    ds: cvm({ total: 34, hit: [6, 16], box: [-30, -310, 150, 310], dmg: 72, hs: 20, kb: 10, knock: true, launch: -8, stop: 7, word: '번쩍!', sfx: 'zap', big: true,
      vx: [[6, 15, 40]], invul: [3, 17], phase: true, ghost: true, startSfx: 'dash', anim: [[0, 'CROUCH'], [5, 'DASH'], [16, 'DASH'], [34, 'IDLE']] }, { cd: 120 }),
    sp: { total: 70, super: true, title: '천둥 폭풍', spawn: { f: 10, fn: 'storm' }, cd: 1500, cd0: 900, invul: [0, 40], anim: [[0, 'CROUCH'], [8, 'SKY'], [62, 'SKY'], [70, 'IDLE']] }
  },
  mecha: {
    key: 'mecha', name: '메카', color: '#8a4ae0', hud: '#c8a8ff', bg: '#3e2470', dark: '#1a0a3a', wpn: null, walk: 4.6, jump: -13,
    win: 'SKY', winVoice: 'wm', nameVoice: 'n_mecha', wName: '강철 슈트 · 드론', spName: '궤도 포격', look: 'mecha',
    sName: ['드론', '제트팩 킥', '전기 지뢰'],
    l: PUNCH_L(40, '깡!', 'punch'),
    h: cvm({ total: 32, hit: [10, 16], box: [40, -320, 330, 90], dmg: 90, hs: 22, kb: 15, stop: 9, word: '철컥!', sfx: 'clang', big: true, finisher: true, piston: [10, 22],
      anim: [[0, 'PUNCH_W'], [8, 'PUNCH_W'], [10, 'PUNCH_H'], [20, 'PUNCH_H'], [32, 'IDLE']], cancel: 16, chain: ['s', 'us', 'ds', 'sp'], startSfx: 'whoosh' }, { rag: [9, -7], blockDmg: 32 }),
    jl: JL,
    jh: cvm({ air: true, total: 26, hit: [6, 14], box: [20, -230, 270, 150], dmg: 78, hs: 18, kb: 9, stop: 7, word: '철컥!', sfx: 'clang', finisher: true, piston: [5, 20],
      anim: [[0, 'PUNCH_W'], [5, 'PUNCH_H'], [26, 'PUNCH_H']] }, { rag: [7, -6] }),
    s: { total: 30, spawn: { f: 10, fn: 'drone' }, cd: 200, anim: [[0, 'THROW_W'], [9, 'THROW_H'], [22, 'THROW_H'], [30, 'IDLE']] },
    us: cvm({ total: 36, hit: [5, 18], box: [0, -310, 175, 270], dmg: 78, hs: 22, kb: 8, launch: -18, stop: 8, word: '쾅', sfx: 'boom_s', big: true,
      rise: [4, -22], jet: [3, 22], vx: [[4, 16, 9]], invul: [0, 8], startSfx: 'dash', anim: [[0, 'CROUCH'], [4, 'AIRK'], [24, 'AIRK'], [36, 'JUMP']] }, { cd: 110 }),
    ds: { total: 28, spawn: { f: 10, fn: 'mine' }, cd: 90, anim: [[0, 'CROUCH'], [8, 'PALM'], [20, 'PALM'], [28, 'IDLE']] },
    sp: { total: 60, super: true, title: '궤도 포격', spawn: { f: 12, fn: 'orbital' }, cd: 1500, cd0: 900, invul: [0, 40], anim: [[0, 'IDLE'], [8, 'SKY'], [52, 'SKY'], [60, 'IDLE']] }
  },
  hayate: {
    key: 'hayate', name: '하야테', color: '#2a2a2e', hud: '#ffffff', bg: '#2a3a6a', dark: '#0a1430', wpn: null, walk: 4.6, jump: -13,
    win: 'UPPER', winVoice: 'wh', nameVoice: 'n_hayate', wName: '맨주먹 · 기공', spName: '오류겐', look: 'hayate', stance: true,
    sName: ['장풍', '승룡권', '용권선풍각'],
    l: PUNCH_L(40, '퍽', 'punch'),
    h: cvm({ total: 30, hit: [10, 15], box: [30, -280, 200, 110], dmg: 90, hs: 22, kb: 13, stop: 9, word: '퍽!', sfx: 'punch', big: true, finisher: true,
      anim: [[0, 'KICK_W'], [8, 'KICK_W'], [10, 'KICK_H'], [18, 'KICK_H'], [30, 'IDLE']], vx: [[8, 12, 4]], cancel: 14, chain: ['s', 'us', 'ds', 'sp'], startSfx: 'whoosh' }, { rag: [9, -7] }),
    jl: JL,
    jh: cvm({ air: true, total: 24, hit: [5, 15], box: [20, -170, 170, 110], dmg: 72, hs: 17, kb: 9, stop: 7, word: '퍽!', sfx: 'punch', finisher: true,
      anim: [[0, 'JUMP'], [4, 'AIRK'], [24, 'AIRK']] }, { rag: [7, -6] }),
    s: { total: 42, spawn: { f: 14, fn: 'hadoken' }, cd: 75, voice: 'v_hado', kiCharge: [2, 14], anim: [[0, 'HADO_W'], [12, 'HADO_W'], [14, 'HADO'], [32, 'HADO'], [42, 'IDLE']] },
    us: cvm({ total: 52, hit: [2, 6], box: [10, -330, 130, 330], dmg: 40, hs: 16, kb: 2, stop: 5, word: '퍽!', sfx: 'punch',
      invul: [0, 12], rise: [3, -33], vx: [[2, 18, 5]], voice: 'v_shoryu', fist: [3, 30], anim: DP_AN(52),
      multi: [[2, 6], [7, 16]], parts: [null, { dmg: 75, hs: 24, kb: 7, launch: -22, stop: 10, word: '쇼류!', big: true, box: [0, -380, 140, 380] }] }, { cd: 100 }),
    ds: cvm({ total: 92, hit: [6, 12], box: [-160, -310, 320, 140], dmg: 22, hs: 14, kb: 3, stop: 3, word: '퍽', sfx: 'punch',
      rise: [4, -11], hover: [10, 80], vx: [[4, 80, 9]], spin: [4, 80], voice: 'v_tatsu', startSfx: 'whoosh',
      multi: [[6, 12], [18, 24], [30, 36], [42, 48], [54, 60], [66, 76]], parts: [null, null, null, null, null, { dmg: 45, hs: 22, kb: 12, knock: true, launch: -12, stop: 9, word: '퍽!', big: true }],
      anim: [[0, 'CROUCH'], [4, 'TATSU'], [80, 'TATSU'], [92, 'JUMP']] }, { cd: 150 }),
    // 필살 「오류겐」: 승룡권 3연발 → 거대한 진공 장풍 (성벽을 뚫고 지나감)
    sp: cvm({ total: 150, super: true, title: '오류겐', cd: 1500, cd0: 900, invul: [0, 150], voice: 'v_oryu', fist: [4, 100], dmg: 50, hs: 20, kb: 4, stop: 6, word: '쇼류!', sfx: 'punch', big: true,
      box: [0, -360, 150, 360], rise: [4, -10], multi: [[4, 12], [38, 46], [72, 82]],
      parts: [{ launch: -20 }, { launch: -24 }, { dmg: 70, launch: -34, kb: 10 }], spawn: { f: 118, fn: 'shinku' }, kiCharge: [100, 118],
      anim: [[0, 'UPPER_W'], [4, 'UPPER'], [30, 'UPPER'], [36, 'UPPER_W'], [40, 'UPPER'], [66, 'UPPER'], [70, 'UPPER_W'], [74, 'UPPER'], [96, 'JUMP'], [104, 'HADO_W'], [118, 'HADO'], [140, 'HADO'], [150, 'IDLE']] },
      { rises: [[4, -10], [38, -10.5], [72, -11]], hover: [96, 140] })
  },
  bomber: {
    key: 'bomber', name: '봄버', color: '#1a1a1e', hud: '#ff8a2a', bg: '#3a1a10', dark: '#1a0800', wpn: null, walk: 4.5, jump: -13,
    win: 'ARMS_OUT', winVoice: 'wb', nameVoice: 'n_bomber', wName: '폭죽 · 폭탄 · 핵폭탄', spName: '핵폭탄', look: 'bomber',
    sName: ['굴러가는 폭탄', '폭탄 뿌리기', '땅속 연쇄 폭발'],
    l: PUNCH_L(42, '퍽', 'punch'),
    h: { total: 28, spawn: { f: 9, fn: 'bRocket' }, anim: [[0, 'THROW_W'], [8, 'THROW_H'], [20, 'THROW_H'], [28, 'IDLE']], cancel: 14, chain: ['s', 'us', 'ds', 'sp'], startSfx: 'whoosh' },
    jl: JL,
    jh: { air: true, total: 24, spawn: { f: 6, fn: 'bRocket' }, anim: [[0, 'JUMP'], [4, 'THROW_H'], [24, 'THROW_H']] },
    s: { total: 30, spawn: { f: 10, fn: 'bBomb' }, cd: 100, anim: [[0, 'THROW_W'], [9, 'THROW_H'], [24, 'THROW_H'], [30, 'IDLE']] },
    us: { total: 34, rises: [[3, -10.5]], invul: [0, 10], spawn: { f: 8, fn: 'bScatter' }, cd: 170, anim: [[0, 'CROUCH'], [3, 'SKY'], [28, 'ARMS_OUT'], [34, 'JUMP']] },
    ds: { total: 40, spawn: { f: 12, fn: 'bChain' }, cd: 160, anim: [[0, 'CROUCH'], [10, 'PALM'], [30, 'PALM'], [40, 'IDLE']] },
    sp: { total: 60, super: true, title: '핵폭탄', spawn: { f: 14, fn: 'bNuke' }, cd: 1700, cd0: 1000, invul: [0, 40], anim: [[0, 'SKY'], [40, 'SKY'], [60, 'ARMS_OUT']] }
  }
});
CH.pyro.nameVoice = 'n_pyro'; CH.stoner.nameVoice = 'n_stoner'; CH.ice.nameVoice = 'n_ice'; CH.ice.winVoice = CH.ice.winVoice || 'wi';
CH_KEYS.push('volt', 'mecha', 'hayate', 'bomber');
var SKEYS = ['s', 'us', 'ds'];

