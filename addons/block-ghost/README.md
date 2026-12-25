# block-ghost

아무 블록이나 반투명하게, 또는 색을 섞어 그리는 최소 팩. 측정 조건과 결과, JSON 전문은 `native-notes/block-ghost.md`에 있다.

`ghost:held`를 뺀 엔티티, 블록, 리소스 JSON은 Windows 1.26.71.1 로컬 월드에서 Fancy와 Vibrant Visuals로 확인했다. 그때는 시험 월드에 넣은 팩이었고 스크립트로 소환했다. 이 폴더의 매니페스트와 아래 명령은 게임에서 실행해 보지 않았다.

`ghost:held`는 시험 팩의 엔티티 `ghost:block`에서 색 상자만 옮긴 것이다. 색 상자는 시험 팩에서 Fancy와 Vibrant Visuals로 확인했고, 옮긴 조합은 게임에서 실행해 보지 않았다. 시험 팩과 다른 점은 아래와 같다.

| 항목 | 시험 팩 | 이 팩 |
| --- | --- | --- |
| 색 속성의 기본값 | 1, 1, 1 (원래 색) | 0.3, 0.6, 1 (푸른색) |
| 격자 마스크와 `ghost:fade` 속성 | 있음 | 없음 |
| `alpha_block_color` 덮어쓰기 | 있음. Vibrant Visuals에서 모든 `falling_block`이 사라진다 | 없음 |
| `minecraft:damage_sensor` | 피해를 받지 않음 | 없음 |
| `visible_bounds` | 너비와 높이 6, 오프셋 `[0, 1, 0]` | 너비와 높이 3, 오프셋 `[0, 0.5, 0]` |
| 색 상자의 뼈와 표시 방법 | 뼈 `tint`를 `part_visibility`로 고른다 | 뼈 `cover`를 그대로 그린다 |

색 상자의 머티리얼, 크기(블록보다 사방 0.4픽셀 큼), 텍스처 색(흰색), `overlay_color` 식, 손 뼈의 위치는 같다.

## 사용

```mcfunction
/summon ghost:follow ~ ~ ~
/summon ghost:puff ~ ~ ~
/summon ghost:held ~ ~ ~
/replaceitem entity @e[type=ghost:held] slot.weapon.mainhand 0 oak_stairs
/setblock ~ ~ ~2 ghost:stone_red
```

`ghost:held`의 색은 스크립트에서 엔티티마다 바꾼다. 이 팩에는 스크립트가 없다.

```js
entity.setProperty("ghost:r", 1);
entity.setProperty("ghost:g", 0.3);
entity.setProperty("ghost:b", 0.3);
```

| 식별자 | 그리는 것 |
| --- | --- |
| `ghost:follow` | 아래 블록의 텍스처를 입힌 반투명 푸른 정육면체. `atlas.terrain`과 `uv_anim`을 쓰고 런타임 식별자는 `minecraft:warden`이다 |
| `ghost:puff` | 아래 블록의 텍스처를 입힌 반투명 붉은 정육면체. 파티클 여섯 장을 1초마다 다시 만든다 |
| `ghost:held` | 손에 든 블록과 그 픽셀에 색을 곱하는 상자. 면별 텍스처와 블록 모양이 유지된다. 유리의 투명한 부분과 상자 앞을 가린 물체도 물든다 |
| `ghost:heldw` | 대조. 손에 든 블록에는 엔티티의 `color`, `overlay_color`, 머티리얼이 적용되지 않는다. `ghost:held`처럼 `/replaceitem`으로 블록을 준다 |
| `ghost:stone_red` | `terrain_texture.json`의 `tint_color`로 물들인 돌 블록 |

## 바꿀 값

| 값 | 위치 |
| --- | --- |
| `ghost:follow`의 투명도와 색 | `rp/render_controllers/ghost.json`의 `color`, `overlay_color` |
| `ghost:puff`의 투명도와 색 | `rp/particles/face_*.json`의 `minecraft:particle_appearance_tinting` |
| `ghost:held`의 색 | 속성 `ghost:r`, `ghost:g`, `ghost:b` (0에서 1). 1, 1, 1이면 원래 색이다. 기본값은 `bp/entities/held.json`에 있다 |
