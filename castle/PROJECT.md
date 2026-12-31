# 캐슬 브레이크 개발 안내

저장소에서 작업 범위는 `castle/`이다. 배포 위치는 [기존 게임 주소](https://hamure.github.io/stickfighters/castle/)이며 파일은 `castle/index.html`이다. 최상위 `index.html`, `game/`, `classic/`은 별도 게임이다.

## 기능별 파일 찾기

아래 경로는 `castle/src/` 기준이다. 세부 파일명과 결합 순서는 [modules.json](src/modules.json)에 있다.

| 작업 | 경로 |
| --- | --- |
| 기본값·도구·효과음·입력 | core/constants.js, utils.js, audio.js, input.js |
| 성 재질·배치·저장 API·건설 예산 및 수리 | castle/materials.js, layouts.js, storage-api.js, rounds.js |
| 충돌, 블록 접합·파괴, 래그돌 | physics/ |
| 전사 조작·피해·공성 무기·대포·아이템·AI | combat/ |
| 기본 캐릭터·포즈·명중·특수기 AI | fighters/base.js, poses.js, hits.js, ai.js, poses_add.txt |
| 볼트·메카·하야테·봄버 | chars2.js와 fighters/group1-* |
| 네이처·플레어·겜블러·워터 | fighters/group2-* |
| 레플리카·어쌔신·기본 3인의 추가 기술 | fighters/group3-* |
| 보스·웨이브·전적 | defense.js와 defense/ |
| 화면 효과·인물·성 그리기 | draw/ |
| 메뉴·업데이트 기록·전투 진행 | scenes/menu-state.js, patches.js, title.js, battle.js |
| 대전 입력·소리, 연결, 로비, 화면 송수신 | net.js와 net/ |
| 배경 편집·저장·되돌리기·건설·수리 | editor.js와 editor/ |
| 게임 부팅·문서 구조와 편집기 스타일 | game.js, shell.html, editor/panel.html, editor/style.css |

캐릭터 파일은 stats(수치), spawn(기술 생성), update(진행), draw(표시)로 구분한다. 게임과 편집기는 원래의 두 함수 범위를 각각 유지한다. 각 파일은 같은 범위에 순서대로 들어가므로 개별 파일을 브라우저에서 직접 실행하지 않는다. 음성은 src/voice.html에 있고 수정 대상일 때만 읽는다.

## 빌드와 검증

`castle/`에서 Python 3.9 이상과 Node.js 22 기준으로 실행한다.

```sh
python3 build.py                 # out/에 기존 이름의 단일 HTML 생성
python3 build.py --update        # 배포본 index.html도 갱신
python3 build.py --check         # 소스와 배포본의 바이트 일치 확인
python3 tests/build_test.py      # 모듈 목록과 빌드 파일 교체 실패 검사
node tests/rules.cjs             # 조립된 스크립트, 캐릭터, 저장 및 수리 검사
npm install --no-save --no-package-lock --ignore-scripts playwright@1.62.1
npx playwright install chromium
node tests/browser.cjs
```

기본 빌드는 저장소의 index.html에서 SHA-256으로 확인한 Phaser 3.80.1, Fabric.js 5.3.0, PeerJS 1.5.4만 재사용한다. 게임 코드, 편집기, 화면, 음성은 src/에서 다시 만든다. 배포본이 없으면 기존 방식으로 세 패키지를 정확한 버전으로 설치하고 `python3 build.py --installed --update`를 실행한다. 기존 HTML에서 임의로 게임 소스를 복구하지 않는다.

GitHub Actions의 [castle.yml](../.github/workflows/castle.yml)은 이 게임 또는 워크플로의 PR과 main 반영 시 실행한다. 배포본 일치 여부를 먼저 확인하고, 검증 후 CastleBreak 아티팩트를 만든다. 부모 커밋에 배포본이 있으면 그 버전에서 저장한 뒤 새 버전에서 다시 연다. 배포본이 오래됐으면 --update로 갱신해 소스와 함께 커밋한다. 워크플로 자체는 저장소에 쓰거나 사이트를 배포하지 않는다.

## 저장·통신 호환성

- `sfcb_layouts_v1` 사용자 배경 배열, `sfcb_default_v1` 수정한 기본 배치, `sfcb_layout_sel` 선택 ID. 구형 배경의 catapults와 rams 생략을 허용한다. JSON 교환 시 stickfighters-castle 식별자를 유지한다.
- `sfcb_opts` 건설·폐허·협동 설정, `sfcb_records_v1` 보스 피해량·생존 시간·최고 웨이브, `sfg_keys_v1` 본편과 공유하는 키 배치. `sfcb_t`는 저장 가능 여부를 확인하는 임시 키다.
- 저장은 브라우저 localStorage를 사용한다. 기기·프로필·접속 주소가 달라지면 저장소가 달라질 수 있다. Git 백업에 플레이어의 로컬 데이터는 포함되지 않는다.
- PeerJS 버전 식별자 castle-1, 방 접두사 sfcastle-v1-, 초대 매개변수 room 유지. 브라우저 테스트는 두 페이지 사이에 모의 전송을 사용한다. 공개 중계 서버 및 실제 원격 기기는 별도 검증 대상이다.

## 2026-12-31 구조 개선

- [원본 백업](https://github.com/hamure/stickfighters/tree/backup/castle-pre-modular-20261231/castle) 기준 커밋 c3e1bb2. 게임 JS 5개를 69개로 분리하고 빌드 스크립트에서 HTML과 CSS를 분리했다.
- 원본과 재빌드한 HTML 2,562,632바이트 일치. SHA-256 `8305108d33afa8643be1cac422cddee5ce1d9c2ec147116f8f17f67c6ea235e3`. 게임 규칙·저장 형식·배포 경로 변경 없음.
- Node 검사 통과. 13개 캐릭터, 웨이브, 수리, 6개 저장 키, 과거 배경과 저장 차단 환경을 검사했다.
- [Chromium 자동 검사 통과](https://github.com/hamure/stickfighters/actions/runs/52924082309). 같은 주소에서 저장 후 재빌드본으로 교체, 편집기 저장·건설·일시정지·복귀, AI·2인·관전·보스·웨이브 전투 진입, 두 페이지 간 모의 화면 및 입력 전송, 844×390 오프라인 실행을 확인했다. 기기 실측이나 공용 중계 서버 대전은 포함하지 않았다.


## 2026-12-31 저장 안정성과 메뉴 성능 개선

- 저장 공간이 부족해도 사용자가 방금 편집한 배경과 선택값을 현재 탭에서 유지한다. 저장 실패 시 JSON 복사를 안내한다. 저장 공간을 확보한 뒤 다시 저장하면 영구 저장된다. 새로고침 전에는 반드시 저장 성공 또는 JSON 복사를 확인한다.
- 선택한 배경의 삭제 시 기본 배경으로 선택값도 갱신한다. 배경 이름과 기록은 메뉴에서 재사용하고, 저장·선택·외부 탭 변경·메뉴 진입 시 갱신한다. 600회 연속 메뉴 조회에서 저장소 읽기 4회 확인.
- 빌드 파일은 임시 파일에 쓴 뒤 교체한다. 모듈 중복·누락·순환 및 교체 실패 테스트와 저장 용량 부족·재시도 검사를 추가했다. PR과 main에만 자동 검사를 걸어 PR 브랜치 중복 실행을 줄였다.
- 이전 구조 분리 단계 이후 위 동작을 수정해 배포본이 달라졌다. 저장 키 및 JSON 형식, 전투 규칙, 배포 URL은 유지한다. Node·Python 검사 통과. [브라우저 검사 결과](https://github.com/hamure/stickfighters/pull/1/checks).
