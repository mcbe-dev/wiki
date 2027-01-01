# atlas.items: 실측 기록

클라이언트 엔티티와 파티클에 `atlas.items`를 쓰고, 아이템의 UV를 얻는 방법을 게임에서 잰 기록이다. 정리한 문서는 `docs/rendering/item-atlas.mdx`, 화면은 `static/img/rendering/item-atlas/`에 있다.

## 조건

- 2027-01-01, Windows 1.26.71.1, 시험 전용 클라이언트, 접속자 한 명.
- 아틀라스 배치와 엔티티, 커스텀 파티클은 로컬 월드에서, 아이템 ID로 그리기는 Dragonfly 서버(127.0.0.1)에서 쟀다.
- 블록과 모델이 있는 아이템은 Fancy에서만 쟀다.
- Android는 `s22-mobile.md`에 있다.
- 재지 않은 것: 콘솔, 레이 트레이싱, 다른 플레이어가 전역 팩을 켠 경우.

## 아틀라스 배치

아틀라스 전체를 엔티티와 파티클에 그려 화면으로 비교했다. 기준 팩에 텍스처를 더한 팩마다 칸을 하나씩 맞춰 보았다.

| 바꾼 것 | 결과 |
| --- | --- |
| 기준(Fancy) | 512x1024, 16x16 텍스처가 18픽셀 간격, 키의 문자 순서 |
| 16x16 1개 추가 | 그 뒤가 한 칸씩 밀림 |
| 64x64 1개 추가 | 1148칸이 모두 그대로 |
| 16x16 100개 추가 | 뒤가 100칸 밀림 |
| 16x16 700개 추가 | 1024x1024로 커짐 |
| 기존 텍스처를 32x32로 교체 | 그 칸이 뒤로 가고 나머지가 한 칸 당겨짐 |
| 같은 경로를 다른 키로 추가 | 칸이 늘지 않고 먼저 오는 키의 자리로 감 |
| `!`로 시작하는 키 | 16x16을 100개, 700개 더 넣어도 맨 앞 칸에 고정 |
| Vibrant Visuals | 1024x1024, 바닐라 텍스처 뒤에 PBR 칸이 붙음. `!` 키를 써도 Fancy와 좌표가 다름 |

## breaking_item_icon이 UV를 받는 계기

| 계기 | 아이콘 |
| --- | --- |
| `LevelEvent` `0x4000 \| 14`, 데이터 `런타임 ID << 16` | 됨. 블록은 `breaking_item_terrain`으로 나옴 |
| 눈덩이, 달걀, 투척용 물약이 부딪힘 | 됨 |
| 음식 먹기(커스텀 음식 포함) | 됨 |
| 커스텀 투사체의 `particle_on_hit` `iconcrack` | 나오지 않음 |
| 도구가 닳아 부서짐 | 보이지 않음 |
| `/particle`, 스크립트 `spawnParticle` | 변수가 비어 그려지지 않음 |

바닐라 `breaking_item_terrain`은 `variable.EmitterTextureCoord`와 `variable.EmitterTextureSize`의 1/4 조각을 무작위로 잘라 쓴다. 시험 팩은 두 파티클을 아래 파일로 덮어썼다. `breaking_item_terrain.json`은 `identifier`와 `texture`(`atlas.terrain`)만 다르다.

```json
{
  "format_version": "1.10.0",
  "particle_effect": {
    "description": {
      "identifier": "minecraft:breaking_item_icon",
      "basic_render_parameters": { "material": "particles_alpha", "texture": "atlas.items" }
    },
    "components": {
      "minecraft:emitter_rate_instant": { "num_particles": 1 },
      "minecraft:emitter_lifetime_once": { "active_time": 1 },
      "minecraft:emitter_shape_point": { "offset": [0, 0, 0] },
      "minecraft:particle_lifetime_expression": { "max_lifetime": 5 },
      "minecraft:particle_appearance_billboard": {
        "size": [0.35, 0.35],
        "facing_camera_mode": "lookat_xyz",
        "uv": {
          "texture_width": 1,
          "texture_height": 1,
          "uv": ["variable.emittertexturecoord.u", "variable.emittertexturecoord.v"],
          "uv_size": ["variable.emittertexturesize.u", "variable.emittertexturesize.v"]
        }
      }
    }
  }
}
```

## 아이템별 결과

Fancy에서 서버가 아이템을 7열로 늘어놓고 한 번에 그렸다. 모두 평면이다.

| 결과 | 식별자 |
| --- | --- |
| 블록 텍스처 한 면 | `stone`, `grass_block`, `oak_log`, `glass`, `chest`, `trapped_chest`, `ender_chest`, `furnace`, `undyed_shulker_box`, `cactus`, `oak_leaves` |
| 판자 텍스처 | `oak_stairs`, `oak_fence` |
| 평면 블록 텍스처 | `torch`, `poppy`, `oak_sapling`, `ladder` |
| 아이콘 | `trident`, `bow`, `crossbow`, `lantern`, `cauldron`, `spyglass`, `filled_map`, `potion`, `cow_spawn_egg`, `mace`, `bed`, `wooden_door`, `oak_sign`, `oak_hanging_sign`, `bell`, `brewing_stand`, `campfire`, `armor_stand`, `oak_boat`, `minecart`, `iron_helmet`, `wolf_armor`, `water_bucket`, `redstone`, `repeater` |
| 염색 색 없는 회색 아이콘 | `leather_chestplate` |
| 흰 바탕에 펼친 모델 텍스처 | `shield` |
| 참나무 표지판 그림 | `banner` |
| 블록 텍스처의 일부 | `beacon`, `conduit`, `decorated_pot` |
| 나오지 않음 | `skeleton_skull`, `player_head`, `dragon_head` |

## 그 밖의 관찰

- 실행 파일의 문자열에서 아이템 UV를 주는 쿼리를 찾지 못했다. 텍스처 좌표 쿼리는 `query.surface_particle_texture_coordinate`와 `query.surface_particle_texture_size`뿐이다.
- 팩을 바꾼 뒤 접속했을 때 아틀라스 전체가 자홍색과 검은색으로 나온 적이 세 번 있다. 다시 접속하면 정상이었다. 원인은 모른다.
