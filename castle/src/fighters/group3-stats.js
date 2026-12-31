// =====================================================================
//  3차: 레플리카 · 어쌔신 + 파이로·스토너·아이스 원래 특수기
// =====================================================================
Object.assign(CH, {
  replica: {
    key: 'replica', name: '레플리카', color: '#4ab8e8', hud: '#8ae6ff', bg: '#16648a', dark: '#00304a', wpn: null, walk: 4.7, jump: -13,
    win: 'ARMS_OUT', winVoice: 'wr', nameVoice: 'n_replica', wName: '맨손 · 분신술', spName: '분신 연무', look: 'replica',
    sName: ['분신 바위 던지기', '분신 발판', '분신 연타'],
    l: PUNCH_L(40, '퍽', 'punch'),
    h: { total: 28, spawn: { f: 6, fn: 'rcDash' }, startSfx: 'whoosh', anim: [[0, 'PUSH'], [5, 'PALM'], [20, 'PALM'], [28, 'IDLE']], cancel: 14, chain: ['s', 'us', 'ds', 'sp'] },
    jl: JL,
    jh: cvm({ air: true, total: 24, hit: [5, 15], box: [20, -170, 160, 110], dmg: 70, hs: 17, kb: 9, stop: 7, word: '퍽!', sfx: 'punch', finisher: true, anim: [[0, 'JUMP'], [4, 'AIRK'], [24, 'AIRK']] }, { rag: [7, -6] }),
    s: { total: 26, spawn: { f: 5, fn: 'rcThrow' }, cd: 100, anim: [[0, 'PUSH'], [5, 'PALM'], [18, 'PALM'], [26, 'IDLE']] },
    us: { total: 16, spawn: { f: 6, fn: 'rcUp' }, rises: [[8, -15]], cd: 120, anim: [[0, 'CROUCH'], [8, 'JUMP'], [16, 'JUMP']] },
    ds: { total: 16, spawn: { f: 4, fn: 'rcPunch' }, cd: 160, anim: [[0, 'PUSH'], [4, 'PALM'], [16, 'IDLE']] },
    sp: { total: 50, super: true, title: '분신 연무', spawn: { f: 12, fn: 'rcSuper' }, cd: 1600, cd0: 900, invul: [0, 30], anim: [[0, 'ARMS_OUT'], [50, 'ARMS_OUT']] }
  },
  assassin: {
    key: 'assassin', name: '어쌔신', color: '#141418', hud: '#ff4a4a', bg: '#1a1a22', dark: '#000000', wpn: null, walk: 5.2, jump: -13.4,
    win: 'GUN', winVoice: 'wa', nameVoice: 'n_assassin', wName: '칼 · 권총 · 소총 · 미니건', spName: '처형', look: 'assassin',
    sName: ['칼 던지기 → 권총', '칼 비', '강펀치 → 권총'],
    l: cvm({ total: 14, hit: [4, 7], box: [35, -295, 130, 75], dmg: 40, hs: 15, kb: 6, stop: 5, word: '슥', sfx: 'punch', knife: [0, 14],
      anim: [[0, 'PUNCH_W'], [3, 'PUNCH_H'], [7, 'PUNCH_H'], [14, 'IDLE']], anim2: [[0, 'PUNCH_W'], [3, 'PUNCH_H2'], [7, 'PUNCH_H2'], [14, 'IDLE']], cancel: 5, chain: ['l', 'h', 's', 'us', 'ds', 'sp'] }),
    h: cvm({ total: 36, box: [30, -290, 190, 70], dmg: 38, hs: 18, kb: 3, stop: 5, word: '푹', sfx: 'punch', knife: [0, 36], finisher: true,
      multi: [[6, 10], [18, 23]], parts: [null, { dmg: 52, hs: 20, kb: 11, stop: 7, word: '서걱!', sfx: 'clang', big: true, box: [10, -330, 210, 260] }],
      anim: [[0, 'PUNCH_W'], [5, 'SPEAR_JAB'], [12, 'SLASH_W'], [17, 'SLASH_M'], [20, 'SLASH_H'], [30, 'SLASH_H'], [36, 'IDLE']], cancel: 24, chain: ['s', 'us', 'ds', 'sp'], startSfx: 'whoosh' }, { rag: [8, -7] }),
    jl: JL,
    jh: cvm({ air: true, total: 24, hit: [6, 12], box: [10, -260, 170, 230], dmg: 55, hs: 16, kb: 7, stop: 6, word: '삭', sfx: 'clang', knife: [0, 24], finisher: true,
      anim: [[0, 'JUMP'], [4, 'SLASH_W'], [8, 'SLASH_H'], [24, 'SLASH_H']] }, { rag: [7, -6] }),
    s: { total: 36, spawn: { f: 7, fn: 'aKnife' }, cd: 90, knife: [0, 7], gun: [12, 34], anim: [[0, 'THROW_W'], [6, 'THROW_H'], [11, 'GUN_W'], [15, 'GUN'], [30, 'GUN'], [36, 'IDLE']] },
    us: { total: 32, spawn: { f: 10, fn: 'aRain' }, cd: 150, knife: [0, 10], anim: [[0, 'CROUCH'], [6, 'THROW_W'], [10, 'SKY'], [26, 'SKY'], [32, 'IDLE']] },
    ds: cvm({ total: 40, hit: [10, 14], box: [30, -300, 150, 95], dmg: 70, hs: 30, kb: 19, stop: 10, word: '퍽!', sfx: 'punch', big: true, spawn: { f: 18, fn: 'aPunchGun' }, gun: [18, 38],
      anim: [[0, 'PUNCH_W'], [8, 'PUNCH_W'], [10, 'PUNCH_H'], [24, 'PUNCH_H'], [30, 'GUN'], [40, 'IDLE']] }, { cd: 120 }),
    sp: cvm({ total: 130, super: true, title: '처형', cd: 1600, cd0: 900, invul: [0, 130], vx: [[8, 26, 40]], phase: true, ghost: true, knife: [0, 30], mini: [40, 128],
      box: [-20, -300, 160, 300], dmg: 30, hs: 30, kb: 1, stop: 3, word: '처형!', sfx: 'clang', multi: [[10, 14], [16, 20], [22, 26]],
      spawn: { f: 40, fn: 'aMini' }, startSfx: 'dash', anim: [[0, 'STANCE'], [8, 'DASH'], [26, 'DASH'], [34, 'GUN_W'], [40, 'GUN'], [128, 'GUN'], [130, 'IDLE']] })
  }
});
CH_KEYS.push('replica', 'assassin');

// 기존 3명: 원래 특수기 3개 + 필살기
(function () {
  var withS = function (mv) { if (mv && mv.chain) mv.chain = mv.chain.concat(['s', 'us', 'ds']); };
  ['pyro', 'stoner', 'ice'].forEach(function (k) { withS(CH[k].l); withS(CH[k].h); });
  Object.assign(CH.pyro, {
    sName: ['화염구', '화염 고리', '돌진 베기'], spName: '붉은 눈 문장',
    s: { total: 36, spawn: { f: 12, fn: 'fireball' }, cd: 80, anim: [[0, 'THROW_W'], [10, 'THROW_H'], [24, 'THROW_H'], [36, 'IDLE']] },
    us: Object.assign({}, CH.pyro.sp, { cd: 300, cd0: 0, super: false }),
    ds: cvm({ total: 42, hit: [8, 20], box: [20, -280, 170, 240], dmg: 90, hs: 22, kb: 14, knock: true, launch: -9, stop: 8, word: '슈욱', sfx: 'whoosh', big: true,
      wpn: true, trail: true, vx: [[6, 20, 24]], ghost: true, startSfx: 'dash', anim: [[0, 'CROUCH'], [6, 'LUNGE'], [22, 'LUNGE'], [42, 'IDLE']] }, { cd: 120, blockDmg: 30 }),
    sp: { total: 70, super: true, title: '붉은 눈 문장', spawn: { f: 14, fn: 'sigil' }, cd: 1500, cd0: 900, invul: [0, 40], anim: [[0, 'CAST'], [70, 'CAST']] }
  });
  Object.assign(CH.stoner, {
    sName: ['수정 파편', '결정 방패', '수정 가시'], spName: '수정 폭우',
    s: { total: 34, spawn: { f: 10, fn: 'shards' }, cd: 70, anim: [[0, 'THROW_W'], [9, 'THROW_H'], [26, 'THROW_H'], [34, 'IDLE']] },
    us: Object.assign({}, CH.stoner.sp, { cd: 420, cd0: 0, super: false }),
    ds: { total: 40, spawn: { f: 12, fn: 'cspikes' }, cd: 140, anim: [[0, 'CROUCH'], [10, 'PALM'], [30, 'PALM'], [40, 'IDLE']] },
    sp: { total: 70, super: true, title: '수정 폭우', spawn: { f: 12, fn: 'cloud' }, cd: 1500, cd0: 900, invul: [0, 40], anim: [[0, 'SKY'], [70, 'SKY']] }
  });
  Object.assign(CH.ice, {
    sName: ['얼음 창 던지기', '얼음 감옥', '눈보라 소용돌이'], spName: '빙하 낙하',
    s: { total: 34, spawn: { f: 12, fn: 'javelin' }, cd: 80, wpn: true, anim: [[0, 'JAV_W'], [11, 'JAV_W'], [13, 'THROW_H'], [26, 'THROW_H'], [34, 'IDLE']] },
    us: { total: 34, spawn: { f: 8, fn: 'cage' }, cd: 160, anim: [[0, 'IDLE'], [7, 'PUSH'], [26, 'PUSH'], [34, 'IDLE']] },
    ds: Object.assign({}, CH.ice.sp, { spawn: { f: 10, fn: 'vortex' }, cd: 240, cd0: 0, super: false }),
    sp: { total: 70, super: true, title: '빙하 낙하', spawn: { f: 12, fn: 'glacier' }, cd: 1500, cd0: 900, invul: [0, 40], wpn: true, anim: [[0, 'SKY'], [70, 'SKY']] }
  });
})();

