// ---------------------------------------------------------------- characters
var WSTYLE = {
  '퍽': ['#ffd600', '#962800'], '챙': ['#aae6ff', '#0a286e'], '콰직': ['#d78cff', '#3c005a'], '쾅': ['#ff5a1e', '#ffe63c'],
  '화르륵!': ['#ffa028', '#961400'], '막기!': ['#e6e6e6', '#3c3c3c'], '날아간다!': ['#ffffff', '#1e50c8'], '콰광!': ['#ff5a1e', '#ffe63c'],
  '펑!': ['#ffffff', '#333333'], '와르르!': ['#ffe23c', '#5a2a00'], '빙결!': ['#e8f8ff', '#0a4a9a'], '쿵!': ['#ffd27a', '#5a2a00'],
  '받아치기!': ['#9af0ff', '#0050c8'], '인간 포탄!': ['#ffffff', '#c01e00'], '휘익!': ['#e8e0c8', '#4a3a1a'], '들이받기!': ['#ffd27a', '#7a2a00'], '덜컹!': ['#e6e6e6', '#3c3c3c'], '왕 위험!': ['#ffffff', '#c01e00'], '부활!': ['#ffe23c', '#c01e00'], '결정 방패!': ['#ffffff', '#3c3c3c']
};
var LIGHT_AN = [[0, 'PUNCH_W'], [3, 'PUNCH_H'], [7, 'PUNCH_H'], [15, 'IDLE']], LIGHT_AN2 = [[0, 'PUNCH_W'], [3, 'PUNCH_H2'], [7, 'PUNCH_H2'], [15, 'IDLE']];
var SLASH_AN = [[0, 'SLASH_W'], [8, 'SLASH_M'], [11, 'SLASH_H'], [18, 'SLASH_H'], [30, 'IDLE']];
var JL = { air: true, total: 22, hit: [4, 16], box: [20, -150, 130, 100], dmg: 6, kb: 3, hs: 14, stop: 4, word: '퍽', sfx: 'punch', blockDmg: 6, push: 2, anim: [[0, 'JUMP'], [3, 'AIRK'], [22, 'AIRK']] };
var CH = {
  pyro: {
    key: 'pyro', name: '파이로', color: '#ef7a1a', hud: '#ff9a3a', bg: '#e15f14', dark: '#782000', wpn: 'sword', walk: 4.4, jump: -12.8,
    win: 'WIN_O', winVoice: 'wo', wName: '붉은 대검', spName: '화염 고리',
    l: { total: 15, hit: [4, 7], box: [35, -295, 120, 75], dmg: 5, kb: 3, hs: 14, stop: 4, word: '퍽', sfx: 'punch', blockDmg: 6, push: 2, anim: LIGHT_AN, anim2: LIGHT_AN2, cancel: 5, chain: ['l', 'h', 'sp'] },
    h: { total: 30, hit: [10, 15], box: [10, -370, 240, 350], dmg: 12, kb: 6, hs: 20, stop: 7, word: '챙', sfx: 'clang', big: true, wpn: true, trail: true, finisher: true, blockDmg: 24, push: 5, rag: [9, -9], anim: SLASH_AN, vx: [[8, 12, 3]], cancel: 14, chain: ['sp'], startSfx: 'whoosh' },
    jl: JL,
    jh: { air: true, total: 26, hit: [6, 14], box: [0, -210, 220, 210], dmg: 10, kb: 5, hs: 16, stop: 6, word: '챙', sfx: 'clang', wpn: true, trail: true, finisher: true, blockDmg: 18, push: 4, rag: [7, -6], anim: [[0, 'SLASH_W'], [5, 'SLASH_M'], [8, 'SLASH_H'], [26, 'SLASH_H']] },
    sp: { total: 40, spawn: { f: 5, fn: 'flameRing' }, cd: 420, invul: [0, 20], aura: [3, 22], startSfx: 'fire', anim: [[0, 'CROUCH'], [3, 'RING'], [22, 'RING'], [40, 'IDLE']] }
  },
  stoner: {
    key: 'stoner', name: '스토너', color: '#5a5a5a', hud: '#d0d0d8', bg: '#26283a', dark: '#000000', wpn: 'crystal', walk: 4.0, jump: -12.4,
    win: 'WIN_G', winVoice: 'wg', wName: '수정 칼날', spName: '결정 방패',
    l: { total: 17, hit: [5, 8], box: [45, -250, 125, 80], dmg: 6, kb: 3.5, hs: 15, stop: 4, word: '퍽', sfx: 'punch', blockDmg: 7, push: 2.5, anim: [[0, 'KICK_W'], [4, 'KICK_H'], [9, 'KICK_H'], [17, 'IDLE']], cancel: 6, chain: ['l', 'h', 'sp'] },
    h: { total: 32, hit: [11, 16], box: [10, -350, 250, 320], dmg: 13, kb: 6, hs: 20, stop: 8, word: '챙', sfx: 'clang', big: true, wpn: true, trail: true, finisher: true, blockDmg: 30, push: 6, rag: [10, -8], anim: [[0, 'SLASH_W'], [9, 'SLASH_M'], [12, 'SLASH_H'], [19, 'SLASH_H'], [32, 'IDLE']], vx: [[9, 13, 2.5]], cancel: 15, chain: ['sp'], startSfx: 'whoosh' },
    jl: JL,
    jh: { air: true, total: 26, hit: [6, 14], box: [0, -210, 220, 210], dmg: 10, kb: 5, hs: 16, stop: 6, word: '챙', sfx: 'clang', wpn: true, trail: true, finisher: true, blockDmg: 22, push: 5, rag: [7, -6], anim: [[0, 'SLASH_W'], [5, 'SLASH_M'], [8, 'SLASH_H'], [26, 'SLASH_H']] },
    sp: { total: 30, spawn: { f: 8, fn: 'crystalWall' }, cd: 480, anim: [[0, 'IDLE'], [7, 'PUSH'], [22, 'PUSH'], [30, 'IDLE']] }
  },
  ice: {
    key: 'ice', name: '아이스', color: '#2f8fe0', hud: '#8fd0ff', bg: '#1f5fa8', dark: '#0a2a6e', wpn: 'spear', walk: 4.7, jump: -13.2,
    win: 'WIN_O', winVoice: null, wName: '얼음 창', spName: '빙결 폭풍',
    l: { total: 15, hit: [4, 7], box: [35, -295, 120, 75], dmg: 5, kb: 3, hs: 14, stop: 4, word: '퍽', sfx: 'punch', blockDmg: 6, push: 2, anim: LIGHT_AN, anim2: LIGHT_AN2, cancel: 5, chain: ['l', 'h', 'sp'] },
    h: { total: 28, hit: [9, 14], box: [30, -300, 300, 110], dmg: 11, kb: 6, hs: 18, stop: 7, word: '챙', sfx: 'clang', big: true, wpn: true, trail: true, finisher: true, blockDmg: 22, push: 5, rag: [10, -7], anim: [[0, 'THROW_W'], [8, 'PUNCH_H'], [14, 'PUNCH_H'], [28, 'IDLE']], vx: [[8, 11, 4]], cancel: 13, chain: ['sp'], startSfx: 'whoosh' },
    jl: JL,
    jh: { air: true, total: 24, hit: [6, 13], box: [20, -230, 260, 120], dmg: 10, kb: 5, hs: 16, stop: 6, word: '챙', sfx: 'clang', wpn: true, trail: true, finisher: true, blockDmg: 18, push: 4, rag: [7, -6], anim: [[0, 'THROW_W'], [5, 'PUNCH_H'], [24, 'PUNCH_H']] },
    sp: { total: 40, spawn: { f: 10, fn: 'frostNova' }, cd: 450, invul: [0, 14], anim: [[0, 'CROUCH'], [8, 'CAST'], [30, 'CAST'], [40, 'IDLE']] }
  }
};
var CH_KEYS = ['pyro', 'stoner', 'ice'];

