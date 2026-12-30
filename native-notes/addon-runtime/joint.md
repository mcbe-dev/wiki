# 블록이 받는 연결 규칙과 스크립트 조회 경계

[Windows 정식판 1.26.71.1 x64와 SHA-256](README.md) · [실측 절차](../../trials/addon-runtime/joint/README.md) · [접근 결과와 양쪽 상태](../../trials/addon-runtime/results/joint-content.txt) · [화면 판독](../../trials/addon-runtime/results/joint.json)

REA 6.7.0의 PE 기록 `ev_f2dd796bbe2682fa60094d4e3de697150711563e1594ce17a1ef0d39a5324f3d`에 해당하는 설치본을 Capstone으로 읽었다. PE 예외 디렉터리의 함수 범위, RIP 상대 참조, 등록 표를 대조했다. 아래는 16진수 가상 주소다. 정적 분석으로 확인한 범위와 API 반환값을 구분한다.

## 블록 정의와 상태 이름

- `14500FDA0` 안에서 `14500FDF4`가 `block_connection_rule`을, `14500FF1E`와 `14501013E`가 `accepts_connections_from`과 `enabled_directions`를 각각 참조한다. 두 필드는 `14500FF4F`와 `14501016F`에서 같은 `145059170`을 호출한다. `minecraft:connection_rule` 문자열 `1508F9495`의 참조에는 `14507BB80`과 `14A2A21B0`가 포함된다.
- `minecraft:cardinal_connections`는 `144DEF118`, `minecraft:connection_north`는 `144DF3063`이 참조한다. 규칙의 두 필드와 개별 방향 상태가 서로 다른 이름으로 다뤄진다. 이 참조만으로 울타리마다 어떤 면을 택하는지 판단하지 않았다.

## Script API 등록과 조회

`14CDCC468`에서 `Block`을 참조하는 등록 함수 안에 아래 경로가 있다. 같은 메서드의 다른 등록도 있으므로 실행 시 어느 구현에 진입했는지 정적 분석만으로 확정하지 않는다.

| 이름 참조 | 등록 표의 두 번째 항목 | 호출 |
| --- | --- | --- |
| `14CDD8BC0` getComponent | `15073C3D0+8 → 14CE4B610` | `14CE4BBE1 → 14CDEDB60` |
| `14CDD9F85` hasComponent | `15073C4F0+8 → 14CE4D410` | `14CE4D9E2 → 14CDEDB60` |
| `14CDDA5A3` getComponents | `15073C540+8 → 14CE4E240` | `14CE4E87C → 14D61EF90`, `14CE4E8BE → 14CDEDB60` |

세 번째 구현은 `14CE4E882–8AC`에서 시작·끝 포인터를 얻고 항목을 16바이트씩 순회한다. 각 항목으로 단일 조회와 같은 함수를 호출한다. `14CDEDE42 → 14D62D400 → 14D62D260`은 첫 조회 뒤 결과가 있는지 검사하는 경로다. 다른 `getComponent` 등록의 구현 `14CE37A20`도 `14CE3839A`에서 `14D62D400`을 호출한다.

`14D624B70` 범위의 식별자에는 `minecraft:inventory`, `minecraft:piston`, `minecraft:sign`, `minecraft:map_color` 등이 있다. 마지막 이름은 `14D6281EA`와 `14D628351`에서 참조한다. 같은 범위에서 `minecraft:connection_rule`의 직접 문자열 참조는 찾지 못했다. 사용자 컴포넌트의 별도 등록에서는 `14D6212C2`가 `BlockCustomComponentInstance`, `14D62186D`가 `customComponentParameters`를 가리키고 `14D621973`에서 표 `150758C70`을 지정한다.

`14CDF4D2A`는 `BlockPermutation` 등록이다. `14CDF6C6F`의 인라인 문자열 `getState`는 표 `15073CFA0+8 → 14CE749A0`, `14CDF73A2–73B3`의 `getAllStates`는 `15073CFF0+8 → 14CE756F0`에 대응한다. 각각 `14CE751B0 → 144FC9180`, `14CE7595A → 14CE12EF0`을 호출한다. `getTags`는 `14CDF8105`에서 별도로 참조한다.

## 실제로 얻은 값

안정 `@minecraft/server` 2.12.0의 `BlockComponentTypes`에 `connection_rule` 항목은 없지만 `getComponent`가 임의의 사용자 이름도 받으므로 반환값을 직접 확인했다. 종류 8개에서 `hasComponent`는 거짓, `getComponent`는 `undefined`, 열거 목록에도 규칙이 없었다. `minecraft:map_color`는 8개 모두 읽혔다. 사용자 블록 중 5종에 `joint:ports`와 전용 태그를 함께 만들었을 때에만 해당 복사본을 얻었다. 북쪽 정책이 같은 `north`와 `blind`의 연결 상태는 같아도 후자에는 복사본이 없다.

이 결과는 이 버전의 세 조회, 상태 및 태그 읽기에 한정한다. 다른 애드온의 임의 규칙 복구나 동적 순열 평가를 검증하지 않았다. 담장의 다음 틱 반영과 이웃 종류별 차이는 로그에서 얻은 관찰이다. 내부 업데이트 스케줄러는 추적하지 않았다.
