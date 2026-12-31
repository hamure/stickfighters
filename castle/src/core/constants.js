// =====================================================================
//  스틱파이터즈 : 캐슬 브레이크 — 물리 프로토타입
//  Phaser 3 (화면·입력·카메라) + Matter.js (블록·포탄·래그돌)
//  캐릭터 그림·포즈·무기·효과음·음성은 '스틱파이터즈' 본판에서 가져옴
// =====================================================================
var W = 1920, H = 1080, G = 1010, U = 36;          // 화면, 땅 높이, 블록 한 칸
var K = 0.42, KK = 0.3;                             // 전사 크기, 왕 크기
var GY = 1.7, GF = 0.001 * GY * (1000 / 60) * (1000 / 60); // 프레임당 중력 가속(px/frame²)
var STEP = 1000 / 60, DEG = Math.PI / 180;
var M = Phaser.Physics.Matter.Matter, Body = M.Body, Query = M.Query, Composite = M.Composite;
var FONT = "'Black Han Sans','Malgun Gothic','맑은 고딕','Apple SD Gothic Neo','Noto Sans KR','Noto Sans CJK KR',sans-serif";
var CAT = { GROUND: 1, BLOCK: 2, FIGHTER: 4, RAG: 8, BALL: 16, DEBRIS: 32, PROJ: 64, CANNON: 128, KING: 256, WALL: 512 };
var TEAMGROUP = [-1001, -1002];

