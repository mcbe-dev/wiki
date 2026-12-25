# 블록을 반투명하거나 물들여 그리기: 실측 기록

떨어지는 블록처럼 다른 블록의 모습을 그리면서 반투명하게 하거나 색을 섞는 방법 여섯 가지(A~F)를 게임에서 잰 기록이다. 시험 팩은 `addons/block-ghost/`, 화면은 `static/img/rendering/block-ghost/`에 있다.

## 조건

- 2026-12-25, Windows 1.26.71.1, 로컬 월드, 접속자 한 명. 모바일과 여러 명이 접속한 상태는 재지 않았다.
- 블록: `stone`, `diamond_block`, `oak_log`, `grass_block`, `glass`, 커스텀 블록, `magma`, `oak_leaves`, `oak_stairs`. 뒤에 흑백 줄무늬 벽을 세워 비침을 확인했다.
- 1차는 평소 쓰는 클라이언트(MSAA 16, Fancy만), 2차는 시험 전용 클라이언트(MSAA 4, Fancy와 Vibrant Visuals)다. 결과 표에 따로 적지 않은 것은 2차에서 확인했다.
- 2차의 마지막 세 번의 실행에서 콘텐츠 로그에 팩 오류와 경고가 없었다.

## 결과

| 항목 | 색 | 반투명 | 결과 |
| --- | --- | --- | --- |
| A. 엔티티 + `atlas.terrain` | 됨 | 됨 | 아래 블록의 텍스처를 따라간다. 여섯 면이 같은 텍스처다 |
| B. 파티클 + `atlas.terrain` | 됨 | 됨 | A와 같은 텍스처를 쓴다. 1초마다 다시 만든다 |
| C. 엔티티가 손에 든 블록 | 상자를 겹치면 됨 | 안 됨 | 면별 텍스처, 잎 색, 계단 모양이 유지된다 |
| D. 체커보드 깊이 마스크 | 해당 없음 | A의 엔티티에서 Fancy만 | 든 블록에는 효과가 없다. `falling_block`은 `alpha_block_color`를 덮어쓰면 Fancy에서 된다 |
| E. `minecraft:falling_block` 클라이언트 엔티티 재정의 | 안 됨 | 안 됨 | 오류 없이 무시된다. Fancy와 Vibrant Visuals가 같다 |
| F. 커스텀 블록 | 됨 | 알파가 있는 PNG로 됨 | `tint_color`와 `overlay_color`의 알파는 무시된다 |

### A. 엔티티와 atlas.terrain

- 클라이언트 엔티티의 텍스처를 `atlas.terrain`으로 하고, 렌더 컨트롤러의 `uv_anim`에 `query.surface_particle_texture_coordinate`와 `query.surface_particle_texture_size`의 `.u`, `.v`를 넣는다. 머티리얼에는 `USE_UV_ANIM`이 필요하다.
- `overlay_color`는 런타임 식별자와 관계없이 적용된다.
- `color`는 런타임 식별자가 `minecraft:warden`이고 머티리얼에 `USE_COLOR_MASK`가 있을 때 적용된다. `entity_alphablend`를 상속하면 알파도 적용된다. 일반 엔티티에서는 알파 0.5가 무시됐다. 일반 엔티티에서 `color`의 RGB가 무시되는 것은 1차에서만 쟀다.
- 블록 위 0.5블록과 2.2블록에 띄운 엔티티가 모두 아래 블록의 텍스처를 읽었다. 더 높은 곳은 이 기록에 없다.
- 아래 블록을 바꾸면 텍스처도 바뀐다. 처음 읽은 값을 `v.` 변수에 저장하면 블록을 지운 뒤에도 남는다. 두 가지는 1차에서만 쟀다.
- `blendSrc`와 `blendDst`를 `One`/`One`(더하기), `DestColor`/`Zero`(곱하기)로 바꾼 머티리얼도 그려졌다. 1차에서만 쟀다.
- `minecraft:warden` 런타임이 소리나 행동에 주는 부작용은 재지 않았다.

한 번 읽은 값을 저장하는 식이다. `uv_anim`에는 `v.bu`, `v.bv`, `v.su`, `v.sv`를 넣는다.

```json
"scripts": {
  "initialize": ["v.su=0;v.sv=0;v.bu=0;v.bv=0;"],
  "pre_animation": ["v.su<=0 ? {v.bu=q.surface_particle_texture_coordinate.u;v.bv=q.surface_particle_texture_coordinate.v;v.sv=q.surface_particle_texture_size.v;v.su=q.surface_particle_texture_size.u;};"]
}
```

### B. 파티클

- 애니메이션의 `pre_effect_script`에서 두 쿼리를 변수에 복사하고 파티클의 `uv`, `uv_size`에 쓴다. `minecraft:particle_appearance_tinting`의 RGBA가 모두 적용된다.
- `facing_camera_mode`를 `emitter_transform_yz`, `emitter_transform_xz`, `emitter_transform_xy`로 둔 파티클 여섯 장으로 정육면체를 만든다.
- `particles_blend`는 양면이 보이고 `particles_add`도 그려진다. `particles_alpha`는 한 면만 그려서 일부 면이 빠졌다(Fancy에서만 쟀다).
- 블록을 바꾸면 다음 방출부터 텍스처가 바뀐다. 1차에서만 쟀다.

### C. 손에 든 블록

- `held_item_scale`은 클라이언트 엔티티의 `format_version`이 1.26.0일 때 받아들여진다. 1.10.0에서는 `held_item_scale | child 'held_item_scale' not valid here.` 오류가 났다.
- 블록 크기로 똑바로 세우려면 `rightItem` 뼈의 피벗을 `[4, 10, -4]`, 회전을 `[-20, 135, 0]`, `held_item_scale`을 2.678로 둔다.
- 엔티티의 `overlay_color`, `color`, 머티리얼은 든 블록에 적용되지 않는다. `minecraft:warden` 런타임에서도 같다.
- 조금 큰 상자를 알파, 곱하기, 더하기 블렌드로 겹치면 색이 섞인다. 상자는 유리 너머와 계단의 빈 곳의 배경도 물들인다.

### D. 체커보드 깊이 마스크

- `DisableColorWrite` 머티리얼로 체커보드를 먼저 그려 깊이만 채웠다. A의 엔티티는 Fancy에서 격자로 비쳤고, 마스크는 뒤에 있는 다른 엔티티도 잘랐다. Vibrant Visuals에서는 마스크가 흰 격자로 보였다.
- 든 블록과 `falling_block`은 소환 순서와 마스크 머티리얼(`entity_alphatest`, `entity`)을 바꿔도 그대로였다. 바닐라 머티리얼을 덮어쓰지 않은 상태의 결과다. 덮어쓴 결과는 아래 "든 블록과 falling_block의 색과 반투명"에 있다.

### E. falling_block 재정의

- 리소스 팩에서 `minecraft:falling_block`의 클라이언트 엔티티를 커스텀 머티리얼, 텍스처, 지오메트리로 다시 정의했지만 화면은 바뀌지 않았다. 재정의가 없는 월드에서 같은 방법으로 띄운 `sand`의 자리는 `/testforblock`에서 `air`였다. 화면의 블록은 설치된 블록이 아닌 엔티티다.
- 떨어지는 블록에 C의 색 상자를 겹치면 물든다. 매 틱 스크립트로 따라가게 한 상자는 떨어지는 동안 1블록 넘게 뒤처졌다.

### F. 커스텀 블록

- `terrain_texture.json`의 `tint_color`는 텍스처에 곱해진다. `overlay_color`는 투명한 픽셀까지 불투명하게 채운다.
- `#80FF6060`은 불투명한 붉은색이고, `#FF606080`은 푸른빛이었다. 여덟 자리는 AARRGGBB로 읽히고 알파는 무시된다. `#FF606080`은 Fancy에서만 쟀다.
- 알파 128인 PNG와 `render_method: "blend"`를 쓰면 반투명하고, `tint_color`도 함께 적용된다.

### 공통 한계

- A와 B는 블록마다 텍스처 하나만 읽는다. `oak_log`는 윗면, `grass_block`은 흙이 나온다. 잎에는 바이옴 색이 없어 회색이다.
- A와 B는 `oak_stairs`를 건너뛰고 그 아래 바닥의 텍스처를 읽었다.
- `magma`의 플립북 애니메이션은 A, B, C에서 재생된다.
- Vibrant Visuals에서는 조명에 따라 색조가 달라진다. D를 빼면 되는 것과 안 되는 것은 Fancy와 같다.

### 1차에서만 잰 것

- A: 일반 엔티티에서 `color`의 RGB 무시, 블록 교체와 삭제 뒤의 텍스처, 더하기와 곱하기 머티리얼, `uv_anim`이 없는 대조
- B: 블록 교체 뒤의 텍스처

## 든 블록과 falling_block의 색과 반투명

블록마다 파일을 만들지 않고 아무 블록에나 엔티티별로 색이나 투명도를 주는 방법을 따로 잰 기록이다.

### 재측정 조건

- 2026-12-25, Windows 1.26.71.1, 시험 전용 클라이언트, 로컬 월드, 접속자 한 명.
- 블록: `stone`, `oak_log`, `grass_block`, `glass`, `red_stained_glass`, `oak_stairs`, 커스텀 블록, `oak_leaves`, `diamond_block`. 뒤에 흑백 줄무늬 벽을 세웠다.
- 색은 엔티티 속성 `r`, `g`, `b`를 `overlay_color`에 넣어 스크립트로 바꿨다.

### 재측정 결과

| 방법 | 든 블록 | `falling_block` |
| --- | --- | --- |
| 바닐라 머티리얼 덮어쓰기 | 안 됨 | `alpha_block_color`가 적용된다 |
| 뒷면 색 상자 | 됨. Fancy와 Vibrant Visuals | 됨. Fancy와 Vibrant Visuals |
| 격자 깊이 마스크 | 안 됨 | Fancy만 됨. `alpha_block_color` 덮어쓰기가 필요하다 |
| 스텐실 색 상자 | 안 됨 | Fancy만 됨. `alpha_block_color` 덮어쓰기가 필요하다 |

### 바닐라 머티리얼 덮어쓰기

- 리소스 팩에서 바닐라 `entity.material`의 머티리얼 233개 전부에 `DisableColorWrite`와 `DisableDepthWrite`를 넣었다. 엔티티 몸체, `falling_block`, 마인카트의 표시 블록은 사라졌고 든 블록과 떨어진 아이템은 그대로였다.
- `opaque_block_color`, `alpha_block_color`, `item_in_hand_entity_alphatest_color`, `item_in_hand_entity_alphatest_one_sided_color`, `moving_block` 계열을 덮어써도 든 블록은 그대로였다.
- `overlay_color`, `is_hurt_color`, `on_fire_color`는 피격 중이거나 불타는 엔티티에서도 든 블록에 적용되지 않았다. 같은 엔티티의 몸체는 색이 바뀌었다.
- 바닐라 블록 아이템의 NBT `customColor`는 효과가 없었다.
- `red_stained_glass`는 들었을 때 Fancy와 Vibrant Visuals에서 모두 반투명하다.

### 뒷면 색 상자

`InvertCulling`으로 상자의 뒷면만 그리고 `depthFunc`를 `Greater`로 두면, 상자 뒷면보다 카메라에 가까운 픽셀에만 색이 섞인다. 상자 안의 블록이 그 픽셀이다.

- 면별 텍스처, 잎 색, 잎의 구멍과 계단의 빈 곳이 유지된다. 카메라 위치 12곳에서 색이 빠지지 않았다.
- 바닐라 머티리얼을 덮어쓰지 않아도 된다.
- 속성을 바꾸면 색이 바로 바뀐다. 곱하기에서는 흰색이 원래 색이고, 흰색에 가까울수록 색이 옅다.
- 알파(`SourceAlpha`/`OneMinusSrcAlpha`)와 더하기(`One`/`One`) 블렌드도 그려졌다.
- 유리의 투명한 부분도 물든다.
- 상자 앞을 가린 물체도 물든다.
- 상자를 블록보다 0.4픽셀 크게 했을 때 윗면의 먼 모서리에 물들지 않은 얇은 선이 남았다. 더 큰 상자를 격자 마스크와 함께 쓰면 블록 둘레에 색 테두리가 생겼다.
- Vibrant Visuals에서는 조명에 따라 색조가 달라진다.

### 격자 깊이 마스크

- 든 블록은 유리를 포함해 잘리지 않았다.
- `alpha_block_color`를 `Blending`, `One`/`Zero`로 덮어쓰면 `falling_block`이 마스크 뒤에 그려져 격자로 뚫린다. 25%, 50%, 75% 마스크를 엔티티마다 골라 바꿀 수 있고, 뒷면 색 상자와 함께 쓸 수 있다. 덮어쓰지 않으면 뚫리지 않는다.
- 마스크는 그 뒤에 있고 나중에 그려지는 반투명한 물체도 가린다.
- Vibrant Visuals에서는 이 덮어쓰기 때문에 월드의 모든 `falling_block`이 사라지고 마스크가 밝은 격자로 보인다. 그래서 `addons/block-ghost`에는 넣지 않았다.
- 목적지 알파를 쓰는 매끈한 반투명은 되지 않았다. 흰 상자가 그려졌다.

### 스텐실 색 상자

- `alpha_block_color`가 스텐실 값 4를 쓰게 하고 그 값이 있는 픽셀에만 상자를 그리면, Fancy에서 유리의 투명한 부분과 잎의 구멍을 뺀 블록 픽셀만 물든다.
- Vibrant Visuals에서는 블록 자리에 흰 상자가 그려졌다.
- 든 블록은 머티리얼을 덮어쓸 수 없어서 스텐실 값을 쓰지 못한다.

### 블록을 담는 다른 엔티티

- 구조물의 `minecraft:falling_block`에 `FallingBlock` NBT를 넣으면 시험한 블록 아홉 가지가 모두 나왔다. `red_stained_glass`는 반투명하지 않고 테두리만 보였다. 클라이언트가 중력을 계산하므로 바로 아래에 받칠 블록이 필요하다.
- `minecraft:minecart`의 `DisplayBlock`은 바닐라 블록을 그렸고 커스텀 블록은 흙으로 나왔다. 카트 몸체도 보인다.
- 런타임 식별자가 `minecraft:minecart`, `minecraft:enderman`, `minecraft:falling_block`인 커스텀 엔티티에 같은 NBT를 넣으면 블록이 나오지 않았다.

### 못 잰 것

- 1인칭으로 든 블록, 아이템 액자, 선반, 피스톤이 미는 블록, 설퍼 큐브
- `EnableAlphaToCoverage`
- 스텐실 색 상자 앞을 다른 물체가 가린 경우
- `minecraft:enderman`의 `carriedBlock`. 엔더맨이 순간이동해서 판단하지 못했다.
- `alpha_block_color`에 `USE_OVERLAY`와 `USE_COLOR_MASK`를 넣은 결과. 이 설정을 넣은 월드는 들어갈 때마다 블록 텍스처가 자홍색과 검은색으로 깨졌다. 설정이 없는 월드에서도 가끔 깨져서 원인은 모른다.

### 바이너리

Windows 클라이언트 1.26.71.1, 이미지 베이스 `0x140000000` 기준 주소다. 문자열을 참조하는 위치만 찾았고 디컴파일하지 않았다.

| 함수 | 참조하는 문자열 |
| --- | --- |
| `0x145cc6b00` | `item_in_hand` (`0x145cc70ff`), `opaque_block_color` (`0x145cc74a7`), `item_in_hand_entity_alphatest_color` (`0x145cc7711`), `item_in_hand_entity_alphatest_one_sided_color` (`0x145cc7987`) |
| `0x1448a1800` | `ItemInHandTextured` (`0x1448a591b`), `ItemInHandColor` (`0x1448a6017`), `MultiplicativeTintColor` (`0x1448a6e72`) |
| `0x145eff6a0` | `entity_static` (`0x145eff741`), `alpha_block_color` (`0x145eff7d6`) |

추정: 든 블록은 리소스 팩의 `.material`이 아니라 게임에 든 `ItemInHandTextured.material.bin`과 `ItemInHandColor.material.bin`으로 그려진다. 덮어쓰기가 든 블록에 닿지 않은 결과와 맞지만 코드로 확인하지 않았다.

### falling_block 구조물 NBT

`.mcstructure`의 내용을 SNBT로 적은 것이다. `name`과 `states`를 바꾸면 다른 블록이 된다. `/structure load`로 불러온다.

```text
{
  format_version: 1,
  size: [1, 1, 1],
  structure: {
    block_indices: [[-1], [-1]],
    entities: [{
      identifier: "minecraft:falling_block",
      definitions: ["+minecraft:falling_block"],
      Pos: [0.5f, 0.0f, 0.5f],
      Rotation: [0.0f, 0.0f],
      Motion: [0.0f, 0.0f, 0.0f],
      UniqueID: -4294967295L,
      Persistent: 1b,
      FallingBlock: {
        name: "minecraft:oak_stairs",
        states: { weirdo_direction: 0, upside_down_bit: 0b },
        version: 18176512
      },
      Time: 1b
    }],
    palette: { default: { block_palette: [], block_position_data: {} } }
  },
  structure_world_origin: [0, 0, 0]
}
```

### 격자 변형 JSON

`addons/block-ghost`에 없는 변형이다. 아래 파일을 한 팩에 넣어 `ghost:block`을 `falling_block`과 같은 자리에 두고 `ghost:fade`를 1에서 3으로 바꾼다. 숫자가 클수록 많이 뚫린다. 색 상자와 마스크를 다른 지오메트리로 나눴을 때는 든 블록과 색이 보이지 않아서 한 지오메트리에 뼈로 넣었다.

`white.png`는 흰색이고, `m25.png`, `m50.png`, `m75.png`는 64x64 픽셀에 4x4 Bayer 행렬을 반복해 25%, 50%, 75%만 불투명하게 한 PNG다.

`bp/entities/block.json`

```json
{
  "format_version": "1.21.90",
  "minecraft:entity": {
    "description": {
      "identifier": "ghost:block",
      "is_spawnable": false,
      "is_summonable": true,
      "properties": {
        "ghost:r": { "type": "float", "range": [0.0, 1.0], "default": 1.0, "client_sync": true },
        "ghost:g": { "type": "float", "range": [0.0, 1.0], "default": 1.0, "client_sync": true },
        "ghost:b": { "type": "float", "range": [0.0, 1.0], "default": 1.0, "client_sync": true },
        "ghost:fade": { "type": "int", "range": [0, 3], "default": 0, "client_sync": true }
      }
    },
    "components": {
      "minecraft:physics": { "has_gravity": false, "has_collision": false },
      "minecraft:collision_box": { "width": 0.3, "height": 0.3 },
      "minecraft:health": { "value": 20, "max": 20 },
      "minecraft:damage_sensor": { "triggers": { "cause": "all", "deals_damage": "no" } },
      "minecraft:pushable": { "is_pushable": false, "is_pushable_by_piston": false },
      "minecraft:equipment": {}
    }
  }
}
```

`rp/materials/entity.material`

```json
{
  "materials": {
    "version": "1.0.0",
    "alpha_block_color:alpha_block": {
      "+states": ["Blending"],
      "blendSrc": "One",
      "blendDst": "Zero"
    },
    "ghost_mask:entity_alphatest": {
      "+states": ["DisableColorWrite"]
    },
    "ghost_tint:entity_alphablend": {
      "+states": ["InvertCulling", "DisableDepthWrite"],
      "depthFunc": "Greater",
      "blendSrc": "DestColor",
      "blendDst": "Zero"
    }
  }
}
```

`rp/models/entity/ghost.geo.json`

```json
{
  "format_version": "1.12.0",
  "minecraft:geometry": [
    {
      "description": {
        "identifier": "geometry.ghost.block",
        "texture_width": 16,
        "texture_height": 16,
        "visible_bounds_width": 6,
        "visible_bounds_height": 6,
        "visible_bounds_offset": [0, 1, 0]
      },
      "bones": [
        { "name": "rightArm", "pivot": [0, 8, 0] },
        { "name": "rightItem", "parent": "rightArm", "pivot": [4, 10, -4], "rotation": [-20, 135, 0] },
        {
          "name": "tint",
          "pivot": [0, 8, 0],
          "cubes": [
            {
              "origin": [-8.4, -0.4, -8.4],
              "size": [16.8, 16.8, 16.8],
              "uv": {
                "north": { "uv": [0, 0], "uv_size": [16, 16] },
                "south": { "uv": [0, 0], "uv_size": [16, 16] },
                "east": { "uv": [0, 0], "uv_size": [16, 16] },
                "west": { "uv": [0, 0], "uv_size": [16, 16] },
                "up": { "uv": [0, 0], "uv_size": [16, 16] },
                "down": { "uv": [0, 0], "uv_size": [16, 16] }
              }
            }
          ]
        },
        {
          "name": "mask",
          "pivot": [0, 8, 0],
          "cubes": [
            {
              "origin": [-8.5, -0.5, -8.5],
              "size": [17.0, 17.0, 17.0],
              "uv": {
                "north": { "uv": [0, 0], "uv_size": [16, 16] },
                "south": { "uv": [0, 0], "uv_size": [16, 16] },
                "east": { "uv": [0, 0], "uv_size": [16, 16] },
                "west": { "uv": [0, 0], "uv_size": [16, 16] },
                "up": { "uv": [0, 0], "uv_size": [16, 16] },
                "down": { "uv": [0, 0], "uv_size": [16, 16] }
              }
            }
          ]
        }
      ]
    }
  ]
}
```

`rp/render_controllers/ghost.json`

```json
{
  "format_version": "1.8.0",
  "render_controllers": {
    "controller.render.ghost.mask": {
      "geometry": "Geometry.default",
      "part_visibility": [{ "*": false }, { "mask": true }],
      "materials": [{ "*": "Material.mask" }],
      "textures": ["Array.fade[q.property('ghost:fade')]"],
      "arrays": {
        "textures": {
          "Array.fade": ["Texture.m25", "Texture.m25", "Texture.m50", "Texture.m75"]
        }
      }
    },
    "controller.render.ghost.tint": {
      "geometry": "Geometry.default",
      "part_visibility": [{ "*": false }, { "tint": true }],
      "materials": [{ "*": "Material.tint" }],
      "textures": ["Texture.white"],
      "ignore_lighting": true,
      "overlay_color": {
        "r": "q.property('ghost:r')",
        "g": "q.property('ghost:g')",
        "b": "q.property('ghost:b')",
        "a": 1
      }
    }
  }
}
```

`rp/entity/block.entity.json`

```json
{
  "format_version": "1.26.0",
  "minecraft:client_entity": {
    "description": {
      "identifier": "ghost:block",
      "materials": { "mask": "ghost_mask", "tint": "ghost_tint" },
      "textures": {
        "white": "textures/ghost/white",
        "m25": "textures/ghost/m25",
        "m50": "textures/ghost/m50",
        "m75": "textures/ghost/m75"
      },
      "geometry": { "default": "geometry.ghost.block" },
      "render_controllers": [
        { "controller.render.ghost.mask": "q.property('ghost:fade') > 0" },
        "controller.render.ghost.tint"
      ],
      "enable_attachables": true,
      "held_item_scale": 2.678
    }
  }
}
```

### 스텐실 변형 JSON

색 상자를 그리는 엔티티에 `ghost_stencil_tint`를 쓰고, `falling_block`을 같은 자리에 둔다. 시험에서는 상자를 블록보다 0.3픽셀 크게 했다. 머티리얼 이름은 시험 팩과 다르다.

`rp/materials/entity.material`

```json
{
  "materials": {
    "version": "1.0.0",
    "alpha_block_color:alpha_block": {
      "+states": ["EnableStencilTest", "StencilWrite"],
      "frontFace": {
        "stencilFunc": "Always",
        "stencilFailOp": "Keep",
        "stencilDepthFailOp": "Keep",
        "stencilPassOp": "Replace"
      },
      "backFace": {
        "stencilFunc": "Always",
        "stencilFailOp": "Keep",
        "stencilDepthFailOp": "Keep",
        "stencilPassOp": "Replace"
      },
      "stencilRef": 4,
      "stencilReadMask": 4,
      "stencilWriteMask": 4
    },
    "ghost_stencil_tint:entity_alphablend": {
      "+states": ["EnableStencilTest", "DisableDepthWrite", "InvertCulling", "DisableDepthTest"],
      "blendSrc": "DestColor",
      "blendDst": "Zero",
      "frontFace": {
        "stencilFunc": "Equal",
        "stencilFailOp": "Keep",
        "stencilDepthFailOp": "Keep",
        "stencilPassOp": "Keep"
      },
      "backFace": {
        "stencilFunc": "Equal",
        "stencilFailOp": "Keep",
        "stencilDepthFailOp": "Keep",
        "stencilPassOp": "Keep"
      },
      "stencilRef": 4,
      "stencilReadMask": 4,
      "stencilWriteMask": 0
    }
  }
}
```

## 화면

아래 첫 표의 블록 순서는 왼쪽부터 `stone`, `diamond_block`, `oak_log`, `grass_block`, `glass`, 커스텀 블록, `magma`, `oak_leaves`, `oak_stairs`다. `custom-block.jpg`만 다르다. 모두 2차 클라이언트에서 찍었다. `overview-fancy.jpg`, `overview-vibrant-visuals.jpg`의 `ghost:held`는 `held-block-cover.jpg`의 알파 상자다.

| 파일 | 줄 (아래에서 위로) |
| --- | --- |
| `overview-fancy.jpg` | 실제 블록, `ghost:follow`, `ghost:puff`, `ghost:held`, `ghost:heldw`. 커스텀 블록은 `ghost:stone_red` |
| `overview-vibrant-visuals.jpg` | 같은 배치의 Vibrant Visuals |
| `entity-atlas.jpg` 위 | 실제 블록, 색 없음, `overlay_color` 파랑 0.5, 알파 0.5, 붉은 `color` |
| `entity-atlas.jpg` 아래 | 실제 블록, 붉은 `color`와 알파 0.5, 파란 `overlay_color`와 알파 0.5, D의 체커보드 마스크, 저장한 UV |
| `particle-cube.jpg` | 실제 블록, 색 없음, 알파 0.5, 붉은색과 알파 0.6, `particles_add` |
| `held-block-cover.jpg` | 실제 블록, 든 블록, 알파 상자, 곱하기 상자, 더하기 상자 |
| `custom-block.jpg` | 왼쪽 다섯 열은 돌, 다이아몬드 블록, 참나무 원목 옆면, 잔디 옆면, 유리 텍스처. 원본, `tint_color` `#FF6060`, `overlay_color` `#FF6060`, `tint_color` `#80FF6060`, `overlay_color` `#80FF6060`. 오른쪽 열은 알파 128 PNG와 거기에 `tint_color`를 더한 것 |

아래 화면은 재측정에서 찍었다. 뒤는 흑백 줄무늬 벽이다. 양 끝의 열은 화면 가장자리에서 잘렸다.

| 파일 | 열 (왼쪽부터) | 줄 (아래에서 위로) |
| --- | --- | --- |
| `held-tint-fancy.jpg` | `oak_log`, `grass_block`, `glass`, `red_stained_glass`, `oak_stairs` | 실제 블록, 뒷면 색 상자를 겹친 든 블록. 색은 초록, 파랑, 노랑, 자홍, 청록 |
| `held-tint-vibrant-visuals.jpg` | 같음 | 같은 배치의 Vibrant Visuals |
| `falling-block-mask.jpg` | `red_stained_glass`, `oak_stairs`, 커스텀 블록, `oak_leaves` | 실제 블록, 25% 마스크와 색 상자를 겹친 `falling_block`, 같은 것을 3블록 위에 둔 줄(아래쪽만 보인다). 색은 자홍, 청록, 주황, 회색 |
| `falling-block-mask-vv.jpg` | 같음 | 같은 배치의 Vibrant Visuals. `falling_block`은 사라지고 격자와 색만 보인다 |

# 최소 JSON

`addons/block-ghost/`에 든 파일의 전문이다. `ghost:held`를 뺀 나머지는 Fancy와 Vibrant Visuals에서 확인했다. `ghost:held`는 확인한 색 상자를 시험 팩에서 옮긴 조합이고, 다른 점은 `addons/block-ghost/README.md`에 있다. 매니페스트는 빠져 있다. `rp/textures/ghost/tint.png`는 불투명한 흰색으로 채운 16x16 PNG다.

## bp/blocks/stone_red.json

```json
{
  "format_version": "1.21.90",
  "minecraft:block": {
    "description": {
      "identifier": "ghost:stone_red"
    },
    "components": {
      "minecraft:geometry": "minecraft:geometry.full_block",
      "minecraft:material_instances": {
        "*": {
          "texture": "ghost_stone_red",
          "render_method": "opaque"
        }
      }
    }
  }
}
```

## bp/entities/follow.json

```json
{
  "format_version": "1.21.90",
  "minecraft:entity": {
    "description": {
      "identifier": "ghost:follow",
      "is_spawnable": false,
      "is_summonable": true,
      "runtime_identifier": "minecraft:warden"
    },
    "components": {
      "minecraft:physics": {
        "has_gravity": false,
        "has_collision": false
      },
      "minecraft:collision_box": {
        "width": 0.3,
        "height": 0.3
      },
      "minecraft:health": {
        "value": 20,
        "max": 20
      },
      "minecraft:pushable": {
        "is_pushable": false,
        "is_pushable_by_piston": false
      }
    }
  }
}
```

## bp/entities/held.json

```json
{
  "format_version": "1.21.90",
  "minecraft:entity": {
    "description": {
      "identifier": "ghost:held",
      "is_spawnable": false,
      "is_summonable": true,
      "properties": {
        "ghost:r": {
          "type": "float",
          "range": [0.0, 1.0],
          "default": 0.3,
          "client_sync": true
        },
        "ghost:g": {
          "type": "float",
          "range": [0.0, 1.0],
          "default": 0.6,
          "client_sync": true
        },
        "ghost:b": {
          "type": "float",
          "range": [0.0, 1.0],
          "default": 1.0,
          "client_sync": true
        }
      }
    },
    "components": {
      "minecraft:physics": {
        "has_gravity": false,
        "has_collision": false
      },
      "minecraft:collision_box": {
        "width": 0.3,
        "height": 0.3
      },
      "minecraft:health": {
        "value": 20,
        "max": 20
      },
      "minecraft:pushable": {
        "is_pushable": false,
        "is_pushable_by_piston": false
      },
      "minecraft:equipment": {}
    }
  }
}
```

## bp/entities/heldw.json

```json
{
  "format_version": "1.21.90",
  "minecraft:entity": {
    "description": {
      "identifier": "ghost:heldw",
      "is_spawnable": false,
      "is_summonable": true,
      "runtime_identifier": "minecraft:warden"
    },
    "components": {
      "minecraft:physics": {
        "has_gravity": false,
        "has_collision": false
      },
      "minecraft:collision_box": {
        "width": 0.3,
        "height": 0.3
      },
      "minecraft:health": {
        "value": 20,
        "max": 20
      },
      "minecraft:pushable": {
        "is_pushable": false,
        "is_pushable_by_piston": false
      },
      "minecraft:equipment": {}
    }
  }
}
```

## bp/entities/puff.json

```json
{
  "format_version": "1.21.90",
  "minecraft:entity": {
    "description": {
      "identifier": "ghost:puff",
      "is_spawnable": false,
      "is_summonable": true
    },
    "components": {
      "minecraft:physics": {
        "has_gravity": false,
        "has_collision": false
      },
      "minecraft:collision_box": {
        "width": 0.3,
        "height": 0.3
      },
      "minecraft:health": {
        "value": 20,
        "max": 20
      },
      "minecraft:pushable": {
        "is_pushable": false,
        "is_pushable_by_piston": false
      }
    }
  }
}
```

## rp/animations/ghost.json

```json
{
  "format_version": "1.8.0",
  "animations": {
    "animation.ghost.emit": {
      "loop": true,
      "animation_length": 1.0,
      "particle_effects": {
        "0.0": [
          {
            "effect": "x",
            "pre_effect_script": "variable.c = query.surface_particle_texture_coordinate; variable.s = query.surface_particle_texture_size; variable.o = 0.5;"
          },
          {
            "effect": "x",
            "pre_effect_script": "variable.c = query.surface_particle_texture_coordinate; variable.s = query.surface_particle_texture_size; variable.o = -0.5;"
          },
          {
            "effect": "y",
            "pre_effect_script": "variable.c = query.surface_particle_texture_coordinate; variable.s = query.surface_particle_texture_size; variable.o = 0.5;"
          },
          {
            "effect": "y",
            "pre_effect_script": "variable.c = query.surface_particle_texture_coordinate; variable.s = query.surface_particle_texture_size; variable.o = -0.5;"
          },
          {
            "effect": "z",
            "pre_effect_script": "variable.c = query.surface_particle_texture_coordinate; variable.s = query.surface_particle_texture_size; variable.o = 0.5;"
          },
          {
            "effect": "z",
            "pre_effect_script": "variable.c = query.surface_particle_texture_coordinate; variable.s = query.surface_particle_texture_size; variable.o = -0.5;"
          }
        ]
      }
    }
  }
}
```

## rp/entity/follow.entity.json

```json
{
  "format_version": "1.10.0",
  "minecraft:client_entity": {
    "description": {
      "identifier": "ghost:follow",
      "materials": {
        "default": "ghost_blend"
      },
      "textures": {
        "default": "atlas.terrain"
      },
      "geometry": {
        "default": "geometry.ghost.cube"
      },
      "render_controllers": [
        "controller.render.ghost_follow"
      ]
    }
  }
}
```

## rp/entity/held.entity.json

```json
{
  "format_version": "1.26.0",
  "minecraft:client_entity": {
    "description": {
      "identifier": "ghost:held",
      "materials": {
        "default": "ghost_tint"
      },
      "textures": {
        "default": "textures/ghost/tint"
      },
      "geometry": {
        "default": "geometry.ghost.held"
      },
      "render_controllers": [
        "controller.render.ghost_held"
      ],
      "enable_attachables": true,
      "held_item_scale": 2.678
    }
  }
}
```

## rp/entity/heldw.entity.json

```json
{
  "format_version": "1.26.0",
  "minecraft:client_entity": {
    "description": {
      "identifier": "ghost:heldw",
      "materials": {
        "default": "ghost_blend"
      },
      "textures": {
        "default": "textures/ghost/tint"
      },
      "geometry": {
        "default": "geometry.ghost.held"
      },
      "render_controllers": [
        "controller.render.ghost_heldw"
      ],
      "enable_attachables": true,
      "held_item_scale": 2.678
    }
  }
}
```

## rp/entity/puff.entity.json

```json
{
  "format_version": "1.10.0",
  "minecraft:client_entity": {
    "description": {
      "identifier": "ghost:puff",
      "materials": {
        "default": "entity_alphatest"
      },
      "textures": {
        "default": "textures/ghost/tint"
      },
      "geometry": {
        "default": "geometry.ghost.held"
      },
      "render_controllers": [
        "controller.render.ghost_heldw"
      ],
      "particle_effects": {
        "x": "ghost:face_x",
        "y": "ghost:face_y",
        "z": "ghost:face_z"
      },
      "animations": {
        "emit": "animation.ghost.emit"
      },
      "scripts": {
        "animate": [
          "emit"
        ]
      }
    }
  }
}
```

## rp/materials/entity.material

```json
{
  "materials": {
    "version": "1.0.0",
    "ghost_blend:entity_alphablend": {
      "+defines": [
        "USE_UV_ANIM",
        "USE_COLOR_MASK"
      ]
    },
    "ghost_tint:entity_alphablend": {
      "+states": [
        "InvertCulling",
        "DisableDepthWrite"
      ],
      "depthFunc": "Greater",
      "blendSrc": "DestColor",
      "blendDst": "Zero"
    }
  }
}
```

## rp/models/entity/ghost.geo.json

```json
{
  "format_version": "1.12.0",
  "minecraft:geometry": [
    {
      "description": {
        "identifier": "geometry.ghost.cube",
        "texture_width": 16,
        "texture_height": 16,
        "visible_bounds_width": 3,
        "visible_bounds_height": 3,
        "visible_bounds_offset": [
          0,
          0.5,
          0
        ]
      },
      "bones": [
        {
          "name": "root",
          "pivot": [
            0,
            0,
            0
          ],
          "cubes": [
            {
              "origin": [
                -8,
                0,
                -8
              ],
              "size": [
                16,
                16,
                16
              ],
              "uv": {
                "north": {
                  "uv": [
                    0,
                    0
                  ],
                  "uv_size": [
                    16,
                    16
                  ]
                },
                "south": {
                  "uv": [
                    0,
                    0
                  ],
                  "uv_size": [
                    16,
                    16
                  ]
                },
                "east": {
                  "uv": [
                    0,
                    0
                  ],
                  "uv_size": [
                    16,
                    16
                  ]
                },
                "west": {
                  "uv": [
                    0,
                    0
                  ],
                  "uv_size": [
                    16,
                    16
                  ]
                },
                "up": {
                  "uv": [
                    0,
                    0
                  ],
                  "uv_size": [
                    16,
                    16
                  ]
                },
                "down": {
                  "uv": [
                    0,
                    0
                  ],
                  "uv_size": [
                    16,
                    16
                  ]
                }
              }
            }
          ]
        }
      ]
    },
    {
      "description": {
        "identifier": "geometry.ghost.held",
        "texture_width": 16,
        "texture_height": 16,
        "visible_bounds_width": 3,
        "visible_bounds_height": 3,
        "visible_bounds_offset": [
          0,
          0.5,
          0
        ]
      },
      "bones": [
        {
          "name": "rightArm",
          "pivot": [
            0,
            8,
            0
          ]
        },
        {
          "name": "rightItem",
          "parent": "rightArm",
          "pivot": [
            4,
            10,
            -4
          ],
          "rotation": [
            -20,
            135,
            0
          ]
        },
        {
          "name": "cover",
          "pivot": [
            0,
            8,
            0
          ],
          "cubes": [
            {
              "origin": [
                -8.4,
                -0.4,
                -8.4
              ],
              "size": [
                16.8,
                16.8,
                16.8
              ],
              "uv": {
                "north": {
                  "uv": [
                    0,
                    0
                  ],
                  "uv_size": [
                    16,
                    16
                  ]
                },
                "south": {
                  "uv": [
                    0,
                    0
                  ],
                  "uv_size": [
                    16,
                    16
                  ]
                },
                "east": {
                  "uv": [
                    0,
                    0
                  ],
                  "uv_size": [
                    16,
                    16
                  ]
                },
                "west": {
                  "uv": [
                    0,
                    0
                  ],
                  "uv_size": [
                    16,
                    16
                  ]
                },
                "up": {
                  "uv": [
                    0,
                    0
                  ],
                  "uv_size": [
                    16,
                    16
                  ]
                },
                "down": {
                  "uv": [
                    0,
                    0
                  ],
                  "uv_size": [
                    16,
                    16
                  ]
                }
              }
            }
          ]
        }
      ]
    }
  ]
}
```

## rp/particles/face_x.json

```json
{
  "format_version": "1.10.0",
  "particle_effect": {
    "description": {
      "identifier": "ghost:face_x",
      "basic_render_parameters": {
        "material": "particles_blend",
        "texture": "atlas.terrain"
      }
    },
    "components": {
      "minecraft:emitter_local_space": {
        "position": true,
        "rotation": true
      },
      "minecraft:emitter_rate_instant": {
        "num_particles": 1
      },
      "minecraft:emitter_lifetime_once": {
        "active_time": 1
      },
      "minecraft:emitter_shape_point": {
        "offset": [
          "variable.o",
          0.5,
          0
        ]
      },
      "minecraft:particle_lifetime_expression": {
        "max_lifetime": 1.0
      },
      "minecraft:particle_appearance_billboard": {
        "size": [
          0.5,
          0.5
        ],
        "facing_camera_mode": "emitter_transform_yz",
        "uv": {
          "texture_width": 1,
          "texture_height": 1,
          "uv": [
            "variable.c.u",
            "variable.c.v"
          ],
          "uv_size": [
            "variable.s.u",
            "variable.s.v"
          ]
        }
      },
      "minecraft:particle_appearance_tinting": {
        "color": [
          1,
          0.35,
          0.35,
          0.6
        ]
      }
    }
  }
}
```

## rp/particles/face_y.json

```json
{
  "format_version": "1.10.0",
  "particle_effect": {
    "description": {
      "identifier": "ghost:face_y",
      "basic_render_parameters": {
        "material": "particles_blend",
        "texture": "atlas.terrain"
      }
    },
    "components": {
      "minecraft:emitter_local_space": {
        "position": true,
        "rotation": true
      },
      "minecraft:emitter_rate_instant": {
        "num_particles": 1
      },
      "minecraft:emitter_lifetime_once": {
        "active_time": 1
      },
      "minecraft:emitter_shape_point": {
        "offset": [
          0,
          "0.5 + variable.o",
          0
        ]
      },
      "minecraft:particle_lifetime_expression": {
        "max_lifetime": 1.0
      },
      "minecraft:particle_appearance_billboard": {
        "size": [
          0.5,
          0.5
        ],
        "facing_camera_mode": "emitter_transform_xz",
        "uv": {
          "texture_width": 1,
          "texture_height": 1,
          "uv": [
            "variable.c.u",
            "variable.c.v"
          ],
          "uv_size": [
            "variable.s.u",
            "variable.s.v"
          ]
        }
      },
      "minecraft:particle_appearance_tinting": {
        "color": [
          1,
          0.35,
          0.35,
          0.6
        ]
      }
    }
  }
}
```

## rp/particles/face_z.json

```json
{
  "format_version": "1.10.0",
  "particle_effect": {
    "description": {
      "identifier": "ghost:face_z",
      "basic_render_parameters": {
        "material": "particles_blend",
        "texture": "atlas.terrain"
      }
    },
    "components": {
      "minecraft:emitter_local_space": {
        "position": true,
        "rotation": true
      },
      "minecraft:emitter_rate_instant": {
        "num_particles": 1
      },
      "minecraft:emitter_lifetime_once": {
        "active_time": 1
      },
      "minecraft:emitter_shape_point": {
        "offset": [
          0,
          0.5,
          "variable.o"
        ]
      },
      "minecraft:particle_lifetime_expression": {
        "max_lifetime": 1.0
      },
      "minecraft:particle_appearance_billboard": {
        "size": [
          0.5,
          0.5
        ],
        "facing_camera_mode": "emitter_transform_xy",
        "uv": {
          "texture_width": 1,
          "texture_height": 1,
          "uv": [
            "variable.c.u",
            "variable.c.v"
          ],
          "uv_size": [
            "variable.s.u",
            "variable.s.v"
          ]
        }
      },
      "minecraft:particle_appearance_tinting": {
        "color": [
          1,
          0.35,
          0.35,
          0.6
        ]
      }
    }
  }
}
```

## rp/render_controllers/ghost.json

```json
{
  "format_version": "1.8.0",
  "render_controllers": {
    "controller.render.ghost_follow": {
      "geometry": "Geometry.default",
      "materials": [
        {
          "*": "Material.default"
        }
      ],
      "textures": [
        "Texture.default"
      ],
      "uv_anim": {
        "offset": [
          "q.surface_particle_texture_coordinate.u",
          "q.surface_particle_texture_coordinate.v"
        ],
        "scale": [
          "q.surface_particle_texture_size.u",
          "q.surface_particle_texture_size.v"
        ]
      },
      "color": {
        "r": 1,
        "g": 1,
        "b": 1,
        "a": 0.5
      },
      "overlay_color": {
        "r": 0,
        "g": 0.4,
        "b": 1,
        "a": 0.3
      }
    },
    "controller.render.ghost_held": {
      "geometry": "Geometry.default",
      "materials": [
        {
          "*": "Material.default"
        }
      ],
      "textures": [
        "Texture.default"
      ],
      "ignore_lighting": true,
      "overlay_color": {
        "r": "q.property('ghost:r')",
        "g": "q.property('ghost:g')",
        "b": "q.property('ghost:b')",
        "a": 1
      }
    },
    "controller.render.ghost_heldw": {
      "geometry": "Geometry.default",
      "materials": [
        {
          "*": "Material.default"
        }
      ],
      "textures": [
        "Texture.default"
      ],
      "part_visibility": [
        {
          "cover": false
        }
      ],
      "color": {
        "r": 1,
        "g": 0.3,
        "b": 0.3,
        "a": 0.5
      },
      "overlay_color": {
        "r": 0,
        "g": 0.4,
        "b": 1,
        "a": 0.5
      }
    }
  }
}
```

## rp/textures/terrain_texture.json

```json
{
  "resource_pack_name": "ghost",
  "texture_name": "atlas.terrain",
  "padding": 8,
  "num_mip_levels": 4,
  "texture_data": {
    "ghost_stone_red": {
      "textures": [
        {
          "path": "textures/blocks/stone",
          "tint_color": "#FF6060"
        }
      ]
    }
  }
}
```
