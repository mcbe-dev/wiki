# 누른 의자와 배정된 좌석의 차이

[빌드와 주소 표기](README.md) · [서버의 좌석 위치 계산](../rider-link/findings.md) · [재현](../../trials/addon-runtime/README.md#seat-choice) · [직접 조작 77행과 재시작 9행](../../trials/addon-runtime/results/seat-choice.json)

Windows 정식판 1.26.71.1 x86-64의 PE를 읽기 전용으로 확인했다. SHA-256 `8d9be19a58716ce402234cb84feafcc87ff34ba4264506ef08e80f699df8cdad`. REA CLI 6.7.0의 기록 `ev_9b389dca85ab9604b5dbe40771128f2e20b516af3ffd8fa09bacd9b4409c6baa`과 같은 빌드다. PE 예외 디렉터리로 함수 범위를 찾고 Capstone으로 문자열 참조와 등록 테이블을 대조했다. 아래 VA와 오프셋은 16진수다.

## 스크립트가 넘기는 값

- `14BD599F0`의 `14BD59A6D`에 `EntityRideableComponent` 문자열 참조의 RIP 변위가 있다. `14BD5BB1E`의 즉시값 `7265646952646461`은 리틀 엔디언으로 `addRider`다. `14BD5BC1D` 부근의 등록 테이블 `1506FC2F0`의 +8은 `14BDCAC20`을 가리킨다. 같은 등록 함수에서 `getSeats`와 `getRiders`도 각각 `14BD5D2B1`, `14BD5D763`에 보인다.
- `14BDCAC4F`에서는 스택 값을 1과 비교하고 같지 않으면 `14BDCACCB`의 별도 결과 경로로 간다. 이어지는 정상 경로는 인자 변환과 두 대상 확인을 거쳐 `14BDCAF60`에서 같은 주소인지 비교한다. `14BDCAF6C–14BDCAF7F`는 가상 테이블 +D8의 함수를 준비하고 RDX에 다른 대상을, R8D에는 0을 넣는다. R8D의 내부 의미는 확정하지 않았다. 이 경로에서 스크립트가 고른 좌석 번호를 넘기는 근거는 찾지 못했다. [공식 시그니처](https://learn.microsoft.com/en-us/minecraft/creator/scriptapi/minecraft/server/entityrideablecomponent?view=minecraft-bedrock-stable)와 `@minecraft/server` 2.12.0 선언은 `addRider(rider: Entity): boolean`이다.
- [정의 키](https://learn.microsoft.com/en-us/minecraft/creator/reference/content/entityreference/examples/entitycomponents/minecraftcomponent_rideable?view=minecraft-bedrock-stable) `seat_count`와 `rider_can_interact`의 참조는 `14FAF9222`와 `14FAF96D2`에 있다. `min_rider_count`는 `14FAFB2B1`, `14FAFCAB2`에, `max_rider_count`는 `14FAFB3D0`, `14FAFCBD1`에 보인다. 선행 판독의 `1435FF6D0`은 승객 수에 따라 유효한 좌석을 거르고 승객 순서를 적용한다. 이 계산과 조준 시 선택된 엔티티를 구분했다. 스크립트 호출이 실제 우클릭의 내부 호출 경로라는 뜻은 아니다.

## 조준 대상을 나누면

1. 한 몸체에 세 자리를 둔 경우 분홍 위치를 향한 시선 검사 결과는 `bench` 하나였다. 우클릭 전후 이벤트의 대상도 `bench`였다. 차체 X는 0.5, 조준 X는 2.1인데 탑승 후 플레이어 X는 -1.1이었다. 먼저 탄 시험용 몹의 X는 플레이어가 타면서 -1.1에서 0.5로 바뀌었다. 모든 종류의 승객 순서를 일반화하지 않았다.
2. 의자를 차체에 탄 독립 엔티티로 만들자 우클릭 전후 이벤트 대상과 실제 직속 탈것이 모두 `seat_rose`였다. 그 옆에 몹을 태워도 분홍 자리를 유지했다. 몹이 먼저 탄 청록 의자를 누른 28292틱에는 사전 이벤트가 있었으나 이후 28321틱에도 플레이어의 탈것은 없었다. 28396틱에 주황 의자를 누르자 탑승했다.
3. 차체 두 대를 놓고 두 번째 차체를 -60° 회전하고 Z로 2만큼 옮겼을 때 차체 좌표는 (3.7, 64, 2.5), 그 위 청록 의자는 (2.9, 64.375, 3.886), 플레이어는 (2.9, 64.45, 3.886)이었다. 의자는 yaw -60°, 플레이어는 -180°였다. 차체를 따라가는 위치와 승객의 시선은 별개다.
4. 저장 직전 30119틱과 별도 클라이언트 실행 후 30465틱의 두 차체와 의자, 승객 배치가 같았다. 제거 직전 붙어 있는 의자만 기록해 다음 실행에서 제거하니 다른 차체의 연결은 유지됐다. `entityRemove` 후에 유효하지 않은 부모를 다시 읽던 초기 시험에서는 예외와 의자 잔류가 있었다. 로드가 나뉘는 청크 경계, 의자 단독 파괴와 동시 탑승 경쟁은 미측정이다.

테스트 스크립트는 플레이어에게 `addRider`를 호출하거나 상호작용을 취소하지 않는다. 시선 검사 거리는 첫 충돌면까지의 값이라서 폭 4.6의 벤치와 폭 1.12의 의자에서 다르다. 공격과 주행은 비교하지 않았다.
