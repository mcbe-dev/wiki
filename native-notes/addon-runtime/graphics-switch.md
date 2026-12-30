# 그래픽 모드 선택과 게임 중 전환 허용

Windows 정식판 1.26.71.1 x64, 이미지 기준 주소 `0x140000000`. REA 6.7.0의 `inspect_pe_resources`에서 확인한 실행 파일 SHA-256은 `8d9be19a58716ce402234cb84feafcc87ff34ba4264506ef08e80f699df8cdad`다(근거 ID `ev_9b389dca85ab9604b5dbe40771128f2e20b516af3ffd8fa09bacd9b4409c6baa`). 다음 VA는 별도로 PE 섹션과 `.pdata` 함수 범위를 읽고 Capstone으로 x64 명령을 판독한 결과다. [실험 조건](../../trials/addon-runtime/README.md#graphics-switch)과 [기록](../../trials/addon-runtime/results/graphics-switch.json)을 함께 본다.

## 두 설정에 붙은 이름

[샘플의 드롭다운](https://github.com/Mojang/bedrock-samples/blob/v1.26.70.3/resource_pack/ui/settings_sections/general_section.json#L3023-L3033)은 `graphics_mode_dropdown`과 `#graphics_mode_dropdown_enabled`를 쓴다. [전환 허용 스위치](https://github.com/Mojang/bedrock-samples/blob/v1.26.70.3/resource_pack/ui/settings_sections/general_section.json#L3944-L3949)는 `graphics_mode_switch`, `#graphics_mode_switch`, `#graphics_mode_switch_enabled`를 쓴다. [네 가지 선택지](https://github.com/Mojang/bedrock-samples/blob/v1.26.70.3/resource_pack/ui/settings_sections/general_section.json#L10999-L11026) 가운데 deferred는 `not $new_video_settings` 조건과 `#graphics_mode_radio_deferred_enabled`도 쓴다. 샘플 버전은 1.26.70.3이며 이 레이아웃 전체가 실행됐다고 전제하지 않았다.

`0x146757320` 범위에 아래 결합이 보인다. RIP 상대 참조 직후 인접 레코드에 쓰는 정수와 이름을 대조했다. 레코드 간격은 `0x28`이다.

| 이름 | 참조 | 정수 쓰기 | 값 |
| --- | --- | --- | --- |
| `#graphics_mode_radio_simple` | `0x146766c3c` | `0x146766c4a` | 0 |
| `#graphics_mode_radio_fancy` | `0x146766cc2` | `0x146766cd0` | 1 |
| `#graphics_mode_radio_deferred` | `0x146766d4f` | `0x146766d5d` | 2 |
| `#graphics_mode_radio_ray_traced` | `0x146766ddc` | `0x146766dea` | 3 |

- `0x146766e2e`, `0x146766e45`, `0x146766e60`, `0x146766e7b`에서 차례로 `0x140aed390`을 부른다. 대상 컬렉션은 `rbp+0x5c50`에 있다. `0x146767219` 부근에서 `graphics_mode_dropdown`을 준비하고, `0x14676726e`에서 컬렉션 주소를 `r9`에 실어 `0x146767278`에서 `0x143a181c0`으로 넘긴다.
- 전환 허용의 enabled·상태·이름 참조는 각각 `0x146762ac3`, `0x146762b2d`, `0x146762bae`이고, `0x146762bf8`에서는 별도로 `0x1465f4da0`을 부른다. 메인 메뉴에서 이 스위치만 바꾼 `title-allow-click`에서 허용값만 1이 됐고 모드값은 0이었다. 모드를 선택한 `plain-pick-vv`에서 모드값은 여전히 0이었으며 설정을 닫은 `plain-confirm-vv`에서 2가 됐다.

## 누른 화면에 따른 차이

[바닐라 라디오 템플릿](https://github.com/Mojang/bedrock-samples/blob/v1.26.70.3/resource_pack/ui/settings_sections/settings_common.json#L1112-L1135)은 `common.radio_toggle`을 상속하며 `$toggle_name` 기본값이 상태 바인딩 이름이다. [공통 토글](https://github.com/Mojang/bedrock-samples/blob/v1.26.70.3/resource_pack/ui/ui_common.json#L506-L517)의 `#toggle_state`에 연결된다. [이전된 설정 탭](https://github.com/Mojang/bedrock-samples/blob/v1.26.70.3/resource_pack/ui/settings_screen.json#L323-L337)을 숨기는 조건도 있다. 실제 비디오 설정에서 Ore UI의 Video 요소를 읽은 회차가 있다. 다른 회차에는 트리에 gameplay 문서만 보여 같은 게임 도구의 화면과 마우스 입력을 썼다. 옛 설정 페이지에 넣은 표식은 관찰되지 않았다. 이 결과로 모든 기기에서 해당 JSON 파일이 무시된다고 판단할 수 없다.

[일시정지 화면](https://github.com/Mojang/bedrock-samples/blob/v1.26.70.3/resource_pack/ui/pause_screen.json#L699-L701)의 `button.menu_settings`는 FNV-1a 32비트 ID `0xfa80e49a`다. `0x143a473a0`, `0x146600714`에서 이 값이 보이며 다음 등록 대상은 `0x14642ef20`이다. 관련 콜백 표의 +0x10 위치에 `0x15046ec88 → 0x143a86c20`, `0x15055dbf8 → 0x14665b940`이 보인다. 각 콜백을 특정 화면에 일대일로 배정하지 않았다. 실험에서는 일시정지 화면의 이 버튼으로 설정에 진입했고 HUD의 같은 목표 ID로는 HUD에 남았다.

시험을 위해 지은 `button.graphics_mode`(`0xa85ef9ca`), `button.graphics_mode_switch`(`0xc086aacf`), `button.toggle_renderer`(`0xa09cd06d`)의 리틀엔디언 4바이트 즉시값은 `.text`에서 찾지 못했다. 실제로 작동한 `button.slot_8`도 [동적으로 등록](holdtag.md)되므로 즉시값 부재로 사용 불가를 판정할 수 없다. `key.toggleRenderer`는 [영문 문자열](https://github.com/Mojang/bedrock-samples/blob/v1.26.70.3/resource_pack/texts/en_US.lang#L6099)에 있다. 측정한 두 키보드 설정 묶음에서 이 키의 저장 항목을 찾지 못했고 세미콜론 키로 전환되지 않았다. 사용자 지정 바인딩과 다른 물리 키보드 배열에서는 미검증이다.

## 실제 적용된 모드의 판독

`query.graphics_mode_is_any` 참조 `0x14195a208` 부근에서 `0x14195a258`이 `0x141948570`을 호출한다. `0x14107b000`에서 인자 없음, 행동 팩, 로드, 컨텍스트 관련 오류 문구의 참조가 `0x14107b162`, `0x14107b16b`, `0x14107b174`, `0x14107b17d`에 모인다. `0x14107b14a`에서 바이트를 읽고 `0x14107b14f`에서 3과 비교한다. 범위 안이면 `0x14107b155`에서 표 `0x150343780`을 가리키고 `0x14107b15c`에서 8바이트 간격으로 항목을 읽는다. `0x14107b1ff`에서 인자 유형을 검사하고 `0x14107b204`에서 비교해 일치하면 `0x14107b229`로 간다. 불일치하면 16바이트씩 다음 인자를 보며 `0x14107b222`에서 반복한다.

이 경로는 [모드 일치 여부 쿼리](https://learn.microsoft.com/en-us/minecraft/creator/reference/content/molangreference/examples/molangconcepts/queryfunctions/query_graphics_mode_is_any?view=minecraft-bedrock-stable)에 부합한다. 옵션을 바꾸는 경로는 여기에서 확인하지 못했다. [표지판](../../trials/addon-runtime/graphics-meter.mjs)의 텍스처 배열 순서는 예제의 자체 규칙이다. `meter-pack`과 `meter-bare`는 실시간 옵션과 저장값이 모두 2인데 쿼리 결과로 표시된 글자는 각각 `VIBRANT`, `FANCY`였다. 선택값만으로 화면에 적용된 렌더링 방식을 판별하기 어렵다.
