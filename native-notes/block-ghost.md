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
| D. 체커보드 깊이 마스크 | 해당 없음 | A의 엔티티에서 Fancy만 | 든 블록과 `falling_block`에는 효과가 없다 |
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
- 든 블록과 `falling_block`은 소환 순서와 마스크 머티리얼(`entity_alphatest`, `entity`)을 바꿔도 그대로였다.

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

## 화면

블록 순서는 모든 화면에서 왼쪽부터 `stone`, `diamond_block`, `oak_log`, `grass_block`, `glass`, 커스텀 블록, `magma`, `oak_leaves`, `oak_stairs`다. `custom-block.jpg`만 다르다. 모두 2차 클라이언트에서 찍었다.

| 파일 | 줄 (아래에서 위로) |
| --- | --- |
| `overview-fancy.jpg` | 실제 블록, `ghost:follow`, `ghost:puff`, `ghost:held`, `ghost:heldw`. 커스텀 블록은 `ghost:stone_red` |
| `overview-vibrant-visuals.jpg` | 같은 배치의 Vibrant Visuals |
| `entity-atlas.jpg` 위 | 실제 블록, 색 없음, `overlay_color` 파랑 0.5, 알파 0.5, 붉은 `color` |
| `entity-atlas.jpg` 아래 | 실제 블록, 붉은 `color`와 알파 0.5, 파란 `overlay_color`와 알파 0.5, D의 체커보드 마스크, 저장한 UV |
| `particle-cube.jpg` | 실제 블록, 색 없음, 알파 0.5, 붉은색과 알파 0.6, `particles_add` |
| `held-block-cover.jpg` | 실제 블록, 든 블록, 알파 상자, 곱하기 상자, 더하기 상자 |
| `custom-block.jpg` | 왼쪽 다섯 열은 돌, 다이아몬드 블록, 참나무 원목 옆면, 잔디 옆면, 유리 텍스처. 원본, `tint_color` `#FF6060`, `overlay_color` `#FF6060`, `tint_color` `#80FF6060`, `overlay_color` `#80FF6060`. 오른쪽 열은 알파 128 PNG와 거기에 `tint_color`를 더한 것 |

# 최소 JSON

`addons/block-ghost/`에 든 파일의 전문이다. Fancy와 Vibrant Visuals에서 확인했다. 매니페스트는 빠져 있다. `rp/textures/ghost/tint.png`는 RGBA (40, 90, 255, 128)로 채운 16x16 PNG다.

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
        "default": "ghost_cover"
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
    "ghost_cover:entity_alphablend": {
      "blendSrc": "SourceAlpha",
      "blendDst": "OneMinusSrcAlpha"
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
                -8.2,
                -0.2,
                -8.2
              ],
              "size": [
                16.4,
                16.4,
                16.4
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
      ]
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
