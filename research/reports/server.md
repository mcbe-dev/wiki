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
- [동시 접속 수에 따른 부하 실험](../../docs/server/performance.mdx) — 하드웨어, 플레이어 분산도, 청크 수와 틱 시간을 함께 공개한다. 제목 일치 0쪽, 소제목 포함 1쪽.

## 본문 근거 신호

| 항목 | 해당 행 |
|---|---|
| 실측 표기 | 158 |
| 네이티브 참조 | 71 |
| 두 신호가 같은 행 | 10 |
| 코드 표기 | 478 |
| 바닐라 표기 | 0 |
| 작동팩 표기 | 0 |
| 문서 표기 | 8 |
| 커뮤니티 언급 | 31 |
| 추론 표기 | 68 |
| 실측과 버전 언급 | 45 |
| 실측과 환경 언급 | 54 |
| 재현 자료 경로 | 46 |
| 추가 확인 후보 | 75 |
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
| [server/join-loading-optimization](../../docs/server/join-loading-optimization.mdx) | 0 | 55 | 19 | 7 | 0 | 13 |
| [server/knockback-and-combat](../../docs/server/knockback-and-combat.mdx) | 0 | 0 | 1 | 4 | 0 | 3 |
| [server/movement-and-fluid-physics](../../docs/server/movement-and-fluid-physics.mdx) | 0 | 0 | 5 | 14 | 0 | 5 |
| [server/packet-lifecycle-and-limits](../../docs/server/packet-lifecycle-and-limits.mdx) | 0 | 6 | 8 | 17 | 0 | 4 |
| [server/performance](../../docs/server/performance.mdx) | 1 | 11 | 2 | 6 | 0 | 4 |
| [server/protocol-basics](../../docs/server/protocol-basics.mdx) | 3 | 9 | 6 | 8 | 0 | 5 |
| [server/resource-pack-delivery](../../docs/server/resource-pack-delivery.mdx) | 1 | 7 | 6 | 4 | 0 | 6 |
| [server/server-software](../../docs/server/server-software.mdx) | 2 | 8 | 1 | 7 | 0 | 3 |

## 원문에서 다시 읽을 위치

괄호 안은 해당 본문 행 번호다. 이미 해소된 과거 보고나 범위 제한도 포함한다.

- server/camera-and-input ([139](../../docs/server/camera-and-input.mdx#L139), [189](../../docs/server/camera-and-input.mdx#L189), [217](../../docs/server/camera-and-input.mdx#L217), [239](../../docs/server/camera-and-input.mdx#L239))
- server/crafting-data ([32](../../docs/server/crafting-data.mdx#L32))
- server/custom-items-and-blocks ([151](../../docs/server/custom-items-and-blocks.mdx#L151))
- server/fake-blocks-and-chunks ([27](../../docs/server/fake-blocks-and-chunks.mdx#L27), [69](../../docs/server/fake-blocks-and-chunks.mdx#L69))
- server/join-loading-optimization ([11](../../docs/server/join-loading-optimization.mdx#L11), [109](../../docs/server/join-loading-optimization.mdx#L109), [371](../../docs/server/join-loading-optimization.mdx#L371), [372](../../docs/server/join-loading-optimization.mdx#L372), [424](../../docs/server/join-loading-optimization.mdx#L424), [475](../../docs/server/join-loading-optimization.mdx#L475), [476](../../docs/server/join-loading-optimization.mdx#L476))
- server/knockback-and-combat ([10](../../docs/server/knockback-and-combat.mdx#L10), [184](../../docs/server/knockback-and-combat.mdx#L184), [592](../../docs/server/knockback-and-combat.mdx#L592), [594](../../docs/server/knockback-and-combat.mdx#L594))
- server/movement-and-fluid-physics ([9](../../docs/server/movement-and-fluid-physics.mdx#L9), [21](../../docs/server/movement-and-fluid-physics.mdx#L21), [83](../../docs/server/movement-and-fluid-physics.mdx#L83), [103](../../docs/server/movement-and-fluid-physics.mdx#L103), [252](../../docs/server/movement-and-fluid-physics.mdx#L252), [314](../../docs/server/movement-and-fluid-physics.mdx#L314), [349](../../docs/server/movement-and-fluid-physics.mdx#L349), [425](../../docs/server/movement-and-fluid-physics.mdx#L425), [449](../../docs/server/movement-and-fluid-physics.mdx#L449), [450](../../docs/server/movement-and-fluid-physics.mdx#L450), [524](../../docs/server/movement-and-fluid-physics.mdx#L524), [526](../../docs/server/movement-and-fluid-physics.mdx#L526), [527](../../docs/server/movement-and-fluid-physics.mdx#L527), [528](../../docs/server/movement-and-fluid-physics.mdx#L528))
- server/packet-lifecycle-and-limits ([14](../../docs/server/packet-lifecycle-and-limits.mdx#L14), [74](../../docs/server/packet-lifecycle-and-limits.mdx#L74), [298](../../docs/server/packet-lifecycle-and-limits.mdx#L298), [304](../../docs/server/packet-lifecycle-and-limits.mdx#L304), [380](../../docs/server/packet-lifecycle-and-limits.mdx#L380), [551](../../docs/server/packet-lifecycle-and-limits.mdx#L551), [595](../../docs/server/packet-lifecycle-and-limits.mdx#L595), [648](../../docs/server/packet-lifecycle-and-limits.mdx#L648), [663](../../docs/server/packet-lifecycle-and-limits.mdx#L663), [664](../../docs/server/packet-lifecycle-and-limits.mdx#L664), [665](../../docs/server/packet-lifecycle-and-limits.mdx#L665), [676](../../docs/server/packet-lifecycle-and-limits.mdx#L676), [677](../../docs/server/packet-lifecycle-and-limits.mdx#L677), [678](../../docs/server/packet-lifecycle-and-limits.mdx#L678), [679](../../docs/server/packet-lifecycle-and-limits.mdx#L679), [680](../../docs/server/packet-lifecycle-and-limits.mdx#L680), [681](../../docs/server/packet-lifecycle-and-limits.mdx#L681))
- server/performance ([31](../../docs/server/performance.mdx#L31), [32](../../docs/server/performance.mdx#L32), [51](../../docs/server/performance.mdx#L51), [65](../../docs/server/performance.mdx#L65), [93](../../docs/server/performance.mdx#L93), [130](../../docs/server/performance.mdx#L130))
- server/protocol-basics ([41](../../docs/server/protocol-basics.mdx#L41), [101](../../docs/server/protocol-basics.mdx#L101), [198](../../docs/server/protocol-basics.mdx#L198), [226](../../docs/server/protocol-basics.mdx#L226), [318](../../docs/server/protocol-basics.mdx#L318), [359](../../docs/server/protocol-basics.mdx#L359), [371](../../docs/server/protocol-basics.mdx#L371), [408](../../docs/server/protocol-basics.mdx#L408))
- server/resource-pack-delivery ([19](../../docs/server/resource-pack-delivery.mdx#L19), [26](../../docs/server/resource-pack-delivery.mdx#L26), [197](../../docs/server/resource-pack-delivery.mdx#L197), [227](../../docs/server/resource-pack-delivery.mdx#L227))
- server/server-software ([71](../../docs/server/server-software.mdx#L71), [89](../../docs/server/server-software.mdx#L89), [133](../../docs/server/server-software.mdx#L133), [182](../../docs/server/server-software.mdx#L182), [198](../../docs/server/server-software.mdx#L198), [236](../../docs/server/server-software.mdx#L236), [251](../../docs/server/server-software.mdx#L251))
