# 엔티티 염색과 아이템 염료 번호

Windows 정식판 1.26.71.1 x64, 기준 주소 `0x140000000`. REA 6.7.0 `inspect_pe_resources` 식별값 `ev_9b389dca85ab9604b5dbe40771128f2e20b516af3ffd8fa09bacd9b4409c6baa`, SHA-256 `8d9be19a58716ce402234cb84feafcc87ff34ba4264506ef08e80f699df8cdad`. 주소는 이 PE의 VA다. `.pdata` 경계와 RIP 상대 참조를 구한 뒤 Capstone으로 대조했다. [실험](../../trials/addon-runtime/README.md#band-finch) · [데이터](../../trials/addon-runtime/results/band-finch.json)

## 이름이 비슷한 구성 요소

- `0x147c4a560`은 `0x147c4b220`에서 `minecraft:color`(`0x15086f1b8`), `0x147c4b270`에서 `minecraft:is_dyeable`(`0x15090232d`)의 주소를 읽고 각각 길이 15와 20을 같은 `0x147c4ede0`에 넘긴다. `0x14fe5df2b`와 `0x14fe5c3fb`에서도 각각 이름을 받아 별도 전역 값 `0x153cc7838`과 `0x153cc7368`을 초기화한다.
- `minecraft:dyeable`은 별도 문자열 `0x15090235a`다. `0x14aeaadb9`에서 이 주소를 만든다. 스크립트 바인딩의 `EntityIsDyeableComponent`(`0x150835296`)와 `ItemDyeableComponent`(`0x1508352af`)에도 각각 `0x14fe5c511`, `0x14f86d1ea`에서 접근한다. 설치한 안정 `@minecraft/server` 2.12.0의 `EntityComponentTypes.IsDyeable`, `ItemComponentTypes.Dyeable` 상수값과 일치하는 구분이다.
- 설치본의 `materials/entity.material`에서 `wolf`와 `sheep`은 모두 `entity_change_color`를 상속한다. 이 머티리얼은 `USE_OVERLAY`와 `USE_COLOR_MASK`를 추가한다. `entity_alphatest_change_color`는 그 위에 `ALPHA_TEST`와 상태 변경을 더한다. 이름은 `entity_alphatest_change_color` 순서다. 같은 이름의 문자열을 `0x145f1269c`에서 만들고 `0x145f126c9`에서 `0x144b6f700`에 넘긴다. 이 선언만으로 특정 알파에서 최종 색이 나오는지는 알 수 없어서 별도로 네 줄짜리 견본을 만들었다.

## 아이템 등록값 읽기

`0x1435658f0`에서 염료 ID와 그 이름을 담는 전역 개체의 주소를 짝지었다. 예를 들어 `0x143565fae`가 `0x153a19930`을 가리키고 `0x143565fb5`가 `minecraft:blue_dye`(`0x1508d9ac2`)를 준비해 `0x143565fc6`에서 `0x14100f9a0`을 부른다. 다음 표는 이 전역 개체를 `r8`로 받는 `0x1433fde70` 안의 등록 지점이다. 이름 바로 앞에서 `[rbp+0x13e0]`에 바이트를 쓴다. 예를 들어 `0x1434079bd`에서 4를 쓰고 `0x1434079c4`에서 파란 염료를 고른다. `0x1434079d2`에서 그 바이트의 주소를 `r9`에 넣고 `0x1434079e0`에서 `0x14345fe10`을 호출한다.

| 염료 아이템 | 등록 바이트 | 바이트 기록 VA | 전역 개체 |
| --- | ---: | --- | --- |
| `black_dye` | 0 | `0x1434077e5` | `0x153a198c0` |
| `red_dye` | 1 | `0x14340785b` | `0x153a19578` |
| `green_dye` | 2 | `0x1434078d1` | `0x153a195b0` |
| `brown_dye` | 3 | `0x143407947` | `0x153a198f8` |
| `blue_dye` | 4 | `0x1434079bd` | `0x153a19930` |
| `purple_dye` | 5 | `0x143407a33` | `0x153a19658` |
| `cyan_dye` | 6 | `0x143407aa9` | `0x153a19690` |
| `light_gray_dye` | 7 | `0x143407b1f` | `0x153a196c8` |
| `gray_dye` | 8 | `0x143407b95` | `0x153a19700` |
| `pink_dye` | 9 | `0x143407c0b` | `0x153a19738` |
| `lime_dye` | 10 | `0x143407c81` | `0x153a19770` |
| `yellow_dye` | 11 | `0x143407cf7` | `0x153a197a8` |
| `light_blue_dye` | 12 | `0x143407d6d` | `0x153a197e0` |
| `magenta_dye` | 13 | `0x143407de3` | `0x153a19818` |
| `orange_dye` | 14 | `0x143407e59` | `0x153a19850` |
| `white_dye` | 15 | `0x143407ecf` | `0x153a19968` |

이 바이트는 등록 시 넘기는 인수다. 패킷의 항목 번호나 스크립트에서 읽는 엔티티 팔레트 번호로 가정하지 않았다.

## 같은 16색에 두 순서가 있는 이유

- `0x14345feed`가 `r9`를 보존한다. `0x14345ffbb`에서 다시 읽고 `0x14345ffbf`가 그 바이트를 `r14b`로 받는다. `0x14345ffdb`가 호출 표 `0x150666e90`을 준비하고 `0x14345ffe6`이 개체에 기록한다. 다음 `0x14345ffe9`가 바이트를 개체 +0x228에 쓴다.
- 같은 호출 표의 +0x88은 `0x1406c3200`에서 +0x228의 바이트를 0 확장해 반환한다. +0x2e8은 `0x1495655a0`이다. `0x1495655c0`에서 이 바이트를 읽고 다섯 비트 왼쪽으로 옮겨 `0x150405af0`에 있는 32바이트 간격의 이름 표를 읽는다. 순서대로 `black red green brown blue purple cyan silver gray pink lime yellow lightBlue magenta orange white`다. 이것이 모든 필터나 아이템의 문자열 표기법과 같다고 가정하면 안 된다.
- 다른 이름 조회 경로인 `0x1432e52e0`에서도 같은 표를 사용한다. `0x1432e53a2`에서 16비트 값을 읽고 `0x1432e53a6`과 `0x1432e53ab`에서 15에서 뺀다. `0x1432e53b2`에서 변환 결과의 범위를 확인하고 `0x150666e78`의 바이트 표를 읽는다. 이 표의 인덱스 0–15는 자기 자신, 16–19는 0·3·4·15다. `0x1432e53e9`부터 그 값을 32배 해 `0x150405af0`의 이름을 찾는다. 이것은 두 순서를 연결해 쓰는 한 예다. 이 함수가 플레이어의 우클릭을 처리한다는 근거는 없다.

아래 실측은 염료 ID를 기준으로 두 번호를 비교한다. `minecraft:light_gray_dye`는 아이템 쪽 7, 엔티티 쪽 8, `is_color`의 이름은 `silver`다. `minecraft:lime_dye`는 각각 10, 5, `light_green`이다. 예제의 허가형 목띠는 자체 정수 속성과 자체 제작한 색 16종을 사용한다. 그림 번호를 엔티티 쪽 순서에 맞춘 것은 이 팩의 선택이다.

## 입력과 화면을 대조한 결과

Windows 정식판 1.26.71.1의 로컬 평지 세 월드에서 각 BP와 RP 한 쌍만 활성화했다. 각 월드의 팩 목록과 팩 파일(40개, 40개, 33개)을 생성 결과와 대조했다. 배포본 `finch`는 스크립트 모듈이 없다. 관찰용 두 팩은 안정 `@minecraft/server` 2.12.0에서 `world.afterEvents.playerInteractWithEntity`를 구독했다. 색은 직접 쓰지 않고 클라이언트의 우클릭에 맡겼다.

- `blank`의 `chart`에서 16번의 성공한 상호작용이 차례대로 엔티티 번호 0–15를 냈다. 직후 별도로 실행한 `is_color` 필터도 모두 일치했다. 두 문자열 예외는 위의 `light_green`과 `silver`다. 아이템 등록 바이트와 관측값의 합은 16개 모두 15였다. `is_color` 필터에서만 실측한 철자를 다른 쿼리로 일반화하지 않았다.
- `blank`의 흰 TGA는 `entity_change_color`용 목띠에 알파 0을 줬다. 파란 염료를 쓴 뒤 엔티티 번호는 14에서 11로 바뀌었고 화면의 목띠는 거의 그대로였다. `dyes`에서는 같은 RGB에 알파 255를 줬다. JPEG의 목띠 (248,442) 주변 7×7 평균이 119/38/38에서 37/48/153으로, 가슴 (278,490)은 양쪽 모두 145/156/160으로 나왔다. 이 좌표는 각각 같은 구도의 저장 이미지 기준이다. 전체 픽셀이나 셰이더 식을 역산한 결과로 쓰지 않았다.
- `chart`는 텍스처 RGB가 흰색이고 왼쪽부터 알파 0, 1, 32, 85, 128, 170, 224, 255다. 위에서부터 `entity_alphatest`, `entity_change_color`, `entity_alphatest_change_color`, `wolf`를 적용했다. 빨강과 하늘색에서 맨 오른쪽은 아래 세 줄에서 크게 달라졌다. 왼쪽 끝은 셋째 줄만 124/48/54에서 37/115/179로 변했다. 같은 줄의 알파 1은 거의 그대로였다. 이 관찰만으로 알파 0이 모든 머티리얼에서 투명 또는 염색 제외로 취급된다고 설명할 수 없다.
- `dyes`의 `native-blue`에서는 `minecraft:interact`가 없는 `aw:band_finch`가 파란 염료를 하나 소비했고 after 이벤트가 발생했다(틱 27125). `c-15`에서 허가형 `aw:crest_finch`의 검정 염료가 소비된 시점에는 `aw:band`가 아직 14였고 3틱 뒤에는 15였다. 확인한 두 시점만 기록한다. 항상 3틱이 걸린다고 볼 수 없다.
- `aw:mix_finch` 대조군은 두 입력 방식을 모두 갖췄다. 권한 없이도 기본색을 바꿨다. 태그를 주고 별개로 초록 염료를 두 번 쓰자 첫 번째에는 `color`만 13이 됐고 두 번째에는 `aw:band`까지 13이 됐다. 두 번 각각 하나씩 소비했다. `minecraft:interact`의 조건이 기본 염색의 권한까지 정할 것으로 기대하면 안 된다. 이 순서를 모든 컴포넌트의 실행 우선순위로 해석하지 않았다.

[공식 엔티티 색 문서](https://learn.microsoft.com/en-us/minecraft/creator/reference/content/entityreference/examples/entitycomponents/minecraftcomponent_color?view=minecraft-bedrock-stable)의 바닐라 한정 설명과 달리 이 빌드의 커스텀 엔티티는 `runtime_identifier` 없이 염색·재입장·재염색에 성공했다. 다른 게임 빌드, 그래픽 모드 간 차이, 원격 서버, 동시 사용자와 모바일 터치는 확인하지 않았다.
