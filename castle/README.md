# 스틱파이터즈 : 캐슬 브레이크

스틱파이터즈 캐릭터 13명으로 하는 공성전 물리 게임 (Phaser 3 + Matter.js 래그돌 + Fabric.js 배경 편집기).

## 네트워크 대전
1. 처음 화면에서 **N** (또는 오른쪽 위 '네트워크 대전' 클릭) → **방 만들기** → 6자리 코드가 나와요.
2. 친구에게 코드나 **초대 링크**(`https://hamure.github.io/stickfighters/castle/?room=코드`)를 보내요.
3. 친구가 코드를 넣고 **참가하기** → 친구가 2P가 돼요 (호스트가 모드·배경 선택, 친구는 ← →로 자기 캐릭터 선택).
4. 2인 대전 · 보스전/웨이브 2인 협동에서 함께 싸워요. 방장 컴퓨터가 계산하고, 친구 화면에는 방장 화면이 그대로 전송돼요.

모드: 1인 vs AI · 2인 대전 · AI 관전 · **보스전** · **웨이브** (보스전·웨이브는 혼자 / AI와 협동 / 2인 협동 / AI 관전)

**바로 하기: https://hamure.github.io/stickfighters/castle/**

- `index.html` — 게임 (이 파일 하나로 실행, 라이브러리 포함 · 오프라인 가능)
- `src/game.js` — 게임 본체 · `src/chars2.js` — 추가 캐릭터 · `src/editor.js` — 배경 편집기 · `src/defense.js` — 보스전·웨이브 · `src/net.js` — 네트워크 대전(PeerJS) · `src/voice.html` — 음성
- 다시 만들기: `npm install phaser@3.80.1 fabric@5.3.0 peerjs@1.5.4` 후 `python3 build.py` → `out/` 폴더에 HTML 생성
