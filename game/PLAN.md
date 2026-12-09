# 스틱파이터즈 v2 (Phaser 3 + Fabric.js) 작업 메모

원본: /home/claude/game/game.js (v1, 단일 캔버스 엔진, 4261줄). v2는 /home/claude/sf2.

## 구조
- src/core: const, util, audio(합성 효과음+음성), controls(키 바인딩/게임패드), storage
- src/gfx/canvasAdapter.js: Canvas2D 비슷한 API를 Phaser Graphics 위에 구현 (전투 그리기 코드 이식용)
- src/data: poses, characters(DEFS/CINFO/히트 파라미터/BUSY/PREF/MOBT), difficulty(AI_LV)
- src/game: state(매치 상태 game), fighter, combat, spawn, entities(UPD), fx, world(업데이트/물리 브리지/아이템/부활/KO), wave, ai
- src/draw: fighters, entities, revive, worldRenderer
- src/stage: format(스테이지 JSON v2), builtins, textures(절차 텍스처, 편집기와 공유), store(localStorage), StageView(Phaser 오브젝트 + Arcade 정적 바디)
- src/scenes: Boot, Menu, Difficulty, Select, StageSelect, Keys, Fight(HUD 포함), EditorList, Editor
- src/editor: StageEditor(Fabric), standalone

## 물리
- 파이터마다 Arcade 바디(Zone, origin 0.5,1 → zone.x/y = 발 위치). 중력은 로직에서 vy += GRAV, body.velocity = v*60.
- 월드 자동 업데이트는 끄고(isPaused) 고정 스텝마다 singleStep() 직접 호출.
- 블럭 = 정적 바디(사방 충돌), 발판 = 위쪽만 충돌(checkCollision up만), 바닥/벽 = world bounds.
- 착지 판정 grounded()는 스테이지 플랫폼 목록(floorOf) 기반으로 유지.

## 진행
- [x] 코어/데이터/전투 로직 이식 (v1 손맛 유지: 프레임 데이터·판정·기술 동일)
- [x] 그리기 → Phaser Graphics 어댑터 (GfxCtx), 텍스트 풀
- [x] Phaser 장면 라우팅 (game.mode → 장면), 60Hz 고정 스텝
- [x] Arcade 물리 다리 (블럭 정적 바디, 단방향 발판, ↓ 내려가기, 벽 튕김)
- [x] 스테이지 v2 형식 + Fabric 렌더 + v1 저장 배경 자동 변환
- [x] 기본 스테이지 5개 (종이, 벽돌, 브릭 요새, 구름 정원, 밤의 성벽)
- [x] 배경 편집기 (Fabric) — 게임 안 / 따로 실행 둘 다
- [x] 1P(난이도 6단계)·2P·웨이브(1~2인)·리플레이·결과·키 설정·일시정지
- [x] 단일 HTML 빌드 (오프라인), 여러 파일 빌드
- [x] 캐릭터 편집기 (Fabric): 머리 장식·무기 그림, 새 기술 4종류, 기본 캐릭터 고치기/되돌리기, 캐릭터 선택 여러 줄
- 남은 아이디어: 움직이는 발판, 함정(가시·용암) 블럭, 배경 음악 레이어, 편집기 공유 코드(짧은 문자열)
