# 같은 방향에 본 두 개 지정

[Windows 정식판 1.26.71.1 정적 VA와 SHA-256](README.md) · [화면과 충돌 대조](../../trials/addon-runtime/README.md#rails)

## 본 지정 단위

`14AAD0310`에서 `14AAD036B`의 Rule Geometry Part 아래에 `bone`(`14AAD03B3`), `cube`(`14AAD04EA`), `face`(`14AAD08A9`)를 등록한다. `14AAD0A1A`의 Rule에는 `geometry_part`(`14AAD0A62`)와 `direction`(`14AAD0B92`)이 따라오고 `14AAD1B35`에 `rules`가 있다.

## 조건 등록

`14AC3C0B0`에서 Rule Condition 이름 뒤로 `same_culling_layer`(`14AC3C163`), `same_block`(`14AC3C493`), `same_block_permutation`(`14AC3C7AC`)을 참조한다. Rule의 condition, geometry_part, direction은 각각 `14AC3CB2F`, `14AC3CE97`, `14AC3CFCD`이며 `14AC3D9B8`에 rules가 있다.

이 구조를 따라 같은 direction과 condition을 반복하고 geometry_part의 bone만 바꿨다. 스키마 등록만으로 중복 방향 처리나 회전 순서가 결정되지는 않는다. 두 본이 함께 빠지고 이웃 방향이 바뀐 근거는 화면이다. 물리 충돌은 별도 거치대 좌표로 확인했다.
