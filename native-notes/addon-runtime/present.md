# 엔티티 보관함의 실제 크기와 화면에 그린 칸 수

[Windows 정식판 1.26.71.1 정적 VA와 SHA-256](README.md) · [인게임 대조](../../trials/addon-runtime/README.md#present)

## 먼저 모델 크기를 넣고 제목을 따로 넣는다

- `0x141544680`은 +0x12D0에서 모델을 얻고 7로 찾은 항목을 사용한다. `0x1415446CF`에서 `0x1465D4200`을 부른 뒤 반환값을 `edx`에 넣어 `0x1415446DD`에서 `0x1416A0FF0`을 부른다. 모델이 비어 있는 분기는 0이다. 이어 `0x1415446E8`에서 `0x14169A360`을 부른다. `0x14696CE60`도 +0x12F0과 0x47을 쓰는 차이가 있고 `0x14696CEAF`, `0x14696CEBD`, `0x14696CEC8`에서 같은 세 함수를 부른다.
- `0x1416A1013`에서 정수를 보존한 뒤 `0x1416A1023`의 `$container_size` 항목에 값을 넣는다. `0x1416A104A`~`0x1416A106C`에서 1 미만이면 1, 55 이상이면 6을 고른다. 중간 구간은 `((n+8) × 57) >> 9`다. 1~54의 모든 정수에서 9칸씩 올림한 행 수와 같다. `0x1416A1078`에서 `$container_rows_`를 읽어 `0x1416A10A9`, `0x1416A10B2`에서 1부터 6까지 각각 그 행 수와 비교한다. 행 플래그가 6이라고 해서 화면에 6행이 그려지지는 않았다.
- `0x14169A393`, `0x14169A3C8`, `0x14169A412`에서 `__string`, `__rawtext`, `value`를 구성한 뒤 `0x14169A47A`에서 `$container_title` 키에 넣고 `0x14169A4B9`에서 `$localize_title`을 처리한다. 제목과 크기의 저장 형식이 다르다. 비교식에서 직접 읽기와 복사를 구분한 이유다. 복사 뒤의 비교 결과는 화면 대조에서 확인했다.

## 화면 선택과 그리드

`0x1412F7A23`에 `chest.small_chest_screen`을 바로 쓰는 분기가 있고, `0x1412F7F2B`~`0x1412F7F41`에는 +0x310을 검사해 작은 화면과 큰 화면 중 하나를 고르는 분기가 있다([큰 상자](extra.md)). 개별 실험이 어느 분기를 통과했는지는 실행 추적으로 확인하지 않았다.

그리드 생성 함수 `0x145E8F3C0`은 `0x145E8F9B2`에서 `grid_dimensions`를, `0x145E8F9DD`에서 `maximum_grid_items`를 읽는다. `0x145E8FA42`에서 앞의 두 성분을 +0x10에, `0x145E8FA47`에서 뒤의 정수를 +0x7C에 저장한다. `0x145E8FA5F`에서는 `grid_dimension_binding`, `0x145E8FB3E`에서 `collection_name`, `0x145E8FC82`에서 `grid_item_template`을 읽는다.

화면 격자와 실제 보관함은 따로 측정했다. `InventoryContent` 목록 길이와 Script API `Container.size`를 화면 트리의 `chest_grid_item` 개수와 비교했다. 27칸을 한 칸으로 그린 경우 게임패드 Y는 보이지 않는 두 번째 칸을 목적지로 보냈다. 닫고 다시 연 뒤 수신 목록과 Script API 양쪽에 그 물건이 남았다. 이 결과를 외부 서버의 유효성 검사나 별개 계정의 접근 가능성으로 확대하지 않는다.

## 포켓 UI의 좌우 격자

같은 빌드에 설치된 리소스에서 `chest.small_chest_screen`의 두 조건은 클래식의 `chest.small_chest_panel`과 포켓의 `pocket_containers.small_chest_panel`로 갈린다. 뒤쪽은 `panel`을 상속하면서 `$container_size`에 27을 둔다. 왼쪽은 별도로 36을 설정한다. 포켓의 `inventory_grid`는 `maximum_grid_items`에 `$container_size`를 쓴다.

`giftdual`에서는 화면에서 크기와 제목을 먼저 받아 두고 포켓의 자식 패널에서 조건에 맞는 경우에만 크기를 바꾼다. 좌우를 구분해 `pocket_ui_container_item`을 셌다. Windows 포켓 프로필에서 얻은 결과로 휴대폰의 터치 판정까지 알 수는 없다. 이름표 유무에 따른 소환 차이도 이 클라이언트 UI 경로만으로 설명하지 않는다.
