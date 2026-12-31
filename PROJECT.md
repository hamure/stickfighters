# 스틱파이터즈 v2와 클래식

| 기능 | 수정할 파일 |
| --- | --- |
| v2 캐릭터 편집기 | modules/CharEditor의 graphics, templates, canvas, tabs, tools, panels, preview, storage 등 |
| v2 배경 편집기 | modules/StageEditor의 stage, transform, transfer, library, panel 등 |
| v2 탈것 | modules/vehicle의 mount, control, hit, flight, weapons, slam, land, install |
| v2 일반 전투, 장면, 키와 패드 | game/src/game, scenes, screens, core/controls.js |
| 클래식 화면과 전투 | modules/classic의 menu, select, input, fighter, round, revive, drawing, hud 등 |
| 클래식 온라인 | modules/online의 connection, lobby, lockstep, resync와 classic/src/build.js의 삽입 지점 |
| 캐슬 브레이크 | castle/PROJECT.md |

## 조립과 실행

Node 22 기준이다. 저장소 루트에서 node tools/parts.cjs 를 실행한 뒤 node tools/parts.cjs --check 로 55개 조각의 누락·중복, 문법, 5개 기존 경로의 생성 결과를 검사한다. 원래 소스 경로는 기존 도구와 직접 import를 위해 유지한다. 조각과 변경된 출력물을 함께 커밋한다.

- v2는 npm ci --prefix game 후 npm run --prefix game build 를 실행한다. game/dist에 게임과 편집기 2개의 단일 HTML을 만든다. 배포 승인이 있는 경우에만 스틱파이터즈.html을 루트 index.html로 복사한다.
- 클래식은 node classic/src/build.js 로 classic/index.html을 만든다. 별도 경로를 인수로 줄 수 있다. 원본과 온라인 코드에서 버전을 계산하므로 불필요한 공백 변경을 피한다.
- .github/workflows/web-games.yml 에서 생성 결과와 클래식 배포본을 비교하고 Chromium으로 두 게임, 두 편집기와 캐슬을 실행한다. node tools/browser.cjs 는 격리된 컨텍스트에서 저장한 사용자 키로 캐릭터를 선택하고 전투에 진입한다. 원격 사용자와의 통신과 물리 게임패드는 별도 검증한다.

## 호환 기준

- 공통 sfg_keys_v2의 b와 a 배열, 클래식의 sfg_keys_v1 호환 경로, v2의 sf2_pad, sf2_chars, sf2_stages, sfg_stages 이전 로직을 유지한다. 같은 브라우저 출처에서 두 게임의 키 설정은 계속 공유된다.
- 8d26bc7 기준 원래 5개 소스와 클래식 HTML이 조립 결과와 바이트 단위로 일치한다. 클래식 온라인 버전은 sf-online-e89089be다.
- 변경 전 backup/pre-v2-classic-modules-20261231을 보존한다. Git 백업에는 개인 브라우저의 플레이 기록이 포함되지 않는다.
