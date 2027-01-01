# 게임 등록과 연동
실행 주소의 기준은 Sites 루트와 https://hamure.github.io 이다. 게임별 최고 기록은 모두 높은 값이 우선한다.

| id | 게임 | 기본 경로 | 기록 | 글래스 |
| --- | --- | --- | --- | --- |
| castle | 캐슬 브레이크 | Pages /stickfighters/castle/ | 웨이브 | 지원 |
| sky | 스카이 에이스 | Pages /sky-ace/ | 점수 | 자체 조작 |
| farm | 리틀팜 | Sites /play/farm/ | 수확 횟수 | 자체 조작 |
| ocean | 오션 피쉬 | Sites /play/ocean/ | 최고 보유 금액(원) | 자체 조작 |
| v2 | 스틱파이터즈 2 | Pages /stickfighters/ | 웨이브 | 지원 |
| classic | 스틱파이터즈 클래식 | Pages /stickfighters/classic/ | 연승 | 지원 |

## 추가 및 업데이트
1. dist/games.js 객체에 고유 id, title, url, tag, players, line, intro, hint, shots를 지정한다. dist/records.js의 metrics에 같은 ID와 단위, 안내를 추가한다.
2. dist/shots에 가로세로 16:9 JPG를 두 장 이상 넣는다. shots는 확장자 없는 이름과 대체 설명의 쌍이다. 리틀팜은 예외로 샌드박스 안에서 예시 화면을 만든다.
3. 리틀팜·오션 피쉬는 원본 프로젝트에서 테스트한 단일 HTML을 기존 경로의 index.html에 교체한다. GitHub 원본 수정만으로 Sites 복사본이 바뀌지 않는다.
4. 일반 링크는 원래 출처를 유지한다. 모바일 전용 실행은 room.js의 playURL과 glass.js의 routes 모두에 등록해야 한다. 외부 입력 URL을 iframe에 그대로 사용하지 않는다.
5. 카드·사진·설명, 실행, 기록 단위, 기존 즐겨찾기 복원, 모바일 가로와 세로를 확인한다.
