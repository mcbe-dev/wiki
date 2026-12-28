# 피스톤으로 파괴한 블록과 이동한 블록

[Windows 정식판 1.26.71.1, SHA-256 및 정적 VA](README.md) · [실측 기록](../../trials/addon-runtime/README.md#pistontrace)

## 파괴 이벤트의 별도 속성

`14CED0E00`의 `14CED0E6E–14CED0E79`에서 BlockComponentBlockBreakEvent 이름을 조립한다. `14CED183E`는 `15090E7F9`의 blockDestructionSource를 읽고 `14CED1848`에서 끝 8바이트를 채운다. 같은 함수의 `14CED1BB8`은 `15089F1A6`의 brokenBlockPermutation을 별도로 읽는다. PistonActivateAfterEvent 등록은 다른 함수 `1456BA1C0`에 있다. `1456BA22E`에 클래스 이름, `1456BA77F`에 piston, `1456BAAAE`에 isExpand로 시작하는 즉시값이 있다.

속성 등록만으로 피스톤이 source를 채운다는 결론을 내릴 수 없다. 안정 2.12.0 선언에서 원인 블록은 선택 속성이다. 실제 본체 좌표와 비어 있는 대조군은 onBreak 안에서 읽었다.

## 연결 좌표의 공통 배열

`14D63E040`의 `14D63E9A2`와 `14D63EEBD`가 getAttachedBlocks와 getAttachedBlocksLocations를 각각 참조한다. 같은 문자열을 오류 경로에서 참조하는 두 구현을 비교했다.

| 경로 | 관찰 |
| --- | --- |
| getAttachedBlocksLocations | `14D6CE95D`가 이름을 참조한다. `14D6CE862`에서 `146557AB0`을 호출하고 반환값이 있으면 `14D6CE883–14D6CE88A`에서 +0x118과 +0x120을 읽는다. `14D6CE925–14D6CE933`에서 정수 세 성분을 부동소수점으로 변환한다. `14D6CE918`의 입력 간격은 12바이트다. |
| getAttachedBlocks | `14D6CD55E`가 이름을 참조한다. `14D6CD256`에서 같은 함수를 호출하고 `14D6CD27D–14D6CD284`에서 같은 오프셋 쌍을 읽는다. `14D6CD324`와 `14D6CD3F5`의 증가량도 12바이트다. |

두 메서드는 같은 좌표 범위를 순회한다. 이 경로에서 파괴 전 순열을 별도로 반환하는 처리는 확인하지 못했다. 직접 파괴와 빈 공간의 반환 목록이 같다는 점, 돌 뒤에서 터진 블록 위치가 빠진다는 점은 두 월드의 실측이다. 엔진 내부에 별도 파괴 목록이 있는지까지 판단하지 않았다.
