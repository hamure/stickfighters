# 브라우저 저장 계약
| 출처와 키 | 범위 | 읽고 쓰는 코드 |
| --- | --- | --- |
| Sites / woosin.room.v1 | stars, recent, hidden, order. 이전 theme는 무시한다. 모든 프로필이 공유한다. | dist/room.js |
| Sites / woosin.records.v1 | 플레이어, 현재 선택, 게임별 최고값과 실행 횟수 | dist/records.js, records-ui.js |
| Sites / littlefarm.v1, littlefarm.v1.skin | 농장과 스킨 | 리틀팜 |
| Sites / oceanfish.slots.v2 | 저장 4칸. 이전 oceanfish.v1 단일 저장을 첫 칸으로 이전 | 오션 피쉬 |
| hamure.github.io / sfg_keys_v2, sfg_keys_v1 | 스틱파이터즈 키 배치 | 원본 게임이 관리하며 조작기는 읽기만 한다. |

점수는 0부터 999999999까지의 정수로 직접 입력한다. 최고값과 동점 순위는 게임별로 계산한다. 브라우저·사이트 출처가 다르면 같은 이름의 프로필도 자동으로 연결되지 않는다. 사이트 데이터를 삭제하면 로컬 기록을 잃을 수 있다. 프로필 전환은 개별 게임의 세이브를 바꾸지 않는다.

테스트에는 임시 브라우저 또는 가상 저장값을 쓴다. 기존 키가 없는 경우, 이전 5개 게임의 기록, 잘못된 입력, 동점, 낮은 점수 재입력, 새로고침과 전환을 검사한다. 실제 저장값을 Git에 넣지 않는다.
