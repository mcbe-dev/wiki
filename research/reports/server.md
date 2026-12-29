# 서버와 프로토콜

[전체 현황](../summary.md) · [집계 기준](../README.md)

한국어 16쪽 중 본문 15쪽을 행 단위로 조사했다. 열 사이에 중복이 있다. 0은 해당 신호를 찾지 못했다는 뜻이다.

## 검토한 질문

### A · 서버 팩 강제와 클라이언트 확인 창 분리

texturepack-required의 전송 필드, 거절 시 연결 종료, 글로벌 팩의 적용, 다운로드 창은 서로 다른 관찰이다. 기존 서버 측 결과만으로 창 표시를 확정할 수 없다.

**완료 기준**  깨끗한 캐시와 재접속, 플래그 on/off를 교차한다. 동의 창 캡처·거절 결과·글로벌 전용 텍스처·겹치는 텍스처를 같은 버전 쌍으로 기록한다.

[server-software.mdx L71](../../docs/server/server-software.mdx#L71) · [addon-technique-ideas.mdx L153](../../docs/design/addon-technique-ideas.mdx#L153) · [pack-delivery-and-encryption.mdx L36](../../docs/basics/pack-delivery-and-encryption.mdx#L36)

### C · 팩 용량과 접속 지연의 관계

기기 정보 없이 한 번씩 잰 접속 결과를 서버 처리량이나 여러 플랫폼의 대표값으로 사용할 수 없다.

**완료 기준**  동일 기기에서 캐시 상태를 고정하고 접속 순서를 교차한다. 다운로드 완료·월드 전송·초기화 시각과 표본 분포를 분리한다.

[performance.mdx L91](../../docs/server/performance.mdx#L91) · [resource-pack-delivery.mdx L19](../../docs/server/resource-pack-delivery.mdx#L19)

## 주제 보강 후보

- [PocketMine-MP 플러그인의 아이템과 폼](../../docs/server/index.mdx) — BDS와 다른 아이템 등록 및 폼 응답을 작은 플러그인으로 비교한다. 제목 일치 0쪽, 소제목 포함 1쪽.
- [Nukkit 계열 플러그인 호환성](../../docs/server/index.mdx) — Nukkit과 PowerNukkitX에 같은 동작을 구현하고 빌드별 차이를 적는다. 제목 일치 0쪽, 소제목 포함 0쪽.
- [Geyser에서의 팩과 입력 차이](../../docs/server/server-software.mdx) — 같은 메뉴의 팩 적용과 선택 결과를 브리지 유무에 따라 비교한다. 제목 일치 0쪽, 소제목 포함 0쪽.
- [동시 접속 수에 따른 부하 실험](../../docs/server/performance.mdx) — 하드웨어, 플레이어 분산도, 청크 수와 틱 시간을 함께 공개한다. 제목 일치 0쪽, 소제목 포함 0쪽.

## 본문 근거 신호

| 항목 | 해당 행 |
|---|---|
| 실측 표기 | 93 |
| 네이티브 참조 | 49 |
| 두 신호가 같은 행 | 7 |
| 코드 표기 | 299 |
| 바닐라 표기 | 0 |
| 작동팩 표기 | 0 |
| 문서 표기 | 8 |
| 커뮤니티 언급 | 30 |
| 추론 표기 | 35 |
| 실측과 버전 언급 | 30 |
| 실측과 환경 언급 | 27 |
| 재현 자료 경로 | 24 |
| 추가 확인 후보 | 86 |
| 충돌 표시 후보 | 1 |

## 본문별 대조

| 원문 | 공식 출처 ID 수 | 실측 행 | 네이티브 참조 행 | 검토 행 | 다운로드 ID 수 | 연계 자료 수 |
|---|---|---|---|---|---|---|
| [guides/server-custom-blocks-items](../../docs/guides/server-custom-blocks-items.mdx) | 4 | 26 | 14 | 0 | 0 | 0 |
| [server/camera-and-input](../../docs/server/camera-and-input.mdx) | 0 | 13 | 0 | 4 | 0 | 0 |
| [server/crafting-data](../../docs/server/crafting-data.mdx) | 0 | 0 | 0 | 1 | 0 | 0 |
| [server/custom-items-and-blocks](../../docs/server/custom-items-and-blocks.mdx) | 1 | 13 | 8 | 1 | 0 | 1 |
| [server/dragonfly-notes](../../docs/server/dragonfly-notes.mdx) | 0 | 4 | 0 | 0 | 0 | 0 |
| [server/fake-blocks-and-chunks](../../docs/server/fake-blocks-and-chunks.mdx) | 1 | 6 | 1 | 2 | 0 | 2 |
| [server/implementation-matrix](../../docs/server/implementation-matrix.mdx) | 1 | 0 | 0 | 0 | 0 | 0 |
| [server/join-loading-optimization](../../docs/server/join-loading-optimization.mdx) | 0 | 6 | 10 | 9 | 0 | 1 |
| [server/knockback-and-combat](../../docs/server/knockback-and-combat.mdx) | 0 | 0 | 1 | 7 | 0 | 1 |
| [server/movement-and-fluid-physics](../../docs/server/movement-and-fluid-physics.mdx) | 0 | 0 | 3 | 16 | 0 | 3 |
| [server/packet-lifecycle-and-limits](../../docs/server/packet-lifecycle-and-limits.mdx) | 0 | 2 | 3 | 20 | 0 | 2 |
| [server/performance](../../docs/server/performance.mdx) | 1 | 6 | 2 | 6 | 0 | 3 |
| [server/protocol-basics](../../docs/server/protocol-basics.mdx) | 3 | 6 | 4 | 8 | 0 | 4 |
| [server/resource-pack-delivery](../../docs/server/resource-pack-delivery.mdx) | 1 | 3 | 2 | 5 | 0 | 2 |
| [server/server-software](../../docs/server/server-software.mdx) | 2 | 8 | 1 | 7 | 0 | 3 |

## 원문에서 다시 읽을 위치

괄호 안은 해당 본문 행 번호다. 이미 해소된 과거 보고나 범위 제한도 포함한다.

- server/camera-and-input ([139](../../docs/server/camera-and-input.mdx#L139), [189](../../docs/server/camera-and-input.mdx#L189), [217](../../docs/server/camera-and-input.mdx#L217), [239](../../docs/server/camera-and-input.mdx#L239))
- server/crafting-data ([32](../../docs/server/crafting-data.mdx#L32))
- server/custom-items-and-blocks ([151](../../docs/server/custom-items-and-blocks.mdx#L151))
- server/fake-blocks-and-chunks ([27](../../docs/server/fake-blocks-and-chunks.mdx#L27), [69](../../docs/server/fake-blocks-and-chunks.mdx#L69))
- server/join-loading-optimization ([11](../../docs/server/join-loading-optimization.mdx#L11), [158](../../docs/server/join-loading-optimization.mdx#L158), [171](../../docs/server/join-loading-optimization.mdx#L171), [187](../../docs/server/join-loading-optimization.mdx#L187), [192](../../docs/server/join-loading-optimization.mdx#L192), [195](../../docs/server/join-loading-optimization.mdx#L195), [201](../../docs/server/join-loading-optimization.mdx#L201), [211](../../docs/server/join-loading-optimization.mdx#L211), [214](../../docs/server/join-loading-optimization.mdx#L214))
- server/knockback-and-combat ([10](../../docs/server/knockback-and-combat.mdx#L10), [174](../../docs/server/knockback-and-combat.mdx#L174), [437](../../docs/server/knockback-and-combat.mdx#L437), [439](../../docs/server/knockback-and-combat.mdx#L439), [440](../../docs/server/knockback-and-combat.mdx#L440), [441](../../docs/server/knockback-and-combat.mdx#L441), [443](../../docs/server/knockback-and-combat.mdx#L443))
- server/movement-and-fluid-physics ([9](../../docs/server/movement-and-fluid-physics.mdx#L9), [19](../../docs/server/movement-and-fluid-physics.mdx#L19), [54](../../docs/server/movement-and-fluid-physics.mdx#L54), [62](../../docs/server/movement-and-fluid-physics.mdx#L62), [138](../../docs/server/movement-and-fluid-physics.mdx#L138), [140](../../docs/server/movement-and-fluid-physics.mdx#L140), [154](../../docs/server/movement-and-fluid-physics.mdx#L154), [240](../../docs/server/movement-and-fluid-physics.mdx#L240), [293](../../docs/server/movement-and-fluid-physics.mdx#L293), [317](../../docs/server/movement-and-fluid-physics.mdx#L317), [318](../../docs/server/movement-and-fluid-physics.mdx#L318), [322](../../docs/server/movement-and-fluid-physics.mdx#L322), [379](../../docs/server/movement-and-fluid-physics.mdx#L379), [381](../../docs/server/movement-and-fluid-physics.mdx#L381), [382](../../docs/server/movement-and-fluid-physics.mdx#L382), [383](../../docs/server/movement-and-fluid-physics.mdx#L383))
- server/packet-lifecycle-and-limits ([14](../../docs/server/packet-lifecycle-and-limits.mdx#L14), [38](../../docs/server/packet-lifecycle-and-limits.mdx#L38), [203](../../docs/server/packet-lifecycle-and-limits.mdx#L203), [210](../../docs/server/packet-lifecycle-and-limits.mdx#L210), [241](../../docs/server/packet-lifecycle-and-limits.mdx#L241), [259](../../docs/server/packet-lifecycle-and-limits.mdx#L259), [265](../../docs/server/packet-lifecycle-and-limits.mdx#L265), [328](../../docs/server/packet-lifecycle-and-limits.mdx#L328), [336](../../docs/server/packet-lifecycle-and-limits.mdx#L336), [394](../../docs/server/packet-lifecycle-and-limits.mdx#L394), [432](../../docs/server/packet-lifecycle-and-limits.mdx#L432), [438](../../docs/server/packet-lifecycle-and-limits.mdx#L438), [473](../../docs/server/packet-lifecycle-and-limits.mdx#L473), [479](../../docs/server/packet-lifecycle-and-limits.mdx#L479), [480](../../docs/server/packet-lifecycle-and-limits.mdx#L480), [481](../../docs/server/packet-lifecycle-and-limits.mdx#L481), [482](../../docs/server/packet-lifecycle-and-limits.mdx#L482), [483](../../docs/server/packet-lifecycle-and-limits.mdx#L483), [484](../../docs/server/packet-lifecycle-and-limits.mdx#L484), [485](../../docs/server/packet-lifecycle-and-limits.mdx#L485))
- server/performance ([31](../../docs/server/performance.mdx#L31), [32](../../docs/server/performance.mdx#L32), [51](../../docs/server/performance.mdx#L51), [65](../../docs/server/performance.mdx#L65), [93](../../docs/server/performance.mdx#L93), [101](../../docs/server/performance.mdx#L101))
- server/protocol-basics ([41](../../docs/server/protocol-basics.mdx#L41), [100](../../docs/server/protocol-basics.mdx#L100), [197](../../docs/server/protocol-basics.mdx#L197), [224](../../docs/server/protocol-basics.mdx#L224), [316](../../docs/server/protocol-basics.mdx#L316), [357](../../docs/server/protocol-basics.mdx#L357), [369](../../docs/server/protocol-basics.mdx#L369), [406](../../docs/server/protocol-basics.mdx#L406))
- server/resource-pack-delivery ([19](../../docs/server/resource-pack-delivery.mdx#L19), [26](../../docs/server/resource-pack-delivery.mdx#L26), [27](../../docs/server/resource-pack-delivery.mdx#L27), [168](../../docs/server/resource-pack-delivery.mdx#L168), [188](../../docs/server/resource-pack-delivery.mdx#L188))
- server/server-software ([71](../../docs/server/server-software.mdx#L71), [89](../../docs/server/server-software.mdx#L89), [133](../../docs/server/server-software.mdx#L133), [182](../../docs/server/server-software.mdx#L182), [198](../../docs/server/server-software.mdx#L198), [236](../../docs/server/server-software.mdx#L236), [251](../../docs/server/server-software.mdx#L251))
