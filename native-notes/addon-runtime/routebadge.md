# RouteBadge · 창 종류와 블록 액터 종류를 구분하기

Windows 1.26.71.1 정식판 x64의 로컬 PE SHA-256 `8D9BE19A58716CE402234CB84FEAFCC87FF34BA4264506EF08E80F699DF8CDAD`를 재확인했다. 아래 VA는 그 파일에 한정한다. Capstone으로 PE 예외 표에서 함수 범위를 잡고 점프 표의 상대 오프셋과 RIP 상대 문자열 참조를 읽었다.

## 창 종류 37

- `1412F7530–1412F8056`에서 `1412F782D`는 `[rdi+18h]`의 1바이트를 0확장한다. `1412F7831`에서 0x25와 비교하고 초과하면 `1412F7B32`로 간다. `1412F783B–1412F7849`에서 기준점 `150350C00`에 저장한 부호 있는 32비트 오프셋을 인덱스로 읽고 그 기준점을 더해 점프한다.
- 0x25(37)번 항목은 `1412F794F`다. `1412F798C`가 `1508AC6E1`의 `data_driven_container.screen`을 RDX에 넣고 `1412F7997`에서 `1408D2FE0`을 호출한다. `1412F79AB`에서 그 지역 값을 R8에 넘겨 `1412F79B5`에서 `140EECF00`을 부른다. 다른 경로인 `1412EFCE0–1412F482B`의 `1412F40F2–1412F411D`에서도 같은 28바이트 이름을 복사한다.
- 별도 함수 `14169A360–14169A54D`의 `14169A47A`와 `14169A4B9`에는 각각 `$container_title`과 `$localize_title`이 있다. [공개 예제](https://github.com/Mojang/bedrock-samples/blob/main/resource_pack/ui/data_driven_container_screen.json)의 `container_label`이 두 변수를 텍스트와 현지화 여부에 쓴다. 변수 이름만으로 일반 팩의 조건식이나 병합 순서를 증명할 수 없다.

`14169A393`과 `14169A3C8`에서 `__string`, `__rawtext`를 준비하고 `14169A412`에서 `value`를 참조한다. `14169A484`의 조회 뒤 `14169A491`은 `[rbp-30h]`의 지역 객체를 전달한다. `14169A4A4`에서 별도로 얻은 값을 `$localize_title` 쪽에 넘긴다. 동일한 표시명으로 번역한 두 키를 실제로 구별한 근거는 이 이름 목록과 분리해 [번역 대조](../../trials/addon-runtime/routebadge/README.md)에 기록했다.

## 창 종류 0

0번 항목은 `1412F79DB`다. `[rdi+28h]`를 -1과 비교한 뒤 일치할 때 `1412F7C7D`로 가고, 다른 경로에는 `1412F7A23`의 `chest.small_chest_screen`이 있다. 첫 경로에서 `1412F7C8C`가 호출한 함수의 반환값을 R15에 두고 `1412F7CBC`에서 `[r15+14h]`의 1바이트를 읽어 **블록 액터 종류**로 다시 나눈다.

- `1412F7CCA`에서 2이면 `1412F7F2B`로 간다. `[r15+310h]`가 0일 때 `chest.small_chest_screen`, 아니면 `chest.large_chest_screen`을 선택한다.
- `1412F7E96`에서 0x2A(42)이면 `1412F7EDC`의 `chest.barrel_screen`을 거쳐 `1412F7F05`에서 같은 `140EECF00`을 부른다. 42가 통의 블록 액터 종류임은 [Flume](flume.md)과 맞는다. `ContainerOpen` 패킷의 종류 37과 비교할 값이 아니다.

[비교 기록](../../trials/addon-runtime/results/routebadge.json)에는 수신한 창 종류와 화면 컨트롤 경로를 따로 두었다. 화면 검사 도구가 보여 주는 `screen`이라는 짧은 이름은 자체로 네임스페이스의 증거가 되지 않는다. 위 분기, [바닐라 상자 예제](https://github.com/Mojang/bedrock-samples/blob/main/resource_pack/ui/chest_screen.json)와 두 경로에 서로 다른 표식을 넣은 실측을 대조했다. 이 판독은 [정식판 변경 로그](https://feedback.minecraft.net/hc/en-us/articles/50315932701837-Minecraft-Bedrock-Edition-26-70-Changelog)에서 하위 호환을 보장하지 않은 화면을 대상으로 한다.
