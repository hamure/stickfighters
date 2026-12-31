# 캐슬 브레이크 작업 지침

- 이 폴더만 캐슬 브레이크다. 저장소 루트의 index.html은 다른 게임이다.
- PROJECT.md의 파일 안내에서 관련 경로를 찾고 필요한 함수와 호출부만 읽는다. src/modules.json이 결합 순서다.
- 생성물 index.html, out/, 음성 src/voice.html, node_modules/를 일반 검색에서 제외한다. 예: `git grep -n 'saveUserLayout' -- 'src/*.js'` (castle 안에서 실행).
- src/ 원본을 최소 범위로 수정한다. 기존 두 스크립트의 함수 범위, 초기화 순서, 캐릭터 ID, 저장 키, 초대 주소와 네트워크 메시지 호환성을 지킨다.
- JS 파일 추가 시 src/modules.json에 한 번만 등록한다. 기존 파일의 마지막 개행을 유지한다. 공개 HTML을 손으로 편집하지 않는다.
- 변경 후 이 폴더에서 `python3 build.py --update`, `python3 build.py --check`, `node tests/rules.cjs`를 실행한다. Chromium 통합 검사는 `node tests/browser.cjs` 또는 GitHub Actions로 확인한다.
- 변경한 동작과 검증 결과·제약만 PROJECT.md에 짧게 기록한다. 답변에 번들 전체, 긴 diff, 테스트 로그 전체를 출력하지 않는다.
