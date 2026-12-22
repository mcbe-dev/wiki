# 바이너리 분석 원자료

위키 사이트(`docs/`)에 싣지 않는 네이티브 클라이언트 분석의 세부를 모아 둔 폴더다. 함수와 클래스 이름, 주소, 구조체와 vtable 오프셋, 코드를 찾는 데만 쓰인 해시처럼 결론을 재확인하거나 다음 판에서 다시 찾을 때만 필요한 정보가 여기에 있다. 결론과 실용적인 의미는 사이트 페이지에 있고, 각 항목은 그 페이지와 절을 가리킨다.

Docusaurus는 `docs/`만 빌드하므로 이 폴더는 사이트에 나오지 않는다. 판 번호가 붙은 값은 그 판에서만 맞다.

| 파일 | 짝이 되는 사이트 페이지 |
| --- | --- |
| [json-ui-engine.md](./json-ui-engine.md) | `docs/internals/json-ui-engine-findings.mdx` |
| [ore-ui-engine.md](./ore-ui-engine.md) | `docs/internals/ore-ui-engine-findings.mdx` |
| [ore-ui-loading-paths.md](./ore-ui-loading-paths.md) | `docs/ore-ui/loading-paths.mdx` |
| [ore-ui-geo-item.md](./ore-ui-geo-item.md) | `docs/ore-ui/geo-item-and-containers.mdx` |
| [ore-ui-overview.md](./ore-ui-overview.md) | `docs/ore-ui/overview.mdx` |
| [ore-ui-ddui-server-guide.md](./ore-ui-ddui-server-guide.md) | `docs/ore-ui/ddui-server-guide.mdx` |
| [block-item-definition-nbt.md](./block-item-definition-nbt.md) | `docs/server/custom-items-and-blocks.mdx` "블록·아이템 정의 NBT에서 실측한 것" |
| [structure-renderer.md](./structure-renderer.md) | `docs/design/structure-renderer.mdx` "2. 속성 전체" |
| [client-1-26-65-findings.md](./client-1-26-65-findings.md) | `docs/json-ui/files-and-definitions.mdx` 1.11절, `docs/ore-ui/overview.mdx`, `docs/scripting/versions-and-beta.mdx`, `docs/basics/manifest.mdx`, `docs/content/functions-and-commands.mdx` 7절, `docs/rendering/` 머티리얼과 Molang 절 |
| [re12-probes-1-26-70.md](./re12-probes-1-26-70.md) | RE12 문자열 식 평가와 실측 대조 |
| [re11-probes-1-26-70.md](./re11-probes-1-26-70.md) | RE11 앵커·크기 바인딩과 실측 대조 |
| [client-1-26-70-findings.md](./client-1-26-70-findings.md) | `docs/content/entities.mdx` 기본값 차이 표, 커스텀 블록 위 스폰, 엔더 드래곤, damage_sensor, trail, `docs/json-ui/input-buttons-toggles.mdx` 상자 칸과 폼 슬라이더, `docs/rendering/attachables-and-items.mdx` 장비 칸과 지도, `docs/server/server-software.mdx` |
| [re10-probes-1-26-70.md](./re10-probes-1-26-70.md) | 사이트 페이지가 아니라 시험 팩 `addons/re10-probes/README.md`의 결과표. V-01 NPC 대화, V-02 `hasitem`, V-03 책 한도, V-04 `/controlscheme` |
| [pack-access-strategies.md](./pack-access-strategies.md) | `docs/basics/pack-delivery-and-encryption.mdx`, `docs/ore-ui/modifying-pages.mdx`, ALT-11 |
| [r161-190/](./r161-190/README.md) | 사이트 페이지가 아니라 `trials/r161-190` Vibrant Visuals 실측 키트의 네이티브 질문에 대한 정적 판독과 실측 후속 판정 |
| [r101-160/](./r101-160/README.md) | 사이트 페이지가 아니라 `trials/r101-160` 실측 키트의 네이티브 질문에 대한 정적 판독과 실측 후속 판정 |
| [verification-gaps-code/](./verification-gaps-code/README.md) | 사이트 페이지가 아니라 main 4d188a18 검증 공백 중 코드 근거와 원자료 대조가 비어 있던 규칙과 시험 항목의 판독 |
| [runtime-trials-1-26-71/](./runtime-trials-1-26-71/README.md) | 사이트 페이지가 아니라 `trials/r101-160`, `trials/r161-190` 키트의 Windows 1.26.71.1 PC 실측 결과와 기록표 사본 |
| [death-hurt-animation/findings.md](./death-hurt-animation/findings.md) | `docs/content/entities.mdx` "사망 기울기, 사망 후 제거, 피격 신호", `docs/rendering/render-controllers.mdx` "색과 틴트" |
| [netease-guide/](./netease-guide/tasks-reverse.md) | 넷이즈 중국판 개발 가이드 대조: 과제, 식별자 목록, BDS 1.26.70.3 실측 원자료. |
