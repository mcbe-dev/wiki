# 하트 보관함의 지급 실패와 현재 체력

Windows 정식판 1.26.71.1 x64. REA 6.7.0 `inspect_pe_resources`가 확인한 실행 파일의 SHA-256은 `8d9be19a58716ce402234cb84feafcc87ff34ba4264506ef08e80f699df8cdad`다. 근거 ID는 `ev_9b389dca85ab9604b5dbe40771128f2e20b516af3ffd8fa09bacd9b4409c6baa`다. 아래는 별도로 PE의 `.pdata` 경계, 포인터 표, RIP 상대 참조를 따라 Capstone으로 대조한 정적 VA다. 이미지 기준 주소는 `0x140000000`이다. 실행 중 주소를 추적하지 않았다.

## 크기와 같은 번호의 칸에 지급하면 어떻게 될까?

- `setItem` 문자열 `0x1508b57b6`의 참조 10곳 중 `0x14b7fa3cc`, `0x14b7fae50`은 컨테이너를 얻지 못한 분기다. 두 함수 `0x14b7fa130`과 `0x14b7fabb0`의 포인터가 `0x1506e6c38`, `0x1506e6c40` 등 여덟 쌍에서 나란히 보인다. 이 이름만 보고 어느 진입점이 호출됐는지 정하지 않았다.
- 두 함수는 각각 `0x14b7fa18a`에서 `0x14b7fa8e0`을, `0x14b7fac08`에서 `0x14b7fb660`을 부른다. 앞의 검사는 `0x14b7fa900`에서 음수인지 보고, 음수면 최소 칸을 0으로 둔 오류를 구성한다. 그 외에는 `0x14b7fa908`에서 뒤의 검사로 이어진다.
- 공통 검사 `0x14b7fb660`은 세 번째 인자를 `edi`에 보관한다. `0x14b7fb69a`에서 가상 함수 표 `+0xa0`의 반환값과 비교하고 같거나 크면 오류를 구성한다. `0x14b7fb6bd`에서 반환값에서 1을 뺀 값을 상한으로 두며 `0x14b7fb6e4`의 오류 문구에 `Maximum slot`이 들어간다. 첫 함수에서 검사 결과를 통과하면 `0x14b7fa66e` 이후 아이템을 준비해 `0x14b7fa6af`에서 슬롯 번호와 함께 간접 호출한다.
- [계측 코드](../../trials/addon-runtime/heart-desk/lab.js)에서 `badslot`은 `bag.size`를 그대로 `setItem`에 넘긴다. [기록](../../trials/addon-runtime/results/heart-desk.json) 28268틱에는 `Error`가 잡혔고 대상 빈칸에 토큰이 없어서 차감 전 상태로 되돌렸다. 32953틱의 `afterwrite`는 **정상 칸에 쓴 다음 직접 오류를 낸 대조군**이다. 토큰이 이미 있어 차감을 유지했다. 이 결과는 상한 검사와 일치하지만 엔진이 지급 뒤 같은 오류를 냈다는 뜻은 아니다. 두 작업에 걸친 트랜잭션 지원도 확인하지 않았다.

## 현재 체력과 최대 체력은 따로 관찰한다

`setCurrentValue` 문자열 `0x1508dd2e8`의 RIP 상대 참조는 `0x14fef3088` 한 곳이다. 이 참조는 실패 경로에 있다. 함수 `0x14fef2fe0`의 포인터는 `0x1507fd558`에 있다. 정상 경로에서는 다음 순서를 볼 수 있다.

1. `0x14fef304c`에서 `+0x7c`의 기존 단정도 값을 읽는다. `0x14fef305a`가 `0x14a599320`을 부른다.
2. 이 하위 함수에서 `0x14a59947b`가 입력을 읽고 `0x14a59947f`가 `[rdx + 0x7c]`에 단정도 값을 쓴다. 이 분기는 이어서 간접 호출한다.
3. 호출자가 `0x14fef3066`에서 결과의 첫 바이트를 검사한다. 0이면 `0x14fef3076`에서 기존 값과 입력을 `0x14fef2db0`에 넘긴다. `0x14fef2def`의 `ucomiss` 비교에서 두 값이 같거나 조회한 객체가 없으면 `0x14fef2dff`에서 분기한다. 변경을 처리하는 쪽에서는 `0x14fef2e8e`와 `0x14fef2e96`에서 두 값을 연이어 저장한다.

이 경로에서 최대값을 영구히 바꾸는 동작은 확인하지 않았다. `effectiveMax`라는 정확한 영문 문자열이 검색되지 않아도 [공개 API](https://learn.microsoft.com/en-us/minecraft/creator/scriptapi/minecraft/server/entityattributecomponent?view=minecraft-bedrock-stable)에서는 읽을 수 있다. 문자열 검색으로 기능의 유무를 결론 내릴 수 없다. `ArgumentOutOfBoundsError`가 만들어진 정확한 위치도 확정하지 않았다. [별도 실측](../../trials/addon-runtime/README.md#heart-desk)에서 최대가 20일 때 18을 쓴 결과와 28을 쓴 결과, 체력 강화 효과 만료 후 값을 각각 읽었다. 플레이어 정의 교체, 다른 서버 구현의 속성 처리, 재시작을 견디는 지급 복구는 범위 밖이다.
