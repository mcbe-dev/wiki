# Keyring · 태그로 조합 배우기

Windows 정식판 1.26.71.1 로컬 평지 서바이벌에서 4개 월드로 나눠 실행했다. 명령 허용, LAN·멀티플레이·실험 기능 끔, 월드마다 행동 팩 하나, 클래식 UI, 한국어, 키보드와 마우스다. [측정값](../results/keyring.json)의 `fresh`와 `base`는 각각 새 플레이어로 시작했다. 일반판과 제한판도 별도 월드다. 조합의 ID는 `keyring:`으로 시작한다.

## 일반판과 제한판

저장소 루트에서 Node.js 22 이상과 설치된 의존성을 쓴다. 출력 디렉터리는 아직 없는 경로로 지정한다.

```sh
node trials/addon-runtime/keyring/build.mjs build/keyring
node trials/addon-runtime/keyring/build.mjs build/keyring-limited grants
node --test scripts/keyring.test.mjs
```

`Keyring.mcpack` 또는 `KeyringLimited.mcpack` 중 **하나만** 가져와 활성화한다. 두 팩의 조합과 아이템 ID는 같다. 일반판은 스크립트를 쓰지 않는다. 두 팩 모두 매니페스트 최소 엔진 1.26.70이다. 제한판과 아래 실험판은 안정판 `@minecraft/server` 2.12.0을 쓴다.

| 얻는 물건 | 2×2 임의의 두 칸에 하나씩 | 조합을 배우는 계기 |
| --- | --- | --- |
| 진열대 `post` | 막대기, 벽돌 아이템 | 벽돌 아이템 |
| 호박색 증표 `amber` | 막대기, 금 조각 | 금 조각 |
| 푸른 증표 `blue` | 막대기, 청금석 | 청금석 |
| 이름표 `label` | 종이, 실 | 위 세 물건 중 하나의 ID |
| 책 `journal` | 종이, 가죽 | 증표의 아이템 태그 `keyring:trail` |

**일반판**에서 `recipesunlock=true`, `dolimitedcrafting=false`로 다음 순서를 확인했다.

1. [재료 네 개](../../../static/img/design/addon-runtime/keyring/demoKit.png)를 준비하고 [진열대](../../../static/img/design/addon-runtime/keyring/postShown.png)를 만들어 [인벤토리에 넣었다](../../../static/img/design/addon-runtime/keyring/postTaken.png). 벽돌을 얻을 때 `post`, 진열대를 얻을 때 `label`이 열렸다. [이름표 조합](../../../static/img/design/addon-runtime/keyring/labelShown.png)을 만들고 [진열대와 이름표](../../../static/img/design/addon-runtime/keyring/labelMade.png)를 같이 보유했다.
2. 금 조각을 얻고 [호박색 증표](../../../static/img/design/addon-runtime/keyring/amberShown.png)를 만들어 [가져가니](../../../static/img/design/addon-runtime/keyring/amberTaken.png) `journal`이 열렸다. [책 조합](../../../static/img/design/addon-runtime/keyring/demoBook.png)을 만든 뒤 [증표, 진열대, 책, 이름표](../../../static/img/design/addon-runtime/keyring/demoDone.png)가 모두 남았다. 다른 조합도 같은 결과 아이콘을 쓸 수 있으므로 아이콘만 보고 조합 ID를 판단하지 않았다.

**제한판**에서 `recipesunlock=true`, `dolimitedcrafting=true`로 시작했다. [스크립트](grant.js)는 인벤토리 변경 시 들어온 스택과 최초 입장 다음 실행 시점의 인벤토리를 살핀다. 증표는 아이템 태그, 진열대는 기본 블록 순열의 태그를 사용한다. 이것은 이 팩의 다섯 조합만 대상으로 한 예제다. 다른 팩도 같은 태그를 쓰면 추가로 지급될 수 있다. 월드 전체의 제작 제한을 켜면 바닐라 진행을 위한 지급 방법은 별도로 준비해야 한다.

1. [청금석 등 재료](../../../static/img/design/addon-runtime/keyring/grantKit.png)를 얻었을 때 `blue`가 지급됐다. [종이와 가죽](../../../static/img/design/addon-runtime/keyring/bookLocked.png)을 넣어도 아무것도 나오지 않았다.
2. 두 재료를 빼고 [푸른 증표](../../../static/img/design/addon-runtime/keyring/tokenShown.png)를 만들어 [인벤토리에 넣었다](../../../static/img/design/addon-runtime/keyring/tokenTaken.png). `label`과 `journal`을 받아 [같은 재료를 다시 넣자](../../../static/img/design/addon-runtime/keyring/bookUnlocked.png) 책이 나왔다. [책을 가져갔다](../../../static/img/design/addon-runtime/keyring/bookMade.png).
3. 증표가 있는 상태에서 `/recipe take @s keyring:journal`로 책 조합만 회수했다. [월드를 나갔다가 다시 들어오니](../../../static/img/design/addon-runtime/keyring/returnedGrant.png) 처음 받은 조합은 `label`, `blue`였고 곧바로 `journal`이 추가됐다. 이 방식에서는 의도적으로 회수한 조합도 증표가 남아 있으면 다시 지급된다.

## 태그를 아이템 목록으로 바꾸기

```sh
node trials/addon-runtime/keyring/expand.mjs build/keyring/behavior_packs/Keyring keyring:trail
```

[변환기](expand.mjs)는 `items/`와 `blocks/` 아래의 표준 JSON 파일을 재귀적으로 읽고 최상위 컴포넌트에서 태그에 속한 ID를 찾아 정렬·중복 제거한 `unlock` 필드를 출력한다. 입력 파일은 바꾸지 않는다. [일반판 빌드](build.mjs)는 같은 함수를 호출해 `label`에 세 ID를 넣는다. 블록의 `minecraft:tags` 배열과 예전 `tag:...` 형식을 읽는다. 아이템의 `minecraft:tags.tags`도 읽는다. 주석이 들어간 JSON, 순열별 태그, 별도 아이템을 갖지 않는 블록, 다른 팩의 그룹 구성은 자동 처리하지 않는다. 자체 팩에서 아이템으로 얻을 수 있는 ID만 넣는다.

## 실험판의 비교 절차

**별도 일회용 월드만 사용한다.** 실험판의 `kit`은 플레이어 소지품을 비우고, `take`는 조합을 실제로 회수한다. 실험 명령은 플레이어 한 명일 때만 받는다. 일반판과 제한판에는 이 명령이 없다.

```sh
node trials/addon-runtime/keyring/build.mjs build/keyring-lab lab
node trials/addon-runtime/keyring/survival.mjs build/keyring-lab PATH_TO_CLOSED_CREATIVE_FLAT_WORLD build/KeyringA.mcworld
node trials/addon-runtime/keyring/survival.mjs build/keyring-lab PATH_TO_CLOSED_CREATIVE_FLAT_WORLD build/KeyringB.mcworld
```

[월드 생성기](survival.mjs)는 명령 허용, 멀티플레이·LAN·실험 끔인 닫힌 크리에이티브 평지 월드의 설정을 복사한다. 기존 플레이어와 데이터베이스는 복사하지 않는다. 시작 옵션은 기본 `normal` 외에 `limited`(두 규칙 켬), `off`(두 규칙 끔), `both`(`recipesunlock`만 끔)가 있다. 위 일반판과 제한판도 같은 도구에 해당 팩 디렉터리와 `normal` 또는 `limited`를 지정해 만들 수 있다.

아래 실험 입력은 각각 `/scriptevent keyring:lab ` 뒤에 붙인다. [실험 스크립트](lab.js)의 응답이 도착한 뒤 다음 입력을 보낸다. 물건 지급 후 해금을 확인하기 전 최소 1초 정도 기다린다.

- 첫 월드에서 `put amber`, `list`, `take`, `take`, `give`, `give`, `take`를 순서대로 보냈다. 빈 플레이어의 초기 해금에는 항상 열린 조합 세 개가 있었다. 증표 추가 직후 `label`, `tag`, `old`, `specific` 네 조합이 추가됐다. 조건부 조합의 첫 회수 성공 수는 1, 재회수는 0이었다. 항상 열린 세 조합은 회수 직후 다시 지급됐다. 없는 ID `missing`도 0이므로 그 값 하나만으로 조건부 잠금을 판정하지 않는다.
- 두 번째 월드에서 `list`, `take`로 빈 상태를 확인한 뒤 `put post`, `take`를 실행했다. 이어 `kit`, `put oak`, `take`를 실행하고, `oak`를 `blue`로 바꿔 반복했다. `post`는 블록 태그만, `oak`는 판자 아이템 태그만 가졌다. 모든 시험에서 `never`는 네더의 별이 없어 잠겨 있었다.
- 같은 월드에서 매번 `kit`으로 비우고 `/gamerule recipesunlock true`와 `/gamerule dolimitedcrafting false`의 두 값을 순서대로 (켬, 끔), (켬, 켬), (끔, 켬), (끔, 끔)으로 바꿨다. 각 조합에서 `list`, `put amber`, `take`, `give tag`, `take tag`를 실행했다. `list`의 값으로 적용을 확인했다. 클라이언트가 일시 정지된 동안 밀린 입력은 버리고 정지 해제 후 소지품과 조합을 초기화한 뒤 다시 측정했다.
- 두 규칙을 (켬, 끔)으로 되돌렸다. `kit paper stick`, `take tag`로 해당 조합이 잠겼음을 확인하고 [쿠키를 직접 만들었다](../../../static/img/design/addon-runtime/keyring/manual.png). [쿠키를 가져간 뒤](../../../static/img/design/addon-runtime/keyring/manualMade.png) `list`에서 쿠키 하나를 확인했고 `take tag`는 1이었다.
- 제한을 켠 뒤 `kit paper stick`, `take tag`로 똑같이 시작했다. [결과가 없었다](../../../static/img/design/addon-runtime/keyring/fixedLocked.png). 제작 화면을 열어 둔 채 Bedrock MCP로 같은 플레이어의 `give tag`를 실행했다. [결과는 여전히 비어 있었다](../../../static/img/design/addon-runtime/keyring/liveGrant.png). [막대기를 한 칸 옮겨](../../../static/img/design/addon-runtime/keyring/movedGrant.png) [쿠키를 가져갔다](../../../static/img/design/addon-runtime/keyring/limitedMade.png). 화면을 닫고 `list`로 확인했다.

[기록](../results/keyring.json)의 `rows`는 스크립트가 출력한 JSON이고 `packets`는 로컬 `UnlockedRecipes`의 관련 ID만 남긴 대조값이다. 이 세션에서 초기 목록은 1, 추가는 2, 회수는 3이었다. 값은 해당 빌드에 한한다. [네이티브 판독](../../../native-notes/addon-runtime/keyring.md)은 태그를 읽는 분기를 다룬다. 모바일, 원격 서버, 여러 플레이어, 명령 비허용과 다른 팩 조합은 확인하지 않았다.
