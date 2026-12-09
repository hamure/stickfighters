# 스틱파이터즈 (Stick Fighters)

막대인간 대전격투 게임. 브라우저에서 바로 실행돼요.

**바로 하기: https://hamure.github.io/stickfighters/**

**공성전 물리 게임 「캐슬 브레이크」: https://hamure.github.io/stickfighters/castle/** (자세한 내용은 `castle/README.md`)

- 캐릭터 14명 · 1인(AI) · 2인 · 웨이브 · 보스전 · 탈것 대전/레이스 · 미션 · 업적 · 특별규칙(규칙 룰렛 · 스테이지 사건)
- 🌐 **네트워크 대전** · 캐릭터 편집기 · 배경 편집기 · 키보드/패드(닌텐도 프로컨) 설정

## 네트워크 대전
1. 메뉴에서 **🌐 네트워크 대전 → 방 만들기**를 누르면 6자리 코드가 나와요.
2. 코드를 친구에게 알려 주거나 **초대 링크 복사**로 링크를 보내요 (`https://hamure.github.io/stickfighters/?room=코드`).
3. 친구가 링크를 열거나 코드를 입력하면 연결되고, 캐릭터 고르기부터 시작해요.

- 방을 만든 사람(호스트·1P)의 컴퓨터가 게임을 계산하고, 손님(2P)은 화면을 받아서 함께 해요. 손님은 자기 1P 키(WASD · F G H R)나 패드로 조작해요.
- 두 사람의 게임 버전이 같아야 해요. 업데이트 뒤에는 둘 다 새로고침(F5)해 주세요.
- 회사·학교 내부망처럼 외부 연결이 막힌 곳에서는 연결되지 않을 수 있어요.

## 사이트 업데이트
- **완성된 HTML 받았을 때:** Claude가 준 `스틱파이터즈.html`을 `업데이트.bat` 위로 끌어다 놓기 → index.html 교체 · 커밋 · 올리기
- **소스로 새로 만들 때:** `업데이트.bat` 더블클릭 (Node.js 필요 · `game` 폴더 소스로 빌드)

## 파일 구성
- `index.html` — 게임 (이 파일 하나로 실행)
- `game/` — 게임 소스 (Phaser 3 · ES 모듈). `npm ci` 후 `node build.mjs` → `game/dist/`에 게임·캐릭터 편집기·배경 편집기 HTML 생성
- `classic/` — 예전 한 파일 버전 (https://hamure.github.io/stickfighters/classic/) 과 그 온라인 빌드 스크립트
- `update.ps1`, `업데이트.bat` — 사이트 업데이트 스크립트
