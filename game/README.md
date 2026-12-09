# 스틱파이터즈 v2 (Phaser 3 + Fabric.js)

2인용 막대 인간 대전 격투 게임. 게임 엔진은 **Phaser 3**, 배경 편집기는 **Fabric.js 6** 입니다.
인터넷 없이(내부망) 돌아가도록 모든 라이브러리를 한 파일에 넣은 버전도 함께 만듭니다.

## 바로 실행

| 파일 | 설명 |
|---|---|
| `dist/스틱파이터즈.html` | 게임 (한 파일, 오프라인). 처음 화면의 **배경 편집**에서 편집기도 열 수 있어요 |
| `dist/배경편집기.html` | 배경 편집기만 따로 (한 파일, 오프라인) |
| `dist/캐릭터편집기.html` | 캐릭터 편집기만 따로 (한 파일, 오프라인) |
| `dist/index.html`, `dist/editor.html`, `dist/chareditor.html` + `dist/assets/` | 여러 파일 버전 (웹 서버에 올릴 때) |

> HTML 파일들을 **같은 폴더**에 두면 크롬에서는 저장한 배경을 서로 공유해요. 다른 PC로 옮길 때는 편집기의 **내보내기(JSON)** → **가져오기** 를 쓰세요.

## 다시 빌드하기

```bash
npm install
npm run build        # 압축 빌드
npm run build:dev    # 디버깅용(압축 안 함)
npm run lint         # 정의 안 된 이름 검사
```

## 폴더 구조

```
src/
  main.js                Phaser 설정·장면 목록
  core/                  상수, 유틸, 소리(합성 효과음+음성), 입력(키 바인딩·게임패드)
  gfx/                   Canvas2D 비슷한 그리기 API → Phaser Graphics (막대 인간·이펙트 그리기용)
  data/                  자세(poses), 캐릭터·기술 데이터(characters)
  game/                  전투 규칙: 파이터·기술, 판정(combat), 기술 생성(spawn), 투사체/이펙트(entities),
                         월드 진행(world), 물리 다리(physics, Arcade), 웨이브, AI
  draw/                  그리기: 파이터, 이펙트, 부활 장면, HUD, 전투 렌더러(world)
  stage/                 스테이지: 그림(art), Fabric 클래스(fabricKit), 목록·저장·불러오기(library)
  scenes/                Phaser 장면: Boot, Menu, Diff, Select, Keys, StageSelect, Fight, Editor
  screens/               메뉴·선택·키 설정·결과 화면 그리기
  editor/                Fabric.js 배경 편집기(StageEditor)·캐릭터 편집기(CharEditor) (게임 안·따로 실행 공용)
  chars/                 캐릭터 목록(roster: 저장·적용·기술 정의), 그림 그리기(shapes)
assets/vo/               음성 클립(mp3) → 빌드 때 src/generated/voices.js 로 들어감
```

## 스테이지 파일 형식 (JSON)

```json
{ "format": "stickfighters-stage", "version": 2,
  "stage": { "id": "...", "name": "내 배경", "base": "brick", "fabric": { "objects": [ ... ] } } }
```

- `fabric` 은 Fabric.js `canvas.toObject()` 결과 그대로입니다.
- 게임 규칙은 오브젝트의 사용자 속성으로 정해요.
  - `sfKind: "block"` 블럭(사방 충돌, Arcade 정적 바디) · `"floor"` 발판(위쪽만 충돌) · `"spawn"` 시작 위치(`sfLabel` P1/P2)
  - `sfLayer: "front"` 장식은 캐릭터 앞에 그려짐 (기본은 뒤)
- 게임은 `fabric.StaticCanvas` 로 오브젝트를 그려 Phaser 텍스처로 쓰고, 블럭/발판은 Arcade 정적 바디로 만듭니다.

## 확장 방법

- **새 캐릭터**: `src/data/characters.js` 의 `DEFS`(기술 프레임·판정), `CINFO`(이름·색·설명), `CHARS` 에 추가.
  특수기·필살기의 투사체/이펙트는 `src/game/spawn.js`(만들기)와 `src/game/entities.js`(움직임), `src/draw/entities.js`(그림)에 같은 이름으로 추가.
- **새 스테이지 요소**: `src/stage/fabricKit.js` 에 Fabric 클래스를 만들고(`sfKind`), `renderStage()` 에서 게임 정보로 바꾼 뒤 `src/game/physics.js` 에서 바디로 만들면 됩니다.
- **새 바탕 테마**: `src/stage/art.js` 의 `BASES` 와 `drawBase()`.

## 캐릭터 파일 형식 (JSON)

```json
{ "format": "stickfighters-char", "version": 1,
  "char": { "id": "c...", "builtin": false, "base": "ice", "name": "닌자걸", "color": "#ff5ad2",
            "head": { "shapes": [ ... ] }, "weapon": { "mode": "art", "shapes": [ ... ] },
            "skills": { "s": { "kind": "shot", "dmg": 60, "effect": "poison", ... }, "us": null, "ds": null } } }
```

- `base` 캐릭터의 동작(걷기·약/강공격·필살기)을 그대로 쓰고, `skills` 에 있는 칸만 새 기술로 바꿔요.
- `builtin: true` 이면 기본 캐릭터(`id` = 기본 캐릭터 키)를 고친 내용이에요.
- 그림(`shapes`)은 편집기가 Fabric 도형을 다각형으로 바꾼 것이라 게임은 Fabric 없이 그려요. `fabric` 에는 다시 고칠 때 쓰는 Fabric JSON이 들어 있어요.
- 기술 종류: `shot`(발사) · `drop`(낙하) · `rise`(솟음) · `burst`(폭발). 효과: `launch` `knock` `freeze` `poison` `stun` `pull` `blast`.
