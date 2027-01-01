# 애니메이션

[전체 현황](../summary.md) · [집계 기준](../README.md)

한국어 9쪽 중 본문 9쪽을 행 단위로 조사했다. 열 사이에 중복이 있다. 0은 해당 신호를 찾지 못했다는 뜻이다.

## 검토한 질문

### B · 저틱 환경에서 바퀴 회전과 이동 거리

정지 조향과 역조향 캡처로는 저틱 환경의 주행 거리를 확인할 수 없다.

**완료 기준**  같은 경로와 바퀴 크기를 사용해 정상·저틱에서 위치와 누적 회전을 같은 시점에 기록한다. 각도 오차와 관찰 간격을 함께 남긴다.

[motion-kart.mdx L88](../../docs/guides/motion-kart.mdx#L88)

## 주제 보강 후보

- [관전자 시점의 애니메이션 동기화](../../docs/guides/rider-animation.mdx) — 3인칭 자기 화면과 원격 관찰 결과를 같은 틱 기준으로 비교한다. 제목 일치 0쪽, 소제목 포함 0쪽.

## 본문 근거 신호

| 항목 | 해당 행 |
|---|---|
| 실측 표기 | 30 |
| 네이티브 참조 | 4 |
| 두 신호가 같은 행 | 0 |
| 코드 표기 | 12 |
| 바닐라 표기 | 0 |
| 작동팩 표기 | 0 |
| 문서 표기 | 1 |
| 커뮤니티 언급 | 2 |
| 추론 표기 | 0 |
| 실측과 버전 언급 | 27 |
| 실측과 환경 언급 | 24 |
| 재현 자료 경로 | 82 |
| 추가 확인 후보 | 14 |
| 충돌 표시 후보 | 0 |

## 본문별 대조

| 원문 | 공식 출처 ID 수 | 실측 행 | 네이티브 참조 행 | 검토 행 | 다운로드 ID 수 | 연계 자료 수 |
|---|---|---|---|---|---|---|
| [design/clockwork-bird](../../docs/design/clockwork-bird.mdx) | 0 | 1 | 0 | 0 | 1 | 1 |
| [guides/motion-blade](../../docs/guides/motion-blade.mdx) | 0 | 2 | 0 | 0 | 1 | 1 |
| [guides/motion-kart](../../docs/guides/motion-kart.mdx) | 1 | 2 | 0 | 3 | 1 | 1 |
| [guides/motion-monster](../../docs/guides/motion-monster.mdx) | 0 | 2 | 0 | 1 | 1 | 1 |
| [guides/motion-pet](../../docs/guides/motion-pet.mdx) | 0 | 2 | 0 | 0 | 1 | 1 |
| [guides/motion-press](../../docs/guides/motion-press.mdx) | 0 | 2 | 0 | 0 | 1 | 1 |
| [guides/motion-spell](../../docs/guides/motion-spell.mdx) | 0 | 2 | 0 | 0 | 1 | 1 |
| [guides/rider-animation](../../docs/guides/rider-animation.mdx) | 1 | 10 | 2 | 5 | 1 | 0 |
| [rendering/animations-and-controllers](../../docs/rendering/animations-and-controllers.mdx) | 1 | 7 | 2 | 5 | 0 | 0 |

## 원문에서 다시 읽을 위치

괄호 안은 해당 본문 행 번호다. 이미 해소된 과거 보고나 범위 제한도 포함한다.

- guides/motion-kart ([32](../../docs/guides/motion-kart.mdx#L32), [86](../../docs/guides/motion-kart.mdx#L86), [88](../../docs/guides/motion-kart.mdx#L88))
- guides/motion-monster ([31](../../docs/guides/motion-monster.mdx#L31))
- guides/rider-animation ([12](../../docs/guides/rider-animation.mdx#L12), [13](../../docs/guides/rider-animation.mdx#L13), [54](../../docs/guides/rider-animation.mdx#L54), [100](../../docs/guides/rider-animation.mdx#L100), [132](../../docs/guides/rider-animation.mdx#L132))
- rendering/animations-and-controllers ([139](../../docs/rendering/animations-and-controllers.mdx#L139), [212](../../docs/rendering/animations-and-controllers.mdx#L212), [242](../../docs/rendering/animations-and-controllers.mdx#L242), [277](../../docs/rendering/animations-and-controllers.mdx#L277), [293](../../docs/rendering/animations-and-controllers.mdx#L293))
