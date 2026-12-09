// v1 game.js 에서 옮겨 온 모듈 (Phaser 버전에 맞게 정리)
import { sfx, voice } from '../core/audio.js';

export var WSTYLE = {
  '팡!': ['#ffd23c', '#c83a00'], '펑!': ['#ff8a2a', '#3a1000'], '쾅쾅!': ['#ff5a1e', '#ffe63c'], '핵폭발!': ['#ff3a1e', '#3a0000'], '앗 뜨거!': ['#ff8a2a', '#3a1000'],
  '퍽': ['#ffd600', '#962800'], '챙': ['#aae6ff', '#0a286e'], '슈욱': ['#ebffff', '#005a78'],
  '콰직': ['#d78cff', '#3c005a'], '쾅': ['#ff5a1e', '#ffe63c'], '지지직!': ['#fff078', '#b41e00'],
  '콰콰콰!': ['#ff501e', '#ffe63c'], '푹': ['#ffffff', '#5a0a0a'], '방패 파괴!': ['#ffe23c', '#3a2a0a'], '처치!': ['#ffffff', '#b41400'], '깡!': ['#e8ecf4', '#4a2a8a'], '철컥!': ['#d8dce6', '#3a1a7a'], '지잉!': ['#a8ffff', '#5a1aa8'], '빠직!': ['#c8ffff', '#2a3a9a'], '콰광!': ['#ffffff', '#6a2ad8'], '화르륵!': ['#ffa028', '#961400'], '막기!': ['#e6e6e6', '#3c3c3c'], '아이템!': ['#fff36a', '#c0392b'], '날아간다!': ['#ffffff', '#1e50c8'], '원래대로': ['#dddddd', '#333333'], '푹!': ['#c8f6ff', '#0a5a78'], '휙!': ['#d8ffb0', '#2a6a0a'], '꽉!': ['#b8ff70', '#1a4a00'], '찌릿!': ['#fff27a', '#7a5a00'], '번쩍!': ['#ffffff', '#b08a00'], '콰르릉!': ['#ffe23c', '#3a2a00'], '쑥!': ['#b8ff70', '#2a5a00'], '독!': ['#e0a0ff', '#4a0a6a'], '띠용!': ['#ffffff', '#2a6a0a'], '꽁꽁!': ['#d8faff', '#1a7f95'], '휘잉!': ['#ffffff', '#3a3a3a'], '패리!': ['#9af0ff', '#0050c8'], '반격!': ['#ff4a4a', '#ffe63c'], '그로기!': ['#ffe23c', '#5a2a00'], '거대화!': ['#ffe23c', '#d02000'], '소총!': ['#e8e2c8', '#3d4626'], '소총 상자!': ['#e8e2c8', '#3d4626'], '거대화 상자!': ['#ffe23c', '#c01e00'], '파앗!': ['#dff6ff', '#0a3a9a'], '쇼류!': ['#ffffff', '#1a4ad8'], '잡았다!': ['#ffffff', '#1a4ad8'], '오류겐!': ['#ffffff', '#0a3a9a'], '막아도 소용없다!': ['#dff6ff', '#0a2a6a'], '슥!': ['#eaf3ff', '#1a3a9a'], '참!': ['#ffffff', '#0e2a7a'], '치명타!': ['#ff3a3a', '#3a0000'], '참격!': ['#ffffff', '#0e2a7a'], '탕!': ['#ffe98a', '#3a2a08'], '팅!': ['#ffe98a', '#3a2a08'], '앞면!': ['#ffd23c', '#5a3a00'], '뒷면…': ['#d8c8a0', '#3a2a08'], '딸랑!': ['#ffd23c', '#5a3a00'], '잭팟!': ['#ffd23c', '#c01e00'], '각성!': ['#ffd23c', '#5a3a00'], '슥': ['#eaf3ff', '#1a3a9a']
};
export function M(o) { return o; }
export var DEFS = {
  orange: {
    name: '파이로', color: '#ef7a1a', walk: 7, back: 5.5, jump: -30, win: 'WIN_O', winWpn: 'sword',
    moves: {
      l: M({ total: 15, hit: [4, 7], box: [35, -295, 120, 75], dmg: 42, hs: 15, bs: 10, kb: 7, stop: 5, word: '퍽', sfx: 'punch',
        anim: [[0, 'PUNCH_W'], [3, 'PUNCH_H'], [7, 'PUNCH_H'], [15, 'IDLE']], anim2: [[0, 'PUNCH_W'], [3, 'PUNCH_H2'], [7, 'PUNCH_H2'], [15, 'IDLE']],
        cancel: 5, chain: ['l', 'h', 'cl', 'ch', 's', 'us', 'ds', 'sp'] }),
      h: M({ total: 30, hit: [10, 15], box: [10, -370, 240, 350], dmg: 95, hs: 22, bs: 14, kb: 13, stop: 9, word: '챙', sfx: 'clang', big: true, wpn: 'sword', trail: true,
        anim: [[0, 'SLASH_W'], [8, 'SLASH_M'], [11, 'SLASH_H'], [18, 'SLASH_H'], [30, 'IDLE']], vx: [[8, 12, 6]], cancel: 14, chain: ['s', 'us', 'ds', 'sp'], startSfx: 'whoosh' }),
      cl: M({ total: 14, hit: [4, 7], box: [40, -200, 115, 60], dmg: 35, hs: 14, bs: 9, kb: 6, stop: 5, word: '퍽', sfx: 'punch', crouch: true,
        anim: [[0, 'CROUCH'], [3, 'CL'], [7, 'CL'], [14, 'CROUCH']], cancel: 5, chain: ['l', 'cl', 'h', 'ch', 's', 'ds', 'sp'] }),
      ch: M({ total: 30, hit: [8, 13], box: [30, -60, 175, 60], dmg: 80, hs: 20, bs: 14, kb: 8, stop: 8, word: '퍽', sfx: 'punch', low: true, knock: true, crouch: true,
        anim: [[0, 'CROUCH'], [7, 'SWEEP'], [14, 'SWEEP'], [30, 'CROUCH']], cancel: 12, chain: ['s', 'sp'], startSfx: 'whoosh' }),
      jl: M({ air: true, total: 22, hit: [4, 16], box: [20, -150, 130, 100], dmg: 55, hs: 16, bs: 10, kb: 6, stop: 6, word: '퍽', sfx: 'punch',
        anim: [[0, 'JUMP'], [3, 'AIRK'], [22, 'AIRK']] }),
      jh: M({ air: true, total: 26, hit: [6, 14], box: [0, -210, 220, 210], dmg: 80, hs: 18, bs: 12, kb: 9, stop: 7, word: '챙', sfx: 'clang', wpn: 'sword', trail: true,
        anim: [[0, 'SLASH_W'], [5, 'SLASH_M'], [8, 'SLASH_H'], [26, 'SLASH_H']] }),
      s: M({ total: 36, spawn: { f: 12, fn: 'fireball' }, anim: [[0, 'THROW_W'], [10, 'THROW_H'], [24, 'THROW_H'], [36, 'IDLE']] }),
      us: M({ total: 40, hit: [3, 20], box: [-170, -360, 340, 360], dmg: 75, hs: 24, bs: 16, kb: 9, launch: -19, stop: 9, word: '쾅', sfx: 'boom', big: true,
        invul: [0, 18], aura: [3, 22], startSfx: 'fire', anim: [[0, 'CROUCH'], [3, 'RING'], [22, 'RING'], [40, 'IDLE']] }),
      ds: M({ total: 42, hit: [8, 20], box: [20, -280, 170, 240], dmg: 90, hs: 22, bs: 14, kb: 14, knock: true, launch: -9, stop: 8, word: '슈욱', sfx: 'whoosh', big: true,
        wpn: 'sword', vx: [[6, 20, 24]], ghost: true, startSfx: 'dash', anim: [[0, 'CROUCH'], [6, 'LUNGE'], [22, 'LUNGE'], [42, 'IDLE']] }),
      sp: M({ total: 48 + 76 + 16, super: true, cine: 48, invul: [0, 64], spawn: { f: 1, fn: 'sigil' }, title: '붉은 눈 문장', anim: [[0, 'CAST'], [140, 'CAST']] })
    }
  },
  grey: {
    name: '스토너', color: '#5a5a5a', walk: 6.3, back: 5.2, jump: -29, win: 'WIN_G', winWpn: null,
    moves: {
      l: M({ total: 17, hit: [5, 8], box: [45, -250, 125, 80], dmg: 45, hs: 15, bs: 10, kb: 8, stop: 5, word: '퍽', sfx: 'punch',
        anim: [[0, 'KICK_W'], [4, 'KICK_H'], [9, 'KICK_H'], [17, 'IDLE']], cancel: 6, chain: ['l', 'h', 'cl', 'ch', 's', 'us', 'ds', 'sp'] }),
      h: M({ total: 32, hit: [11, 16], box: [10, -350, 250, 320], dmg: 90, hs: 22, bs: 14, kb: 13, stop: 9, word: '챙', sfx: 'clang', big: true, wpn: 'crystal', trail: true,
        anim: [[0, 'SLASH_W'], [9, 'SLASH_M'], [12, 'SLASH_H'], [19, 'SLASH_H'], [32, 'IDLE']], vx: [[9, 13, 5]], cancel: 15, chain: ['s', 'us', 'ds', 'sp'], startSfx: 'whoosh' }),
      cl: M({ total: 14, hit: [4, 7], box: [40, -200, 115, 60], dmg: 35, hs: 14, bs: 9, kb: 6, stop: 5, word: '퍽', sfx: 'punch', crouch: true,
        anim: [[0, 'CROUCH'], [3, 'CL'], [7, 'CL'], [14, 'CROUCH']], cancel: 5, chain: ['l', 'cl', 'h', 'ch', 's', 'ds', 'sp'] }),
      ch: M({ total: 30, hit: [8, 13], box: [30, -60, 175, 60], dmg: 80, hs: 20, bs: 14, kb: 8, stop: 8, word: '퍽', sfx: 'punch', low: true, knock: true, crouch: true,
        anim: [[0, 'CROUCH'], [7, 'SWEEP'], [14, 'SWEEP'], [30, 'CROUCH']], cancel: 12, chain: ['s', 'sp'], startSfx: 'whoosh' }),
      jl: M({ air: true, total: 22, hit: [4, 16], box: [20, -150, 130, 100], dmg: 55, hs: 16, bs: 10, kb: 6, stop: 6, word: '퍽', sfx: 'punch',
        anim: [[0, 'JUMP'], [3, 'AIRK'], [22, 'AIRK']] }),
      jh: M({ air: true, total: 26, hit: [6, 14], box: [0, -210, 220, 210], dmg: 80, hs: 18, bs: 12, kb: 9, stop: 7, word: '챙', sfx: 'clang', wpn: 'crystal', trail: true,
        anim: [[0, 'SLASH_W'], [5, 'SLASH_M'], [8, 'SLASH_H'], [26, 'SLASH_H']] }),
      s: M({ total: 34, spawn: { f: 10, fn: 'shards' }, anim: [[0, 'THROW_W'], [9, 'THROW_H'], [26, 'THROW_H'], [34, 'IDLE']] }),
      ds: M({ total: 40, spawn: { f: 12, fn: 'spikes' }, anim: [[0, 'CROUCH'], [10, 'PALM'], [30, 'PALM'], [40, 'IDLE']] }),
      us: M({ total: 30, spawn: { f: 8, fn: 'shield' }, anim: [[0, 'IDLE'], [7, 'PUSH'], [22, 'PUSH'], [30, 'IDLE']] }),
      sp: M({ total: 48 + 40, super: true, cine: 48, invul: [0, 64], spawn: { f: 1, fn: 'cloud' }, title: '수정 폭우', anim: [[0, 'SKY'], [88, 'SKY']] })
    }
  },
  ice: {
    name: '아이스', color: '#22b8d0', walk: 6.8, back: 5.4, jump: -30, win: 'WIN_I', winWpn: 'spear',
    moves: {
      l: M({ total: 16, hit: [5, 8], box: [40, -290, 240, 60], dmg: 38, hs: 15, bs: 10, kb: 7, stop: 5, word: '푹!', sfx: 'punch', wpn: 'spear',
        anim: [[0, 'SPEAR_W'], [4, 'SPEAR_JAB'], [9, 'SPEAR_JAB'], [16, 'IDLE']], cancel: 6, chain: ['l', 'h', 'cl', 'ch', 's', 'us', 'ds', 'sp'] }),
      h: M({ total: 32, hit: [11, 16], box: [40, -300, 320, 80], dmg: 88, hs: 22, bs: 14, kb: 14, stop: 9, word: '푹!', sfx: 'clang', big: true, wpn: 'spear', ghost: true,
        anim: [[0, 'SPEAR_W'], [9, 'SPEAR_W'], [12, 'SPEAR_LUNGE'], [20, 'SPEAR_LUNGE'], [32, 'IDLE']], vx: [[9, 14, 9]], cancel: 15, chain: ['s', 'us', 'ds', 'sp'], startSfx: 'whoosh' }),
      cl: null, ch: null, jl: null,
      jh: M({ air: true, total: 26, hit: [6, 14], box: [20, -200, 240, 120], dmg: 78, hs: 18, bs: 12, kb: 9, stop: 7, word: '푹!', sfx: 'clang', wpn: 'spear',
        anim: [[0, 'SPEAR_W'], [5, 'SPEAR_JAB'], [26, 'SPEAR_JAB']] }),
      s: M({ total: 34, spawn: { f: 12, fn: 'javelin' }, wpn: 'spear', wpnUntil: 12, anim: [[0, 'JAV_W'], [11, 'JAV_W'], [13, 'THROW_H'], [26, 'THROW_H'], [34, 'IDLE']] }),
      us: M({ total: 34, spawn: { f: 8, fn: 'cage' }, anim: [[0, 'IDLE'], [7, 'PUSH'], [26, 'PUSH'], [34, 'IDLE']] }),
      ds: M({ total: 36, spawn: { f: 10, fn: 'vortex' }, anim: [[0, 'THROW_W'], [9, 'THROW_H'], [28, 'THROW_H'], [36, 'IDLE']] }),
      sp: M({ total: 48 + 50, super: true, cine: 48, invul: [0, 64], spawn: { f: 1, fn: 'glacier' }, title: '빙하 낙하', wpn: 'spear', anim: [[0, 'SKY'], [98, 'SKY']] })
    }
  }
};
DEFS.nature = {
  name: '네이쳐', color: '#4ec41a', walk: 6.8, back: 5.4, jump: -30, win: 'ARMS_OUT', winWpn: null,
  moves: {
    l: M({ total: 15, hit: [4, 7], box: [35, -295, 120, 75], dmg: 40, hs: 15, bs: 10, kb: 7, stop: 5, word: '퍽', sfx: 'punch',
      anim: [[0, 'PUNCH_W'], [3, 'PUNCH_H'], [7, 'PUNCH_H'], [15, 'IDLE']], anim2: [[0, 'PUNCH_W'], [3, 'PUNCH_H2'], [7, 'PUNCH_H2'], [15, 'IDLE']],
      cancel: 5, chain: ['l', 'h', 'cl', 'ch', 's', 'us', 'ds', 'sp'] }),
    h: M({ total: 30, hit: [10, 20], box: [40, -300, 390, 90], dmg: 82, hs: 22, bs: 14, kb: 12, stop: 9, word: '휙!', sfx: 'whoosh', big: true, vine: true,
      anim: [[0, 'VINE_W'], [8, 'VINE_W'], [11, 'VINE_H'], [22, 'VINE_H'], [30, 'IDLE']], cancel: 18, chain: ['s', 'us', 'ds', 'sp'] }),
    cl: null, ch: null, jl: null,
    jh: M({ air: true, total: 26, hit: [6, 14], box: [10, -200, 260, 120], dmg: 76, hs: 18, bs: 12, kb: 9, stop: 7, word: '휙!', sfx: 'whoosh', vine: true,
      anim: [[0, 'VINE_W'], [5, 'VINE_H'], [26, 'VINE_H']] }),
    s: M({ total: 30, charge: 6, spawn: { f: 10, fn: 'net' }, anim: [[0, 'THROW_W'], [6, 'THROW_W'], [10, 'THROW_H'], [22, 'THROW_H'], [30, 'IDLE']] }),
    us: M({ total: 32, spawn: { f: 8, fn: 'vspike' }, anim: [[0, 'IDLE'], [7, 'SKY'], [24, 'SKY'], [32, 'IDLE']] }),
    ds: M({ total: 36, spawn: { f: 10, fn: 'tree' }, anim: [[0, 'CROUCH'], [9, 'PALM'], [28, 'PALM'], [36, 'IDLE']] }),
    sp: M({ total: 48 + 40, super: true, cine: 48, invul: [0, 70], spawn: { f: 1, fn: 'wrath' }, title: '숲의 분노', anim: [[0, 'ARMS_OUT'], [88, 'ARMS_OUT']] })
  }
};
DEFS.nature.moves.cl = DEFS.grey.moves.cl; DEFS.nature.moves.ch = DEFS.grey.moves.ch; DEFS.nature.moves.jl = DEFS.grey.moves.jl;
DEFS.volt = {
  name: '볼트', color: '#e0b000', walk: 7.6, back: 6, jump: -30, win: 'SKY', winWpn: 'bolt',
  moves: {
    l: M({ total: 14, hit: [4, 7], box: [35, -295, 125, 75], dmg: 38, hs: 15, bs: 10, kb: 7, stop: 5, word: '찌릿!', sfx: 'zap',
      anim: [[0, 'PUNCH_W'], [3, 'PUNCH_H'], [7, 'PUNCH_H'], [14, 'IDLE']], anim2: [[0, 'PUNCH_W'], [3, 'PUNCH_H2'], [7, 'PUNCH_H2'], [14, 'IDLE']],
      cancel: 5, chain: ['l', 'h', 'cl', 'ch', 's', 'us', 'ds', 'sp'] }),
    h: M({ total: 30, hit: [9, 16], box: [40, -320, 290, 120], dmg: 84, hs: 22, bs: 14, kb: 12, stop: 9, word: '지지직!', sfx: 'zap', big: true, arc: true,
      anim: [[0, 'THROW_W'], [8, 'THROW_W'], [10, 'PUSH'], [18, 'PUSH'], [30, 'IDLE']], cancel: 16, chain: ['s', 'us', 'ds', 'sp'], startSfx: 'zap' }),
    cl: null, ch: null, jl: null,
    jh: M({ air: true, total: 26, hit: [6, 14], box: [10, -200, 240, 140], dmg: 76, hs: 18, bs: 12, kb: 9, stop: 7, word: '지지직!', sfx: 'zap', arc: true,
      anim: [[0, 'THROW_W'], [5, 'PUSH'], [26, 'PUSH']] }),
    s: M({ total: 30, spawn: { f: 10, fn: 'ballbolt' }, anim: [[0, 'THROW_W'], [9, 'THROW_H'], [22, 'THROW_H'], [30, 'IDLE']] }),
    us: M({ total: 32, spawn: { f: 8, fn: 'thunder' }, anim: [[0, 'IDLE'], [7, 'SKY'], [24, 'SKY'], [32, 'IDLE']] }),
    ds: M({ total: 34, hit: [6, 16], box: [-30, -310, 150, 310], dmg: 72, hs: 20, bs: 12, kb: 10, knock: true, launch: -8, stop: 7, word: '번쩍!', sfx: 'zap', big: true,
      vx: [[6, 15, 42]], invul: [3, 17], phase: true, ghost: true, startSfx: 'dash', anim: [[0, 'CROUCH'], [5, 'DASH'], [16, 'DASH'], [34, 'IDLE']] }),
    sp: M({ total: 48 + 50, super: true, cine: 48, invul: [0, 64], spawn: { f: 1, fn: 'storm' }, title: '천둥 폭풍', wpn: 'bolt', anim: [[0, 'SKY'], [98, 'SKY']] })
  }
};
DEFS.volt.moves.cl = DEFS.grey.moves.cl; DEFS.volt.moves.ch = DEFS.grey.moves.ch; DEFS.volt.moves.jl = DEFS.grey.moves.jl;
DEFS.mecha = {
  name: '메카', color: '#8a4ae0', walk: 6.6, back: 5.3, jump: -30, win: 'SKY', winWpn: null,
  moves: {
    l: M({ total: 15, hit: [4, 7], box: [35, -295, 125, 75], dmg: 40, hs: 15, bs: 10, kb: 7, stop: 5, word: '깡!', sfx: 'punch',
      anim: [[0, 'PUNCH_W'], [3, 'PUNCH_H'], [7, 'PUNCH_H'], [15, 'IDLE']], anim2: [[0, 'PUNCH_W'], [3, 'PUNCH_H2'], [7, 'PUNCH_H2'], [15, 'IDLE']],
      cancel: 5, chain: ['l', 'h', 'cl', 'ch', 's', 'us', 'ds', 'sp'] }),
    h: M({ total: 32, hit: [10, 16], box: [40, -320, 330, 90], dmg: 90, hs: 22, bs: 14, kb: 15, stop: 9, word: '철컥!', sfx: 'clang', big: true, piston: true,
      anim: [[0, 'PUNCH_W'], [8, 'PUNCH_W'], [10, 'PUNCH_H'], [20, 'PUNCH_H'], [32, 'IDLE']], cancel: 16, chain: ['s', 'us', 'ds', 'sp'], startSfx: 'whoosh' }),
    cl: null, ch: null, jl: null,
    jh: M({ air: true, total: 26, hit: [6, 14], box: [20, -230, 270, 150], dmg: 78, hs: 18, bs: 12, kb: 9, stop: 7, word: '철컥!', sfx: 'clang', piston: true,
      anim: [[0, 'PUNCH_W'], [5, 'PUNCH_H'], [26, 'PUNCH_H']] }),
    s: M({ total: 30, spawn: { f: 10, fn: 'drone' }, anim: [[0, 'THROW_W'], [9, 'THROW_H'], [22, 'THROW_H'], [30, 'IDLE']] }),
    us: M({ total: 36, hit: [5, 18], box: [0, -310, 175, 270], dmg: 78, hs: 22, bs: 14, kb: 8, launch: -18, stop: 8, word: '쾅', sfx: 'boom_s', big: true,
      rise: [4, -21], jet: [3, 22], vx: [[4, 16, 9]], invul: [0, 8], startSfx: 'dash', anim: [[0, 'CROUCH'], [4, 'AIRK'], [24, 'AIRK'], [36, 'JUMP']] }),
    ds: M({ total: 28, spawn: { f: 10, fn: 'mine' }, anim: [[0, 'CROUCH'], [8, 'PALM'], [20, 'PALM'], [28, 'IDLE']] }),
    sp: M({ total: 48 + 104, super: true, cine: 48, invul: [0, 64], spawn: { f: 1, fn: 'orbital' }, title: '궤도 포격', anim: [[0, 'SKY'], [152, 'SKY']] })
  }
};
DEFS.mecha.moves.cl = DEFS.grey.moves.cl; DEFS.mecha.moves.ch = DEFS.grey.moves.ch; DEFS.mecha.moves.jl = DEFS.grey.moves.jl;
DEFS.ice.moves.cl = DEFS.grey.moves.cl; DEFS.ice.moves.ch = DEFS.grey.moves.ch; DEFS.ice.moves.jl = DEFS.grey.moves.jl;
// 래플리커: 분신으로 싸우는 캐릭터 (분신 동작은 game/replica.js)
DEFS.replica = {
  name: '래플리커', color: '#4ab8e8', walk: 6.7, back: 5.4, jump: -30, win: 'ARMS_OUT', winWpn: null,
  moves: {
    l: M({ total: 15, hit: [4, 7], box: [35, -295, 125, 75], dmg: 40, hs: 15, bs: 10, kb: 7, stop: 5, word: '퍽', sfx: 'punch',
      anim: [[0, 'PUNCH_W'], [3, 'PUNCH_H'], [7, 'PUNCH_H'], [15, 'IDLE']], anim2: [[0, 'PUNCH_W'], [3, 'PUNCH_H2'], [7, 'PUNCH_H2'], [15, 'IDLE']],
      cancel: 5, chain: ['l', 'h', 'cl', 'ch', 's', 'us', 'ds', 'sp'] }),
    h: M({ total: 28, spawn: { f: 6, fn: 'rcDash' }, startSfx: 'whoosh', anim: [[0, 'PUSH'], [5, 'PALM'], [20, 'PALM'], [28, 'IDLE']] }),
    cl: null, ch: null, jl: null,
    jh: M({ air: true, total: 24, hit: [5, 15], box: [20, -170, 160, 110], dmg: 70, hs: 17, bs: 11, kb: 9, stop: 7, word: '퍽!', sfx: 'punch',
      anim: [[0, 'JUMP'], [4, 'AIRK'], [24, 'AIRK']] }),
    s: M({ total: 26, spawn: { f: 5, fn: 'rcThrow' }, anim: [[0, 'PUSH'], [5, 'PALM'], [18, 'PALM'], [26, 'IDLE']] }),
    ds: M({ total: 12, spawn: { f: 4, fn: 'rcPunch' }, anim: [[0, 'PUSH'], [4, 'PALM'], [12, 'IDLE']] }),
    us: M({ total: 14, spawn: { f: 1, fn: 'rcUp' }, rise: [8, -36], anim: [[0, 'CROUCH'], [8, 'JUMP'], [14, 'JUMP']] }),
    sp: M({ total: 48 + 150, super: true, cine: 48, invul: [0, 198], spawn: { f: 1, fn: 'rcSuper' }, title: '분신 연무', anim: [[0, 'ARMS_OUT'], [198, 'ARMS_OUT']] })
  }
};
DEFS.replica.moves.cl = DEFS.grey.moves.cl; DEFS.replica.moves.ch = DEFS.grey.moves.ch; DEFS.replica.moves.jl = DEFS.grey.moves.jl;
// 필살기로 남는 분신 (AI): 일반 공격만
DEFS.rclone = {
  name: '분신', color: '#8ad8f6', walk: 6, back: 5, jump: -29, win: 'IDLE', winWpn: null, range: 150,
  moves: {
    l: DEFS.replica.moves.l, cl: DEFS.grey.moves.cl, ch: DEFS.grey.moves.ch, jl: DEFS.grey.moves.jl, jh: DEFS.replica.moves.jh,
    h: M({ total: 30, hit: [10, 15], box: [30, -300, 170, 90], dmg: 70, hs: 20, bs: 13, kb: 12, stop: 8, word: '퍽!', sfx: 'punch', big: true,
      anim: [[0, 'PUNCH_W'], [8, 'PUNCH_W'], [10, 'PUNCH_H'], [18, 'PUNCH_H'], [30, 'IDLE']], vx: [[8, 14, 7]], cancel: 14, chain: [] })
  }
};
DEFS.rclone.moves.l = Object.assign({}, DEFS.replica.moves.l, { chain: ['l', 'h', 'cl', 'ch'] });
// 하야테: 흰 도복의 무도가 (기술 움직임은 game/hayate.js)
var DP_ANIM = function (n) { return [[0, 'UPPER_W'], [3, 'UPPER'], [n - 12, 'UPPER'], [n - 4, 'JUMP'], [n, 'JUMP']]; };
DEFS.hayate = {
  name: '하야테', color: '#2a2a2e', stance: 'STANCE', walk: 6.8, back: 5.4, jump: -30, win: 'UPPER', winWpn: null,
  moves: {
    l: M({ total: 14, hit: [4, 7], box: [35, -295, 125, 75], dmg: 40, hs: 15, bs: 10, kb: 7, stop: 5, word: '퍽', sfx: 'punch',
      anim: [[0, 'PUNCH_W'], [3, 'PUNCH_H'], [7, 'PUNCH_H'], [14, 'IDLE']], anim2: [[0, 'PUNCH_W'], [3, 'PUNCH_H2'], [7, 'PUNCH_H2'], [14, 'IDLE']],
      cancel: 5, chain: ['l', 'h', 'cl', 'ch', 's', 'us', 'ds', 'sp', 'dpl', 'dph', 'tatsu'] }),
    h: M({ total: 30, hit: [10, 15], box: [30, -280, 200, 110], dmg: 90, hs: 22, bs: 14, kb: 13, stop: 9, word: '퍽!', sfx: 'punch', big: true,
      anim: [[0, 'KICK_W'], [8, 'KICK_W'], [10, 'KICK_H'], [18, 'KICK_H'], [30, 'IDLE']], vx: [[8, 12, 4]], cancel: 14, chain: ['s', 'us', 'ds', 'sp', 'dpl', 'dph', 'tatsu'], startSfx: 'whoosh' }),
    cl: null, ch: null, jl: null,
    jh: M({ air: true, total: 24, hit: [5, 15], box: [20, -170, 170, 110], dmg: 72, hs: 17, bs: 11, kb: 9, stop: 7, word: '퍽!', sfx: 'punch',
      anim: [[0, 'JUMP'], [4, 'AIRK'], [24, 'AIRK']] }),
    // 특수: 장풍
    s: M({ total: 42, spawn: { f: 14, fn: 'hadoken' }, voice: 'v_hado', kiCharge: 14, anim: [[0, 'HADO_W'], [12, 'HADO_W'], [14, 'HADO'], [32, 'HADO'], [42, 'IDLE']] }),
    // 승룡권 (약): 무적으로 솟구치는 어퍼컷
    dpl: M({ total: 40, hit: [2, 12], box: [10, -330, 130, 330], dmg: 75, hs: 22, bs: 14, kb: 6, launch: -20, stop: 9, word: '쇼류!', sfx: 'punch', big: true,
      invul: [0, 7], rise: [3, -25], vx: [[2, 14, 4]], voice: 'v_shoryu', fist: [3, 22], freeCancel: [12, ['hslam']], anim: DP_ANIM(40) }),
    // 승룡권 (강): 더 높이, 2단 타격
    dph: M({ total: 52, hit: [2, 6], box: [10, -330, 130, 330], dmg: 40, hs: 16, bs: 12, kb: 2, launch: -14, stop: 5, word: '퍽!', sfx: 'punch',
      invul: [0, 10], rise: [3, -33], vx: [[2, 18, 5]], voice: 'v_shoryu', fist: [3, 30], freeCancel: [14, ['hslam']], anim: DP_ANIM(52),
      multi: [[2, 6], [7, 16]], parts: [null, { dmg: 75, hs: 24, bs: 14, kb: 7, launch: -22, stop: 10, word: '쇼류!', big: true, box: [0, -380, 140, 380] }] }),
    // 용권선풍각: 회오리를 일으키며 돌면서 앞으로 날아가는 발차기 (6타 · 예전의 2배 길이)
    tatsu: M({ total: 92, hit: [6, 12], box: [-160, -310, 320, 140], dmg: 22, hs: 14, bs: 10, kb: 3, stop: 3, word: '퍽', sfx: 'punch',
      rise: [4, -11], hover: [10, 80], vx: [[4, 80, 9]], spinKick: true, spinEnd: 80, voice: 'v_tatsu', startSfx: 'whoosh', spawn: { f: 4, fn: 'tornado' },
      multi: [[6, 12], [18, 24], [30, 36], [42, 48], [54, 60], [66, 76]], parts: [null, null, null, null, null, { dmg: 45, hs: 22, bs: 12, kb: 12, knock: true, launch: -12, stop: 9, word: '퍽!', big: true }],
      anim: [[0, 'CROUCH'], [4, 'TATSU'], [80, 'TATSU'], [92, 'JUMP']] }),
    // 승룡권 뒤 ↓+약/강: 내려찍기
    hslam: M({ air: true, total: 40, rise: [1, 30], hit: [1, 40], box: [-40, -240, 210, 260], dmg: 70, hs: 20, bs: 12, kb: 8, knock: true, stop: 8, word: '쾅', sfx: 'boom_s', big: true,
      spawn: { f: 1, fn: 'hslamLand' }, startSfx: 'whoosh', anim: [[0, 'DIVE'], [40, 'DIVE']] }),
    sp: M({ total: 48 + 600, super: true, cine: 48, invul: [0, 648], spawn: { f: 1, fn: 'oryu' }, title: '오류겐', anim: [[0, 'HADO_W'], [648, 'HADO_W']] })
  }
};
DEFS.hayate.moves.us = DEFS.hayate.moves.dph;
DEFS.hayate.moves.ds = DEFS.hayate.moves.tatsu;
DEFS.hayate.moves.cl = Object.assign({}, DEFS.grey.moves.cl, { chain: ['l', 'cl', 'h', 'ch', 's', 'ds', 'sp', 'dpl', 'dph', 'tatsu'] });
DEFS.hayate.moves.ch = Object.assign({}, DEFS.grey.moves.ch, { chain: ['s', 'sp', 'dpl', 'dph', 'tatsu'] });
DEFS.hayate.moves.jl = DEFS.grey.moves.jl;
// 여러 번 때리는 기술: 구간마다 판정 값을 바꾼 복사본
['dph', 'tatsu'].forEach(function (k) {
  var mv = DEFS.hayate.moves[k];
  mv.parts = mv.parts.map(function (o) { return Object.assign({}, mv, o || {}, { partsBase: mv }); });
});
// 플레어: 손목에서 어깨까지 솟은 일본도 칼날 (기술 움직임은 game/flare.js)
DEFS.flare = {
  name: '플레어', color: '#1a3a9a', walk: 7.2, back: 5.8, jump: -30, win: 'ARMS_OUT', winWpn: null,
  moves: {
    l: M({ total: 14, hit: [4, 7], box: [30, -300, 150, 90], dmg: 40, hs: 15, bs: 10, kb: 7, stop: 5, word: '슥', sfx: 'clang',
      anim: [[0, 'PUNCH_W'], [3, 'PUNCH_H'], [7, 'PUNCH_H'], [14, 'IDLE']], anim2: [[0, 'PUNCH_W'], [3, 'PUNCH_H2'], [7, 'PUNCH_H2'], [14, 'IDLE']],
      cancel: 5, chain: ['l', 'h', 'cl', 'ch', 's', 'us', 'ds', 'sp'] }),
    // 강: 짧은 검기
    h: M({ total: 28, spawn: { f: 9, fn: 'fwave' }, startSfx: 'whoosh', anim: [[0, 'SLASH_W'], [7, 'SLASH_M'], [9, 'SLASH_H'], [20, 'SLASH_H'], [28, 'IDLE']], cancel: 14, chain: ['s', 'us', 'ds', 'sp'] }),
    cl: null, ch: null, jl: null,
    jh: M({ air: true, total: 24, hit: [5, 15], box: [0, -220, 220, 200], dmg: 72, hs: 17, bs: 11, kb: 9, stop: 7, word: '슥!', sfx: 'clang',
      anim: [[0, 'SLASH_W'], [5, 'SLASH_M'], [8, 'SLASH_H'], [24, 'SLASH_H']] }),
    // 특수: 돌진 참격
    s: M({ total: 26, spawn: { f: 3, fn: 'flDash' }, invul: [2, 8], anim: [[0, 'CROUCH'], [3, 'LUNGE'], [18, 'LUNGE'], [26, 'IDLE']] }),
    // ↓+특수: 원형 참격
    ds: M({ total: 36, spawn: { f: 6, fn: 'flRing' }, anim: [[0, 'CROUCH'], [5, 'ARMS_OUT'], [28, 'ARMS_OUT'], [36, 'IDLE']] }),
    // ↑+특수: 순간 도약 (2단 점프)
    us: M({ air: true, total: 10, spawn: { f: 1, fn: 'flBlink' }, freeCancel: [2, ['dive']], anim: [[0, 'JUMP'], [10, 'JUMP']] }),
    // 도약 뒤 특수: 순간 하강 참격
    dive: M({ air: true, total: 20, spawn: { f: 1, fn: 'flDive' }, anim: [[0, 'CROUCH'], [3, 'ARMS_OUT'], [16, 'ARMS_OUT'], [20, 'IDLE']] }),
    sp: M({ total: 48 + 400, super: true, cine: 48, invul: [0, 448], spawn: { f: 1, fn: 'flSuper' }, title: '천공 44연참', anim: [[0, 'LUNGE'], [448, 'LUNGE']] })
  }
};
DEFS.flare.moves.cl = DEFS.grey.moves.cl; DEFS.flare.moves.ch = DEFS.grey.moves.ch; DEFS.flare.moves.jl = DEFS.grey.moves.jl;
// 겜블러: 권총과 동전 · 약하지만 각성하면 최강 (기술 움직임은 game/gambler.js)
DEFS.gambler = {
  name: '겜블러', color: '#7a4a22', walk: 7, back: 5.6, jump: -30, win: 'FLIP', winWpn: null, gambler: true,
  moves: {
    l: M({ total: 14, hit: [4, 7], box: [35, -295, 125, 75], dmg: 40, hs: 15, bs: 10, kb: 7, stop: 5, word: '퍽', sfx: 'punch',
      anim: [[0, 'PUNCH_W'], [3, 'PUNCH_H'], [7, 'PUNCH_H'], [14, 'IDLE']], anim2: [[0, 'PUNCH_W'], [3, 'PUNCH_H2'], [7, 'PUNCH_H2'], [14, 'IDLE']],
      cancel: 5, chain: ['l', 'h', 'cl', 'ch', 's', 'us', 'ds', 'sp'] }),
    // 강: 권총 사격
    h: M({ total: 26, spawn: { f: 8, fn: 'gShot' }, anim: [[0, 'GUN_W'], [6, 'GUN'], [18, 'GUN'], [26, 'IDLE']], cancel: 14, chain: ['s', 'us', 'ds', 'sp'] }),
    cl: null, ch: null, jl: null,
    jh: M({ air: true, total: 22, spawn: { f: 6, fn: 'gShot' }, anim: [[0, 'JUMP'], [4, 'GUN'], [22, 'GUN']] }),
    // 특수: 동전 튕기기 (앞면이면 큰 데미지, 뒷면이면 약하게)
    s: M({ total: 30, spawn: { f: 10, fn: 'gCoin' }, anim: [[0, 'IDLE'], [6, 'FLIP'], [24, 'FLIP'], [30, 'IDLE']] }),
    // ↑+특수: 리코셰 (띄운 동전을 쏘아 튕긴 총알이 상대에게)
    us: M({ total: 44, spawn: { f: 6, fn: 'gRico' }, anim: [[0, 'IDLE'], [4, 'FLIP'], [16, 'GUN_UP'], [38, 'GUN_UP'], [44, 'IDLE']] }),
    // ↓+특수: 동전 덫 3개
    ds: M({ total: 30, spawn: { f: 8, fn: 'gMines' }, anim: [[0, 'CROUCH'], [6, 'THROW_H'], [24, 'THROW_H'], [30, 'IDLE']] }),
    // 필살: 코인 저격 (끊을 수 없음)
    sp: M({ total: 48 + 110, super: true, cine: 48, invul: [0, 158], spawn: { f: 1, fn: 'gUlt' }, title: '코인 저격', anim: [[0, 'FLIP'], [158, 'FLIP']] })
  }
};
DEFS.gambler.moves.cl = DEFS.grey.moves.cl; DEFS.gambler.moves.ch = DEFS.grey.moves.ch; DEFS.gambler.moves.jl = DEFS.grey.moves.jl;
// 봄버: 폭죽·폭탄·핵폭탄 (기술 움직임은 game/bomber.js)
DEFS.bomber = {
  name: '봄버', color: '#1a1a1e', walk: 6.8, back: 5.4, jump: -30, win: 'ARMS_OUT', winWpn: null,
  moves: {
    l: M({ total: 15, hit: [4, 7], box: [35, -295, 120, 75], dmg: 42, hs: 15, bs: 10, kb: 7, stop: 5, word: '퍽', sfx: 'punch',
      anim: [[0, 'PUNCH_W'], [3, 'PUNCH_H'], [7, 'PUNCH_H'], [15, 'IDLE']], anim2: [[0, 'PUNCH_W'], [3, 'PUNCH_H2'], [7, 'PUNCH_H2'], [15, 'IDLE']],
      cancel: 5, chain: ['l', 'h', 'cl', 'ch', 's', 'us', 'ds', 'sp'] }),
    // 강: 폭죽 로켓 (처음엔 느리다가 점점 빨라짐)
    h: M({ total: 28, spawn: { f: 9, fn: 'bRocket' }, anim: [[0, 'THROW_W'], [8, 'THROW_H'], [20, 'THROW_H'], [28, 'IDLE']], cancel: 14, chain: ['s', 'us', 'ds', 'sp'], startSfx: 'whoosh' }),
    cl: null, ch: null, jl: null,
    jh: M({ air: true, total: 24, spawn: { f: 6, fn: 'bRocket' }, anim: [[0, 'JUMP'], [4, 'THROW_H'], [24, 'THROW_H']] }),
    // 특수: 굴러가는 폭탄
    s: M({ total: 30, spawn: { f: 10, fn: 'bBomb' }, anim: [[0, 'THROW_W'], [9, 'THROW_H'], [24, 'THROW_H'], [30, 'IDLE']] }),
    // ↑+특수: 점프하며 원래 자리에 폭탄 3개
    us: M({ total: 34, rise: [3, -25], invul: [0, 10], spawn: { f: 8, fn: 'bScatter' }, anim: [[0, 'CROUCH'], [3, 'SKY'], [28, 'ARMS_OUT'], [34, 'JUMP']] }),
    // ↓+특수: 땅에 손 → 연쇄 폭발
    ds: M({ total: 40, spawn: { f: 12, fn: 'bChain' }, anim: [[0, 'CROUCH'], [10, 'PALM'], [30, 'PALM'], [40, 'IDLE']] }),
    // 필살: 핵폭탄 (5초 뒤 낙하)
    sp: M({ total: 48 + 40, super: true, cine: 48, invul: [0, 80], spawn: { f: 1, fn: 'bNuke' }, title: '핵폭탄', anim: [[0, 'SKY'], [60, 'SKY'], [88, 'ARMS_OUT']] })
  }
};
DEFS.bomber.moves.cl = DEFS.grey.moves.cl; DEFS.bomber.moves.ch = DEFS.grey.moves.ch; DEFS.bomber.moves.jl = DEFS.grey.moves.jl;
// 워터: 물대포·거품·물기둥·파도·쓰나미 (기술 움직임은 game/water.js)
DEFS.water = {
  name: '워터', color: '#1e78e6', walk: 7, back: 5.6, jump: -30, win: 'ARMS_OUT', winWpn: null,
  moves: {
    l: M({ total: 15, hit: [4, 7], box: [35, -295, 120, 75], dmg: 42, hs: 15, bs: 10, kb: 7, stop: 5, word: '촥', sfx: 'punch',
      anim: [[0, 'PUNCH_W'], [3, 'PUNCH_H'], [7, 'PUNCH_H'], [15, 'IDLE']], anim2: [[0, 'PUNCH_W'], [3, 'PUNCH_H2'], [7, 'PUNCH_H2'], [15, 'IDLE']],
      cancel: 5, chain: ['l', 'h', 'cl', 'ch', 's', 'us', 'ds', 'sp'] }),
    // 강: 물대포 (멀리 밀어냄)
    h: M({ total: 32, spawn: { f: 8, fn: 'wJet' }, anim: [[0, 'HADO_W'], [6, 'HADO'], [28, 'HADO'], [32, 'IDLE']], cancel: 22, chain: ['s', 'us', 'ds', 'sp'], startSfx: 'whoosh' }),
    cl: null, ch: null, jl: null,
    jh: M({ air: true, total: 22, spawn: { f: 6, fn: 'wDrop' }, anim: [[0, 'JUMP'], [4, 'THROW_H'], [22, 'THROW_H']] }),
    // 특수: 거품 감옥
    s: M({ total: 30, spawn: { f: 10, fn: 'wBubble' }, anim: [[0, 'HADO_W'], [8, 'HADO'], [24, 'HADO'], [30, 'IDLE']] }),
    // ↑+특수: 물기둥 (상대 발밑)
    us: M({ total: 36, spawn: { f: 10, fn: 'wGeyser' }, anim: [[0, 'CROUCH'], [8, 'SKY'], [30, 'SKY'], [36, 'IDLE']] }),
    // ↓+특수: 파도
    ds: M({ total: 34, spawn: { f: 10, fn: 'wWave' }, anim: [[0, 'CROUCH'], [8, 'SWEEP'], [26, 'SWEEP'], [34, 'IDLE']] }),
    // 필살: 쓰나미 (무조건 잡힘 → 방향 문제로 탈출)
    sp: M({ total: 48 + 50, super: true, cine: 48, invul: [0, 98], spawn: { f: 1, fn: 'wTsunami' }, title: '쓰나미', anim: [[0, 'SKY'], [60, 'ARMS_OUT'], [98, 'ARMS_OUT']] })
  }
};
DEFS.water.moves.cl = DEFS.grey.moves.cl; DEFS.water.moves.ch = DEFS.grey.moves.ch; DEFS.water.moves.jl = DEFS.grey.moves.jl;
// 어쌔신: 칼·권총·소총·미니건 (기술 움직임은 game/assassin.js)
DEFS.assassin = {
  name: '어쌔신', color: '#141418', walk: 7.6, back: 6, jump: -31, win: 'GUN', winWpn: 'pistol',
  moves: {
    l: M({ total: 14, hit: [4, 7], box: [35, -295, 130, 75], dmg: 40, hs: 15, bs: 10, kb: 6, stop: 5, word: '슥', sfx: 'punch', wpn: 'knife', trail: true,
      anim: [[0, 'PUNCH_W'], [3, 'PUNCH_H'], [7, 'PUNCH_H'], [14, 'IDLE']], anim2: [[0, 'PUNCH_W'], [3, 'PUNCH_H2'], [7, 'PUNCH_H2'], [14, 'IDLE']],
      cancel: 5, chain: ['l', 'h', 'cl', 'ch', 's', 'us', 'ds', 'sp'] }),
    // 강: 찌르기 → 베기 (2연타)
    h: M({ total: 36, hit: [6, 10], box: [30, -290, 190, 70], dmg: 38, hs: 18, bs: 10, kb: 3, stop: 5, word: '푹', sfx: 'punch', wpn: 'knife', trail: true,
      multi: [[6, 10], [18, 23]], parts: [null, { dmg: 52, hs: 20, bs: 12, kb: 11, stop: 7, word: '서걱!', sfx: 'clang', big: true, box: [10, -330, 210, 260] }],
      anim: [[0, 'PUNCH_W'], [5, 'SPEAR_JAB'], [12, 'SLASH_W'], [17, 'SLASH_M'], [20, 'SLASH_H'], [30, 'SLASH_H'], [36, 'IDLE']], cancel: 24, chain: ['s', 'us', 'ds', 'sp'], startSfx: 'whoosh' }),
    cl: null, ch: null, jl: null,
    jh: M({ air: true, total: 24, hit: [6, 12], box: [10, -260, 170, 230], dmg: 55, hs: 16, bs: 10, kb: 7, stop: 6, word: '삭', sfx: 'clang', wpn: 'knife', trail: true,
      anim: [[0, 'JUMP'], [4, 'SLASH_W'], [8, 'SLASH_H'], [24, 'SLASH_H']] }),
    // 특수: 칼 던지기 → 곧바로 권총
    s: M({ total: 36, spawn: { f: 7, fn: 'aKnife' }, wpnSeq: [[0, 'knife'], [7, null], [12, 'pistol']], anim: [[0, 'THROW_W'], [6, 'THROW_H'], [11, 'GUN_W'], [15, 'GUN'], [30, 'GUN'], [36, 'IDLE']] }),
    // ↑+특수: 칼 3개를 하늘로 → 상대 주위에 떨어짐
    us: M({ total: 32, spawn: { f: 10, fn: 'aRain' }, wpnSeq: [[0, 'knife'], [10, null]], anim: [[0, 'CROUCH'], [6, 'THROW_W'], [10, 'SKY'], [26, 'SKY'], [32, 'IDLE']] }),
    // ↓+특수: 강한 펀치 (맞으면 권총으로 이어짐)
    ds: M({ total: 40, hit: [10, 14], box: [30, -300, 150, 95], dmg: 70, hs: 30, bs: 14, kb: 19, stop: 10, word: '퍽!', sfx: 'punch', big: true, spawn: { f: 18, fn: 'aPunchCheck' },
      anim: [[0, 'PUNCH_W'], [8, 'PUNCH_W'], [10, 'PUNCH_H'], [24, 'PUNCH_H'], [40, 'IDLE']] }),
    xdsgun: M({ total: 30, spawn: { f: 7, fn: 'aShot' }, wpn: 'pistol', anim: [[0, 'GUN_W'], [5, 'GUN'], [24, 'GUN'], [30, 'IDLE']] }),
    // 필살: 처형 (돌진 → 붙잡으면 game/assassin.js 가 이어서 진행)
    sp: M({ total: 48 + 32, super: true, cine: 48, invul: [0, 80], vx: [[48, 74, 40]], spawn: { f: 48, fn: 'aDash' }, wpn: 'knife', title: '처형', anim: [[0, 'STANCE'], [48, 'DASH'], [74, 'DASH'], [80, 'IDLE']] }),
    // 처형 연출용 (입력으로는 나오지 않음)
    xslash: M({ total: 10, wpn: 'knife', anim: [[0, 'SLASH_W'], [3, 'SLASH_M'], [5, 'SLASH_H'], [10, 'SLASH_H']] }),
    xslash2: M({ total: 10, wpn: 'knife', anim: [[0, 'SLASH_H'], [3, 'SLASH_M'], [5, 'SLASH_W'], [10, 'SLASH_W']] }),
    xup: M({ total: 12, wpn: 'knife', anim: [[0, 'UPPER_W'], [3, 'UPPER'], [12, 'UPPER']] }),
    xrifle: M({ total: 22, wpn: 'rifle', anim: [[0, 'GUN_W'], [6, 'GUN_UP'], [22, 'GUN_UP']] }),
    xback: M({ total: 22, wpn: 'rifle', vx: [[0, 16, -17]], anim: [[0, 'BDASH'], [16, 'BDASH'], [22, 'IDLE']] }),
    xmini: M({ total: 150, wpn: 'minigun', anim: [[0, 'GUN_W'], [8, 'GUN'], [150, 'GUN']] })
  }
};
(function (mv) { mv.parts = mv.parts.map(function (o) { return Object.assign({}, mv, o || {}, { partsBase: mv }); }); })(DEFS.assassin.moves.h);   // 찌르기 → 베기 구간별 판정
DEFS.assassin.moves.cl = DEFS.grey.moves.cl; DEFS.assassin.moves.ch = DEFS.grey.moves.ch; DEFS.assassin.moves.jl = DEFS.grey.moves.jl;
// 캐릭터마다 다른 대기 자세
DEFS.orange.stance = 'ST_PYRO';
DEFS.ice.stance = 'ST_ICE';
DEFS.grey.stance = 'ST_GREY';
DEFS.nature.stance = 'ST_NAT';
DEFS.volt.stance = 'ST_VOLT';
DEFS.mecha.stance = 'ST_MECHA';
DEFS.replica.stance = 'ST_REP';
DEFS.flare.stance = 'ST_FLARE';
DEFS.gambler.stance = 'ST_GAMB';
DEFS.bomber.stance = 'ST_BOMB';
DEFS.water.stance = 'ST_WATER';
DEFS.assassin.stance = 'ST_ASSN';
// 그래비터: 중력석·중력장·반중력·중력 붕괴 (기술 움직임은 game/gravity.js)
DEFS.gravity = {
  name: '그래비터', color: '#7a3ad0', walk: 6.6, back: 5.2, jump: -30, win: 'ARMS_OUT', winWpn: null, stance: 'ST_GRAV',
  moves: {
    l: M({ total: 15, hit: [4, 7], box: [35, -295, 125, 75], dmg: 42, hs: 15, bs: 10, kb: 7, stop: 5, word: '쿵', sfx: 'punch',
      anim: [[0, 'PUNCH_W'], [3, 'PUNCH_H'], [7, 'PUNCH_H'], [15, 'IDLE']], anim2: [[0, 'PUNCH_W'], [3, 'PUNCH_H2'], [7, 'PUNCH_H2'], [15, 'IDLE']],
      cancel: 5, chain: ['l', 'h', 'cl', 'ch', 's', 'us', 'ds', 'sp'] }),
    // 강: 인력 장타 — 멀리서 끌어당긴 뒤 묵직한 장타
    h: M({ total: 38, hit: [7, 11], box: [40, -320, 300, 130], dmg: 18, hs: 16, bs: 10, kb: -14, stop: 4, word: '끌려온다!', sfx: 'whoosh',
      multi: [[7, 11], [20, 25]], parts: [null, { dmg: 58, hs: 22, bs: 12, kb: 15, stop: 8, word: '쿵!', sfx: 'boom_s', big: true, box: [30, -320, 160, 150] }],
      anim: [[0, 'HADO_W'], [6, 'HADO'], [14, 'HADO_W'], [19, 'PALM'], [30, 'PALM'], [38, 'IDLE']], cancel: 26, chain: ['s', 'us', 'ds', 'sp'], startSfx: 'whoosh' }),
    cl: null, ch: null, jl: null,
    // 점프 강: 중력 낙하
    jh: M({ air: true, total: 24, hit: [5, 14], box: [-30, -150, 190, 170], dmg: 55, hs: 17, bs: 10, kb: 6, knock: true, launch: 14, stop: 6, word: '쾅', sfx: 'boom_s',
      anim: [[0, 'JUMP'], [4, 'AIRK'], [24, 'AIRK']] }),
    // 특수: 중력석
    s: M({ total: 32, spawn: { f: 9, fn: 'gStone' }, anim: [[0, 'THROW_W'], [7, 'THROW_H'], [26, 'THROW_H'], [32, 'IDLE']] }),
    // ↑+특수: 반중력
    us: M({ total: 34, spawn: { f: 10, fn: 'gLift' }, anim: [[0, 'CROUCH'], [8, 'SKY'], [28, 'SKY'], [34, 'IDLE']] }),
    // ↓+특수: 중력장
    ds: M({ total: 40, spawn: { f: 9, fn: 'gField' }, anim: [[0, 'CROUCH'], [8, 'ARMS_OUT'], [34, 'ARMS_OUT'], [40, 'IDLE']] }),
    // 필살: 중력 붕괴
    sp: M({ total: 48 + 40, super: true, cine: 48, invul: [0, 88], spawn: { f: 48, fn: 'gCrush' }, title: '중력 붕괴', anim: [[0, 'SKY'], [48, 'ARMS_OUT'], [88, 'ARMS_OUT']] })
  }
};
DEFS.gravity.moves.cl = DEFS.grey.moves.cl; DEFS.gravity.moves.ch = DEFS.grey.moves.ch; DEFS.gravity.moves.jl = DEFS.grey.moves.jl;
(function (mv) { mv.parts = mv.parts.map(function (o) { return Object.assign({}, mv, o || {}, { partsBase: mv }); }); })(DEFS.gravity.moves.h);
export var CHARS = ['orange', 'ice', 'grey', 'nature', 'volt', 'mecha', 'replica', 'hayate', 'flare', 'gambler', 'bomber', 'water', 'assassin', 'gravity'];
export var MOBC = '#151515';
DEFS.mdagger = { name: '단검병', color: MOBC, walk: 5.4, back: 4.4, jump: -27, win: 'IDLE', winWpn: null, hold: 'dagger', range: 150, cd: [30, 70],
  moves: { l: M({ total: 24, hit: [8, 11], box: [30, -290, 150, 80], dmg: 32, hs: 14, bs: 10, kb: 6, stop: 5, word: '푹', sfx: 'punch', wpn: 'dagger', trail: true,
    anim: [[0, 'PUNCH_W'], [7, 'PUNCH_H'], [13, 'PUNCH_H'], [24, 'IDLE']] }) } };
DEFS.msword = { name: '검병', color: MOBC, walk: 5, back: 4.2, jump: -27, win: 'IDLE', winWpn: null, hold: 'msword', range: 210, cd: [40, 80],
  moves: { l: M({ total: 32, hit: [12, 16], box: [10, -330, 230, 300], dmg: 48, hs: 18, bs: 12, kb: 9, stop: 7, word: '챙', sfx: 'clang', wpn: 'msword', trail: true,
    anim: [[0, 'SLASH_W'], [10, 'SLASH_M'], [13, 'SLASH_H'], [20, 'SLASH_H'], [32, 'IDLE']] }) } };
DEFS.mmace = { name: '철퇴병', color: MOBC, walk: 4.2, back: 3.6, jump: -26, win: 'IDLE', winWpn: null, hold: 'mace', range: 200, cd: [55, 95],
  moves: { l: M({ total: 42, hit: [17, 21], box: [10, -340, 210, 340], dmg: 68, hs: 22, bs: 14, kb: 12, knock: true, launch: -8, stop: 9, word: '쾅', sfx: 'boom_s', big: true, wpn: 'mace', trail: true,
    anim: [[0, 'SLASH_W'], [14, 'SLASH_M'], [18, 'SLASH_H'], [28, 'SLASH_H'], [42, 'IDLE']] }) } };
DEFS.mboss = { name: '대검 기사', color: MOBC, walk: 4.4, back: 3.6, jump: -25, win: 'IDLE', winWpn: null, hold: 'gsword', range: 240, cd: [40, 75],
  moves: {
    l: M({ total: 46, hit: [18, 24], box: [0, -360, 280, 360], dmg: 95, hs: 24, bs: 16, kb: 14, knock: true, launch: -10, stop: 12, word: '콰직', sfx: 'boom', big: true, wpn: 'gsword', trail: true,
      anim: [[0, 'SLASH_W'], [15, 'SLASH_M'], [19, 'SLASH_H'], [30, 'SLASH_H'], [46, 'IDLE']] }),
    h: M({ total: 52, hit: [16, 28], box: [20, -290, 230, 210], dmg: 80, hs: 22, bs: 14, kb: 12, knock: true, launch: -8, stop: 9, word: '슈욱', sfx: 'whoosh', big: true, wpn: 'gsword', trail: true, ghost: true,
      vx: [[14, 28, 16]], startSfx: 'dash', anim: [[0, 'CROUCH'], [14, 'LUNGE'], [30, 'LUNGE'], [52, 'IDLE']] })
  } };
export var MOBT = { dagger: { key: 'mdagger', hits: 2, sc: 1 }, sword: { key: 'msword', hits: 3, sc: 1 }, mace: { key: 'mmace', hits: 3, sc: 1.25, shield: 2 }, boss: { key: 'mboss', hits: 10, sc: 1.5 } };
export var CINFO = {
  orange: { bg: '#e15f14', name: '#ff9a3a', aura: '#ffb040', flame: '#ff9a2a', weapon: '무기: 붉은 대검 · 화염 마법', pose: 'WIN_O', wpn: 'sword', voice: 'n_pyro', win: 'wo', desc: '근접 위주 · 한 방이 셈',
    moves: ['약: 주먹 (최대 3연타)', '강: 붉은 대검 베기', '↓+강: 다리 걸기 (넘어뜨림, 앉아서 막기)', '특수: 화염구', '↑+특수: 화염 고리 (무적·띄우기)', '↓+특수: 돌진 베기', '필살 (게이지 MAX): 붉은 눈 문장'] },
  grey: { bg: '#26283a', name: '#d0d0d8', aura: '#8a90a8', flame: '#7a8098', weapon: '무기: 수정 파편 · 결정 방패', pose: 'PUSH', wpn: 'crystal', voice: 'n_stoner', win: 'wg', desc: '원거리 위주 · 견제와 방어',
    moves: ['약: 발차기 (최대 3연타)', '강: 수정 칼날', '↓+강: 다리 걸기 (넘어뜨림, 앉아서 막기)', '특수: 수정 파편 2연발', '↑+특수: 결정 방패 (투사체 막는 벽)', '↓+특수: 수정 가시 (바닥에서 솟음)', '필살 (게이지 MAX): 수정 폭우'] },
  volt: { bg: '#7a5e00', name: '#ffe23c', aura: '#fff07a', flame: '#ffe23c', weapon: '무기: 번개 · 전기 주먹', pose: 'SKY', wpn: 'bolt', voice: 'n_volt', win: 'wv', desc: '빠른 발 · 번개로 원거리 압박',
    moves: ['약: 전기 주먹 (최대 3연타)', '강: 전격 방출 (앞으로 번개 발사)', '↓+강: 다리 걸기 (넘어뜨림, 앉아서 막기)', '특수: 번개 구슬', '↑+특수: 낙뢰 (상대 머리 위로 번개)', '↓+특수: 번쩍 대시 (상대를 뚫고 지나감·무적)', '필살 (게이지 MAX): 천둥 폭풍'] },
  mecha: { bg: '#3e2470', name: '#c8a8ff', aura: '#b890ff', flame: '#c8a8ff', weapon: '무기: 강철 슈트 · 드론 · 위성', pose: 'PUNCH_H', wpn: null, voice: 'n_mecha', win: 'wm', desc: '강철 헬멧 · 드론과 지뢰로 전장 장악',
    moves: ['약: 강철 잽 (최대 3연타)', '강: 피스톤 펀치 (팔이 철컥 늘어남)', '↓+강: 다리 걸기 (넘어뜨림, 앉아서 막기)', '특수: 드론 소환 (레이저 2발)', '↑+특수: 제트팩 킥 (솟구치며 띄움)', '↓+특수: 전기 지뢰 (밟으면 감전 경직 · 4초 · 최대 3개)', '필살 (게이지 MAX): 궤도 포격'] },
  nature: { bg: '#2f7a16', name: '#a8ff6a', aura: '#b8ff80', flame: '#a8ff6a', weapon: '무기: 덩굴 · 독 그물', pose: 'ARMS_OUT', wpn: null, voice: 'n_nature', win: 'wn', desc: '설치와 독 · 상대를 묶고 깎기',
    moves: ['약: 주먹 (최대 3연타)', '강: 덩굴 뻗기 (긴 사거리)', '↓+강: 다리 걸기 (넘어뜨림, 앉아서 막기)', '특수: 독 그물 (꾹 누를수록 멀리 · 2초 유지) · 지나가면 독 3초+감속', '↑+특수: 덩굴 가시 (상대 발밑에서 솟아 띄움)', '↓+특수: 거대 나무 (상대 자리에서 솟음)', '필살 (게이지 MAX): 숲의 분노 (덩굴로 벽에서 벽으로 날린 뒤 땅에 박음)'] },
  ice: { bg: '#137a90', name: '#7fe6ff', aura: '#9ff0ff', flame: '#a8f0ff', weapon: '무기: 얼음 창 · 눈보라', pose: 'WIN_I', wpn: 'spear', voice: 'n_ice', win: 'wi', desc: '긴 창 사거리 · 얼려서 묶기',
    moves: ['약: 창 찌르기 (최대 3연타)', '강: 돌진 창 찌르기', '↓+강: 다리 걸기 (넘어뜨림, 앉아서 막기)', '특수: 얼음 창 던지기', '↑+특수: 얼음 감옥 (가두면 1초 얼림)', '↓+특수: 눈보라 소용돌이 (끌어당김)', '필살 (게이지 MAX): 빙하 낙하'] },
  replica: { bg: '#16648a', name: '#8ae6ff', aura: '#9af0ff', flame: '#8ae6ff', weapon: '무기: 맨손 · 분신술', pose: 'ARMS_OUT', wpn: null, voice: 'n_replica', win: 'wr', desc: '분신을 불러 함께 싸우는 기술꾼',
    moves: ['약: 주먹 (최대 3연타)', '강: 분신 돌진 (짧게 달려가 2연타)', '↓+강: 다리 걸기 (넘어뜨림, 앉아서 막기)', '특수: 분신 바위 던지기', '↑+특수: 분신 발판 (높이 뛰어 분신을 차 내림 · 근처 적을 잡아 꽂기)', '↓+특수: 분신 연타 (15연타 · 마지막 타격 강함 · 발사체 2배 속도로 튕겨냄)', '필살 (게이지 MAX): 분신 연무 (두 가지 중 하나 · 분신 하나가 남아 함께 싸움)'] },
  hayate: { bg: '#2a3a6a', name: '#ffffff', aura: '#8fd8ff', flame: '#8fd8ff', weapon: '무기: 맨주먹 · 기공', pose: 'HADO', wpn: null, voice: 'n_hayate', win: 'wh', desc: '흰 도복의 무도가 · 장풍과 승룡권',
    moves: ['약: 정권 지르기 (최대 3연타)', '강: 돌려차기', '↓+강: 다리 걸기 (넘어뜨림, 앉아서 막기)', '특수: 장풍 (기를 모아 쏘는 파란 기공탄)', '↓→+약/강: 승룡권 (무적 어퍼컷 · ↑+특수도 가능)', '↓←+약/강: 용권선풍각 (회오리 6연타) · 승룡권 뒤 ↓+약/강: 내려찍기', '필살 (게이지 MAX): 오류겐 (승룡권 3연발 · 잡히면 기 36연타)'] },
  flare: { bg: '#0e1e5a', name: '#8ab4ff', aura: '#6aa8ff', flame: '#6aa8ff', weapon: '무기: 팔에 솟은 일본도 칼날', pose: 'LUNGE', wpn: null, voice: 'n_flare', win: 'wf', desc: '빠른 검사 · 수많은 참격과 순간이동',
    moves: ['약: 손목 칼날 베기 (최대 3연타)', '강: 짧은 검기 날리기', '↓+강: 다리 걸기 (넘어뜨림, 앉아서 막기)', '특수: 돌진 참격 (지나간 자리의 상대를 난도질)', '↑+특수: 순간 도약 (2단 점프) → 다시 특수: 순간 하강 참격', '↓+특수: 원형 참격 (둘레에서 칼날이 날아듦)', '필살 (게이지 MAX): 천공 44연참 (7% 치명타 · 출혈 5초)'] },
  gambler: { bg: '#3a2a14', name: '#ffd23c', aura: '#ffd23c', flame: '#ffd23c', weapon: '무기: 권총 · 동전', pose: 'GUN', wpn: null, voice: 'n_gambler', win: 'wg', desc: '약하지만(데미지 1/2·체력 2/3) 때릴 때마다 3.5% 각성!',
    moves: ['약: 권총 손잡이 치기 (최대 3연타)', '강: 권총 사격', '↓+강: 다리 걸기 (넘어뜨림, 앉아서 막기)', '특수: 동전 튕기기 (앞면이면 큰 데미지, 뒷면이면 약하게)', '↑+특수: 리코셰 (띄운 동전을 쏘아 튕긴 총알)', '↓+특수: 동전 덫 3개 (밟으면 넘어짐)', '필살: 코인 저격 (막기·끊기 불가 · 20% 각성) · 각성: 데미지 3배'] },
  bomber: { bg: '#3a1a10', name: '#ff8a2a', aura: '#ff6a1e', flame: '#ff8a2a', weapon: '무기: 폭죽 · 폭탄 · 핵폭탄', pose: 'THROW_H', wpn: null, voice: 'n_bomber', win: 'wb', desc: '폭발 전문가 · 굴러가는 폭탄과 5초 뒤 핵폭탄!',
    moves: ['약: 주먹 (최대 3연타)', '강: 폭죽 로켓 (처음엔 느리다가 점점 빨라짐)', '↓+강: 다리 걸기 (넘어뜨림, 앉아서 막기)', '특수: 굴러가는 폭탄 (닿거나 시간이 지나면 펑)', '↑+특수: 점프하며 폭탄 3개 뿌리기', '↓+특수: 땅속 연쇄 폭발 (앞으로 다가감)', '필살 (게이지 MAX): 핵폭탄 — 5초 뒤 낙하 · 가운데일수록 셈 · 나도 1/3 데미지'] },
  water: { bg: '#0e3a7a', name: '#6ac8ff', aura: '#5ab4ff', flame: '#6ac8ff', weapon: '무기: 물대포 · 거품 · 해일', pose: 'PUSH', wpn: null, voice: 'n_water', win: 'ww', desc: '물로 밀고 가두기 · 쓰나미에 잡히면 방향키로 탈출!',
    moves: ['약: 물 주먹 (최대 3연타)', '강: 물대포 (멀리 밀어냄) · 점프 중 강: 물방울 탄', '↓+강: 다리 걸기 (넘어뜨림, 앉아서 막기)', '특수: 거품 감옥 (맞으면 1초 남짓 갇힘)', '↑+특수: 물기둥 (상대 발밑에서 솟구쳐 띄움)', '↓+특수: 파도 (바닥을 타고 밀려가 넘어뜨림)', '필살 (게이지 MAX): 쓰나미 — 무조건 잡힘 · 화살표를 순서대로 눌러 탈출 (틀리면 문제 +1)'] },
  assassin: { bg: '#1a1a22', name: '#ff4a4a', aura: '#ff3a3a', flame: '#ff6a6a', weapon: '무기: 칼 · 권총 · 소총 · 미니건', pose: 'GUN', wpn: null, voice: 'n_assassin', win: 'wa', desc: '칼과 총의 암살자 · 필살기 「처형」은 붙잡으면 끝까지!',
    moves: ['약: 칼 베기 (최대 3연타)', '강: 찌르고 베기 (2연타)', '↓+강: 다리 걸기 (넘어뜨림, 앉아서 막기)', '특수: 칼 던지기 (포물선) → 곧바로 권총 한 발', '↑+특수: 칼 3개를 하늘로 → 상대 주위에 무작위로 떨어짐', '↓+특수: 강한 펀치 → 맞으면 물러난 상대에게 권총 사격', '필살 (게이지 MAX): 처형 — 돌진해 5번 베고 띄움 → 소총 → 물러남 → 확대되다 풀리며 미니건 50발 (붙잡히면 둘 다 조작 불가)'] },
  gravity: { bg: '#2a1048', name: '#d8b8ff', aura: '#b07aff', flame: '#c89aff', weapon: '무기: 중력 · 중력석', pose: 'ARMS_OUT', wpn: null, voice: 'n_gravity', win: 'wgv', desc: '끌어당기고 띄우고 짓누르는 중력술사',
    moves: ['약: 중력 주먹 (최대 3연타)', '강: 인력 장타 — 멀리서 끌어당긴 뒤 장타 (2연타) · 점프 중 강: 중력 낙하', '↓+강: 다리 걸기 (넘어뜨림, 앉아서 막기)', '특수: 중력석 — 맞으면 돌이 떠올랐다가 상대 위치로 다시 떨어짐', '↑+특수: 반중력 — 상대 발밑 고리에 걸리면 둥실 떴다가 바닥에 내리꽂힘', '↓+특수: 중력장 — 주변 중력을 강화해 적을 끌어내리며 계속 피해 · 끝에 쾅', '필살 (게이지 MAX): 중력 붕괴 — 맵 전체를 짓누름 (날아다니던 것도 떨어짐)'] },
  rclone: { bg: '#16648a', name: '#8ae6ff', aura: '#9af0ff', flame: '#8ae6ff', weapon: '', pose: 'IDLE', wpn: null, voice: null, win: null, desc: '', moves: [] }
};
// 수류탄 아이템: 강공격을 누르는 동안 힘을 모아 던짐
export var GTHROW = M({ total: 22, gthrow: true, spawn: { f: 9, fn: 'grenade' }, anim: [[0, 'THROW_W'], [8, 'THROW_W'], [10, 'THROW_H'], [22, 'IDLE']] });
// 벽 아이템: 강공격으로 앞에 설치
export var WPLACE = M({ total: 20, spawn: { f: 8, fn: 'wall' }, anim: [[0, 'CROUCH'], [6, 'PALM'], [20, 'IDLE']] });
export var P_GREN = { dmg: 150, hs: 26, bs: 16, kb: 14, launch: -17, stop: 10, word: '콰광!', sfx: 'boom', big: true, chip: 20, noScale: true };
export var P_FRAG = { dmg: 50, hs: 14, bs: 10, kb: 6, stop: 4, word: '파편!', sfx: 'crunch', chip: 6, noScale: true };
export var P_FIREBALL = { dmg: 70, hs: 18, bs: 12, kb: 9, stop: 7, word: '화르륵!', sfx: 'boom_s', chip: 10 };
export var P_SHARD = { dmg: 32, hs: 14, bs: 9, kb: 5, stop: 4, word: '콰직', sfx: 'crunch', chip: 4 };
export var P_SPIKE = { dmg: 85, hs: 20, bs: 14, kb: 6, launch: -20, stop: 9, word: '콰직', sfx: 'crunch', big: true, chip: 12 };
export var P_LASER = { dmg: 28, hs: 14, bs: 10, kb: 2, stop: 2, word: '지지직!', sfx: 'zap', chip: 7, superHit: true };
export var P_LASER_F = { dmg: 45, hs: 24, bs: 14, kb: 14, launch: -18, stop: 14, word: '쾅', sfx: 'boom', big: true, chip: 10, superHit: true, wallBlast: true };
export var P_BULLET = { dmg: 7, hs: 12, bs: 6, kb: 1.2, stop: 1, word: '', sfx: 'bhit', chip: 1, noScale: true };
export var P_BULLET6 = { dmg: 6, hs: 12, bs: 6, kb: 1.2, stop: 1, word: '', sfx: 'bhit', chip: 1, noScale: true };
export var P_BULLET_KB = { dmg: 6, hs: 16, bs: 10, kb: 8, stop: 5, word: '퍽', sfx: 'punch', chip: 1, noScale: true };
export var P_JAV = { dmg: 65, hs: 18, bs: 12, kb: 9, stop: 7, word: '푹!', sfx: 'clang', chip: 8 };
export var P_CAGE = { dmg: 40, hs: 20, bs: 12, kb: 0, stop: 8, word: '꽁꽁!', sfx: 'shield', chip: 6, freeze: 60 };
export var P_VORTEX = { dmg: 16, hs: 14, bs: 8, kb: 0, stop: 2, word: '', sfx: 'whoosh', chip: 3 };
export var P_ICESPEAR = { dmg: 24, hs: 14, bs: 9, kb: 2, stop: 3, word: '', sfx: 'crunch', chip: 6, superHit: true };
export var P_PILLAR = { dmg: 70, hs: 24, bs: 14, kb: 14, launch: -16, stop: 14, word: '쾅', sfx: 'boom', big: true, chip: 12, superHit: true, wallBlast: true };
export var P_VSPIKE = { dmg: 80, hs: 22, bs: 14, kb: 4, launch: -26, stop: 9, word: '쑥!', sfx: 'spike', big: true, chip: 10 };
export var P_TREE = { dmg: 95, hs: 24, bs: 16, kb: 8, launch: -22, stop: 10, word: '쾅', sfx: 'boom', big: true, chip: 12 };
export var P_FSPIKE = { dmg: 18, hs: 14, bs: 8, kb: 2, stop: 2, word: '', sfx: 'spike', chip: 4, superHit: true };
export var P_FTREE = { dmg: 75, hs: 24, bs: 14, kb: 14, launch: -16, stop: 14, word: '쾅', sfx: 'boom', big: true, chip: 12, superHit: true, wallBlast: true };
export var P_BALL = { dmg: 62, hs: 18, bs: 12, kb: 8, stop: 6, word: '찌릿!', sfx: 'zap', chip: 8 };
export var P_THUNDER = { dmg: 85, hs: 22, bs: 14, kb: 6, launch: -18, stop: 10, word: '콰르릉!', sfx: 'boom', big: true, chip: 10 };
export var P_STORM = { dmg: 22, hs: 16, bs: 10, kb: 2, stop: 3, word: '', sfx: 'zap', chip: 6, superHit: true };
export var P_STORM_F = { dmg: 70, hs: 24, bs: 14, kb: 14, launch: -16, stop: 14, word: '콰르릉!', sfx: 'boom', big: true, chip: 12, superHit: true, wallBlast: true };
export var P_MBEAM2 = { dmg: 39, hs: 13, bs: 9, kb: 5, stop: 4, word: '지잉!', sfx: 'zap', chip: 5 };
export var P_MBEAM = { dmg: 26, hs: 12, bs: 8, kb: 4, stop: 3, word: '지잉!', sfx: 'zap', chip: 4 };
export var P_MINE = { dmg: 55, hs: 48, bs: 14, kb: 3, stop: 8, word: '빠직!', sfx: 'zap', chip: 8 };
export var P_ORB = { dmg: 38, hs: 18, bs: 10, kb: 2, stop: 4, word: '', sfx: 'zap', chip: 6, superHit: true };
export var P_ORB_F = { dmg: 110, hs: 24, bs: 14, kb: 14, launch: -16, stop: 14, word: '콰광!', sfx: 'boom', big: true, chip: 12, superHit: true, wallBlast: true };
export var NET_H = 240, NET_HALF = 42, POISON_TOTAL = 80, POISON_T = 180;
export var P_CRYSTAL_F = { dmg: 60, hs: 24, bs: 14, kb: 14, stop: 14, word: '쾅', sfx: 'boom', big: true, chip: 12, superHit: true, wallBlast: true };
export var P_CRYSTAL = { dmg: 30, hs: 14, bs: 9, kb: 3, stop: 3, word: '콰직', sfx: 'crunch', chip: 7, superHit: true };
