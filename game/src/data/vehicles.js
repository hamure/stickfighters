// 탈것 데이터 (게임·편집기 공용): 기본 7종 + 탈것 편집기로 만든 탈것이 여기에 더해진다
//  · 편집한 탈것은 VEH/VMOVES/VB_HP/VB_INFO 에 자기 이름(key)으로 들어가고, base 는 기본 종류
import { M } from './characters.js';

export const VKINDS = ['skate', 'bike', 'car', 'moto', 'gunship', 'scout', 'plane'];
export const VEH = {
  skate: { name: '스케이트보드', max: 9, acc: 0.34, brake: 0.5, hp: 3, jump: -33, hip: 140, half: 80, ram: 2.2 },
  bike: { name: '자전거', max: 11, acc: 0.3, brake: 0.45, hp: 4, jump: -28, hip: 140, half: 115, ram: 2.6 },
  car: { name: '자동차', max: 13, acc: 0.26, brake: 0.42, hp: 8, jump: -23, hip: 82, half: 200, ram: 3.4 },
  gunship: { name: '공격헬기', fly: true, max: 12, acc: 0.26, brake: 0.4, hp: 10, jump: 0, hip: 120, half: 300, ram: 0, ammo: 6, box: [180, 280] },
  scout: { name: '정찰헬기', fly: true, max: 16, acc: 0.42, brake: 0.5, hp: 5, jump: 0, hip: 112, half: 200, ram: 0, ammo: 12, box: [130, 280] },
  plane: { name: '폭격기', fly: true, plane: true, max: 18, acc: 0.3, brake: 0.35, hp: 8, jump: 0, hip: 112, half: 300, ram: 0, ammo: 10, box: [200, 260] },
  moto: { name: '오토바이', max: 15, acc: 0.36, brake: 0.5, hp: 5, jump: -26, hip: 148, half: 150, ram: 3.0 }
};

// ---------------------------------------------------------------- 탈것 기술 (강 = vh, 특수 = vs)
export const VMOVES = {
  car: {
    vh: M({ total: 30, hit: [8, 20], box: [-270, -230, 540, 230], dmg: 60, hs: 20, bs: 12, kb: 11, knock: true, launch: -10, stop: 7, word: '끼익!', sfx: 'whoosh', big: true,
      spawn: { f: 2, fn: 'vDrift' }, anim: [[0, 'IDLE'], [4, 'ARMS_OUT'], [26, 'ARMS_OUT'], [30, 'IDLE']] }),
    vs: M({ total: 16, spawn: { f: 2, fn: 'vBoost' }, anim: [[0, 'IDLE'], [3, 'PUNCH_H'], [16, 'PUNCH_H']] })
  },
  bike: {
    vh: M({ total: 30, hit: [6, 18], box: [10, -340, 190, 340], dmg: 55, hs: 20, bs: 12, kb: 6, launch: -18, stop: 7, word: '휙!', sfx: 'whoosh', big: true,
      spawn: { f: 1, fn: 'vWheelie' }, anim: [[0, 'IDLE'], [4, 'SKY'], [24, 'SKY'], [30, 'IDLE']] }),
    vs: M({ air: true, total: 8, spawn: { f: 1, fn: 'vSlam' }, anim: [[0, 'SKY'], [8, 'SKY']] })
  },
  skate: {
    vh: M({ air: true, total: 26, hit: [6, 16], box: [-70, -170, 230, 180], dmg: 60, hs: 18, bs: 12, kb: 7, launch: -16, stop: 7, word: '탁!', sfx: 'clang', big: true,
      spawn: { f: 1, fn: 'vFlip' }, anim: [[0, 'IDLE'], [4, 'JUMP'], [22, 'JUMP'], [26, 'IDLE']] }),
    vs: M({ total: 20, spawn: { f: 6, fn: 'vThrow' }, anim: [[0, 'THROW_W'], [5, 'THROW_H'], [20, 'IDLE']] })
  },
  moto: {
    vh: M({ total: 34, hit: [6, 26], box: [40, -290, 180, 290], dmg: 70, hs: 20, bs: 12, kb: 12, launch: -14, stop: 8, word: '부릉!', sfx: 'boom_s', big: true,
      spawn: { f: 1, fn: 'vWheelieBoost' }, anim: [[0, 'IDLE'], [4, 'PUNCH_H'], [30, 'PUNCH_H'], [34, 'IDLE']] }),
    vs: M({ total: 20, spawn: { f: 4, fn: 'vSmoke' }, anim: [[0, 'IDLE'], [4, 'ARMS_OUT'], [20, 'IDLE']] })
  }
};
export const HELI_MV = (vs) => ({
  vl: M({ air: true, total: 14, spawn: { f: 1, fn: 'hGun' }, anim: [[0, 'IDLE'], [2, 'PUNCH_H'], [14, 'PUNCH_H']] }),
  vh: M({ air: true, total: 26, spawn: { f: 2, fn: 'hMissile' }, anim: [[0, 'IDLE'], [2, 'PUNCH_H'], [26, 'IDLE']] }),
  vs: M({ air: true, total: 30, spawn: { f: 2, fn: vs }, anim: [[0, 'IDLE'], [2, 'ARMS_OUT'], [30, 'IDLE']] })
});
VMOVES.gunship = HELI_MV('hCarpet');
VMOVES.scout = HELI_MV('hFlare');
VMOVES.plane = {
  vl: HELI_MV('').vl,
  vh: M({ air: true, total: 18, spawn: { f: 1, fn: 'pBomb' }, anim: [[0, 'IDLE'], [2, 'PUNCH_H'], [18, 'IDLE']] }),
  vs: M({ air: true, total: 30, spawn: { f: 1, fn: 'pCarpet' }, anim: [[0, 'IDLE'], [2, 'ARMS_OUT'], [30, 'IDLE']] })
};
export const VAA = M({ total: 28, spawn: { f: 3, fn: 'vFlak' }, anim: [[0, 'IDLE'], [3, 'SKY'], [24, 'SKY'], [28, 'IDLE']] });
export const TOP_H = { car: 268, moto: 160, bike: 150, skate: 110, gunship: 0, scout: 0, plane: 0 };
export const VB_HP = { skate: 200, bike: 240, car: 400, moto: 280, gunship: 360, scout: 240, plane: 300 };
export const VB_INFO = {
  skate: { weap: ['강: 킥플립', '특수: 보드 던지기'], perk: '트릭 니트로 2배' },
  bike: { weap: ['강: 앞바퀴 들기', '특수: 점프 내려찍기'], perk: '앞바퀴 들면 정면 공격을 막음' },
  car: { weap: ['강: 드리프트 꼬리치기', '특수: 부스터'], perk: '박치기 1.5배' },
  moto: { weap: ['강: 앞바퀴 들고 돌진', '특수: 매연'], perk: '부스터가 오래감' },
  gunship: { weap: ['강: 대형 미사일 2발', '특수: 융단 폭격'], perk: '미사일 위력 1.25배' },
  scout: { weap: ['강: 유도 미사일 4발', '특수: 플레어'], perk: '연료 1.5배' },
  plane: { weap: ['강: 폭탄', '특수: 융단 폭격'], perk: '폭탄 16발' }
};

// 편집한 탈것의 기본 종류 (기본 탈것은 자기 자신)
export function BK(k) { const S = VEH[k]; return (S && S.base) || k; }
// 탈것 대전 특성
export const PERKS = [
  ['base', '원래 특성'], ['trick', '트릭 니트로 2배'], ['guard', '앞바퀴 들면 정면 공격을 막음'], ['ram', '박치기 1.5배'], ['longboost', '부스터가 오래감'],
  ['missile', '미사일 위력 1.25배'], ['fuel', '연료 1.5배'], ['bombs', '폭탄·미사일 1.6배'], ['repair', '자동 수리 (2초마다 2%)'], ['landing', '착지 충격파'], ['raminv', '충돌 무적 (박치기 당해도 안 다침)']
];
export const BASE_PERK = { skate: 'trick', bike: 'guard', car: 'ram', moto: 'longboost', gunship: 'missile', scout: 'fuel', plane: 'bombs' };
export function perkOf(k) { const S = VEH[k]; const p = S && S.perk; return p && p !== 'base' ? p : BASE_PERK[BK(k)]; }
