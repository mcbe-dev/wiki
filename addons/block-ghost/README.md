# block-ghost

아무 블록이나 반투명하게, 또는 색을 섞어 그리는 최소 팩. 측정 조건과 결과, JSON 전문은 `native-notes/block-ghost.md`에 있다.

엔티티, 블록, 리소스 JSON은 Windows 1.26.71.1 로컬 월드에서 Fancy와 Vibrant Visuals로 확인했다. 그때는 시험 월드에 넣은 팩이었고 스크립트로 소환했다. 이 폴더의 매니페스트와 아래 명령은 게임에서 실행해 보지 않았다.

## 사용

```mcfunction
/summon ghost:follow ~ ~ ~
/summon ghost:puff ~ ~ ~
/summon ghost:held ~ ~ ~
/replaceitem entity @e[type=ghost:held] slot.weapon.mainhand 0 oak_stairs
/setblock ~ ~ ~2 ghost:stone_red
```

| 식별자 | 그리는 것 |
| --- | --- |
| `ghost:follow` | 아래 블록의 텍스처를 입힌 반투명 푸른 정육면체. `atlas.terrain`과 `uv_anim`을 쓰고 런타임 식별자는 `minecraft:warden`이다 |
| `ghost:puff` | 아래 블록의 텍스처를 입힌 반투명 붉은 정육면체. 파티클 여섯 장을 1초마다 다시 만든다 |
| `ghost:held` | 손에 든 블록과 그 위에 겹친 푸른 상자. 면별 텍스처와 블록 모양이 유지된다 |
| `ghost:heldw` | 대조. 손에 든 블록에는 엔티티의 `color`, `overlay_color`, 머티리얼이 적용되지 않는다. `ghost:held`처럼 `/replaceitem`으로 블록을 준다 |
| `ghost:stone_red` | `terrain_texture.json`의 `tint_color`로 물들인 돌 블록 |

## 바꿀 값

| 값 | 위치 |
| --- | --- |
| `ghost:follow`의 투명도와 색 | `rp/render_controllers/ghost.json`의 `color`, `overlay_color` |
| `ghost:puff`의 투명도와 색 | `rp/particles/face_*.json`의 `minecraft:particle_appearance_tinting` |
| `ghost:held`의 색 | `rp/textures/ghost/tint.png` (RGBA 40, 90, 255, 128) |
