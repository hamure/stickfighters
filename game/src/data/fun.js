// 재미 기능 데이터: 규칙 룰렛 · 스테이지 사건 · 업적 · 색 팔레트 · 미션 · 설정
export const RULES = [
  { id: 'lowgrav', name: '저중력', icon: '🌙', desc: '중력이 절반 · 높이 날아요', col: '#9ab4ff' },
  { id: 'giant', name: '거인 대전', icon: '🗿', desc: '둘 다 1.5배로 커져요', col: '#ffb43a' },
  { id: 'tiny', name: '꼬마 대전', icon: '🐜', desc: '둘 다 작아져요', col: '#7aff8a' },
  { id: 'items', name: '아이템 폭주', icon: '🎁', desc: '아이템이 3배 자주 떨어져요', col: '#ff7ae0' },
  { id: 'onehit', name: '한 방 승부', icon: '💥', desc: '데미지 4배', col: '#ff3a2a' },
  { id: 'mirror', name: '미러 매치', icon: '🪞', desc: '상대가 나와 같은 캐릭터', col: '#c8e8ff' },
  { id: 'reverse', name: '거꾸로 조작', icon: '🔄', desc: '왼쪽·오른쪽이 반대', col: '#ffe23c' },
  { id: 'turbo', name: '터보', icon: '⚡', desc: '모든 게 1.5배 빨라요', col: '#3ad0ff' },
  { id: 'superfest', name: '필살기 축제', icon: '🌟', desc: '기가 3배 빨리 차요', col: '#ffd23c' },
  { id: 'vampire', name: '흡혈 대전', icon: '🧛', desc: '때린 데미지의 25%만큼 회복', col: '#c8141e' },
  { id: 'bighead', name: '큰 머리', icon: '🎈', desc: '머리가 커져요 (보기만)', col: '#ff9aca' }
];
export const RULE_MAP = {}; RULES.forEach((r) => { RULE_MAP[r.id] = r; });
export const EVENTS = [
  { id: 'meteor', name: '운석 낙하', icon: '☄', desc: '빨간 표시 자리에 운석이 떨어져요', col: '#ff6a1e' },
  { id: 'lava', name: '용암', icon: '🌋', desc: '바닥에 용암이 차올라요 · 발판이나 공중으로!', col: '#ff3a1e' },
  { id: 'wind', name: '강풍', icon: '🌪', desc: '바람이 사람과 발사체를 밀어요', col: '#c8f0ff' },
  { id: 'quake', name: '지진', icon: '🫨', desc: '땅이 흔들리고 돌이 떨어져요', col: '#c8a060' },
  { id: 'supply', name: '보급', icon: '📦', desc: '아이템 상자가 한꺼번에 떨어져요', col: '#7aff8a' }
];
export const EVENT_MAP = {}; EVENTS.forEach((e) => { EVENT_MAP[e.id] = e; });
export const FREQ = [['low', '적게 (25~35초)'], ['mid', '보통 (15~25초)'], ['high', '많이 (8~14초)']];

// ---------------------------------------------------------------- 설정
const CFG_KEY = 'sf2_cfg';
export const cfg = { rule: 'off', event: 'off', freq: 'mid' };
try { Object.assign(cfg, JSON.parse(localStorage.getItem(CFG_KEY) || '{}')); } catch (e) { /* 처음 */ }
export function saveCfg() { try { localStorage.setItem(CFG_KEY, JSON.stringify(cfg)); } catch (e) { /* 꽉 참 */ } }
// 고를 수 있는 값: 끄기 · 무작위 · 하나 고정
export const RULE_OPTS = [['off', '끄기'], ['random', '매 라운드 무작위 (룰렛)']].concat(RULES.map((r) => [r.id, r.icon + ' ' + r.name]));
export const EVENT_OPTS = [['off', '끄기'], ['random', '가끔 무작위']].concat(EVENTS.map((e) => [e.id, e.icon + ' ' + e.name]));

// ---------------------------------------------------------------- 색 팔레트 (업적으로 해금)
export const PALETTES = [
  { id: 'base', name: '기본', need: 0 },
  { id: 'gold', name: '황금', need: 4, color: '#e8b82a', aura: '#ffe27a' },
  { id: 'shadow', name: '그림자', need: 8, color: '#3a3448', aura: '#9a7aff' },
  { id: 'neon', name: '네온', need: 12, color: '#2affd0', aura: '#2affd0' },
  { id: 'rainbow', name: '무지개', need: 16, color: 'rainbow', aura: '#ffffff' }
];

// ---------------------------------------------------------------- 업적
// [id, 이름, 설명, 목표 수(1이면 한 번)]
export const ACHIEVEMENTS = [
  ['first_win', '첫 승리', '아무 대전이나 이기기', 1],
  ['perfect', '퍼펙트', '체력이 가득한 채로 라운드 이기기', 1],
  ['combo10', '10연타', '한 번에 10번 연속으로 때리기', 1],
  ['super10', '필살기 장인', '필살기 10번 쓰기', 10],
  ['revive_win', '역전의 용사', '부활해서 그 라운드 이기기', 1],
  ['hard_win', '고수', 'AI 어려움(또는 그 위)을 이기기', 1],
  ['all_chars', '모두와 친구', '기본 캐릭터 13명으로 한 번씩 이기기', 13],
  ['nuke_ko', '핵폭탄 마스터', '봄버의 핵폭탄으로 KO', 1],
  ['jackpot', '잭팟', '겜블러로 각성하기', 1],
  ['ride_ko', '로드킬', '탈것 박치기로 KO', 1],
  ['vb_win', '탈것 대전 승리', '탈것 대전에서 이기기', 1],
  ['race_win', '첫 우승', '탈것 레이스 1등', 1],
  ['race_5', '레이서', '탈것 레이스 5번 우승', 5],
  ['wave10', '버티기 달인', '웨이브 10 도달', 1],
  ['boss', '보스 격파', '보스전에서 이기기', 1],
  ['boss_fast', '스피드 사냥', '보스를 2분 안에 격파', 1],
  ['boss_solo', '혼자서도 거뜬', '1인으로 보스 격파', 1],
  ['mission10', '별 10개', '미션 별 10개 모으기', 10],
  ['mission30', '별 30개', '미션 별 30개 모으기', 30],
  ['roulette5', '룰렛 단골', '규칙이 걸린 라운드 5번 이기기', 5],
  ['mirror', '거울아 거울아', '미러 매치에서 이기기', 1],
  ['event_ko', '자연의 힘', '스테이지 사건(운석·용암·돌)으로 상대 KO', 1],
  ['maker', '창작자', '캐릭터 편집기로 캐릭터 저장', 1],
  ['mechanic', '정비사', '탈것 편집기로 탈것 저장', 1],
  ['wins50', '50승', '모든 모드에서 50번 이기기', 50]
];
export const ACH_MAP = {}; ACHIEVEMENTS.forEach((a) => { ACH_MAP[a[0]] = a; });

// ---------------------------------------------------------------- 미션 (캐릭터마다 4개, 별 3개)
//  kind: hits = 아무 공격 n번 · special = 특수기(특수 버튼 기술)로 n번 · combo = 한 콤보로 데미지 n · beat = AI(쉬움) 이기기
//  t2/t3: 별 2·3개 시간 (초) · beat 의 별 3개는 체력 70% 이상 남기기
export const MISSION_DEFS = [
  { kind: 'hits', n: 5, name: '공격 5번 맞히기', t2: 12, t3: 6, limit: 60 },
  { kind: 'special', n: 3, name: '특수기로 3번 맞히기', t2: 20, t3: 10, limit: 60 },
  { kind: 'combo', n: 150, name: '한 콤보로 데미지 150 이상', t2: 25, t3: 12, limit: 60 },
  { kind: 'beat', n: 1, name: 'AI(쉬움)를 이기기', t2: 30, t3: 0, limit: 99 }
];
