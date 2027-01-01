# 우신이 게임방 개발 지침
1. PROJECT.md에서 수정할 파일을 찾고 해당 기능과 관련 문서만 읽는다. 이미지, 게임 HTML 전체, 음성 데이터는 기본 검색에서 제외한다.
2. 게임 추가는 docs/games.md, 입력은 docs/controls.md, 저장은 docs/storage.md부터 읽는다. 제품 동작을 바꿀 때 PRD.md도 맞춘다.
3. Sites 루트가 런처 원본이다. GitHub hamure/stickfighters의 arcade/는 문서와 조작기 사본이다. GitHub arcade/play.html 기준 상대 경로를 유지한다. dist/device.js와 arcade/device.js는 동일해야 한다.
4. 게임 ID, 기존 URL, 저장 키와 스키마를 유지한다. 변경 전 이전 커밋과 백업을 확보한다. 저장 형식이 바뀌면 이전 데이터로 변환 및 재로드 테스트를 추가한다.
5. 게임 자체 수정은 각 원본 저장소 지침을 따른다. 비공개 게임 소스, 실제 사용자 저장값, 인증정보는 공개 저장소에 복사하지 않는다.
6. PROJECT.md의 관련 검사를 실행하고 CHANGELOG.md에 변경 범위와 한계를 남긴다. 배포 후 공개 주소에서 확인한다.
