# 삼지창의 공격 출처와 창 태그

[대상 파일과 VA](README.md) · [재현](../../trials/addon-runtime/README.md#trident-jab) · [조건별 로그](../../trials/addon-runtime/results/trident-jab.json) · [공격 진행도 판독](arm-pose.md)

Windows 정식판 1.26.71.1 x86-64. REA CLI 6.7.0의 PE 기록 `ev_9b389dca85ab9604b5dbe40771128f2e20b516af3ffd8fa09bacd9b4409c6baa`, SHA-256 `8d9be19a58716ce402234cb84feafcc87ff34ba4264506ef08e80f699df8cdad`. 같은 파일의 PE 섹션과 예외 디렉터리에서 Capstone으로 정적 RIP 상대 참조·함수 경계와 호출 인수를 대조했다. 필드명은 이 빌드의 코드와 로그를 연결한 해석이다.

## 플레이어가 장비한 아이템 검사

- `140A50734–140A5074C`에서 `minecraft:is_spear` 문자열과 전역 `153983588`을 초기화 함수에 넘긴다. `14679E2DE–14679E31A`는 한 아이템에서 +208과 +210 포인터 사이의 항목을 38바이트 간격(16진수)으로 돌며 이 전역을 `14101D3A0`에 넘긴다. 이 참조만으로 플레이어의 애니메이션 컨트롤러를 특정하지 않았다.
- `1419570B6–1419570D9`에서 `query.equipped_item_any_tag`와 함께 쓰이는 테이블 `150389470`의 +10은 `141998470`이다. 이 콜백은 인자 수와 장비 슬롯 이름을 검사한 뒤 `141998618`에서 `14195E340`을 호출한다. 반환값 +23이 1일 때만 다음 비교로 간다. `14199864D`의 시작 인덱스는 1이다. `14199871F–141998765`도 장비의 +208과 +210 포인터 사이를 같은 간격으로 돌고, 각 첫 qword와 현재 인자 +8이 같으면 루프를 빠져나온다. 첫 인자인 슬롯과 뒤에 나오는 태그를 구별한다. 애니메이션 이름은 이 검사에 쓰이지 않는다.
- [공식 플레이어 예시](https://github.com/Mojang/bedrock-samples/blob/main/resource_pack/entity/player.entity.json)에서 주손의 이 태그가 `v.melee_spear_equipped`를 결정하고, 참일 때 창 공격에 쓸 시점별 값을 계산한다. [컨트롤러 예시](https://github.com/Mojang/bedrock-samples/blob/main/resource_pack/animation_controllers/player.animation_controllers.json)의 재생 조건과 변수 계산은 별개다. 공개 예시의 현재 내용과 설치 파일이 바이트 단위로 같다고 전제하지 않았다.

## 입력 출처와 사용 시간

- `14D48BD6B–14D48BDBC`의 `playerSwingStart` 등록에서 `145473530`을 가리킨다. `1454735A9`에 `PlayerSwingStartAfterEvent`, `14547375A`에 `player`가 있다. `145473A8F–145473AAA`와 `145473DD1–145473DE2`의 겹쳐 쓰는 리틀 엔디언 즉시값은 각각 `heldItemStack`과 `swingSource`다.
- `14BA6C62A`의 `EntitySwingSource` 등록 함수에서 `14BA6CA9F–14BA6CABA`는 `Mine`과 2를, `14BA6CD49–14BA6CD74`는 `Attack`과 4를 같은 `14BA6DC80`에 넘긴다. 스크립트 예제는 `EntitySwingSource.Attack`을 사용한다. 내부 숫자를 공개 API 값이나 패킷 번호로 쓰면 안 된다.
- `14194ED94–14194EDB7`에 `query.main_hand_item_use_duration`과 테이블 `150387A30`이 연결된다. +10의 `141992780`은 장비 조회에 슬롯 0을 넘긴 뒤 아이템 가상 호출 +28과 `141BD67B0`의 조건을 거친다. `1419927CF–141992802`에서 액터의 가상 호출 +4A8 결과를 정수에서 실수로 바꿔 쓴다. 이 경로에서 `swingSource`를 읽는 증거는 찾지 못했다. [예제](../../trials/addon-runtime/trident-jab.js)는 공격을 시작할 때 출처를 검사하고, 클립을 멈출 때는 별도로 주손 변경과 사용 시간을 확인한다.

## 게임에서 구별된 결과

`ItemStack.hasTag('minecraft:is_spear')`는 `minecraft:iron_spear`에서 참, `minecraft:trident`와 `minecraft:stick`에서 거짓이었다. 새 월드에서 창을 들기 전 삼지창에 창 클립만 재생하면 1인칭에서 다섯 변수, 외부 시점에서 두 변수에 미정의 오류가 생겼다. 창을 먼저 들고 공격한 새 월드에서는 같은 오류가 다시 찍히지 않았고, 삼지창이 철 창과 같은 자세로 뻗는 모습도 얻지 못했다. 변수 보존 시점이나 오류 중복 억제 여부는 이 두 실행만으로 정할 수 없다.

리소스 팩 단독 실험에서는 `c.owning_entity -> v.attack_time`을 따라 붙인 표시가 공격과 흑요석 채굴 양쪽에서 보였다. 스크립트 실험은 다섯 번의 `Mine`을 거르고 삼지창의 `Attack`에만 별도 클립을 요청했다. 공격 콜백과 소의 피해 로그가 같은 틱인 경우도, 한 틱 차이인 경우도 있었다. 이 자료로 클립의 창끝, 명중 타이밍, 사거리의 일치를 주장하지 않는다.
