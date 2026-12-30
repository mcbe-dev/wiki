# 잔디 머리 장식의 면 선택과 렌더 컨트롤러 색

Windows 정식판 1.26.71.1 x86-64. 기본 주소 `140000000`, 아래 VA와 오프셋은 16진수다. 실행 파일 SHA-256은 `8d9be19a58716ce402234cb84feafcc87ff34ba4264506ef08e80f699df8cdad`다. PE 예외 디렉터리의 함수 범위와 Capstone 명령어를 확인하고 [원본 화면](../../static/img/design/addon-runtime/leafmask/) 및 [슬롯 검사](../../trials/addon-runtime/results/leafmask.json)와 대조했다.

## 아이템과 어태처블을 연결하는 항목

- `1430AE220`의 `1430AEA5C`에 `minecraft:attachable`, `1430AEC6B`에 `geometry`, `1430AEEE0`에 `textures`, `1430AF20B`에 `materials`, `1430AFC4B`에 `render_controllers` 참조가 있다.
- `1430B0F8B`는 지역 플래그를 검사한다. 다음 분기에서 `1430B0F98`이 `item` 키를 읽고 `1430B0FA2`가 `140002B80`을 호출한다. `1430B0FAE`의 검사 결과에 따라 `1430B1232`로 건너뛰거나 값의 형태를 검사한다. 이 항목이 별도 처리된다는 근거다. 같은 아이템을 참조하는 다른 팩과의 우선순위는 여기서 결정할 수 없다.
- [서로 다른 식별자](../../static/img/design/addon-runtime/leafmask/linkedproof.png)와 [둘 다 잔디 블록인 식별자](../../static/img/design/addon-runtime/leafmask/match.png)를 별도 RP 월드에서 대조했다. `item`은 두 월드 모두 `minecraft:grass_block`이다. 두 경우 모두 연두색 바닥 세 칸이 해당 슬롯을 확인하고, 지정한 무늬가 머리에 나타났다. `item`을 지운 경우는 시험하지 않았다.

## 큐브의 면별 UV

`1479074A0`의 `1479079DB`에 `cubes`, `147907B86`에 `uv` 참조가 있다. `147907BED`, `147907C7C`, `147907CF2`, `147907D68`, `147907DDD`, `147907E53`에서 같은 `147909DC0`을 여섯 번 호출한다. 각 키는 순서대로 `north`, `south`, `east`, `west`, `up`, `down`이다. 뒤의 네 개는 짧은 리틀엔디언 즉시값 `74736165`, `74736577`, `7075`, `6E776F64`로 준비한다.

`147909DF9`는 인덱스에 따라 비트를 검사한다. `147909E36`과 `147909E48`은 `uv`와 `uv_size`를 각각 준비하고 `140002820`을 호출한다. `147909F43`에는 `material_instance` 참조도 있다. 이 경로는 면별 데이터를 다룬다는 근거다. `material_instance`로 어태처블의 색을 지정할 수 있는지는 확인하지 않았다.

## 색 필드의 적용 범위

`14301B0B0`에서 렌더 컨트롤러의 `materials`, `textures`, `geometry` 키를 `14301C11A`, `14301C138`, `14301C156`에서 참조한다. `14301D17E`의 `color`와 `14301D1B2`의 `overlay_color`는 각각 `14301D1A0`, `14301D1D4`에서 같은 `1430119D0`을 호출한다. 결과 바이트의 임시 위치는 `[rbp+2A0]`, `[rbp+2A8]`로 구별된다. 뒤이어 `on_fire_color`, `is_hurt_color`와 `part_visibility` 처리가 있다.

해당 구간은 컨트롤러 수준의 필드를 해석한다. 색 계산이 최종 픽셀에 반영됐는지는 화면으로 확인해야 한다. [재현 절차](../../trials/addon-runtime/README.md#leafmask)와 [생성기](../../trials/addon-runtime/leafmask.mjs)를 함께 참고한다.
