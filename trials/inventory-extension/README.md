# inventory-extension

`common.inventory_panel`에 확장 패널(`ext.root`)을 덧붙이는 리소스 팩 실험(`format_version: 2`, `min_engine_version: [1, 21, 90]`, 버전 `1.0.11`)이다. `combined_hotbar_and_inventory_items`의 36번 칸(`collection_index: 36`)의 `#inventory_stack_count`·`#hover_text`로 표시 여부와 제목을 제어한다.

| 경로 | 내용 |
| --- | --- |
| [pack/manifest.json](./pack/manifest.json) | 리소스 팩 매니페스트 (`inventory-extension`, `1.0.11`) |
| [pack/ui/_ui_defs.json](./pack/ui/_ui_defs.json) | `ui/ext.json` 등록 |
| [pack/ui/ui_common.json](./pack/ui/ui_common.json) | `common.inventory_panel`에 `extension@ext.root` 추가 |
| [pack/ui/ext.json](./pack/ui/ext.json) | `ext` 네임스페이스 UI 정의 (`ext_marker`, `gear` 패널 등) |
| [pack/textures/ui/ext/](./pack/textures/ui/ext/) | 슬롯·버튼 텍스처 9개 (`belt.png`, `button.json`, `button.png`, `cape.png`, `charm.png`, `fill.png`, `glove.png`, `necklace.png`, `ring.png`) |
