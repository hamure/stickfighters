// ---------------------------------------------------------------- characters
var WSTYLE = {
  '퍽': ['#ffd600', '#962800'], '챙': ['#aae6ff', '#0a286e'], '슈욱': ['#ebffff', '#005a78'],
  '콰직': ['#d78cff', '#3c005a'], '쾅': ['#ff5a1e', '#ffe63c'], '지지직!': ['#fff078', '#b41e00'],
  '콰콰콰!': ['#ff501e', '#ffe63c'], '화르륵!': ['#ffa028', '#961400'], '막기!': ['#e6e6e6', '#3c3c3c'], '아이템!': ['#fff36a', '#c0392b'], '날아간다!': ['#ffffff', '#1e50c8'], '원래대로': ['#dddddd', '#333333'], '푹!': ['#c8f6ff', '#0a5a78'], '꽁꽁!': ['#d8faff', '#1a7f95'], '휘잉!': ['#ffffff', '#3a3a3a'], '패리!': ['#9af0ff', '#0050c8'], '반격!': ['#ff4a4a', '#ffe63c'], '그로기!': ['#ffe23c', '#5a2a00'], '거대화!': ['#ffe23c', '#d02000'], '소총!': ['#e8e2c8', '#3d4626'], '소총 상자!': ['#e8e2c8', '#3d4626'], '거대화 상자!': ['#ffe23c', '#c01e00']
};
function M(o) { return o; }
var DEFS = {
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
DEFS.ice.moves.cl = DEFS.grey.moves.cl; DEFS.ice.moves.ch = DEFS.grey.moves.ch; DEFS.ice.moves.jl = DEFS.grey.moves.jl;
var CHARS = ['orange', 'ice', 'grey'];
var CINFO = {
  orange: { bg: '#e15f14', name: '#ff9a3a', aura: '#ffb040', flame: '#ff9a2a', weapon: '무기: 붉은 대검 · 화염 마법', pose: 'WIN_O', wpn: 'sword', voice: 'n_pyro', win: 'wo', desc: '근접 위주 · 한 방이 셈',
    moves: ['약: 주먹 (최대 3연타)', '강: 붉은 대검 베기', '↓+강: 다리 걸기 (넘어뜨림, 앉아서 막기)', '특수: 화염구', '↑+특수: 화염 고리 (무적·띄우기)', '↓+특수: 돌진 베기', '필살 (게이지 MAX): 붉은 눈 문장'] },
  grey: { bg: '#26283a', name: '#d0d0d8', aura: '#8a90a8', flame: '#7a8098', weapon: '무기: 수정 파편 · 결정 방패', pose: 'PUSH', wpn: 'crystal', voice: 'n_stoner', win: 'wg', desc: '원거리 위주 · 견제와 방어',
    moves: ['약: 발차기 (최대 3연타)', '강: 수정 칼날', '↓+강: 다리 걸기 (넘어뜨림, 앉아서 막기)', '특수: 수정 파편 3연발', '↑+특수: 결정 방패 (투사체 막는 벽)', '↓+특수: 수정 가시 (바닥에서 솟음)', '필살 (게이지 MAX): 수정 폭우'] },
  ice: { bg: '#137a90', name: '#7fe6ff', aura: '#9ff0ff', flame: '#a8f0ff', weapon: '무기: 얼음 창 · 눈보라', pose: 'WIN_I', wpn: 'spear', voice: 'n_ice', win: 'wi', desc: '긴 창 사거리 · 얼려서 묶기',
    moves: ['약: 창 찌르기 (최대 3연타)', '강: 돌진 창 찌르기', '↓+강: 다리 걸기 (넘어뜨림, 앉아서 막기)', '특수: 얼음 창 던지기', '↑+특수: 얼음 감옥 (가두면 1초 얼림)', '↓+특수: 눈보라 소용돌이 (끌어당김)', '필살 (게이지 MAX): 빙하 낙하'] }
};
var P_FIREBALL = { dmg: 70, hs: 18, bs: 12, kb: 9, stop: 7, word: '화르륵!', sfx: 'boom_s', chip: 10 };
var P_SHARD = { dmg: 32, hs: 14, bs: 9, kb: 5, stop: 4, word: '콰직', sfx: 'crunch', chip: 4 };
var P_SPIKE = { dmg: 85, hs: 20, bs: 14, kb: 6, launch: -20, stop: 9, word: '콰직', sfx: 'crunch', big: true, chip: 12 };
var P_LASER = { dmg: 28, hs: 14, bs: 10, kb: 2, stop: 2, word: '지지직!', sfx: 'zap', chip: 7, superHit: true };
var P_LASER_F = { dmg: 45, hs: 24, bs: 14, kb: 14, launch: -18, stop: 14, word: '쾅', sfx: 'boom', big: true, chip: 10, superHit: true, wallBlast: true };
var P_BULLET = { dmg: 7, hs: 12, bs: 6, kb: 1.2, stop: 1, word: '', sfx: 'bhit', chip: 1, noScale: true };
var P_BULLET6 = { dmg: 6, hs: 12, bs: 6, kb: 1.2, stop: 1, word: '', sfx: 'bhit', chip: 1, noScale: true };
var P_BULLET_KB = { dmg: 6, hs: 16, bs: 10, kb: 8, stop: 5, word: '퍽', sfx: 'punch', chip: 1, noScale: true };
var P_JAV = { dmg: 65, hs: 18, bs: 12, kb: 9, stop: 7, word: '푹!', sfx: 'clang', chip: 8 };
var P_CAGE = { dmg: 40, hs: 20, bs: 12, kb: 0, stop: 8, word: '꽁꽁!', sfx: 'shield', chip: 6, freeze: 60 };
var P_VORTEX = { dmg: 16, hs: 14, bs: 8, kb: 0, stop: 2, word: '', sfx: 'whoosh', chip: 3 };
var P_ICESPEAR = { dmg: 24, hs: 14, bs: 9, kb: 2, stop: 3, word: '', sfx: 'crunch', chip: 6, superHit: true };
var P_PILLAR = { dmg: 70, hs: 24, bs: 14, kb: 14, launch: -16, stop: 14, word: '쾅', sfx: 'boom', big: true, chip: 12, superHit: true, wallBlast: true };
var P_CRYSTAL_F = { dmg: 60, hs: 24, bs: 14, kb: 14, stop: 14, word: '쾅', sfx: 'boom', big: true, chip: 12, superHit: true, wallBlast: true };
var P_CRYSTAL = { dmg: 30, hs: 14, bs: 9, kb: 3, stop: 3, word: '콰직', sfx: 'crunch', chip: 7, superHit: true };

