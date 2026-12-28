# 횃불 부착면과 소비자 전력

[Windows 정식판 1.26.71.1 정적 VA와 SHA-256](README.md) · [방향별 실측](../../trials/addon-runtime/README.md#torchpower)

## 소비자와 전도 설정

`144CC7DF0`의 `144CC7E27`은 block_redstone_consumer 이름을 참조한다. `144CC7E94–144CC7EB4`에서 min_power를 등록하고 `144CC7EDC–144CC7EFC`에서 0과 15를 담은 범위 값을 준비해 호출한다. `144CC7F0C–144CC7F2C`는 별도 필드 propagates_power를 등록한다. block_redstone_conductivity의 `144CC78D7`과 redstone_conductor의 `144CC793A–144CC795A`는 다른 함수에 있다. 이 설정 등록 경로에서는 횃불의 부착면을 제외할 입력 방향 필드를 확인하지 못했다.

## 위치 조회와 이벤트의 차이

`14CDD5531`은 getRedstonePower를 참조하고 `14CDD5670–14CDD5677`에서 가상표 `15073C0F0`을 설정한다. +8의 `14CE44740`에서 유효성 확인 후 `14CE44B20–14CE44B36`은 객체 +0x18 위치를 R8에 넣고 `143039400`을 호출한다. `14CE44B40–14CE44B5E`에서 끝 표식과 같거나 항목 +0x55가 1이면 결과에 −1을 쓴다. 다른 경로 `14CE44B9C–14CE44BAA`는 항목의 가상표 +8 호출 결과를 EDI로 옮긴다. `14CE44BC0–14CE44BCC`에서 −1 여부로 값 존재 표시를 만든다. 위치 한 곳의 반환값으로 입력 면별 기여도를 구분하는 처리는 이 경로에서 보이지 않았다.

이벤트 등록은 `14CEE0CF9`의 BlockComponentRedstoneUpdateEvent, `14CEE1356–14CEE1367`의 powerLevel(리틀 엔디언 즉시값 두 개), `14CEE16B8`의 previousPowerLevel을 확인했다. `1455BF280`은 onRedstoneUpdate를 참조한다. 조회 결과와 콜백 발생 여부는 별도로 실측했다. 특히 전원을 제거하고 0을 읽어도 min_power 1의 콜백은 발생하지 않았다.

램프와 커스텀 소비자가 부착면에서 다르게 동작한다는 결론은 인게임 비교에 근거한다. 회로 내부에서 그 차이를 만드는 분기나 버그 여부는 확정하지 않았다.
