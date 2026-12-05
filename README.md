# 스틱파이터즈 (온라인)

2인용 막대인간 대전격투 게임입니다. 한 컴퓨터에서 둘이 하거나, 인터넷으로 친구와 1:1 온라인 대전을 할 수 있어요.

**바로 하기: https://hamure.github.io/stickfighters/**

## 온라인 대전
1. 두 사람 모두 위 주소를 크롬이나 엣지로 엽니다.
2. 한 명은 **온라인 대전 → 방 만들기**를 고르고, 화면에 나온 5자리 코드를 친구에게 알려 줍니다.
3. 친구는 **온라인 대전 → 방 참가하기**에서 코드를 입력합니다.

조작은 왼손 세트(WASD · F G H R · 왼쪽 Shift)나 오른손 세트(방향키 · 숫자패드 1 2 3 · Enter · 오른쪽 Shift) 중 편한 쪽을 쓰면 됩니다.

## 파일 구성
- `index.html` — 게임 (이 파일 하나로 실행됩니다)
- `src/original.html` — 온라인 기능을 넣기 전 원본
- `src/net.js` — 온라인 대전 코드 (PeerJS/WebRTC, 입력 지연 락스텝)
- `src/build.js` — 원본 + `net.js`로 `index.html`을 만드는 스크립트: `cd src && node build.js ../index.html`
- `src/serve.js` — 테스트용 로컬 서버 (http://localhost:8765)
