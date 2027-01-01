# 우신이 게임방 · 2027-01-01
[공개 런처](https://hamure-arcade.workspace-363283.chatgpt.site/) · [GitHub 연동 폴더](https://github.com/hamure/stickfighters/tree/main/arcade)

정적 HTML 게임 6개를 카드에서 선택해 새 탭으로 연다. 런처는 ChatGPT Sites에서 dist를 제공한다. 게임별 주소와 저장소가 다르다. GitHub의 arcade 폴더만으로 런처 전체를 배포할 수 없다.

## 작업별 파일 안내
| 작업 | Sites 소스 | 참고 |
| --- | --- | --- |
| 상단 메뉴, 검색, 즐겨찾기, 최근 실행, 숨김과 순서 | dist/index.html, room.js 및 style.css (모두 dist) | [요구사항](PRD.md) |
| 게임 등록, 소개, 미리보기, 실행 주소 | dist/games.js, dist/shots/, dist/room.js | [게임 목록](docs/games.md) |
| 프로필과 수동 최고 기록 | dist/records.js, dist/records-ui.js | [저장](docs/storage.md) |
| 모바일 분기와 입력 | dist/device.js, arcade/play.html, arcade/device.js, arcade/glass.js, arcade/glass.css | [조작](docs/controls.md) |
| 개발 규칙 및 이력 | [AGENTS.md](AGENTS.md) | [CHANGELOG.md](CHANGELOG.md) |

## 검증 및 배포 순서
- Sites 소스 루트에서 다음을 실행한다. 별도 번들 과정은 없다.
```sh
for f in dist/*.js arcade/*.js; do node --check "$f" || exit 1; done
cmp dist/device.js arcade/device.js
node tests/records.test.cjs
```
- GitHub 루트의 .github/workflows/glass.yml이 arcade/test.cjs를 실행한다. Pages에 조작기를 먼저 배포하고 각 게임에서 접근이 되는지 확인한 뒤 Sites를 갱신한다.
- 메뉴 전환, 한글 검색, 카드 상세·사진, 새 탭, 기록 재로드를 확인한다. PC 원본 링크와 모바일 조작기 링크를 구별한다.
- 장애 시 Sites 이전 버전을 다시 게시하면 기존 직접 실행 링크로 복귀한다. 조작기만 문제가 있으면 Pages 변경 커밋을 되돌린다. 저장소를 초기화할 필요가 없다.
