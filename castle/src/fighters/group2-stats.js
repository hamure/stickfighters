// =====================================================================
//  2차: 네이처 · 플레어 · 겜블러 · 워터
// =====================================================================
Object.assign(CH, {
  nature: {
    key: 'nature', name: '네이처', color: '#4ec41a', hud: '#a8ff6a', bg: '#2f7a16', dark: '#0a3a00', wpn: null, walk: 4.5, jump: -13,
    win: 'ARMS_OUT', winVoice: 'wn', nameVoice: 'n_nature', wName: '덩굴 · 독 그물', spName: '숲의 분노', look: 'nature',
    sName: ['독 그물', '덩굴 가시', '거대 나무'],
    l: PUNCH_L(40, '퍽', 'punch'),
    h: cvm({ total: 30, hit: [10, 20], box: [40, -300, 390, 90], dmg: 82, hs: 22, kb: 12, stop: 9, word: '휙!', sfx: 'whoosh', big: true, finisher: true, vine: [10, 22],
      anim: [[0, 'VINE_W'], [8, 'VINE_W'], [11, 'VINE_H'], [22, 'VINE_H'], [30, 'IDLE']], cancel: 18, chain: ['s', 'us', 'ds', 'sp'] }, { rag: [8, -7] }),
    jl: JL,
    jh: cvm({ air: true, total: 26, hit: [6, 14], box: [10, -200, 260, 120], dmg: 76, hs: 18, kb: 9, stop: 7, word: '휙!', sfx: 'whoosh', finisher: true, vine: [5, 16],
      anim: [[0, 'VINE_W'], [5, 'VINE_H'], [26, 'VINE_H']] }, { rag: [7, -6] }),
    s: { total: 30, spawn: { f: 10, fn: 'net' }, cd: 150, anim: [[0, 'THROW_W'], [6, 'THROW_W'], [10, 'THROW_H'], [22, 'THROW_H'], [30, 'IDLE']] },
    us: { total: 32, spawn: { f: 8, fn: 'vspike' }, cd: 110, anim: [[0, 'IDLE'], [7, 'SKY'], [24, 'SKY'], [32, 'IDLE']] },
    ds: { total: 36, spawn: { f: 10, fn: 'tree' }, cd: 200, anim: [[0, 'CROUCH'], [9, 'PALM'], [28, 'PALM'], [36, 'IDLE']] },
    sp: { total: 70, super: true, title: '숲의 분노', spawn: { f: 12, fn: 'wrath' }, cd: 1500, cd0: 900, invul: [0, 40], anim: [[0, 'CROUCH'], [10, 'ARMS_OUT'], [62, 'ARMS_OUT'], [70, 'IDLE']] }
  },
  flare: {
    key: 'flare', name: '플레어', color: '#1a3a9a', hud: '#8ab4ff', bg: '#0e1e5a', dark: '#000a30', wpn: null, walk: 5, jump: -13.4,
    win: 'ARMS_OUT', winVoice: 'wf', nameVoice: 'n_flare', wName: '팔에 솟은 일본도', spName: '천공 44연참', look: 'flare',
    sName: ['돌진 참격', '순간 도약(공중 특수: 하강 참격)', '원형 참격'],
    airSp: function (f, inp) { return inp.up ? 'us' : 'dive'; },
    l: cvm({ total: 14, hit: [4, 7], box: [30, -300, 150, 90], dmg: 40, hs: 15, kb: 7, stop: 5, word: '슥', sfx: 'clang',
      anim: [[0, 'PUNCH_W'], [3, 'PUNCH_H'], [7, 'PUNCH_H'], [14, 'IDLE']], anim2: [[0, 'PUNCH_W'], [3, 'PUNCH_H2'], [7, 'PUNCH_H2'], [14, 'IDLE']], cancel: 5, chain: ['l', 'h', 's', 'us', 'ds', 'sp'] }),
    h: { total: 28, spawn: { f: 9, fn: 'fwave' }, startSfx: 'whoosh', anim: [[0, 'SLASH_W'], [7, 'SLASH_M'], [9, 'SLASH_H'], [20, 'SLASH_H'], [28, 'IDLE']], cancel: 14, chain: ['s', 'us', 'ds', 'sp'] },
    jl: JL,
    jh: cvm({ air: true, total: 24, hit: [5, 15], box: [0, -220, 220, 200], dmg: 72, hs: 17, kb: 9, stop: 7, word: '슥!', sfx: 'clang', finisher: true,
      anim: [[0, 'SLASH_W'], [5, 'SLASH_M'], [8, 'SLASH_H'], [24, 'SLASH_H']] }, { rag: [7, -6] }),
    // 돌진 참격: 지나가며 3번 벰 (상대를 뚫고 지나감)
    s: cvm({ total: 26, box: [-60, -300, 200, 300], dmg: 26, hs: 14, kb: 2, stop: 2, word: '참!', sfx: 'clang', invul: [2, 14], phase: true, ghost: true,
      vx: [[3, 14, 48]], multi: [[4, 8], [8, 12], [12, 16]], parts: [null, null, { dmg: 40, kb: 9, knock: true, word: '참격!', big: true }],
      startSfx: 'dash', anim: [[0, 'CROUCH'], [3, 'LUNGE'], [18, 'LUNGE'], [26, 'IDLE']] }, { cd: 90 }),
    us: { air: true, airOk: true, total: 12, rises: [[0, -11.5]], ghost: true, cd: 45, startSfx: 'whoosh', anim: [[0, 'JUMP'], [12, 'JUMP']] },
    dive: cvm({ air: true, airOk: true, total: 60, hit: [2, 60], box: [-60, -200, 200, 230], dmg: 60, hs: 18, kb: 8, knock: true, stop: 7, word: '참!', sfx: 'clang', big: true,
      ghost: true, landFn: 'flLand', anim: [[0, 'CROUCH'], [3, 'ARMS_OUT'], [60, 'ARMS_OUT']] }, { rises: [[1, 15]], cd: 40 }),
    ds: { total: 36, spawn: { f: 6, fn: 'flRing' }, cd: 140, anim: [[0, 'CROUCH'], [5, 'ARMS_OUT'], [28, 'ARMS_OUT'], [36, 'IDLE']] },
    sp: { total: 60, super: true, title: '천공 44연참', spawn: { f: 10, fn: 'flSuper' }, cd: 1500, cd0: 900, invul: [0, 40], anim: [[0, 'STANCE'], [10, 'LUNGE'], [52, 'LUNGE'], [60, 'IDLE']] }
  },
  gambler: {
    key: 'gambler', name: '겜블러', color: '#7a4a22', hud: '#ffd23c', bg: '#3a2a14', dark: '#1a0a00', wpn: null, walk: 4.8, jump: -13,
    win: 'FLIP', winVoice: 'wg', nameVoice: 'n_gambler', wName: '권총 · 동전', spName: '코인 저격', look: 'gambler',
    sName: ['동전 튕기기', '리코셰', '동전 덫'],
    l: PUNCH_L(40, '퍽', 'punch'),
    h: { total: 26, spawn: { f: 8, fn: 'gShot' }, gun: [4, 22], anim: [[0, 'GUN_W'], [6, 'GUN'], [18, 'GUN'], [26, 'IDLE']], cancel: 14, chain: ['s', 'us', 'ds', 'sp'] },
    jl: JL,
    jh: { air: true, total: 22, spawn: { f: 6, fn: 'gShot' }, gun: [3, 20], anim: [[0, 'JUMP'], [4, 'GUN'], [22, 'GUN']] },
    s: { total: 30, spawn: { f: 10, fn: 'gCoin' }, cd: 70, anim: [[0, 'IDLE'], [6, 'FLIP'], [24, 'FLIP'], [30, 'IDLE']] },
    us: { total: 44, spawn: { f: 6, fn: 'gRico' }, cd: 130, gun: [14, 40], anim: [[0, 'IDLE'], [4, 'FLIP'], [16, 'GUN_UP'], [38, 'GUN_UP'], [44, 'IDLE']] },
    ds: { total: 30, spawn: { f: 8, fn: 'gMines' }, cd: 200, anim: [[0, 'CROUCH'], [6, 'THROW_H'], [24, 'THROW_H'], [30, 'IDLE']] },
    sp: { total: 110, super: true, title: '코인 저격', spawn: { f: 10, fn: 'gUlt' }, cd: 1500, cd0: 900, invul: [0, 110], gun: [10, 104], anim: [[0, 'FLIP'], [10, 'GUN'], [104, 'GUN'], [110, 'IDLE']] }
  },
  water: {
    key: 'water', name: '워터', color: '#1e78e6', hud: '#6ac8ff', bg: '#0e3a7a', dark: '#001a40', wpn: null, walk: 4.8, jump: -13,
    win: 'ARMS_OUT', winVoice: 'ww', nameVoice: 'n_water', wName: '물대포 · 거품 · 해일', spName: '쓰나미', look: 'water',
    sName: ['거품 감옥', '물기둥', '파도'],
    l: PUNCH_L(42, '촥', 'punch'),
    h: { total: 32, spawn: { f: 8, fn: 'wJet' }, anim: [[0, 'HADO_W'], [6, 'HADO'], [28, 'HADO'], [32, 'IDLE']], cancel: 22, chain: ['s', 'us', 'ds', 'sp'], startSfx: 'whoosh' },
    jl: JL,
    jh: { air: true, total: 22, spawn: { f: 6, fn: 'wDrop' }, anim: [[0, 'JUMP'], [4, 'THROW_H'], [22, 'THROW_H']] },
    s: { total: 30, spawn: { f: 10, fn: 'wBubble' }, cd: 150, anim: [[0, 'HADO_W'], [8, 'HADO'], [24, 'HADO'], [30, 'IDLE']] },
    us: { total: 36, spawn: { f: 10, fn: 'wGeyser' }, cd: 120, anim: [[0, 'CROUCH'], [8, 'SKY'], [30, 'SKY'], [36, 'IDLE']] },
    ds: { total: 34, spawn: { f: 10, fn: 'wWave' }, cd: 150, anim: [[0, 'CROUCH'], [8, 'SWEEP'], [26, 'SWEEP'], [34, 'IDLE']] },
    sp: { total: 70, super: true, title: '쓰나미', spawn: { f: 14, fn: 'wTsunami' }, cd: 1600, cd0: 900, invul: [0, 50], anim: [[0, 'SKY'], [30, 'ARMS_OUT'], [70, 'ARMS_OUT']] }
  }
});
CH_KEYS.push('nature', 'flare', 'gambler', 'water');

