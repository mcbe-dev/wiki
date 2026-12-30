# 평원 대체의 등록·형식 판독과 클라이언트 이름 대조

[Windows 정식판 1.26.71.1 정적 VA와 SHA-256](README.md) · [인게임 대조](../../trials/addon-runtime/README.md#ochre)

## 정의의 등록과 대체 목록

서버 바이너리는 같은 1.26.71.1 Windows용 `bedrock_server.exe`, SHA-256 `b291c6ad67f821e3fedef46a0b6f11a18c9168de7b4f321c7db8d69ad3680cd0`다. 아래도 이미지 베이스 `0x140000000`의 정적 VA를 썼다.

- Windows `0x14AC39EF0`의 정의 등록에서 `0x14AC3AA09`가 `minecraft:replace_biomes`, `0x14AC3B059`가 `replacements`다. 항목은 `0x14AC3A3B3`부터 차례로 `dimension`, `0x14AC3A4EC`의 `targets`, `0x14AC3A6E1`의 `amount`, `0x14AC3A86C`의 `noise_frequency_scale`을 구분한다.
- BDS `0x14776102A`에서 `minecraft:biome`, `0x147761163`에서 `format_version`을 찾았다. `0x147BD4950`에서도 같은 네 필드가 `0x147BD4E13`, `0x147BD4F4C`, `0x147BD5141`, `0x147BD52CC`에서 각각 등록된다. 컴포넌트 키는 `0x147BD5469`에 있다.
- Windows `0x144E47281`은 24바이트의 `minecraft:replace_biomes` 키를 구성해 `0x144E472C9`에서 조회한다. `0x144E49111..0x144E4913B`의 16바이트와 마지막 8바이트 비교도 확인했다. BDS에는 `0x1438B0121`과 `0x1438B1FE2`에서 같은 키 참조가 있다. 상위 바이옴의 등록만으로 이 키의 유효한 항목까지 있다는 결론은 낼 수 없다.

## 버전에 맞는 판독기 찾기

Windows `0x144F38E40`과 BDS `0x1448917A0`은 버전에 대응하는 판독기 목록을 순회한다. 첫 항목과 끝 포인터가 같거나, 항목 +0x20을 넘긴 조건식이 모두 실패하면 다음처럼 오류 경로로 들어간다.

| 환경 | 조건 호출 | 8바이트 다음 항목 | 끝이면 이동 | 버전 진단 문자열 |
| --- | --- | --- | --- | --- |
| Windows | `0x144F38FAA` → `0x144F3DD20` | `0x144F38FB4` | `0x144F38FC4` → `0x144F39000` | `0x144F39035` |
| BDS | `0x14489190A` → `0x144896590` | `0x144891914` | `0x144891924` → `0x144891960` | `0x144891995` |

진단은 `unsupported version: no parser available for version`으로 시작한다. 일반 경로여서 별도 시험의 `BiomeRegistry`와 파일 형식을 함께 확인했다. Windows의 클라이언트 정의는 별도로 `0x146282980`에서 형식 문자열 유무, 잘못된 버전, `0x146282DB9`의 검사 결과를 나눈다. `0x146282E0A`와 `0x146282EC3`에서 `Cannot load client_biome` 오류를 구성한다.

이 판독은 개별 버전의 전체 허용 범위, 경계 지점에서의 혼합 알고리즘 또는 노이즈의 전역 분포를 결정하지 않는다. 대체 수와 지표 차이는 동일 시드의 게임 측정치다.

## 리소스 정의와 등록 이름 대조

두 클라이언트 경로에서 같은 이름 조회 후보 `0x144E0E920`를 호출한다. `0x1462C100E`와 `0x1462C1EE1` 뒤의 RAX가 비면 각각 `0x1462C1016` → `0x1462C10B7`, `0x1462C1EE9` → `0x1462C1F8D`다. `0x1462C10C6`과 `0x1462C1F9C`가 같은 진단 `0x150868058`(`Loaded client biome but no biome with that name exists: %s`)을 가리킨다. 리소스만 넣거나 행동 형식 판독이 실패한 Windows 월드에서 해당 이름을 동반한 오류를 확인했다.

`0x14AC33FC0` 쪽의 `0x14AC3413E`와 `0x14AC3416B`는 `minecraft:sky_color`, `minecraft:water_appearance`를 가리킨다. 각각 길이 `0x13`, `0x1A`를 준비하고 다른 등록 함수로 들어간다. 등록은 최종 화면의 픽셀 값이나 물의 실제 투명도를 결정하는 근거가 아니다. 새 지형 여부와 표식의 보존은 저장된 월드 복제본에서 따로 확인했다.
