# 스틱파이터즈 작업 지침

- 루트 v2, classic, castle은 별도 게임이다. castle 작업에는 castle/AGENTS.md와 해당 PROJECT.md를 따른다.
- 먼저 PROJECT.md의 경로 표를 보고 필요한 조각만 검색한다. 배포 HTML, 음성 데이터, dist, 생성된 대형 파일을 통째로 읽거나 직접 편집하지 않는다.
- modules/parts.json에 등록된 출력은 modules 아래 조각을 고치고 node tools/parts.cjs 로 다시 만든다. 조각은 순서대로 이어지는 코드라 개별 import를 추가하지 않는다. 그 밖의 코드는 기존 ES 모듈에서 수정한다.
- 저장 키, 캐릭터·스테이지 ID, 온라인 입력 순서와 버전 규칙을 유지한다. 저장 형식 변경 시 변환과 예전 데이터 회귀 검사를 함께 넣는다.
- 생성된 소스와 배포 대상까지 확인하고 요청 범위만 커밋한다. 빌드, 테스트와 미검증 항목을 PROJECT.md에 간단히 남긴다. 배포 요청 없이 update.ps1을 실행하지 않는다.
