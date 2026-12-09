# 스틱파이터즈 : 캐슬 브레이크

스틱파이터즈 캐릭터 13명으로 하는 공성전 물리 게임 (Phaser 3 + Matter.js 래그돌 + Fabric.js 배경 편집기).

모드: 1인 vs AI · 2인 대전 · AI 관전 · **보스전** · **웨이브** (보스전·웨이브는 혼자 / AI와 협동 / 2인 협동 / AI 관전)

**바로 하기: https://hamure.github.io/stickfighters/castle/**

- `index.html` — 게임 (이 파일 하나로 실행, 라이브러리 포함 · 오프라인 가능)
- `src/game.js` — 게임 본체 · `src/chars2.js` — 추가 캐릭터 · `src/editor.js` — 배경 편집기 · `src/defense.js` — 보스전·웨이브 · `src/voice.html` — 음성
- 다시 만들기: `npm install phaser@3.80.1 fabric@5.3.0` 후 `python3 build.py` → `out/` 폴더에 HTML 생성
