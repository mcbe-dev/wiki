# 매니페스트 토글을 찾는 이름과 적용 범위

Windows 정식판 1.26.71.1 x64, 이미지 기준 주소 `0x140000000`. REA 6.7.0의 `inspect_pe_resources`로 확인한 실행 파일 SHA-256은 `8d9be19a58716ce402234cb84feafcc87ff34ba4264506ef08e80f699df8cdad`다(근거 ID `ev_9b389dca85ab9604b5dbe40771128f2e20b516af3ffd8fa09bacd9b4409c6baa`). 다음 VA는 별도로 PE 섹션과 `.pdata` 함수 범위를 읽고 Capstone으로 x64 명령을 판독한 결과다. [조건과 재현](../../trials/addon-runtime/README.md#pack-toggle) · [기록](../../trials/addon-runtime/results/pack-toggle.json)

## RP의 토글 질의

| VA | 관찰한 코드 |
| --- | --- |
| `0x14195acf3`, `0x14195ad0c`, `0x14195ad28` | 설명 문자열, 호출 표 `0x150389f20`, 이름 `query.is_pack_setting_enabled`를 차례로 준비한다. |
| `0x14195ad52`와 `0x14195ad5b` | 스택 인자 둘을 모두 1로 지정하고 `0x14195ad78`에서 `0x141948570`을 호출한다. |
| `0x150389f30` | 호출 표 +0x10이 `0x1419a14e0`을 가리킨다. 이 함수는 `0x1419a14f4`에서 인자 구간 길이와 `0x10`을 비교한다. 다르면 `0x1419a1591`의 인자 한 개 요구 오류로 간다. |
| `0x1419a14fe`부터 `0x1419a1514` | 컨텍스트 +0x70, 없으면 +0x38이 가리키는 개체의 +0x200을 본다. 둘 중 필요한 경로가 없으면 `0x1419a15a9`의 엔티티 또는 레벨 컨텍스트 오류로 간다. |
| `0x1419a1524`, `0x1419a1536` | 가상 호출 표 +0x9e8의 결과가 거짓이면 `0x1419a159d`에서 BP 미지원 오류를 준비한다. |
| `0x1419a153b`, `0x1419a154e` | +0xb98에서 얻은 포인터가 없으면 `0x1419a171f`로 간다. |
| `0x1419a15ce`, `0x1419a15d8` | 평가 결과의 선두 필드를 1과 비교한다. 다르면 문자열 요구 오류로 간다. 일치하면 +8에서 8바이트 키를 읽는다. |
| `0x1419a1608`부터 `0x1419a1677` | 이 키의 각 바이트에 XOR과 곱셈을 적용한다. 테이블 마스크를 씌우고 16바이트 간격으로 버킷을 찾는다. |
| `0x1419a16b9`, `0x1419a16d9`, `0x1419a16e4` | 노드 +0x10의 키를 비교하고 일치 항목의 +0x30 바이트가 0인지 확인한다. 찾지 못하거나 조건이 다르면 `0x1419a16f4`의 유효하지 않은 설정 오류로 간다. |
| `0x1419a1742`, `0x1419a1747` | 일치 항목 +0x18 바이트가 0인지에 따라 반환 포인터를 고른다. |

[공식 쿼리 설명](https://learn.microsoft.com/en-us/minecraft/creator/reference/content/molangreference/examples/molangconcepts/queryfunctions/query_is_pack_setting_enabled?view=minecraft-bedrock-stable)은 인수로 토글 이름을 받으며 클라이언트 전용이라고 한다. 이 함수 안에서 비교되는 키는 하나다. 테이블 구성과 키 생성 시 팩의 문맥을 어떻게 반영했는지는 이 코드로 확정할 수 없다. 실험에서는 팩 두 개에 같은 `name`을 선언하고 BP 설정을 바꾸자 같은 이름을 읽는 RP 표시까지 따라 바뀌었다. RP의 설정 화면은 저장된 선택을 계속 보여 줬다. 반대 방향도 같았고 각각 재입장하면 표시는 두 설정과 일치했다. 등록 순서, 새로고침 순서, 네트워크 전파 중 어느 단계에서 생기는지 미확인이다.

## 이름이 없는 경우와 BP에서 평가하는 경우

`missing`은 `aw:beacon`을 BP에만 선언한다. RP의 렌더 컨트롤러는 같은 이름을 질의하고, BP 엔티티 이벤트도 `set_property`에서 같은 식을 평가하려 한다.

- RP는 해당 인자가 유효한 설정이 아니라는 오류를 남겼다. 화면상 윗줄은 꺼져 있었지만, 이 오류를 정상적인 `false` 판독으로 해석하지 않았다.
- BP는 `actor_definitions`를 읽을 때 `Failed to resolve query`와 `unrecognized token`을 남겼다. 이후 `triggerEvent('aw:sample')`에서 이벤트가 없다는 `InvalidArgumentError`가 났다. 이 실측을 런타임 함수 `0x1419a159d`까지 도달했다는 근거로 쓰지 않는다. 정의 로드 시점부터 식이 거부됐다.
- 두 번째 실행의 `duetlab`에서는 `set_property` 값으로 상수 `true`를 넣었다. 같은 호출과 4틱 뒤 관측에서 `direct`가 `true`였다. 별개 `missing`에서 예외를 포착한 기록은 `invalid`다. [실험 코드](../../trials/addon-runtime/pack-toggle-probe.js)에만 이 조작이 있다.

## BP 스크립트 판독과 영속성

`0x14bbd5979`, `0x14bbd598a`가 각각 8바이트 즉시값을 준비한다. 이어지는 두 저장은 `rbp+0x1040`과 `rbp+0x1047`에서 한 글자를 겹쳐 `getPackSettings`를 만든다. 길이는 `0x14bbd5963`에서 15, 종단은 `0x14bbd599b`에서 0으로 지정한다. 인접한 구성 코드에서 `0x14bbd5aa1`의 표는 `0x1506f7f80`이다. 별도 `0x14d16f44b`에는 `packSettingChange` 문자열도 있지만, 사용한 안정판 `@minecraft/server` 2.12.0 타입 선언에서는 이 이벤트를 찾지 못했다. [World.getPackSettings](https://learn.microsoft.com/en-us/minecraft/creator/scriptapi/minecraft/server/world?view=minecraft-bedrock-stable#getpacksettings)는 선언과 실측 양쪽에서 확인했다. 관측기는 5틱마다 다시 읽고, [예제의 전달 코드](../../trials/addon-runtime/pack-toggle.js)는 10틱마다 확인한다.

종료 후 `global_resource_pack_settings.json`에서 `lamp`, `duetlab` 두 RP의 서로 다른 팩 ID에 `aw:display`가 각각 `true`였다. 같은 사용자가 앱을 다시 실행해 같은 ID의 두 팩을 각각 새 월드에서 열자 해당 값이 적용됐다. 글로벌 리소스로 활성화하는 조작은 하지 않았다. 두 팩 모두 기본값으로 되돌리고 다른 시험용 RP도 복원했다. 두 번째 종료 후 해당 설정 레코드는 없었고, 별도 `duet` 월드의 `world_behavior_pack_settings.json`에는 BP의 `aw:beacon`이 `false`로 남았다. 한 사용자와 로컬 월드에 한정한 관찰이다.
