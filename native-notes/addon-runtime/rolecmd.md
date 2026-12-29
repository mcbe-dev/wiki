# 직업 명령의 열거형 등록과 태그 변경 경로

[Windows 정식판 1.26.71.1 정적 VA와 SHA-256](README.md) · [인게임 대조](../../trials/addon-runtime/README.md#rolecmd)

## 등록 단계에서 검사하는 열거형

`0x14A591740`은 `0x14A5917BA`에서 `CustomCommandRegistry`를 조립한다. `0x14A591CDB/1CEC`의 `registerCommand`는 `0x14A591F8B`의 표 `0x1506AB330`과 이어진다. `0x14A592C24/2C35`의 `registerEnum`은 `0x14A592ED2`의 표 `0x1506AB3C0`과 짝이다. 전자 두 번째 슬롯 `0x14A5E30B0`에는 시작 시점이 아닌 등록을 거부하는 진단(`0x14A5E3A8B`)과 미등록 열거형에 관한 진단(`0x14A5E4A9F`)이 있다.

- `0x14A582C60`은 `0x14A583623`에서 `permissionLevel`, `0x14A583A1E`에서 `cheatsRequired`, `0x14A583E56`과 `0x14A584281`에서 필수·선택 매개변수 이름을 만든다.
- `0x14A57F410`은 `CustomCommandParamType`에서 `0x14A57FBFC/FC0D`의 `EntitySelector`를 4, `0x14A57FD66/FD77`의 `PlayerSelector`를 5, `0x14A5804DA`의 `Enum`을 10으로 `0x14A580F10`에 준다.
- `0x14A5E476D`와 `0x14A5E478E`가 호출하는 `0x14A591040`은 레코드를 0x50씩 이동하며 `0x14A5910A2`에서 `+0x20`의 타입이 10인 경우를 구분한다. 등록할 때 이름을 확인하는 것과 실행할 때 인수 문자열을 제한하는 것은 다른 단계다. 미등록 문자열, 빈 대상과 선택 배열은 [콜백에 실제로 들어온 값](../../trials/addon-runtime/results/rolecmd.json)으로 판정했다.

## 대상별 태그 쓰기

`0x14BF72E50`의 `addTag` 등록(`0x14BF80437`) 바로 앞 `0x14BF8042C`의 함수는 `0x14BFB9290`이다. 여기서 길이 진단을 마련하고 `0x14BFB95B1`에서 `0x141BD6C90`을 부른다. `removeTag` 등록(`0x14BF80A13`) 앞 `0x14BF80A08`의 함수 `0x14BFB7960`은 `0x14BFB796F`에서 `0x141BD6E60`을 부른다. 각각 `0x141C23690`, `0x141C238C0` 등을 공유하지만 마지막 변경 경로가 다르다. 예제의 두 쓰기는 스크립트에서 순서를 정했다. 태그 교체를 하나의 원자적 작업으로 보는 근거는 없다. BDS의 등록 코드에 Windows 주소를 적용하지 않았다.
